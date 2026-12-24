// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only
import { expect, it, vi } from 'vitest'

import { ResourceSearchPages } from '../../helpers/resource-search-pages'
import type {
    ResourcePage,
    ResourceSearchQuery,
    ResourceSearchResult,
} from '../../helpers/resources'
import { compactDiscoveryQuery, createDiscoveryCache, readFilterOptions } from './discoveryRequests'

function defaults(type: 'modPack' | 'resourcePack' = 'modPack'): ResourceSearchQuery {
    return {
        text: '',
        types: [type],
        filter: { kind: 'predicate', field: 'type', values: [type.toLowerCase()], excluded: false },
        sources: ['modrinth'],
        target: { gameVersions: [], loaders: [], channels: [] },
        categories: [],
        sort: 'downloads',
        pageSize: 20,
    }
}
const sample = (id: string): ResourcePage<ResourceSearchResult> => ({
    requestId: id,
    entries: [
        {
            entry: {
                queryEntryId: id,
                resourceId: null,
                defaultProject: { source: 'modrinth', projectId: id },
                candidates: [],
                status: 'confirmed',
                basis: [],
            },
            projects: [],
        },
    ],
    cursor: 'next-' + id,
    hasMore: true,
    total: { value: 40, precision: 'exact' },
    sourceFailures: [],
    exhaustedSources: [],
})
it('uses compact Modrinth facets only when the sole predicate is the exact default type', () => {
    for (const type of ['modPack', 'resourcePack'] as const) {
        const q = defaults(type)
        expect(compactDiscoveryQuery(q).filter).toBeNull()
        expect(q.filter).not.toBeNull()
        const other: Partial<ResourceSearchQuery>[] = [
            { text: 'stay true' },
            { sort: 'relevance' },
            { sources: [] },
            { sources: ['curseforge'] },
            { types: ['mod'] },
            { types: ['modPack', 'resourcePack'] },
            { categories: ['gui'] },
            { target: { ...q.target, gameVersions: ['1.21.1'] } },
            { target: { ...q.target, loaders: ['forge'] } },
            { filter: { kind: 'predicate', field: 'type', values: ['mod'], excluded: false } },
            {
                filter: {
                    kind: 'predicate',
                    field: 'type',
                    values: [type.toLowerCase()],
                    excluded: true,
                },
            },
            { filter: { kind: 'all', terms: [q.filter!] } },
        ]
        for (const override of other) {
            const custom = { ...q, ...override }
            expect(compactDiscoveryQuery(custom)).toEqual(custom)
        }
    }
})
it('shares nonempty filter options for five minutes, without caching failures or empty arrays', async () => {
    let now = 51
    const clock = () => now
    const load = vi
        .fn<() => Promise<string[]>>()
        .mockRejectedValueOnce(new Error('temporary'))
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(['1.21.1'])
        .mockResolvedValueOnce(['26.1'])
    await expect(readFilterOptions(load, clock)).rejects.toThrow('temporary')
    expect(await readFilterOptions(load, clock)).toEqual([])
    const a = readFilterOptions(load, clock)
    const b = readFilterOptions(load, clock)
    expect(await Promise.all([a, b])).toEqual([['1.21.1'], ['1.21.1']])
    expect(await readFilterOptions(load, clock)).toEqual(['1.21.1'])
    expect(load).toHaveBeenCalledTimes(3)
    now += 300001
    expect(await readFilterOptions(load, clock)).toEqual(['26.1'])
})
it('shares only successful default first pages, respects manual reloads, expiration and stale cursors', async () => {
    let now = 1
    const cache = createDiscoveryCache(() => now)
    const pack = compactDiscoveryQuery(defaults())
    const rp = compactDiscoveryQuery(defaults('resourcePack'))
    const modes: boolean[] = []
    let expire = false
    const fetch = async (
        _q: ResourceSearchQuery,
        cursor: string | null,
        _signal: AbortSignal,
        recent = false,
    ) => {
        modes.push(recent)
        if (cursor && expire) {
            expire = false
            throw { code: 'cursorExpired' }
        }
        return sample(String(modes.length))
    }
    const signal = new AbortController().signal
    const pager = new ResourceSearchPages(fetch, cache)
    const original = await pager.get(pack, 0, signal)
    await pager.get(rp, 0, signal)
    expect(await pager.get(pack, 0, signal)).toBe(original)
    const again = new ResourceSearchPages(fetch, cache)
    expect(await again.get(pack, 0, signal)).toBe(original)
    expect(modes).toEqual([true, true])
    again.invalidate()
    expect(await again.get(pack, 0, signal)).not.toBe(original)
    expect(modes).toEqual([true, true, false])
    now += 60001
    await again.get(rp, 0, signal)
    expect(modes.length).toBe(4)
    expire = true
    expect((await again.get(rp, 1, signal)).requestId).toBe('7')
    expect(modes.slice(-3)).toEqual([false, false, false])
    await expect(again.get(pack, 0, AbortSignal.abort())).rejects.toMatchObject({
        name: 'AbortError',
    })
})
it('never memoizes a keyword search, mixed sources, empty pages, failures or abandoned results', async () => {
    const cache = createDiscoveryCache()
    const q = compactDiscoveryQuery(defaults())
    const signal = new AbortController().signal
    const fetch = vi.fn(async () => sample('sample'))
    async function request(query: ResourceSearchQuery, stop = signal) {
        return new ResourceSearchPages(fetch, cache).get(query, 0, stop)
    }
    for (const other of [
        { ...q, text: 'cozy ui' },
        { ...q, sources: [] },
        { ...q, target: { ...q.target, gameVersions: ['1.21.1'] } },
    ]) {
        await request(other)
        await request(other)
    }
    expect(fetch).toHaveBeenCalledTimes(6)
    fetch.mockResolvedValueOnce({ ...sample('empty'), entries: [] })
    await request(q)
    fetch.mockResolvedValueOnce({
        ...sample('partial'),
        sourceFailures: [
            { source: 'modrinth', code: 'timeout', message: 'timeout', retryable: true },
        ],
    })
    await request(q)
    const stop = new AbortController()
    fetch.mockImplementationOnce(async () => {
        stop.abort()
        return sample('aborted')
    })
    await expect(request(q, stop.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect((await request(q)).requestId).toBe('sample')
    expect(fetch).toHaveBeenCalledTimes(10)
})
