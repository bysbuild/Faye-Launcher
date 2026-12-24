// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, it } from 'vitest'

import type { ResourceOperationPlan } from '@/helpers/resources'

import { canQueueFile, type QuickFile } from './quickFile'

const selected: QuickFile = {
    instanceId: 'game',
    title: 'Pack',
    source: 'modrinth',
    projectId: 'x',
    releaseId: 'v',
    filename: 'pack.zip',
    size: 16,
    hash: 'a'.repeat(128),
}

function fresh() {
    const project = { source: 'modrinth', projectId: 'x' }
    const release = { project, releaseId: 'v' }
    const artifact = {
        fileName: 'pack.zip',
        role: 'primary',
        reference: { release, artifactId: 'one' },
        available: true,
        acquisition: {
            kind: 'publicDownload',
            urls: ['https://cdn.modrinth.com/data/example/pack.zip'],
        },
        dependencies: [],
        integrity: { size: 16, hashes: [{ algorithm: 'sha512', value: 'a'.repeat(128) }] },
    }
    const selection = {
        id: 'root',
        resource: { kind: 'source', project },
        resourceType: 'resourcePack',
        release: { kind: 'release', reference: release },
        scope: { kind: 'instance' },
    }
    return {
        id: 'plan',
        revision: 1,
        instanceId: 'game',
        intent: 'install',
        activeRoots: ['root'],
        selections: [selection],
        edges: [],
        issues: [],
        exceptions: [],
        nodes: [
            {
                id: 'root',
                state: 'selectedRoot',
                resourceType: 'resourcePack',
                scope: selection.scope,
                installedEntries: [],
                artifact,
                compatibility: { gameVersion: 'compatible', loader: 'compatible', reasons: [] },
            },
        ],
        actions: [
            {
                nodeId: 'root',
                kind: 'install',
                current: null,
                target: structuredClone(artifact),
                targetRelativePath: 'resourcepacks/pack.zip',
            },
        ],
    } as unknown as ResourceOperationPlan
}

describe('one-click file installation', () => {
    it('queues the exact compatible public artifact once the native planner agrees', () => {
        expect(canQueueFile(fresh(), selected)).toBe(true)
    })
    it('accepts the exact artifact pinned by the native planner', () => {
        const plan = fresh()
        plan.selections[0].release = {
            kind: 'artifact',
            reference: structuredClone(plan.actions[0].target.reference),
        }
        expect(canQueueFile(plan, selected)).toBe(true)
        plan.selections[0].release.reference.artifactId = 'another-file'
        expect(canQueueFile(plan, selected)).toBe(false)
    })
    it('preserves review for a different source project or pinned release', () => {
        const plan = fresh()
        const selection = plan.selections[0]
        const pinned = structuredClone(plan.actions[0].target.reference)
        selection.release = { kind: 'artifact', reference: pinned }
        pinned.release.releaseId = 'other-version'
        expect(canQueueFile(plan, selected)).toBe(false)
        pinned.release.releaseId = selected.releaseId
        selection.resource = {
            kind: 'source',
            project: { source: 'modrinth', projectId: 'another-project' },
        }
        expect(canQueueFile(plan, selected)).toBe(false)
    })
    it.each([
        ['new target', { instanceId: 'next' }],
        ['different release', { releaseId: 'other' }],
        ['different project', { projectId: 'other' }],
        ['different provider', { source: 'curseforge' as const }],
        ['changed name', { filename: 'copy.zip' }],
        ['changed file', { hash: 'b'.repeat(128) }],
        ['changed size', { size: 20 }],
    ] as const)('keeps the review for a %s', (_, change) => {
        expect(canQueueFile(fresh(), { ...selected, ...change })).toBe(false)
    })
    const warnings: Record<string, (plan: ResourceOperationPlan) => void> = {
        'manual download': (p) => {
            p.actions[0].target.acquisition = {
                kind: 'manualDownload',
                pageUrl: 'https://www.curseforge.com/',
            }
        },
        unavailable: (p) => {
            p.actions[0].target.available = false
        },
        'extra actions': (p) => {
            p.actions.push(p.actions[0])
        },
        'extra dependency': (p) => {
            p.edges.push({} as never)
        },
        'disabled file': (p) => {
            p.nodes[0].installedEntries = ['existing']
        },
        'switch version': (p) => {
            p.intent = 'switchVersion'
        },
        replace: (p) => {
            p.actions[0].kind = 'replace'
        },
        current: (p) => {
            p.actions[0].current = {} as never
        },
        'optional warning': (p) => {
            p.issues.push({ blocking: false } as never)
        },
        override: (p) => {
            p.exceptions.push({} as never)
        },
        mismatch: (p) => {
            p.nodes[0].compatibility.gameVersion = 'incompatible'
        },
        'unknown loader': (p) => {
            p.nodes[0].compatibility.loader = 'unknown'
        },
        'different folder': (p) => {
            p.actions[0].targetRelativePath = 'saves/pack.zip'
        },
        'unmatched artifact': (p) => {
            p.actions[0].target.reference.artifactId = 'two'
        },
        'automatic version': (p) => {
            p.selections[0].release = { kind: 'automatic' }
        },
        'no digest': (p) => {
            p.actions[0].target.integrity.hashes = []
        },
    }
    it.each(Object.keys(warnings))('preserves review for %s', (label) => {
        const plan = fresh()
        warnings[label](plan)
        expect(canQueueFile(plan, selected)).toBe(false)
    })
})
