<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import {
    ArrowLeftRightIcon,
    BoxImportIcon,
    ChevronRightIcon,
    CompassIcon,
    CubeIcon,
    DownloadIcon,
    EyeIcon,
    FolderOpenIcon,
    GridIcon,
    HomeIcon,
    ImageIcon,
    LibraryIcon,
    PlayIcon,
    PlusIcon,
    RefreshCwIcon,
    ShieldCheckIcon,
    ShirtIcon,
    SpinnerIcon,
    StopCircleIcon,
    UsersIcon,
} from '@modrinth/assets'
import { formatLoaderLabel, useVIntl } from '@modrinth/ui'
import {
    computed,
    defineAsyncComponent,
    inject,
    nextTick,
    onMounted,
    onUnmounted,
    type Ref,
    ref,
} from 'vue'
import { useRouter } from 'vue-router'

import { HOME_LAUNCH_KEY, useHomeLaunchState } from '@/components/home/home-launch'
import InstanceIcon from '@/components/ui/InstanceIcon.vue'
import { getLastBrowseContentProjectType } from '@/helpers/browse-display-mode'
import type { GameInstance } from '@/helpers/types'
import { useTheming } from '@/store/state'

import {
    accountOpen,
    brokenScene,
    closeSurfaces,
    compactHome,
    environment,
    loadingScene,
    openPanel,
    panel,
    resolvedScene,
    sceneAccent,
    sceneColors,
    showClock,
    showPhoto,
    wallpaper,
} from './experience'
import { type Label, useFayeText } from './messages'
import { currentGame, timePlayed } from './model'
import { useCreation } from './use-creation'

