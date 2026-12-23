// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import { resolveHomeLaunchInstance } from '@/components/home/home-utils'
import type { GameInstance } from '@/helpers/types'

/** The discover flow can be opened from a game to add compatible content. */
export function activeSection(path: string, forInstance = false) {
    const section = path.split('/')[1]
    switch (section) {
        case '':
            return 'home'
        case 'library':
        case 'instance':
        case 'create':
            return 'library'
        case 'resource':
        case 'project':
        case 'browse':
        case 'favorites':
            return forInstance ? 'library' : 'discover'
        case 'skins':
            return 'skins'
        case 'multiplayer':
            return 'multiplayer'
        case 'worlds':
        case 'lab':
        case 'screenshots':
        case 'schematics':
        case 'help':
        case 'theme-pack':
            return 'lab'
        default:
            return null
    }
}

type Selectable = Pick<GameInstance, 'id' | 'last_played' | 'install_stage' | 'pinned_at'>

/** Preserve an explicit choice, then the last launch. A fresh import can be played immediately. */
export function currentGame<T extends Selectable>(games: readonly T[], selected?: string | null) {
    return (
        resolveHomeLaunchInstance(games, selected)?.instance ??
        games.find((game) => game.pinned_at && game.install_stage === 'installed') ??
        games.find((game) => game.install_stage === 'installed') ??
        games[0] ??
        null
    )
}

export function matchQuery(query: string, values: readonly (string | null | undefined)[]) {
    const haystack = values.filter(Boolean).join(' ').toLocaleLowerCase()
    return query
        .toLocaleLowerCase()
        .trim()
        .split(/\s+/)
        .every((part) => haystack.includes(part))
}

/** Stable sort, with favourites above the rest and recent games first in each group. */
export function orderGames<T extends Pick<GameInstance, 'id' | 'last_played' | 'pinned_at'>>(
    games: readonly T[],
) {
    const time = (date?: Date) => (date ? Date.parse(String(date)) || 0 : 0)
    return games
        .slice()
        .sort(
            (a, b) =>
                Number(!!b.pinned_at) - Number(!!a.pinned_at) ||
                time(b.last_played) - time(a.last_played),
        )
}

export function timePlayed(
    game: Pick<GameInstance, 'recent_time_played' | 'submitted_time_played'>,
) {
    return Math.floor(
        Math.max(0, (game.recent_time_played || 0) + (game.submitted_time_played || 0)) / 60,
    )
}

export function selectedIndex(index: number, step: 1 | -1, length: number) {
    return length > 0 ? (index + step + length) % length : 0
}

export function finishFolder(path: string) {
    // Always preserve the separator on a Windows drive root.
    const trimmed = path.trim()
    return /^[a-z]:[\\/]$/i.test(trimmed) ? trimmed : trimmed.replace(/[\\/]+$/, '')
}
