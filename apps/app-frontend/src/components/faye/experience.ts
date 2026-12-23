// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import { computed, ref, shallowRef } from 'vue'

import { invoke } from '@/helpers/invoke'

export const scenes = ['skies', 'spring', 'island', 'frost', 'wild'] as const
export type Scene = (typeof scenes)[number]
export type Panel = 'find' | 'link' | 'looks' | 'tools' | 'check' | 'library' | 'stop'

export type FayeEnvironment = {
    dataDir: string
    nearbyRoot?: string | null
}

function read(key: string) {
    try {
        return localStorage.getItem('faye.' + key)
    } catch {
        return null
    }
}

function save(key: string, value: string) {
    try {
        localStorage.setItem('faye.' + key, value)
    } catch {
        // A restricted WebView can still use the current session's preferences.
    }
}

export function isScene(name: string | null): name is Scene {
    return scenes.some((id) => id === name)
}

const remembered = read('wallpaper')
export const scene = ref<Scene>(isScene(remembered) ? remembered : 'skies')
export const dashboardMode = ref(read('home') === 'dashboard')
export const reducedMotion = ref(read('motion') === 'reduce')
export const compactHome = ref(read('compact') !== 'off')
export const showClock = ref(read('clock') !== 'hide')
export const sceneAccent = ref(read('tint') !== 'off')
export const panel = ref<Panel | null>(null)
export const accountOpen = ref(false)
export const contextOpen = ref(false)
export function showContext() {
    closeSurfaces()
    contextOpen.value = true
}
export const environment = shallowRef<FayeEnvironment>()
export const wallpaper = ref('')
export const loadingScene = ref<Scene | null>(null)
export const brokenScene = ref<Scene | null>(null)
export const activeScene = ref<Scene | null>(null)
export const showPhoto = ref(false)
export const resolvedScene = computed(() => activeScene.value ?? scene.value)
export const sceneColors: Record<Scene, string> = {
    skies: '#1568ed',
    spring: '#0a8254',
    island: '#006cbb',
    frost: '#5254e1',
    wild: '#ae481e',
}

export function changeHome(dashboard: boolean) {
    closeSurfaces()
    dashboardMode.value = dashboard
    save('home', dashboard ? 'dashboard' : 'faye')
}
export function toggleCompact() {
    compactHome.value = !compactHome.value
    save('compact', compactHome.value ? 'on' : 'off')
}
export function toggleMotion() {
    reducedMotion.value = !reducedMotion.value
    save('motion', reducedMotion.value ? 'reduce' : 'auto')
}
export function toggleClock() {
    showClock.value = !showClock.value
    save('clock', showClock.value ? 'show' : 'hide')
}
export function toggleTint() {
    sceneAccent.value = !sceneAccent.value
    save('tint', sceneAccent.value ? 'auto' : 'off')
}
export function openPanel(next: Panel) {
    accountOpen.value = false
    contextOpen.value = false
    showPhoto.value = false
    panel.value = next
}
export function closeSurfaces() {
    panel.value = null
    accountOpen.value = false
    contextOpen.value = false
    showPhoto.value = false
}

let serial = 0
const requests = new Map<Scene, Promise<ArrayBuffer>>()

function getPicture(id: Scene) {
    const live = requests.get(id)
    if (live) return live
    const result = invoke<ArrayBuffer>('faye_wallpaper', { id, cacheOnly: false }).finally(() =>
        requests.delete(id),
    )
    requests.set(id, result)
    return result
}

function imageUrl(data: ArrayBuffer) {
    const bytes = new Uint8Array(data)
    const type = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : 'image/png'
    return URL.createObjectURL(new Blob([data], { type }))
}

/** A picker preview must never start a network transfer. The caller owns the URL. */
export async function cachedPicture(id: Scene) {
    const data = await invoke<ArrayBuffer>('faye_wallpaper', { id, cacheOnly: true })
    return imageUrl(data)
}

async function decodedUrl(data: ArrayBuffer) {
    const url = imageUrl(data)
    const probe = new Image()
    probe.src = url
    try {
        await probe.decode()
        return url
    } catch (error) {
        URL.revokeObjectURL(url)
        throw error
    }
}

/** Do not let an earlier, slower download replace a newer choice. */
export async function loadScene(id: Scene = scene.value) {
    if (id === activeScene.value && !loadingScene.value) {
        brokenScene.value = null
        return
    }
    const ticket = ++serial
    loadingScene.value = id
    brokenScene.value = null
    try {
        const url = await decodedUrl(await getPicture(id))
        if (ticket !== serial) {
            URL.revokeObjectURL(url)
            return
        }
        const old = wallpaper.value
        wallpaper.value = url
        activeScene.value = id
        scene.value = id
        save('wallpaper', id)
        if (old) window.setTimeout(() => URL.revokeObjectURL(old), 800)
    } catch {
        if (ticket === serial) brokenScene.value = id
    } finally {
        if (ticket === serial) loadingScene.value = null
    }
}

export function prepareFaye(scenic = true) {
    if (!environment.value) {
        void invoke<FayeEnvironment>('faye_environment')
            .then((value) => (environment.value = value))
            .catch(() => {})
    }
    if (scenic && !wallpaper.value && !loadingScene.value && !brokenScene.value) void loadScene()
}
