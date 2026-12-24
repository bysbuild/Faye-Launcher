// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, it } from 'vitest'

import { type FileRelease, fileRows, matchingFiles, visibleTitle } from './projectFiles'

const target = { id: 'play', name: 'Play', game_version: '1.21.1', loader: 'neoforge' }
function release(id: string, overrides: Partial<FileRelease> = {}): FileRelease {
    return {
        id,
        date_published: '2026-02-03',
        version_number: '1.11',
        name: 'v1.11',
        version_type: 'release',
        game_versions: ['1.21.1', '1.21'],
        loaders: ['minecraft'],
        files: [{ filename: id + '.zip', size: 10, primary: true }],
        ...overrides,
    }
}

describe('direct file browser', () => {
    it('keeps separate ids with the same version number and uses the primary file', () => {
        const list = [
            release('main'),
            release('compact', {
                name: 'v1.11 无字体版本',
                date_published: '2026-02-04',
                files: [
                    { filename: 'readme.txt', size: 1 },
                    { filename: 'compact no-fonts.zip', primary: true, size: 51 },
                ],
            }),
        ]
        const rows = fileRows(list, 'resourcepack', target)
        expect(rows.map((r) => [r.id, r.file?.filename, r.file?.size])).toEqual([
            ['compact', 'compact no-fonts.zip', 51],
            ['main', 'main.zip', 10],
        ])
        expect(visibleTitle(rows[0])).toBe('v1.11 无字体版本')
        expect(matchingFiles(rows, 'No-fonts 1.21.1', true).map((r) => r.id)).toEqual(['compact'])
        expect(matchingFiles(rows, '无字体', false).map((r) => r.id)).toEqual(['compact'])
        expect(list[0].id).toBe('main')
    })
    it('matches exact game versions, including resource packs, without requiring a mod loader for packs', () => {
        const list = [
            release('one'),
            release('old', { game_versions: ['1.21.10'] }),
            release('missing', { game_versions: [] }),
        ]
        const rows = fileRows(list, 'resourcepack', target)
        expect(matchingFiles(rows, '', true).map((r) => r.id)).toEqual(['one'])
        expect(matchingFiles(rows, '', false)).toHaveLength(3)
        expect(matchingFiles(fileRows(list, 'modpack', null), '', false)).toHaveLength(3)
    })
    it('separates Forge and NeoForge and accepts a multi-loader release', () => {
        const list = [
            release('wrong', { loaders: ['forge'] }),
            release('yes', { loaders: ['fabric', 'neoforge'] }),
        ]
        expect(
            matchingFiles(fileRows(list, 'mod', target), 'Neoforge', true).map((r) => r.id),
        ).toEqual(['yes'])
        expect(matchingFiles(fileRows(list, 'mod', target), '', true).map((r) => r.id)).toEqual([
            'yes',
        ])
    })
    it('does not invent a download for unavailable files, empty responses or missing ids', () => {
        const rows = fileRows(
            [
                release('blocked', { available: false }),
                release('empty', { files: [] }),
                release('ambiguous', { files: [{ filename: 'a.zip' }, { filename: 'b.zip' }] }),
                release(''),
            ],
            'world',
            target,
        )
        expect(rows.map((r) => r.available)).toEqual([false, false, false])
        expect(fileRows([], 'shader', null)).toHaveLength(0)
    })
    it('handles missing optional metadata and only strips Minecraft formatting codes from labels', () => {
        const rows = fileRows(
            [
                release('main', {
                    files: [{ filename: '§cCozy§a+.zip', size: 1 }],
                    name: '',
                    date_published: 'invalid',
                }),
            ],
            'resourcepack',
            null,
        )
        expect(rows[0].filename).toBe('Cozy+.zip')
        expect(rows[0].file?.filename).toBe('§cCozy§a+.zip')
        expect(visibleTitle(rows[0])).toBe('1.11')
        expect(rows[0].date).toBe('')
    })
})
