// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only
import type { LocationQuery } from 'vue-router'

/** Keep drafts in this window only. Do not save a user's search history to disk. */
export function createDiscoveryDrafts() {
    const drafts = new Map<string, string>()
    function key(type: string, query: LocationQuery) {
        return JSON.stringify([
            type,
            query.i ?? null,
            query.from ?? null,
            query.wid ?? null,
            query.sid ?? null,
        ])
    }
    return {
        read(type: string, query: LocationQuery) {
            if (typeof query.q === 'string') return query.q
            return drafts.get(key(type, query)) ?? ''
        },
        write(type: string, query: LocationQuery, text: string) {
            const id = key(type, query)
            drafts.delete(id)
            if (text) drafts.set(id, text)
            if (drafts.size > 64) drafts.delete(drafts.keys().next().value!)
        },
    }
}
export const discoveryDrafts = createDiscoveryDrafts()
