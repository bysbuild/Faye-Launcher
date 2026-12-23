<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import {
    LeftArrowIcon,
    RightArrowIcon,
    SearchIcon,
    SettingsIcon,
    UserRoundIcon,
} from '@modrinth/assets'
import { commonMessages, defineMessages, useVIntl } from '@modrinth/ui'
import { inject, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import {
    accountOpen,
    compactHome,
    contextOpen,
    openPanel,
    panel,
} from '@/components/faye/experience'
import { useFayeText } from '@/components/faye/messages'
import McpConnectionStatus from '@/features/mcp/McpConnectionStatus.vue'

import AxolotlLogo from './AxolotlLogo.vue'
import Breadcrumbs from './Breadcrumbs.vue'

defineProps<{
    isBetaBuild?: boolean
    landscape?: boolean
}>()

const router = useRouter()
const ft = useFayeText()
const fayeAccount = inject<Ref<{ fayeUser?: string; fayeAvatar?: string } | null> | null>(
    'accountsCard',
    null,
)
function toggleAccount() {
    contextOpen.value = false
    panel.value = null
    accountOpen.value = !accountOpen.value
}
const { formatMessage } = useVIntl()
const messages = defineMessages({
    betaBuild: { id: 'app.build.beta', defaultMessage: 'Beta' },
    forward: { id: 'app.navigation.forward', defaultMessage: 'Forward' },
})
</script>

<template>
    <div
        data-tauri-drag-region
        class="faye-system-head flex min-w-0 items-center"
        :class="{ 'faye-system-inner': !landscape }"
    >
        <div data-tauri-drag-region class="flex h-full shrink-0 items-center gap-2 px-2 py-3">
            <AxolotlLogo class="h-full w-auto shrink-0 pointer-events-none" />
            <span
                v-if="isBetaBuild"
                class="inline-flex shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold leading-none text-blue-700"
            >
                {{ formatMessage(messages.betaBuild) }}
            </span>
        </div>
        <div
            v-if="!landscape"
            class="faye-history flex shrink-0 items-center gap-1"
            data-tauri-drag-region-exclude
        >
            <button
                type="button"
                :aria-label="formatMessage(commonMessages.backButton)"
                :title="formatMessage(commonMessages.backButton)"
                class="cursor-pointer p-0 m-0 text-[var(--color-text-primary)] border-none bg-surface-4 rounded-full flex items-center justify-center w-6 h-6 hover:brightness-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-all"
                @click="router.back()"
            >
                <LeftArrowIcon aria-hidden="true" />
            </button>
            <button
                type="button"
                :aria-label="formatMessage(messages.forward)"
                :title="formatMessage(messages.forward)"
                class="cursor-pointer p-0 m-0 text-[var(--color-text-primary)] border-none bg-surface-4 rounded-full flex items-center justify-center w-6 h-6 hover:brightness-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-all"
                @click="router.forward()"
            >
                <RightArrowIcon aria-hidden="true" />
            </button>
        </div>
        <slot name="center">
            <Breadcrumbs v-if="!landscape" class="flex-1 pt-[2px] pr-3" />
        </slot>
        <button
            v-if="landscape && !compactHome"
            type="button"
            class="faye-search"
            :aria-label="ft('find')"
            @click="openPanel('find')"
        >
            <SearchIcon /><span>{{ ft('searchHint') }}</span
            ><kbd>Ctrl K</kbd>
        </button>
        <section data-tauri-drag-region class="ml-auto flex min-w-0 items-center">
            <McpConnectionStatus />
            <button
                v-if="(landscape && compactHome) || (!landscape && $slots.center)"
                type="button"
                class="faye-find-icon"
                :aria-label="ft('find')"
                :title="ft('searchHint') + '  Ctrl K'"
                @click="openPanel('find')"
            >
                <SearchIcon />
            </button>
            <div v-if="fayeAccount" class="faye-user-menu">
                <button
                    type="button"
                    class="faye-account-button"
                    :aria-label="fayeAccount?.fayeUser || ft('login')"
                    :title="fayeAccount?.fayeUser || ft('login')"
                    :aria-expanded="accountOpen"
                    @click="toggleAccount"
                >
                    <img v-if="fayeAccount?.fayeAvatar" :src="fayeAccount.fayeAvatar" alt="" />
                    <UserRoundIcon v-else />
                    <span>{{ fayeAccount?.fayeUser || ft('login') }}</span>
                </button>
                <button
                    type="button"
                    class="faye-settings-button"
                    :aria-label="ft('settings')"
                    :title="ft('settings')"
                    @click="router.push('/settings')"
                >
                    <SettingsIcon />
                </button>
            </div>
            <slot />
        </section>
    </div>
</template>

<style scoped>
@media (max-width: 1200px) {
    .faye-system-inner :deep(.faye-wordmark) {
        display: none;
    }
}
</style>
