// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import { expect, it } from 'vitest'

import {
    activeSection,
    currentGame,
    finishFolder,
    matchQuery,
    orderGames,
    selectedIndex,
    timePlayed,
} from './model'

const installed = { id: 'm', install_stage: 'installed' } as const
const favourite = { ...installed, id: 'f', pinned_at: new Date('2026-01-01') }
const recent = { ...installed, id: 'n', last_played: new Date('2026-06-11') }
const partial = { id: 'i', install_stage: 'not_installed' } as const

it('keeps a chosen version even on a fresh install and never dereferences a deleted choice', () => {
    expect(currentGame([partial, recent, favourite], 'i')).toBe(partial)
    expect(currentGame([partial, recent, favourite], 'deleted')).toBe(recent)
    expect(currentGame([partial, installed, favourite])).toBe(favourite)
    expect(currentGame([partial, installed])).toBe(installed)
    expect(currentGame([partial])).toBe(partial)
    expect(currentGame([])).toBeNull()
})

it('sorts the picker without mutating the live library', () => {
    const items = [installed, recent, favourite, partial]
    expect(orderGames(items).map((item) => item.id)).toEqual(['f', 'n', 'm', 'i'])
    expect(items[0]).toBe(installed)
    expect(selectedIndex(0, -1, 4)).toBe(3)
    expect(selectedIndex(3, 1, 4)).toBe(0)
    expect(selectedIndex(0, -1, 0)).toBe(0)
})

it('supports mixed case, translated titles and multiple search terms', () => {
    const title = ['测试世界', 'NeoForge', '1.21.1', null]
    expect(matchQuery('  NEO 1.21 世界 ', title)).toBe(true)
    expect(matchQuery('1.20 世界', title)).toBe(false)
    expect(matchQuery('', [])).toBe(true)
    expect(matchQuery('[#', title)).toBe(false)
})

it('keeps drive roots and Chinese path segments intact', () => {
    expect(finishFolder('D:\\')).toBe('D:\\')
    expect(finishFolder('  D:\\便携 版\\.minecraft\\  ')).toBe('D:\\便携 版\\.minecraft')
    expect(finishFolder('\\\\host\\share\\')).toBe('\\\\host\\share')
})

it('adds unsent play time once and rounds down to whole minutes', () => {
    expect(timePlayed({ recent_time_played: 59, submitted_time_played: 62 })).toBe(2)
    expect(timePlayed({ recent_time_played: -120, submitted_time_played: 60 })).toBe(0)
})

it.each([
    ['/', false, 'home'],
    ['/instance/a%20b/files/studio', false, 'library'],
    ['/create', false, 'library'],
    ['/library/modpacks', false, 'library'],
    ['/browse/mod', false, 'discover'],
    ['/browse/mod', true, 'library'],
    ['/project/curseforge/123/versions', true, 'library'],
    ['/project/abc/gallery', false, 'discover'],
    ['/skins', false, 'skins'],
    ['/multiplayer/servers/abc/studio', false, 'multiplayer'],
    ['/worlds', false, 'lab'],
    ['/screenshots', false, 'lab'],
    ['/lab/skin-editor', false, 'lab'],
    ['/theme-pack/custom/start', false, 'lab'],
    ['/labelling', false, null],
    ['/downloads', false, null],
    ['/settings', false, null],
] as const)('selects the section for %s (game context %s)', (path, forInstance, expected) => {
    expect(activeSection(path, forInstance)).toBe(expected)
})
