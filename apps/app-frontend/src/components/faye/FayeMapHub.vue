<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import {
    BoxImportIcon,
    ChevronRightIcon,
    ExternalIcon,
    FolderOpenIcon,
    KeyIcon,
} from '@modrinth/assets'
import { BrowseToolbar, injectNotificationManager } from '@modrinth/ui'
import { open } from '@tauri-apps/plugin-dialog'
import { openUrl } from '@tauri-apps/plugin-opener'
import { computed, inject, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useTheming } from '@/store/state'

import { cfSettingsUrl, publicWorldSearch } from './curseforge'
import { discoveryDrafts } from './discovery'
import { wallpaper } from './experience'
import { useFayeText } from './messages'

const props = defineProps<{
    tabs: InstanceType<typeof BrowseToolbar>['$props']['tabs']
    instanceId?: string
}>()
const route = useRoute()
const query = ref(discoveryDrafts.read('public-worlds', route.query))
watch(query, (value) => discoveryDrafts.write('public-worlds', route.query, value), {
    flush: 'sync',
})
const t = useFayeText()
const theme = useTheming()
const router = useRouter()
const picking = ref(false)
const { handleError } = injectNotificationManager()
const requestImport = inject<(filePath: string) => Promise<void>>('fayeMapImport')
const saves = computed(() =>
    props.instanceId ? '/instance/' + encodeURIComponent(props.instanceId) + '/worlds' : '/worlds',
)

function search() {
    void openUrl(publicWorldSearch(query.value)).catch(handleError)
}
function submit(event: KeyboardEvent) {
    if (event.target instanceof HTMLInputElement && !event.isComposing && !event.repeat) search()
}
async function pick(folder: boolean) {
    if (picking.value || !requestImport) return
    picking.value = true
    try {
        const file = folder
            ? await open({ directory: true, multiple: false })
            : await open({ multiple: false, filters: [{ name: 'ZIP', extensions: ['zip'] }] })
        if (typeof file === 'string' && file) await requestImport(file)
    } catch (error) {
        handleError(error)
    } finally {
        picking.value = false
    }
}
</script>
<template>
    <BrowseToolbar
        v-model:query="query"
        :tabs="tabs"
        :placeholder="t('mapSearch')"
        @keydown.enter="submit"
        @clear="query = ''"
    >
        <template #search-bar-actions>
            <button class="faye-pill primary" type="button" @click="search">
                {{ t('mapWeb') }} <ExternalIcon />
            </button>
        </template>
    </BrowseToolbar>
    <div class="faye-map-hub">
        <section class="world-cover">
            <img
                v-if="wallpaper && !theme.customBackgroundPath && !theme.transparentBackground"
                :src="wallpaper"
                alt=""
            />
            <div>
                <h2>{{ t('mapHello') }}</h2>
                <p>{{ t('mapLead') }}</p>
            </div>
            <button class="faye-pill" type="button" @click="router.push(saves)">
                {{ t('mapSaves') }} <ChevronRightIcon />
            </button>
        </section>
        <div class="map-actions">
            <button
                class="faye-tile"
                type="button"
                :disabled="picking || !requestImport"
                @click="pick(false)"
            >
                <span class="faye-glyph"><BoxImportIcon /></span>
                <span
                    ><strong>{{ t('mapZip') }}</strong
                    ><small>{{ t('mapFileHint') }}</small></span
                >
            </button>
            <button
                class="faye-tile"
                type="button"
                :disabled="picking || !requestImport"
                @click="pick(true)"
            >
                <span class="faye-glyph" data-tone="green"><FolderOpenIcon /></span>
                <span
                    ><strong>{{ t('mapFolder') }}</strong
                    ><small>{{ t('mapFolderHint') }}</small></span
                >
            </button>
            <button class="faye-tile" type="button" @click="router.push(cfSettingsUrl)">
                <span class="faye-glyph" data-tone="amber"><KeyIcon /></span>
                <span
                    ><strong>{{ t('cfGo') }}</strong
                    ><small>{{ t('mapWithKey') }}</small></span
                >
            </button>
        </div>
    </div>
</template>
<style scoped>
.faye-map-hub {
    display: grid;
    gap: 16px;
    margin-top: 16px;
    padding-bottom: 22px;
}
.world-cover {
    position: relative;
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 20px;
    isolation: isolate;
    overflow: hidden;
    min-height: clamp(142px, 25vh, 238px);
    background: linear-gradient(115deg, #1c4d80, #2097a4);
    padding: clamp(22px, 3vw, 42px);
    color: white;
    border-radius: var(--faye-corner);
    box-shadow: var(--faye-shadow);
}
.world-cover img,
.world-cover:after {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    z-index: -2;
}
.world-cover:after {
    content: '';
    z-index: -1;
    background: linear-gradient(
        70deg,
        rgba(6, 21, 40, 0.86) 0%,
        rgba(12, 34, 58, 0.52) 50%,
        rgba(12, 34, 58, 0.04) 100%
    );
}
.world-cover h2 {
    font-size: clamp(24px, 2.45vw, 34px);
    line-height: 1.24;
    font-weight: 660;
    margin: 0;
    color: inherit;
}
.world-cover p {
    font-size: 15px;
    line-height: 1.65;
    margin: 8px 0 0;
    max-width: 34em;
    color: #f0f6fc;
}
.world-cover .faye-pill {
    flex: none;
    color: white;
    background: rgb(13 32 51 / 55%);
    border: 1px solid rgb(255 255 255 / 34%);
    backdrop-filter: blur(18px);
}
.world-cover .faye-pill:hover {
    background: rgb(13 32 51 / 80%);
}
.map-actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
}
.map-actions .faye-tile {
    padding: clamp(16px, 1.85vw, 25px);
    gap: 13px;
    overflow-wrap: anywhere;
}
@media (max-height: 660px) {
    .world-cover {
        padding: 20px 26px;
        min-height: 130px;
    }
    .faye-map-hub {
        gap: 12px;
        margin-top: 12px;
    }
}
@media (max-width: 1000px) {
    .map-actions {
        gap: 10px;
    }
    .map-actions .faye-glyph {
        height: 38px;
        width: 38px;
    }
    .map-actions .faye-tile {
        gap: 10px;
    }
    .map-actions strong {
        font-size: 16px;
    }
    .map-actions small {
        font-size: 13px;
    }
}
@media (max-width: 760px) {
    .map-actions {
        grid-template-columns: 1fr;
    }
    .world-cover {
        align-items: start;
        flex-direction: column;
    }
}
</style>
