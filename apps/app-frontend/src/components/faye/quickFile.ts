// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import type { ResourceArtifact, ResourceOperationPlan } from '@/helpers/resources'

import type { FileRelease, FileTarget } from './projectFiles'

export interface QuickFile {
    instanceId: string
    source: 'modrinth' | 'curseforge'
    title: string
    projectId: string
    releaseId: string
    filename: string
    size: number
    hash: string
}

export function selectedFile(
    source: QuickFile['source'],
    projectId: string,
    title: string,
    target: FileTarget | null,
    release: FileRelease | undefined,
    fileHash?: string,
): QuickFile | undefined {
    if (
        !target ||
        !release?.game_versions?.includes(target.game_version) ||
        release.available === false
    )
        return
    const primary = release.files?.filter((file) => file.primary) ?? []
    if (primary.length !== 1) return
    const file = primary[0]
    const hash = source === 'modrinth' ? file.hashes?.sha512 : fileHash
    if (!file.size || !hash || !title.trim()) return
    return {
        instanceId: target.id,
        source,
        title,
        projectId,
        releaseId: release.id,
        filename: file.filename,
        size: file.size,
        hash: hash.toLowerCase(),
    }
}

// Only a new, exact, user-selected file may go straight to the existing native queue.
// A resolved dependency, replacement, license gate or incomplete response keeps review.
export function canQueueFile(plan: ResourceOperationPlan, file: QuickFile) {
    if (
        plan.intent !== 'install' ||
        plan.instanceId !== file.instanceId ||
        plan.selections.length !== 1 ||
        plan.activeRoots.length !== 1 ||
        plan.actions.length !== 1 ||
        plan.nodes.length !== 1 ||
        plan.edges.length ||
        plan.issues.length ||
        plan.exceptions.length
    )
        return false
    const [selected] = plan.selections
    const [node] = plan.nodes
    const [action] = plan.actions
    // The native resolver pins an explicit release to an exact artifact.
    // Check both the pin and its release before allowing an unattended commit.
    const choice = selected.release
    if (choice.kind === 'automatic') return false
    if (
        choice.kind === 'artifact' &&
        choice.reference.artifactId !== action.target.reference.artifactId
    )
        return false
    const selectedRelease = choice.kind === 'artifact' ? choice.reference.release : choice.reference
    if (
        !selected.id ||
        selected.id !== plan.activeRoots[0] ||
        selected.entryId ||
        selected.scope.kind !== 'instance' ||
        selected.resource.kind !== 'source' ||
        selected.resource.project.source !== file.source ||
        selected.resource.project.projectId !== file.projectId ||
        selectedRelease.releaseId !== file.releaseId ||
        selectedRelease.project.source !== file.source ||
        selectedRelease.project.projectId !== file.projectId ||
        node.id !== selected.id ||
        node.state !== 'selectedRoot' ||
        node.scope.kind !== 'instance' ||
        node.resourceType !== selected.resourceType ||
        node.installedEntries.length !== 0 ||
        node.compatibility.gameVersion !== 'compatible' ||
        node.compatibility.loader !== 'compatible' ||
        action.nodeId !== selected.id ||
        action.kind !== 'install' ||
        action.current !== null
    )
        return false

    const dir =
        selected.resourceType === 'resourcePack'
            ? 'resourcepacks'
            : selected.resourceType === 'shader'
              ? 'shaderpacks'
              : selected.resourceType === 'mod'
                ? 'mods'
                : null
    if (
        !dir ||
        /[\\/:]/.test(file.filename) ||
        !file.filename.toLowerCase().endsWith(dir === 'mods' ? '.jar' : '.zip') ||
        action.targetRelativePath !== `${dir}/${file.filename}`
    )
        return false

    const algorithm = file.source === 'modrinth' ? 'sha512' : 'sha1'
    if (!/^[a-f0-9]+$/.test(file.hash) || file.hash.length !== (algorithm === 'sha512' ? 128 : 40))
        return false
    function exact(artifact?: ResourceArtifact | null) {
        if (
            !artifact ||
            artifact.role !== 'primary' ||
            !artifact.reference?.artifactId ||
            artifact.acquisition?.kind !== 'publicDownload' ||
            !artifact.acquisition.urls.length ||
            artifact.available === false ||
            artifact.fileName !== file.filename ||
            artifact.dependencies?.length ||
            artifact.integrity?.size !== file.size
        )
            return false
        const release = artifact.reference.release
        return (
            release.releaseId === file.releaseId &&
            release.project.projectId === file.projectId &&
            release.project.source === file.source &&
            artifact.integrity.hashes.some(
                (hash) => hash.algorithm === algorithm && hash.value.toLowerCase() === file.hash,
            )
        )
    }
    return (
        exact(node.artifact) &&
        exact(action.target) &&
        node.artifact?.reference.artifactId === action.target.reference.artifactId
    )
}