const FayePanel = defineAsyncComponent(() => import('./FayePanel.vue'))
const props = defineProps<{ instances: readonly GameInstance[] }>()
const t = useFayeText()
const { locale } = useVIntl()
const router = useRouter()
const theme = useTheming()
const context = inject(HOME_LAUNCH_KEY, null)
const accounts = inject<Ref<{ fayeUser?: string } | null>>('accountsCard')
const create = useCreation()
const setup = inject<() => void>('replayOobe')
const target = computed(() => currentGame(props.instances, context?.selectedInstanceId.value))
const { phase, play, stop, install, retry } = useHomeLaunchState(target, 'FayeHome')
const user = computed(() => accounts?.value?.fayeUser ?? '')
const busy = computed(
    () => phase.value === 'busy' || phase.value === 'installing' || context?.selecting.value,
)
const custom = computed(() => Boolean(theme.customBackgroundPath || theme.transparentBackground))
const accent = computed(() =>
    sceneAccent.value && !custom.value ? sceneColors[resolvedScene.value] : 'var(--color-brand)',
)
const now = ref(new Date())
let clockTimer: ReturnType<typeof setTimeout> | undefined
function updateTime() {
    if (clockTimer !== undefined) clearTimeout(clockTimer)
    now.value = new Date()
    if (!document.hidden) clockTimer = setTimeout(updateTime, 60020 - (now.value.getTime() % 60000))
}
const clock = computed(() =>
    new Intl.DateTimeFormat(locale.value, {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(now.value),
)
const date = computed(() =>
    new Intl.DateTimeFormat(locale.value, {
        month: 'long',
        day: 'numeric',
        weekday: 'long',
    }).format(now.value),
)
const subtitle = computed(() => {
    const game = target.value
    if (!game) return environment.value?.nearbyRoot ? t('sameFolder') : t('newBody')
    const minutes = timePlayed(game)
    const description = [
        game.game_version,
        game.loader === 'vanilla' ? t('defaultGame') : formatLoaderLabel(game.loader),
    ]
    if (minutes >= 60)
        description.push((minutes / 60).toFixed(1).replace(/\.0$/, '') + ' ' + t('timeHours'))
    else if (minutes > 0) description.push(minutes + ' ' + t('timeMin'))
    else if (game.linked_dot_minecraft) description.push(t('linked'))
    return description.join('  ·  ')
})
const nav = computed(() =>
    (
        [
            { title: 'home', icon: HomeIcon, href: '/' },
            { title: 'library', icon: LibraryIcon, href: '/library' },
            {
                title: 'discover',
                icon: CompassIcon,
                href: '/browse/' + getLastBrowseContentProjectType(),
            },
            { title: 'skins', icon: ShirtIcon, href: '/skins' },
            { title: 'multi', icon: UsersIcon, href: '/multiplayer' },
        ] as const
    ).filter((item) => !theme.isNavItemHidden(item.title === 'multi' ? 'multiplayer' : item.title)),
)
const playText = computed<Label>(() => {
    if (!target.value) return 'install'
    switch (phase.value) {
        case 'busy':
            return 'busy'
        case 'installing':
            return 'downloading'
        case 'running':
            return 'stop'
        case 'error':
            return 'retry'
        case 'not-installed':
            return 'continueDownload'
        default:
            return 'play'
    }
})

function guide() {
    closeSurfaces()
    void nextTick(() => setup?.())
}
function account() {
    closeSurfaces()
    accountOpen.value = true
}
function launch() {
    if (!target.value) return create()
    if (busy.value) return
    switch (phase.value) {
        case 'running':
            return openPanel('stop')
        case 'not-installed':
            return void install()
        case 'error':
            return void retry()
        case 'ready': {
            if (accounts?.value && !user.value) return account()
            void play()
        }
    }
}
function select(game: GameInstance) {
    context?.select(game)
    closeSurfaces()
}
function confirmStop(id: string) {
    if (target.value?.id === id && phase.value === 'running') void stop()
    closeSurfaces()
}
function manage() {
    if (target.value) void router.push('/instance/' + encodeURIComponent(target.value.id))
}
function keydown(event: KeyboardEvent) {
    if (event.isComposing || event.defaultPrevented || event.repeat) return
    if (event.key === 'Escape' && !panel.value && (accountOpen.value || showPhoto.value)) {
        closeSurfaces()
        return
    }
    if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.altKey) {
        if (document.querySelector('dialog[open], [aria-modal="true"]') && !panel.value) return
        event.preventDefault()
        if (!panel.value) openPanel('find')
    }
}
onMounted(() => {
    updateTime()
    document.addEventListener('visibilitychange', updateTime)
    window.addEventListener('keydown', keydown)
})
onUnmounted(() => {
    clearTimeout(clockTimer)
    document.removeEventListener('visibilitychange', updateTime)
    window.removeEventListener('keydown', keydown)
})
</script>

<template>
    <section
        class="faye-homepage"
        :class="{ compact: compactHome }"
        :style="{ '--faye-accent': accent }"
    >
        <div class="launch-column">
            <div v-if="showClock" class="faye-clock">
                <time>{{ clock }}</time>
                <span>{{ date }}</span>
            </div>
            <article class="launch-glass" :class="{ 'with-game': target }">
                <div v-if="!compactHome" class="launch-head">
                    <div class="edition"><CubeIcon />{{ t('intro') }}</div>
                    <button
                        v-if="target"
                        type="button"
                        :title="t('create')"
                        :aria-label="t('create')"
                        class="launch-small"
                        @click="create()"
                    >
                        <PlusIcon />
                    </button>
                </div>
                <button
                    v-if="target"
                    type="button"
                    :title="t('manage')"
                    class="launch-game"
                    @click="manage"
                >
                    <InstanceIcon
                        class="size-12"
                        :icon-path="target.icon_path"
                        :instance-id="target.id"
                        :loader="target.loader"
                    />
                    <span class="launch-name">
                        <strong :title="target.name">{{ target.name }}</strong>
                        <span>{{ subtitle }}</span>
                    </span>
                    <ChevronRightIcon />
                </button>
                <div v-else-if="compactHome" class="launch-start">
                    <div class="faye-box"><CubeIcon /></div>
                    <div class="launch-name">
                        <h1>Minecraft</h1>
                        <span>{{ environment?.nearbyRoot ? t('sameFolder') : t('edition') }}</span>
                    </div>
                </div>
                <div v-else class="launch-name">
                    <h1>{{ t('newTitle') }}</h1>
                    <span>{{ subtitle }}</span>
                </div>
                <button
                    type="button"
                    :disabled="!!busy"
                    class="launch-primary"
                    :class="{ stopping: phase === 'running' }"
                    @click="launch"
                >
                    <SpinnerIcon v-if="busy" class="animate-spin" />
                    <StopCircleIcon v-else-if="phase === 'running'" />
                    <DownloadIcon v-else-if="!target || phase === 'not-installed'" />
                    <RefreshCwIcon v-else-if="phase === 'error'" />
                    <PlayIcon v-else class="play-symbol" />
                    <span>{{ t(playText) }}</span>
                </button>
                <div class="launch-links">
                    <button type="button" @click="openPanel(target ? 'library' : 'link')">
                        <ArrowLeftRightIcon v-if="target" /><FolderOpenIcon v-else />
                        <span>{{ t(target ? 'choose' : 'link') }}</span>
                    </button>
                    <i />
                    <button type="button" @click="target ? openPanel('check') : create('import')">
                        <ShieldCheckIcon v-if="target" /><BoxImportIcon v-else />
                        <span>{{ t(target ? 'check' : 'archiveImport') }}</span>
                    </button>
                </div>
            </article>
        </div>
        <nav class="faye-dock" :aria-label="t('nav')">
            <RouterLink
                v-for="item in nav"
                :key="item.title"
                :to="item.href"
                :aria-current="item.href === '/' ? 'page' : undefined"
            >
                <component :is="item.icon" />
                <span>{{ t(item.title) }}</span>
            </RouterLink>
            <button type="button" @click="openPanel('tools')">
                <GridIcon /><span>{{ t('lab') }}</span>
            </button>
        </nav>
        <div class="scenery-tools">
            <button
                v-if="!compactHome && !custom && wallpaper"
                type="button"
                :aria-label="t('preview')"
                :title="t('preview')"
                @click="showPhoto = true"
            >
                <EyeIcon />
            </button>
            <button
                type="button"
                :aria-label="t('looks')"
                :title="t('looks')"
                @click="openPanel('looks')"
            >
                <SpinnerIcon v-if="loadingScene && !custom" class="animate-spin" />
                <RefreshCwIcon v-else-if="brokenScene && !wallpaper && !custom" />
                <ImageIcon v-else />
                <span v-if="!compactHome || (!custom && brokenScene && !wallpaper)">{{
                    t(
                        custom
                            ? 'custom'
                            : loadingScene
                              ? 'wallLoading'
                              : brokenScene && !wallpaper
                                ? 'wallFailed'
                                : resolvedScene,
                    )
                }}</span>
            </button>
        </div>
        <button
            v-if="showPhoto"
            type="button"
            class="faye-restore"
            :aria-label="t('back')"
            :title="t('back') + ' (Esc)'"
            @click="showPhoto = false"
        />
        <FayePanel
            v-if="panel"
            :key="panel"
            :kind="panel"
            :target="target"
            :instances="instances"
            :accent="accent"
            :custom="custom"
            :user="user"
            @create="create"
            @setup="guide"
            @select="select"
            @account="account"
            @stop="confirmStop"
        />
    </section>
</template>

<style src="./home.css" scoped></style>
