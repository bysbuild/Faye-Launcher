<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import {
    BoxImportIcon,
    ChevronRightIcon,
    FolderOpenIcon,
    ImageIcon,
    PlayIcon,
    PlusIcon,
    RefreshCwIcon,
    SpinnerIcon,
} from '@modrinth/assets'
import { formatLoaderLabel } from '@modrinth/ui'
import { computed, inject, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import { useHomeLaunchState } from '@/components/home/home-launch'
import type { GameInstance } from '@/helpers/types'
import { useTheming } from '@/store/state'

import { accountOpen, openPanel, wallpaper } from './experience'
import { type Label, useFayeText } from './messages'
import { currentGame, timePlayed } from './model'
import { useCreation } from './use-creation'

const props = defineProps<{ instances: readonly GameInstance[] }>()
const t = useFayeText()
const theme = useTheming()
const router = useRouter()
const accounts = inject<Ref<{ fayeUser?: string } | null>>('accountsCard')
const create = useCreation()
const target = computed(() => currentGame(props.instances, theme.minimalHomeInstanceId))
const { phase, play, install, retry } = useHomeLaunchState(target, 'FayeLibrary')
const busy = computed(() => !!target.value && ['busy', 'installing'].includes(phase.value))
const playText = computed<Label>(() => {
    if (!target.value) return 'install'
    switch (phase.value) {
        case 'installing':
            return 'downloading'
        case 'busy':
            return 'busy'
        case 'running':
            return 'running'
        case 'error':
            return 'retry'
        case 'not-installed':
            return 'continueDownload'
        default:
            return 'play'
    }
})
const details = computed(() => {
    const game = target.value
    if (!game) return t('installHelp')
    const minutes = timePlayed(game)
    const parts = [
        game.game_version,
        game.loader === 'vanilla' ? t('defaultGame') : formatLoaderLabel(game.loader),
    ]
    if (minutes)
        parts.push(
            minutes >= 60
                ? (minutes / 60).toFixed(1).replace(/\.0$/, '') + ' ' + t('timeHours')
                : minutes + ' ' + t('timeMin'),
        )
    return parts.join('  ·  ')
})
function manage() {
    if (target.value) void router.push('/instance/' + encodeURIComponent(target.value.id))
}
function launch() {
    if (!target.value) return create()
    if (busy.value) return
    switch (phase.value) {
        case 'running':
            return manage()
        case 'error':
            return void retry()
        case 'not-installed':
            return void install()
        case 'ready':
            if (!accounts?.value?.fayeUser) {
                accountOpen.value = true
                return
            }
            void play()
    }
}
</script>
<template>
    <section class="library-scene" :class="{ 'new-game': !target }">
        <img
            v-if="wallpaper && !theme.customBackgroundPath && !theme.transparentBackground"
            :src="wallpaper"
            alt=""
            draggable="false"
        />
        <div class="library-copy">
            <span v-if="!target || target.last_played" class="library-edition">{{
                t(target ? 'continueGame' : 'intro')
            }}</span>
            <h2 :title="target?.name">{{ target?.name || t('firstGame') }}</h2>
            <p>{{ details }}</p>
            <div class="faye-group">
                <button type="button" class="faye-pill primary" :disabled="busy" @click="launch">
                    <PlusIcon v-if="!target" />
                    <SpinnerIcon v-else-if="busy" class="animate-spin" />
                    <RefreshCwIcon v-else-if="phase === 'error'" />
                    <PlayIcon v-else />
                    {{ t(playText) }}
                </button>
                <button v-if="target" type="button" class="faye-pill scene-detail" @click="manage">
                    {{ t('manage') }}<ChevronRightIcon />
                </button>
            </div>
        </div>
        <button
            type="button"
            class="scene-choice"
            :aria-label="t('looks')"
            :title="t('looks')"
            @click="openPanel('looks')"
        >
            <ImageIcon />
        </button>
    </section>
    <div v-if="!target" class="library-options">
        <button type="button" class="faye-tile" @click="create('import')">
            <span class="faye-glyph" data-tone="blue"><BoxImportIcon /></span>
            <span
                ><strong>{{ t('archiveImport') }}</strong
                ><small>{{ t('packFormats') }}</small></span
            >
            <ChevronRightIcon />
        </button>
        <button type="button" class="faye-tile" @click="openPanel('link')">
            <span class="faye-glyph" data-tone="green"><FolderOpenIcon /></span>
            <span
                ><strong>{{ t('link') }}</strong
                ><small>{{ t('linkExisting') }}</small></span
            >
            <ChevronRightIcon />
        </button>
    </div>
</template>
