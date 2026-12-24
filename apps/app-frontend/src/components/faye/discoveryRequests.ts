// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import type { ResourcePage, ResourceSearchQuery, ResourceSearchResult } from '@/helpers/resources'

type Page = ResourcePage<ResourceSearchResult>

// Metadata requests (notably game versions) may use network revalidation. Keep
// them independent of page lifetimes. Only share data, never Vue refs or errors.
const options = new WeakMap<
    () => Promise<unknown[]>,
    { expires: number; request: Promise<unknown[]> }
>()
export function forgetFilterOptions(load: () => Promise<unknown[]>) {
    options.delete(load)
}
export function readFilterOptions<T>(load: () => Promise<T[]>, clock = Date.now): Promise<T[]> {
    const existing = options.get(load)
    if (existing && clock() < existing.expires) return existing.request as Promise<T[]>
    const request = load()
    const entry = { expires: Infinity, request }
    options.set(load, entry)
    void request.then(
        (rows) => {
            if (options.get(load) !== entry) return
            if (rows?.length) entry.expires = clock() + 5 * 60_000
            else options.delete(load)
        },
        () => {
            if (options.get(load) === entry) options.delete(load)
        },
    )
    return request
}

function isPublicList(q: ResourceSearchQuery) {
    return (
        q.text === '' &&
        q.sort === 'downloads' &&
        q.sources.length === 1 &&
        q.sources[0] === 'modrinth' &&
        q.types.length === 1 &&
        (q.types[0] === 'resourcePack' || q.types[0] === 'modPack') &&
        !q.categories.length &&
        !q.target.gameVersions.length &&
        !q.target.loaders.length &&
        !q.target.channels.length
    )
}

/**
 * In the default lists the project type is already in types. Repeating that
 * one predicate selects the larger v3 search with unused dependency graphs.
 * All other filters, searches and providers keep their exact request.
 */
export function compactDiscoveryQuery(q: ResourceSearchQuery): ResourceSearchQuery {
    const f = q.filter
    if (
        isPublicList(q) &&
        f?.kind === 'predicate' &&
        f.field === 'type' &&
        !f.excluded &&
        f.values.length === 1 &&
        f.values[0] === q.types[0].toLowerCase()
    ) {
        return { ...q, filter: null }
    }
    return q
}

// Only retain unfiltered public rankings in this window. Installation state
// and translations are recomputed by Browse against the current instance.
export function createDiscoveryCache(clock = Date.now) {
    const pages = new Map<string, { expires: number; page: Page }>()
    return {
        accepts(q: ResourceSearchQuery) {
            return !q.filter && isPublicList(q)
        },
        read(key: string) {
            const cached = pages.get(key)
            if (cached && clock() < cached.expires) return cached.page
            pages.delete(key)
        },
        write(key: string, page: Page) {
            if (!page.entries.length || page.sourceFailures.length || page.exhaustedSources.length)
                return
            pages.delete(key)
            pages.set(key, { expires: clock() + 45_000, page })
            if (pages.size > 6) pages.delete(pages.keys().next().value!)
        },
        remove(key: string) {
            pages.delete(key)
        },
    }
}
export const discoveryCache = createDiscoveryCache()
