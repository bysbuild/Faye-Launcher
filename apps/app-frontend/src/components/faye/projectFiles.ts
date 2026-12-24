// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

export type FileTarget = {
    id: string
    name: string
    game_version: string
    loader: string
}

export type FileRelease = {
    id: string
    version_number: string
    version_type: string
    name: string
    date_published: string
    game_versions: string[]
    loaders: string[]
    files: { filename: string; size?: number; primary?: boolean; hashes?: { sha512?: string } }[]
    available?: boolean
}

function readable(value = '') {
    return value.replace(/§[0-9a-fklmnorx]/gi, '').trim()
}

export function fileRows(
    releases: readonly FileRelease[],
    type: string,
    target?: FileTarget | null,
) {
    // Two releases may have the same human-readable number. Never group by title or filename.
    return releases
        .filter((release) => Boolean(release.id))
        .map((release) => {
            const files = release.files ?? []
            const primary = files.filter((file) => file.primary)
            // The install planner resolves a release to its unique primary artifact only.
            const file =
                primary.length === 1 ? primary[0] : files.length === 1 ? files[0] : undefined
            const filename = readable(file?.filename)
            const title = readable(release.name)
            const loaders = release.loaders ?? []
            const games = release.game_versions ?? []
            const required = target?.loader?.toLowerCase()
            const matches =
                !!target &&
                games.includes(target.game_version) &&
                (type !== 'mod' ||
                    loaders.some(
                        (loader) => loader.toLowerCase() === required || loader === 'datapack',
                    ))
            const timestamp = Date.parse(release.date_published) || 0
            const date = timestamp ? new Date(timestamp).toISOString().slice(0, 10) : ''
            return {
                id: release.id,
                title,
                number: readable(release.version_number),
                file,
                filename,
                date,
                timestamp,
                type: release.version_type,
                games,
                loaders,
                matches,
                available: release.available !== false && Boolean(file?.filename),
                search: [title, filename, release.version_number, ...games, ...loaders]
                    .join(' ')
                    .normalize('NFKC')
                    .toLowerCase(),
            }
        })
        .sort((a, b) => b.timestamp - a.timestamp)
}

type FileRow = ReturnType<typeof fileRows>[number]

export function matchingFiles(rows: FileRow[], query: string, compatibleOnly: boolean) {
    const tokens = query.trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean)
    return rows.filter(
        (row) => (!compatibleOnly || row.matches) && tokens.every((t) => row.search.includes(t)),
    )
}

export function visibleTitle(row: FileRow) {
    return row.title && row.title !== row.filename ? row.title : row.number || row.filename
}
