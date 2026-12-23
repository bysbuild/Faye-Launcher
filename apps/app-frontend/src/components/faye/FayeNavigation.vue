<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import {
    CompassIcon,
    GridIcon,
    HomeIcon,
    LibraryIcon,
    ShirtIcon,
    UsersIcon,
} from '@modrinth/assets'
import { injectNotificationManager } from '@modrinth/ui'
import {
    computed,
    defineAsyncComponent,
    inject,
    nextTick,
    onMounted,
    onUnmounted,
    type Ref,
    ref,
    watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useInstanceList } from '@/composables/instances/use-instance-list'
import type { ThemePackNavPage } from '@/helpers/theme-packs'
import type { GameInstance } from '@/helpers/types'
import { useTheming } from '@/store/state'

import { accountOpen, closeSurfaces, contextOpen, openPanel, panel } from './experience'
import { useFayeText } from './messages'
import { activeSection, currentGame } from './model'
import { useCreation } from './use-creation'

const props = defineProps<{ pages: ThemePackNavPage[]; discover: string }>()
const FayePanel = defineAsyncComponent(() => import('./FayePanel.vue'))
const t = useFayeText()
const route = useRoute()
const router = useRouter()
const theme = useTheming()
const { handleError } = injectNotificationManager()
const { data: instances } = useInstanceList(handleError)
const accounts = inject<Ref<{ fayeUser?: string } | null>>('accountsCard')
const setup = inject<() => void>('replayOobe')
const create = useCreation()
const target = computed(() => {
    const games = instances.value ?? []
    return (
        games.find(
            (game) =>
                route.path.startsWith('/instance/' + encodeURIComponent(game.id) + '/') ||
                route.path === '/instance/' + encodeURIComponent(game.id) ||
                route.query.i === game.id,
        ) ?? currentGame(games, theme.minimalHomeInstanceId)
    )
})
const custom = computed(() => !!(theme.customBackgroundPath || theme.transparentBackground))
const nav = computed(() => {
    const active = activeSection(route.path, !!route.query.i)
    const items = [
        { title: 'home', key: 'home', icon: HomeIcon, href: '/', active: active === 'home' },
        {
            title: 'library',
            key: 'library',
            icon: LibraryIcon,
            href: '/library',
            active: active === 'library',
        },
        {
            title: 'discover',
            key: 'discover',
            icon: CompassIcon,
            href: props.discover,
            active: active === 'discover',
        },
        {
            title: 'skins',
            key: 'skins',
            icon: ShirtIcon,
            href: '/skins',
            active: active === 'skins',
        },
        {
            title: 'multi',
            key: 'multiplayer',
            icon: UsersIcon,
            href: '/multiplayer',
            active: active === 'multiplayer',
        },
        { title: 'lab', key: 'lab', icon: GridIcon, href: '/lab', active: active === 'lab' },
    ] as const
    return items.filter((item) => item.key === 'home' || !theme.isNavItemHidden(item.key))
})

// Animate a single, measured capsule so translations, zoom, and hidden items
// do not leave the highlight behind or force an extra layout on every frame.
const bar = ref<HTMLElement>()
let resize: ResizeObserver | undefined
function measure() {
    const parent = bar.value
    if (!parent) return
    const choice = parent.querySelector<HTMLElement>('[aria-current=page]')
    parent.style.setProperty('--tab-opacity', choice ? '1' : '0')
    if (!choice) return
    parent.style.setProperty('--tab-left', choice.offsetLeft + 'px')
    parent.style.setProperty('--tab-width', choice.offsetWidth + 'px')
}
function observe() {
    resize?.disconnect()
    if (!bar.value || !resize) return
    resize.observe(bar.value)
    bar.value.querySelectorAll('a').forEach((link) => resize?.observe(link))
    measure()
}
watch(nav, observe, { flush: 'post' })
function keys(e: KeyboardEvent) {
    if (
        e.isComposing ||
        e.defaultPrevented ||
        e.repeat ||
        document.querySelector('dialog[open], [aria-modal="true"]')
    )
        return
    if (e.key === 'Escape' && contextOpen.value) contextOpen.value = false
    if (e.key === 'Escape' && accountOpen.value) {
        closeSurfaces()
        document.querySelector<HTMLButtonElement>('.faye-account-button')?.focus()
    }
    if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault()
        openPanel('find')
    }
}
onMounted(() => {
    if (typeof ResizeObserver !== 'undefined') resize = new ResizeObserver(measure)
    observe()
    window.addEventListener('keydown', keys)
})
onUnmounted(() => {
    resize?.disconnect()
    window.removeEventListener('keydown', keys)
})
function go(game: GameInstance) {
    closeSurfaces()
    void router.push('/instance/' + encodeURIComponent(game.id)).catch(handleError)
}
function guide() {
    closeSurfaces()
    void nextTick(() => setup?.())
}
function account() {
    closeSurfaces()
    accountOpen.value = true
}
</script>
<template>
    <nav
        ref="bar"
        class="faye-navigation"
        :class="{ 'wide-labels': nav.some((item) => t(item.title).length > 6) }"
        data-tauri-drag-region-exclude
        :aria-label="t('nav')"
    >
        <RouterLink
            v-for="item in nav"
            :key="item.key"
            v-slot="{ href, navigate }"
            :to="item.href"
            custom
        >
            <a
                :href="href"
                :aria-label="t(item.title)"
                :title="t(item.title)"
                :aria-current="item.active ? 'page' : undefined"
                @click="navigate"
            >
                <component :is="item.icon" />
                <span>{{ t(item.title) }}</span>
            </a>
        </RouterLink>
    </nav>
    <FayePanel
        v-if="panel"
        :key="panel"
        :kind="panel"
        :target="target"
        :instances="instances ?? []"
        :pages="pages"
        accent="var(--faye-action)"
        :custom="custom"
        :user="accounts?.fayeUser ?? ''"
        @create="create"
        @setup="guide"
        @select="go"
        @account="account"
    />
</template>
