<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import { ChevronRightIcon, LayersIcon, PackageIcon } from '@modrinth/assets'
import { computed } from 'vue'

import { useFayeText } from './messages'
import type { FileTarget } from './projectFiles'

const props = defineProps<{
    source: 'Modrinth' | 'CurseForge'
    title: string
    icon?: string | null
    author?: string
    target?: FileTarget | null
    fixed?: boolean
    pack?: boolean
    resolving?: boolean
    blocked?: boolean
}>()
defineEmits<{ choose: [] }>()
const t = useFayeText()
const current = computed(() =>
    props.target
        ? [props.target.game_version, props.target.loader].filter(Boolean).join(' · ')
        : '',
)
</script>
<template>
    <header class="faye-file-header">
        <img
            v-if="icon"
            :key="icon"
            :src="icon"
            alt=""
            referrerpolicy="no-referrer"
            decoding="async"
        />
        <span v-else class="file-mark"><PackageIcon /></span>
        <div class="file-byline">
            <h1 :title="title">{{ title }}</h1>
            <div class="file-credit">
                <span>{{ source }}</span
                ><span v-if="author" :title="author">{{ author }}</span>
            </div>
        </div>
        <div v-if="pack || resolving" class="file-target quiet" role="status">
            <LayersIcon />
            {{ pack ? t('fileNew') : t('fileLoadingTarget') }}
        </div>
        <button
            v-else
            type="button"
            class="file-target"
            :class="{ quiet: fixed }"
            :disabled="fixed || blocked"
            :title="fixed ? t('fileFixedTarget') : t('choose')"
            @click="$emit('choose')"
        >
            <LayersIcon />
            <span v-if="target" class="file-game">
                <small>{{ t('fileTarget') }} · {{ current }}</small>
                <b :title="target.name">{{ target.name }}</b>
            </span>
            <span v-else>{{ t('filePick') }}</span>
            <ChevronRightIcon v-if="!fixed" />
        </button>
    </header>
</template>

<style scoped>
.faye-file-header,
.file-target,
.file-credit {
    display: flex;
    align-items: center;
    min-width: 0;
}
.faye-file-header {
    gap: 16px;
    color: var(--faye-ink);
    padding: 4px 5px;
}
.faye-file-header > img,
.file-mark {
    flex: none;
    height: 66px;
    width: 66px;
    display: grid;
    place-items: center;
    object-fit: cover;
    background: var(--faye-card);
    border-radius: 20px;
    box-shadow: var(--faye-shadow);
}
.file-mark svg {
    width: 30px;
    height: 30px;
}
.file-byline {
    min-width: 0;
    flex: 1;
}
.file-byline h1,
.file-credit span,
.file-game > * {
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
}
.file-byline h1 {
    margin: 0 0 5px;
    font-size: clamp(23px, 2.28vw, 32px);
    letter-spacing: -0.025em;
    line-height: 1.24;
    font-weight: 690;
    color: inherit;
}
.file-credit {
    gap: 10px;
    color: var(--faye-dim);
    font-size: 13px;
    font-weight: 530;
}
.file-credit span:first-child {
    flex: none;
}
.file-credit span + span::before {
    content: '·';
    padding-right: 10px;
}
.file-target {
    padding: 10px 15px;
    gap: 11px;
    font: inherit;
    font-weight: 590;
    font-size: 14px;
    text-align: left;
    color: var(--faye-ink);
    max-width: min(44%, 365px);
    border: 1px solid var(--faye-stroke);
    background: var(--faye-card);
    box-shadow: var(--faye-shadow);
    border-radius: 22px;
    cursor: pointer;
    transition:
        background 0.15s,
        transform 0.15s;
}
.file-target.quiet,
.file-target:disabled {
    cursor: default;
    opacity: 1;
}
.file-target:not(.quiet):enabled:hover {
    background: var(--faye-raised);
    transform: translateY(-1px);
}
.file-target:focus-visible {
    outline: 2px solid var(--faye-action);
    outline-offset: 3px;
}
.file-target svg {
    width: 18px;
    height: 18px;
    flex: none;
}
.file-target svg:first-child {
    color: var(--faye-action);
    width: 21px;
    height: 21px;
}
.file-game {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}
.file-game small {
    font-size: 12px;
    color: var(--faye-dim);
    font-weight: 500;
    text-transform: capitalize;
}
.file-game b {
    font-size: 15px;
    font-weight: 630;
}
@media (max-width: 1050px), (max-height: 680px) {
    .faye-file-header {
        padding: 1px 3px;
        gap: 12px;
    }
    .faye-file-header > img,
    .file-mark {
        width: 52px;
        height: 52px;
        border-radius: 15px;
    }
    .file-target {
        padding: 7px 12px;
        gap: 9px;
        border-radius: 18px;
    }
}
</style>
