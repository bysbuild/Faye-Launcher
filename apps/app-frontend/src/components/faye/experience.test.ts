// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const native = vi.hoisted(() => vi.fn())
vi.mock('@/helpers/invoke', () => ({ invoke: native }))
const storage = new Map<string, string>()
beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
    storage.clear()
    native.mockReset()
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, val: string) => storage.set(key, val),
    })
    vi.stubGlobal(
        'Image',
        class {
            async decode() {}
        },
    )
})
afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

it('only commits the latest decodable scene and discards a late response', async () => {
    const slow = Promise.withResolvers<ArrayBuffer>()
    native.mockReturnValueOnce(slow.promise).mockResolvedValueOnce(new ArrayBuffer(3))
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    const m = await import('./experience')
    const stale = m.loadScene('frost')
    await m.loadScene('spring')
    const chosen = m.wallpaper.value
    expect(chosen.startsWith('blob:')).toBe(true)
    slow.resolve(new ArrayBuffer(2))
    await stale
    expect(m.wallpaper.value).toBe(chosen)
    expect(m.activeScene.value).toBe('spring')
    expect(storage.get('faye.wallpaper')).toBe('spring')
    expect(revoke).toHaveBeenCalledTimes(1)
    URL.revokeObjectURL(chosen)
})

it('reuses an in-flight download and retains a known working picture on network failure', async () => {
    native.mockResolvedValueOnce(new ArrayBuffer(2)).mockRejectedValueOnce(new Error('offline'))
    const m = await import('./experience')
    await Promise.all([m.loadScene('skies'), m.loadScene('skies')])
    const first = m.wallpaper.value
    await m.loadScene('wild')
    expect(native).toHaveBeenCalledTimes(2)
    expect(m.wallpaper.value).toEqual(first)
    expect(m.brokenScene.value).toBe('wild')
    expect(storage.get('faye.wallpaper')).toBe('skies')
    expect(m.loadingScene.value).toBeNull()
    URL.revokeObjectURL(first)
})

it('reads previews from the local cache only and recognises a JPEG in a PNG-labelled archive', async () => {
    const m = await import('./experience')
    const create = vi.spyOn(URL, 'createObjectURL')
    native.mockResolvedValueOnce(new Uint8Array([255, 216, 255, 224]).buffer)
    const url = await m.cachedPicture('skies')
    expect(native).toHaveBeenCalledWith('faye_wallpaper', { id: 'skies', cacheOnly: true })
    expect((create.mock.calls[0][0] as Blob).type).toBe('image/jpeg')
    expect(m.wallpaper.value).toBe('')
    expect(m.activeScene.value).toBeNull()
    expect(storage.size).toBe(0)
    URL.revokeObjectURL(url)
})

it('does not load a remote image for a custom background', async () => {
    native.mockResolvedValue({ dataDir: 'X:\\FayeData' })
    const m = await import('./experience')
    m.prepareFaye(false)
    expect(native).toHaveBeenCalledTimes(1)
    expect(native).toHaveBeenCalledWith('faye_environment')
})

it('persists appearance choices, ignores unknown asset names and closes all overlays when switching layout', async () => {
    storage.set('faye.wallpaper', '../outside')
    const m = await import('./experience')
    expect(m.scene.value).toBe('skies')
    m.openPanel('looks')
    m.toggleClock()
    m.toggleMotion()
    m.toggleTint()
    m.changeHome(true)
    expect(m.panel.value).toBeNull()
    expect(m.dashboardMode.value).toBe(true)
    expect(storage.get('faye.home')).toBe('dashboard')
    expect(storage.get('faye.clock')).toBe('hide')
    expect(storage.get('faye.motion')).toBe('reduce')
    expect(storage.get('faye.tint')).toBe('off')
})
