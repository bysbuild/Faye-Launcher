// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

export const cfSettingsUrl = '/settings?target=resources-curseforge-api-key#content-downloads'
export const cfApplyUrl = 'https://forms.monday.com/forms/dce5ccb7afda9a1c21dab1a1aa1d84eb?r=use1'
export const cfGuideUrl =
    'https://support.curseforge.com/support/solutions/articles/9000208346-about-the-curseforge-api-and-how-to-apply-for-a-key'

export function publicWorldSearch(query: string): string {
    const url = new URL(
        'https://www.curseforge.com/minecraft/search?class=worlds&page=1&pageSize=20',
    )
    if (query.trim()) {
        url.searchParams.set('search', query.trim())
        url.searchParams.set('sortBy', 'relevancy')
    }
    return url.href
}
