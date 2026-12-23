// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only
import { expect, it } from 'vitest'

import { createDiscoveryDrafts } from './discovery'

it('keeps resource-pack searches in the window, separate from mod searches and explicit instance links', () => {
    const drafts = createDiscoveryDrafts()
    drafts.write('resourcepack', { source: 'modrinth' }, 'cozy ui')
    drafts.write('mod', {}, 'Sodium')
    expect(drafts.read('resourcepack', {})).toBe('cozy ui')
    expect(drafts.read('resourcepack', { i: 'another' })).toBe('')
    expect(drafts.read('resourcepack', { q: '直达 + 参数' })).toBe('直达 + 参数')
    expect(drafts.read('mod', {})).toBe('Sodium')
    expect(createDiscoveryDrafts().read('resourcepack', {})).toBe('')
    drafts.write('resourcepack', {}, '')
    expect(drafts.read('resourcepack', {})).toBe('')
})
