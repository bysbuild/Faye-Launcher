// SPDX-FileCopyrightText: 2026 Faye Launcher contributors
// SPDX-License-Identifier: GPL-3.0-only

import { inject, nextTick } from 'vue'
import { useRouter } from 'vue-router'

import { closeSurfaces } from './experience'

export function useCreation() {
    const router = useRouter()
    const createInstance = inject<
        (options: { skipSetupType: boolean; initialMode: 'custom' | 'import' }) => void
    >('showCreationModalWithOptions')
    return (mode: 'custom' | 'import' = 'custom') => {
        closeSurfaces()
        if (createInstance)
            void nextTick(() => createInstance({ skipSetupType: true, initialMode: mode }))
        else void router.push('/create')
    }
}
