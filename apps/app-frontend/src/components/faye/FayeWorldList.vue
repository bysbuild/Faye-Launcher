<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import { ChevronRightIcon, LibraryIcon, WorldIcon } from '@modrinth/assets'
import { formatLoaderLabel, injectNotificationManager } from '@modrinth/ui'
import { computed } from 'vue'

import InstanceIcon from '@/components/ui/InstanceIcon.vue'
import { useInstanceList } from '@/composables/instances/use-instance-list'

import { useFayeText } from './messages'
import { orderGames } from './model'

const t = useFayeText()
const { handleError } = injectNotificationManager()
const { data, load } = useInstanceList(handleError)
if (!data.value) await load().catch(() => {})
const games = computed(() => orderGames(data.value ?? []))
</script>
<template>
    <main class="faye-page faye-world-list">
        <header class="faye-heading">
            <h1>{{ t('worldList') }}</h1>
            <RouterLink class="faye-pill" to="/library"
                ><LibraryIcon />{{ t('inLibrary') }}</RouterLink
            >
        </header>
        <p v-if="games.length">{{ t('linkedHint') }}</p>
        <div v-if="games.length" class="faye-world-grid">
            <RouterLink
                v-for="game in games"
                :key="game.id"
                class="faye-tile"
                :to="'/instance/' + encodeURIComponent(game.id) + '/worlds'"
            >
                <InstanceIcon
                    :icon-path="game.icon_path"
                    :loader="game.loader"
                    :instance-id="game.id"
                    size="54px"
                />
                <span
                    ><strong>{{ game.name }}</strong>
                    <small
                        >{{ game.game_version }} ·
                        {{
                            game.loader === 'vanilla'
                                ? t('defaultGame')
                                : formatLoaderLabel(game.loader)
                        }}</small
                    ></span
                >
                <ChevronRightIcon />
            </RouterLink>
        </div>
        <section v-else class="faye-blank">
            <span class="faye-glyph" data-tone="green"><WorldIcon /></span>
            <h2>{{ t('noGames') }}</h2>
            <p>{{ t('newBody') }}</p>
            <RouterLink class="faye-pill primary" to="/create">{{ t('create') }}</RouterLink>
        </section>
    </main>
</template>
