<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import {
    CheckIcon,
    ChevronRightIcon,
    ExternalIcon,
    EyeIcon,
    PaletteIcon,
    RefreshCwIcon,
} from '@modrinth/assets'
import { injectNotificationManager } from '@modrinth/ui'
import { openUrl } from '@tauri-apps/plugin-opener'
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { update } from '@/helpers/settings'
import { useTheming } from '@/store/state'
import type { ColorTheme } from '@/store/theme'

import {
    activeScene,
    brokenScene,
    cachedPicture,
    changeHome,
    closeSurfaces,
    compactHome,
    dashboardMode,
    loadingScene,
    loadScene,
    reducedMotion,
    type Scene,
    sceneAccent,
    scenes,
    showClock,
    showPhoto,
    toggleClock,
    toggleCompact,
    toggleMotion,
    toggleTint,
    wallpaper,
} from './experience'
import { useFayeText } from './messages'

const props = defineProps<{ custom: boolean }>()
const emit = defineEmits<{ go: [path: string] }>()
const { handleError } = injectNotificationManager()
const theme = useTheming()
const router = useRouter()
const t = useFayeText()
const changing = ref(false)
const choices = ['light', 'dark', 'oled', 'system'] as const
const previews = ref<Partial<Record<Scene, string>>>({})
const pending = new Set<Scene>()
let closed = false
async function loadThumbnail(id: Scene) {
    if (pending.has(id) || previews.value[id]) return
    pending.add(id)
    try {
        const url = await cachedPicture(id)
        if (closed) URL.revokeObjectURL(url)
        else previews.value[id] = url
    } catch {
        // The gradient stands in for a picture the player has not downloaded yet.
    } finally {
        pending.delete(id)
    }
}
watch(
    () => [props.custom, activeScene.value] as const,
    ([custom, current], before) => {
        if (custom) return
        if (!before || before[0]) {
            for (const id of scenes) if (id !== current) void loadThumbnail(id)
        } else if (before[1] && before[1] !== current) void loadThumbnail(before[1])
    },
    { immediate: true },
)
function thumbnail(id: Scene) {
    const url = activeScene.value === id ? wallpaper.value : previews.value[id]
    return url ? { backgroundImage: 'url(' + url + ')' } : undefined
}
onBeforeUnmount(() => {
    closed = true
    for (const url of Object.values(previews.value)) if (url) URL.revokeObjectURL(url)
})
async function appearance(next: ColorTheme) {
    if (changing.value || next === theme.selectedTheme) return
    const before = theme.selectedTheme
    changing.value = true
    try {
        theme.setThemeState(next)
        await update({ theme: next })
    } catch (error) {
        theme.setThemeState(before)
        handleError(error)
    } finally {
        changing.value = false
    }
}
function switchLayout() {
    changeHome(!dashboardMode.value)
    emit('go', '/')
}
async function preview() {
    closeSurfaces()
    if (router.currentRoute.value.path !== '/') await router.push('/')
    if (router.currentRoute.value.path !== '/') return
    if (dashboardMode.value) changeHome(false)
    showPhoto.value = true
}
</script>
<template>
    <div class="faye-stack">
        <p v-if="custom" class="faye-note">{{ t('wallDisabled') }}</p>
        <template v-else>
            <div class="faye-scene-list">
                <button
                    v-for="id in scenes"
                    :key="id"
                    type="button"
                    :aria-pressed="activeScene === id"
                    :class="{ current: activeScene === id }"
                    @click="loadScene(id)"
                >
                    <i :class="'landscape-' + id" :style="thumbnail(id)">
                        <RefreshCwIcon v-if="loadingScene === id" class="animate-spin" />
                        <CheckIcon v-else-if="activeScene === id" /> </i
                    ><span>{{ t(id) }}</span>
                </button>
            </div>
            <div v-if="brokenScene" role="status" class="faye-row">
                <span class="warning">{{ t('wallError') }}</span>
                <button type="button" @click="loadScene(brokenScene)">
                    <RefreshCwIcon />{{ t('retry') }}
                </button>
            </div>
            <div class="faye-between">
                <button
                    type="button"
                    class="faye-inline"
                    @click="
                        openUrl('https://www.minecraft.net/en-us/collectibles').catch(handleError)
                    "
                >
                    {{ t('wallSite') }}<ExternalIcon />
                </button>
                <button v-if="wallpaper" type="button" class="faye-inline" @click="preview">
                    <EyeIcon />{{ t('preview') }}
                </button>
            </div>
            <p class="faye-note">{{ t('personal') }}</p>
        </template>
        <div class="faye-segment" :aria-label="t('theme')" role="group">
            <button
                v-for="id in choices"
                :key="id"
                type="button"
                :aria-pressed="theme.selectedTheme === id"
                :disabled="changing"
                @click="appearance(id)"
            >
                {{ t(id) }}
            </button>
        </div>
        <div class="faye-switches">
            <button type="button" role="switch" :aria-checked="compactHome" @click="toggleCompact">
                {{ t('compact') }}<i />
            </button>
            <button
                v-if="!custom"
                type="button"
                role="switch"
                :aria-checked="sceneAccent"
                @click="toggleTint"
            >
                {{ t('tint') }}<i />
            </button>
            <button type="button" role="switch" :aria-checked="showClock" @click="toggleClock">
                {{ t('clock') }}<i />
            </button>
            <button type="button" role="switch" :aria-checked="reducedMotion" @click="toggleMotion">
                {{ t('reduced') }}<i />
            </button>
        </div>
        <div class="faye-buttons">
            <button type="button" @click="emit('go', '/settings#interface')">
                <PaletteIcon />{{ t('moreLooks') }}
            </button>
            <button type="button" @click="switchLayout">
                {{ t(dashboardMode ? 'landscape' : 'dashboard') }}<ChevronRightIcon />
            </button>
        </div>
    </div>
</template>
