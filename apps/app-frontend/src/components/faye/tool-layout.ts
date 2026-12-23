// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

const toolTones: Record<string, string> = {
    stronghold: 'cyan',
    'gradient-text': 'violet',
    'recipe-generator': 'amber',
    'schematic-preview': 'blue',
    'seed-map': 'green',
    'mod-translation': 'slate',
    'skin-editor': 'red',
    'command-generator': 'slate',
    'banner-designer': 'red',
}

export function toolTone(id: string) {
    return toolTones[id] ?? 'blue'
}
