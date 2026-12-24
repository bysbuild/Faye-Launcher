<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import {
    CheckIcon,
    ChevronRightIcon,
    DownloadIcon,
    FileArchiveIcon,
    SearchIcon,
    SpinnerIcon,
    XIcon,
} from '@modrinth/assets'
import { useFormatBytes } from '@modrinth/ui'
import { computed, ref, watch } from 'vue'

import { useFayeText } from './messages'
import {
    type FileRelease,
    fileRows,
    type FileTarget,
    matchingFiles,
    visibleTitle,
} from './projectFiles'

const props = defineProps<{
    releases: FileRelease[]
    kind: string
    target?: FileTarget | null
    installed?: string | null
    pending?: string | null
    queued?: string | null
    busy?: boolean
    resolving?: boolean
    loading?: boolean
    more?: boolean
    hasDetails?: boolean
}>()
defineEmits<{ install: [id: string]; details: [id: string]; history: [] }>()
const t = useFayeText()
const formatBytes = useFormatBytes()
const query = ref('')
const scope = ref<'match' | 'all' | null>(null)
const count = ref(10)
const rows = computed(() => fileRows(props.releases, props.kind, props.target))
const fits = computed(() => rows.value.filter((row) => row.matches).length)
const filtered = computed(
    () => Boolean(props.target) && (scope.value === 'match' || (!scope.value && fits.value > 0)),
)
const results = computed(() => matchingFiles(rows.value, query.value, filtered.value))
const visible = computed(() => results.value.slice(0, count.value))
watch(
    () => props.target?.id,
    () => {
        scope.value = null
    },
)
watch([query, filtered, () => props.target?.id], () => {
    count.value = 10
})
function clear() {
    query.value = ''
    scope.value = null
}
function gameLabel(games: string[]) {
    if (!games.length) return t('fileUnspecified')
    const pinned = props.target?.game_version
    const first = pinned && games.includes(pinned) ? pinned : games.at(-1)
    return games.length > 1 ? `${first} +${games.length - 1}` : first
}
function label(type: string) {
    return t(type === 'alpha' ? 'fileAlpha' : type === 'beta' ? 'fileBeta' : 'fileRelease')
}
</script>
<template>
    <section class="faye-files" :aria-label="t('filesTab')" :aria-busy="loading || resolving">
        <div class="files-toolbar">
            <div v-if="target" class="files-scope" role="group" :aria-label="t('filesTab')">
                <button type="button" :aria-pressed="filtered" @click="scope = 'match'">
                    {{ t('fileFit') }} <span>{{ fits }}</span>
                </button>
                <button type="button" :aria-pressed="!filtered" @click="scope = 'all'">
                    {{ t('fileAll') }} <span>{{ rows.length }}</span>
                </button>
            </div>
            <h2 v-else>
                {{ t('fileAll') }} <span>{{ rows.length }}</span>
            </h2>
            <label class="files-search">
                <SearchIcon />
                <input
                    v-model="query"
                    :aria-label="t('fileSearch')"
                    :placeholder="t('fileSearch')"
                    autocomplete="off"
                    spellcheck="false"
                    @keydown.esc.stop="query = ''"
                />
                <button v-if="query" type="button" :aria-label="t('fileClear')" @click="query = ''">
                    <XIcon />
                </button>
            </label>
        </div>
        <p v-if="loading && !rows.length" class="files-empty" role="status">
            <SpinnerIcon class="animate-spin" />{{ t('fileLoading') }}
        </p>
        <template v-else>
            <div v-if="resolving" role="status" class="files-note">
                <SpinnerIcon class="animate-spin" />{{ t('fileResolve') }}
            </div>
            <div
                v-else-if="target && rows.length && !fits && results.length"
                role="status"
                class="files-note"
            >
                {{ t('fileOther') }}
            </div>
            <div v-if="!results.length" class="files-empty">
                <span>{{ t(rows.length ? 'fileEmpty' : 'fileNone') }}</span>
                <button v-if="rows.length" type="button" class="faye-pill" @click="clear">
                    {{ t('fileClear') }}
                </button>
            </div>
            <ul v-else class="files-list">
                <li v-for="row in visible" :key="row.id" :data-release-id="row.id">
                    <span class="file-type"><FileArchiveIcon /></span>
                    <div class="file-main">
                        <div class="file-title">
                            <strong :title="visibleTitle(row)">{{ visibleTitle(row) }}</strong>
                            <span class="file-channel" :data-channel="row.type">{{
                                label(row.type)
                            }}</span>
                        </div>
                        <span class="file-name" :title="row.file?.filename">{{
                            row.filename || t('fileUnavailable')
                        }}</span>
                    </div>
                    <div
                        class="file-platform"
                        :title="
                            [row.games.join(', '), row.loaders.join(', ')]
                                .filter(Boolean)
                                .join(' · ')
                        "
                    >
                        <b>MC {{ gameLabel(row.games) }}</b>
                        <small v-if="target && !row.matches" class="file-caution">{{
                            t('fileDifferent')
                        }}</small>
                        <small v-else-if="row.loaders.length">{{ row.loaders.join(' / ') }}</small>
                    </div>
                    <div class="file-meta">
                        <b>{{ row.file?.size ? formatBytes(row.file.size) : '—' }}</b>
                        <small v-if="row.date">{{ row.date }}</small>
                    </div>
                    <div class="file-actions">
                        <button
                            type="button"
                            class="file-action"
                            :class="{ 'is-done': installed === row.id }"
                            :disabled="
                                resolving ||
                                busy ||
                                !!queued ||
                                installed === row.id ||
                                !row.available
                            "
                            :title="row.available ? row.filename : t('fileUnavailable')"
                            :aria-label="
                                (queued === row.id
                                    ? t('fileInQueue')
                                    : installed === row.id
                                      ? t('fileInstalled')
                                      : row.available
                                        ? t('fileInstall')
                                        : t('fileBlocked')) +
                                ' ' +
                                (row.filename || visibleTitle(row))
                            "
                            @click="$emit('install', row.id)"
                        >
                            <CheckIcon v-if="installed === row.id" />
                            <SpinnerIcon
                                v-else-if="pending === row.id || queued === row.id"
                                class="animate-spin"
                            />
                            <DownloadIcon v-else-if="row.available" />
                            {{
                                installed === row.id
                                    ? t('fileInstalled')
                                    : !row.available
                                      ? t('fileBlocked')
                                      : queued === row.id
                                        ? t('fileInQueue')
                                        : pending === row.id
                                          ? t('fileRunning')
                                          : t('fileInstall')
                            }}
                        </button>
                        <button
                            v-if="hasDetails"
                            type="button"
                            class="file-detail"
                            :title="t('fileDetails')"
                            :aria-label="t('fileDetails') + ' ' + (row.filename || row.number)"
                            @click="$emit('details', row.id)"
                        >
                            <ChevronRightIcon />
                        </button>
                    </div>
                </li>
            </ul>
            <footer v-if="results.length > count || more || loading">
                <button
                    v-if="results.length > count"
                    class="faye-pill"
                    type="button"
                    @click="count += 20"
                >
                    {{ t('fileMore') }} · {{ count }} / {{ results.length }}
                </button>
                <button
                    v-else-if="more || loading"
                    type="button"
                    class="faye-pill"
                    :disabled="loading"
                    @click="$emit('history')"
                >
                    {{ t(loading ? 'fileLoading' : 'fileHistory') }}
                </button>
            </footer>
        </template>
    </section>
