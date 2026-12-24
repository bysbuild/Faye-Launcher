// SPDX-FileCopyrightText: 2026 Axolotl Team
// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import type { ResourcePage, ResourceSearchQuery, ResourceSearchResult } from './resources'

type SearchPage = ResourcePage<ResourceSearchResult>
interface FirstPageCache {
    accepts(query: ResourceSearchQuery): boolean
    read(key: string): SearchPage | undefined
    write(key: string, page: SearchPage): void
    remove(key: string): void
}

/** Cursor pages retain the complete backend page; local filters never consume its remainder. */
export class ResourceSearchPages {
    private key = ''
    private generation = 0
    private bypassFirstPage = false
    private firstPages?: FirstPageCache
    private pages: ResourcePage<ResourceSearchResult>[] = []

    private fetchPage: (
        query: ResourceSearchQuery,
        cursor: string | null,
        signal: AbortSignal,
        allowRecent?: boolean,
    ) => Promise<ResourcePage<ResourceSearchResult>>

    constructor(fetchPage: ResourceSearchPages['fetchPage'], firstPages?: FirstPageCache) {
        this.firstPages = firstPages
        this.fetchPage = fetchPage
    }

    indexOf(page: ResourcePage<ResourceSearchResult>) {
        return this.pages.indexOf(page)
    }

    invalidate(index = 0) {
        this.generation++
        this.pages.splice(index)
        if (index === 0) {
            this.firstPages?.remove(this.key)
            this.bypassFirstPage = true
        }
    }

    async get(
        query: ResourceSearchQuery,
        index: number,
        signal: AbortSignal,
        canRestart = true,
    ): Promise<ResourcePage<ResourceSearchResult>> {
        if (!Number.isInteger(index) || index < 0) throw new Error('Invalid search page')
        signal.throwIfAborted()
        const key = JSON.stringify(query)
        if (key !== this.key) {
            this.key = key
            this.bypassFirstPage = false
            this.generation++
            this.pages = []
        }
        const generation = this.generation
        const cache = this.firstPages?.accepts(query) ? this.firstPages : undefined
        if (this.pages[index]?.sourceFailures.some((failure) => failure.retryable))
            this.pages.splice(index)
        for (let page = this.pages.length; page <= index; page++) {
            signal.throwIfAborted()
            const previous = this.pages[page - 1]
            if (page > 0 && previous && !previous.hasMore) return previous
            let result: ResourcePage<ResourceSearchResult>
            try {
                const allowRecent = page === 0 && !!cache && !this.bypassFirstPage
                const cached = allowRecent ? cache?.read(key) : undefined
                result =
                    cached ??
                    (await this.fetchPage(query, previous?.cursor ?? null, signal, allowRecent))
                if (page === 0 && !signal.aborted && generation === this.generation) {
                    this.bypassFirstPage = false
                    if (!cached) cache?.write(key, result)
                }
            } catch (error) {
                signal.throwIfAborted()
                if (generation !== this.generation)
                    throw new DOMException('Query changed', 'AbortError')
                if (
                    canRestart &&
                    typeof error === 'object' &&
                    error !== null &&
                    'code' in error &&
                    error.code === 'cursorExpired'
                ) {
                    this.invalidate()
                    return this.get(query, index, signal, false)
                }
                throw error
            }
            signal.throwIfAborted()
            if (this.generation !== generation)
                throw new DOMException('Query changed', 'AbortError')
            this.pages[page] = result
        }
        return this.pages[index]
    }
}