</template>

<style scoped>
.faye-files {
    min-width: 0;
    background: var(--faye-card);
    color: var(--faye-ink);
    border: 1px solid var(--faye-stroke);
    border-radius: var(--faye-corner);
    box-shadow: var(--faye-shadow);
    padding: 0 clamp(17px, 2vw, 28px);
    container-type: inline-size;
}
.faye-files button,
.files-search input {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    box-sizing: border-box;
    padding: 0;
}
.faye-files button {
    cursor: pointer;
    font-weight: 570;
    white-space: nowrap;
    transition:
        background-color 0.18s,
        transform 0.15s,
        opacity 0.15s;
}
.faye-files button:disabled {
    cursor: default;
    opacity: 0.68;
}
.faye-files button:focus-visible {
    outline: 2px solid var(--faye-action);
    outline-offset: 2px;
}
.faye-files button:active:enabled {
    transform: scale(0.97);
}
.faye-files svg {
    width: 18px;
    height: 18px;
    flex: none;
}
.files-toolbar,
.files-scope,
.files-search,
.faye-files button,
.files-empty,
.files-note,
.file-title,
.file-actions,
.faye-files footer {
    display: flex;
    align-items: center;
    gap: 8px;
}
.files-toolbar {
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
    padding: 17px 0;
}
.files-toolbar h2 {
    font-size: 18px;
    margin: 0;
}
.files-toolbar h2 span {
    font-weight: 500;
    margin-left: 4px;
    color: var(--faye-dim);
    font-size: 14px;
}
.files-scope,
.files-search {
    background: var(--faye-fill);
    padding: 4px;
    border-radius: 999px;
    color: var(--faye-dim);
    font-size: 14px;
    gap: 2px;
}
.files-scope button {
    padding: 0 16px;
    min-height: 36px;
    border-radius: 999px;
}
.files-scope span {
    font-size: 12px;
    opacity: 0.88;
    font-variant-numeric: tabular-nums;
}
.files-scope button[aria-pressed='true'] {
    background: var(--faye-raised);
    color: var(--faye-ink);
    box-shadow: 0 2px 7px #0a183214;
}
.files-scope button:hover {
    color: var(--faye-ink);
}
.files-search {
    width: clamp(245px, 35%, 390px);
    padding: 0 6px 0 15px;
    box-sizing: border-box;
    min-height: 42px;
    gap: 8px;
}
.files-search:focus-within {
    box-shadow: 0 0 0 2px var(--faye-action);
}
.files-search input {
    flex: 1;
    min-width: 0;
    outline: none;
    color: var(--faye-ink);
    font-weight: 480;
}
.files-search input::placeholder {
    color: var(--faye-quiet);
}
.files-search button,
.file-detail {
    width: 34px;
    height: 34px;
    justify-content: center;
    border-radius: 50%;
}
.files-search button:hover,
.file-detail:hover {
    background: var(--faye-fill);
}
.files-note {
    font-size: 14px;
    color: var(--faye-dim);
    padding: 1px 0 14px;
}
.files-empty,
.faye-files footer {
    justify-content: center;
    color: var(--faye-dim);
    margin: 0;
}
.files-empty {
    min-height: 125px;
    gap: 18px;
    flex-direction: column;
    font-size: 15px;
}
.faye-files footer {
    padding: 14px 0 21px;
}
.faye-files .faye-pill {
    font-size: 14px;
    padding: 0 18px;
    background: var(--faye-fill);
    border-radius: 999px;
    min-height: 39px;
}
.faye-files .faye-pill:enabled:hover {
    background: var(--faye-raised);
}
.files-list {
    margin: 0;
    padding: 0;
    list-style: none;
}
.files-list li {
    display: grid;
    grid-template-columns: auto minmax(145px, 1fr) minmax(106px, 17%) minmax(88px, 12%) auto;
    gap: clamp(12px, 1.5vw, 22px);
    align-items: center;
    min-width: 0;
    padding: 17px 0;
    border-top: 1px solid color-mix(in srgb, var(--faye-quiet) 17%, transparent);
}
.files-list li:last-child {
    padding-bottom: 22px;
}
.file-type {
    width: 44px;
    height: 44px;
    border-radius: 15px;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--faye-action) 12%, transparent);
    color: color-mix(in srgb, var(--faye-action) 73%, var(--faye-ink));
}
.file-type svg {
    width: 22px;
    height: 22px;
}
.file-main,
.file-meta,
.file-platform {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
}
.file-main strong,
.file-name,
.file-platform > *,
.file-meta > * {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
.file-title strong {
    font-size: 16px;
    font-weight: 640;
}
.file-channel {
    flex: none;
    display: inline-flex;
    font-size: 11px;
    font-weight: 580;
    line-height: 1.48;
    padding: 2px 8px;
    border-radius: 20px;
    color: var(--faye-dim);
    background: var(--faye-fill);
}
.file-channel[data-channel='release'] {
    color: color-mix(in srgb, #0baa80 62%, var(--faye-ink));
    background: #10b67719;
}
.file-channel[data-channel='beta'],
.file-channel[data-channel='alpha'] {
    color: color-mix(in srgb, #ed910f 64%, var(--faye-ink));
    background: #f39c131c;
}
.file-name,
.file-meta small,
.file-platform small {
    font-size: 13px;
    color: var(--faye-dim);
    text-align: start;
    line-height: 1.4;
}
.file-platform small {
    text-transform: capitalize;
}
.file-platform small.file-caution {
    color: color-mix(in srgb, #ef981c 60%, var(--faye-ink));
}
.file-platform b,
.file-meta b {
    font-size: 14px;
    font-weight: 570;
    font-variant-numeric: tabular-nums;
}
.file-actions {
    justify-content: end;
}
.file-actions .file-action {
    min-width: 118px;
    min-height: 40px;
    justify-content: center;
    padding: 0 16px;
    font-size: 14px;
    color: var(--faye-on);
    background: var(--faye-action);
    border-radius: 999px;
    box-shadow:
        0 4px 13px color-mix(in srgb, var(--faye-action) 17%, transparent),
        inset 0 1px 0 rgb(255 255 255/19%);
}
.file-actions .file-action:enabled:hover {
    background: color-mix(in srgb, var(--faye-action) 89%, white);
    transform: translateY(-1px);
}
.file-actions .file-action:disabled {
    background: var(--faye-fill);
    color: var(--faye-ink);
    box-shadow: none;
}
.file-actions .file-action.is-done {
    opacity: 1;
}
.file-actions .file-detail {
    color: var(--faye-dim);
}
@container (max-width:850px) {
    .files-list li {
        grid-template-columns: minmax(140px, 1fr) minmax(100px, 16%) 85px auto;
        gap: 12px;
        padding: 14px 0;
    }
    .file-type {
        display: none;
    }
    .file-actions {
        gap: 4px;
    }
    .file-actions .file-action {
        min-width: 104px;
        padding: 0 12px;
    }
    .files-toolbar {
        padding: 13px 0;
    }
    .file-title strong {
        font-size: 15px;
    }
    .files-scope button {
        padding: 0 12px;
    }
}
@container (max-width:620px) {
    .files-list li {
        grid-template-columns: 1fr 1fr auto;
        gap: 9px;
    }
    .file-main {
        grid-column: 1/3;
    }
    .file-actions {
        grid-column: 3;
        grid-row: 1/3;
    }
    .file-meta small {
        display: none;
    }
    .files-search {
        width: 100%;
    }
}
</style>
