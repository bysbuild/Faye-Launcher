<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import { ChevronRightIcon, ExternalIcon, FolderOpenIcon, StarIcon } from '@modrinth/assets'
import { injectNotificationManager } from '@modrinth/ui'
import { getVersion } from '@tauri-apps/api/app'
import { openUrl } from '@tauri-apps/plugin-opener'
import { defineAsyncComponent, inject, onMounted, ref } from 'vue'

import mark from '@/assets/faye/mark.png'
import { openPath } from '@/helpers/utils.js'

import backend from '../../../../../packages/app-lib/COPYING.md?raw'
import uiLibrary from '../../../../../packages/ui/COPYING.md?raw'
import deepslate from '../../../../../third-party/licenses/Deepslate-MIT.txt?raw'
import hongshi from '../../../../../third-party/licenses/Hongshi-2.1-MIT.txt?raw'
import lobehub from '../../../../../third-party/licenses/LobeHub-Community-License.txt?raw'
import adv from '../../../../../third-party/licenses/MIT.txt?raw'
import copying from '../../../../app/COPYING.md?raw'
import gpl from '../../../../app/LICENSE?raw'
import cubiomes from '../../../../app/vendor/cubiomes/LICENSE?raw'
import frontend from '../../../COPYING.md?raw'
import { environment, prepareFaye } from './experience'
import { useFayeText } from './messages'

const t = useFayeText()
const { handleError } = injectNotificationManager()
const replay = inject<() => void>('replayOobe')
const version = ref('1.11.6')
const showCredits = ref(false)
const OriginalCredits = defineAsyncComponent(
    () => import('@/components/ui/settings/AboutSettings.vue'),
)
const base = 'https://github.com/Axolotl-Launcher/Axolotl/'
const notices = [
    ['GNU General Public License v3.0', gpl],
    ['Axolotl Launcher · COPYING.md', copying],
    ['App frontend · COPYING.md', frontend],
    ['App backend · COPYING.md', backend],
    ['Modrinth UI · COPYING.md', uiLibrary],
    ['cubiomes · Cubitect · MIT', cubiomes],
    ['Deepslate · Misode · MIT', deepslate],
    ['TheDestruc7i0n · MIT', adv],
    ['Hongshi 2.1 · MIT', hongshi],
    ['LobeHub Community License', lobehub],
] as const
onMounted(() => {
    prepareFaye(false)
    void getVersion()
        .then((v) => (version.value = v))
        .catch(handleError)
})
</script>
<template>
    <div class="faye-about">
        <section id="settings-target-about-product" tabindex="-1">
            <header>
                <img :src="mark" alt="" />
                <div>
                    <h2>Faye Launcher</h2>
                    <small>{{ t('versionLabel') }} · {{ version }} · Windows x64</small>
                </div>
            </header>
            <p>{{ t('legal') }}</p>
            <p>{{ t('unofficial') }}</p>
            <p>{{ t('updatePolicy') }}</p>
            <nav>
                <button
                    v-if="environment"
                    type="button"
                    @click="openPath(environment.dataDir).catch(handleError)"
                >
                    <FolderOpenIcon />{{ t('openDir') }}
                </button>
                <button id="settings-target-about-replay-oobe" type="button" @click="replay?.()">
                    <StarIcon />{{ t('setup') }}
                </button>
            </nav>
        </section>
        <section>
            <h3>{{ t('license') }}</h3>
            <p>Faye Launcher © 2026 Faye Launcher contributors</p>
            <p>
                Axolotl Launcher © 2026 Garbage Human Studio · Mystic Stars<br />Modrinth App ©
                Rinth, Inc. and Modrinth contributors
            </p>
            <p>{{ t('source') }}</p>
            <p>
                WikiEntries.txt · Plain Craft Launcher © 成都瓜皮龙科技有限公司<br />
                MC Encyclopedia · MC 百科
            </p>
            <button
                type="button"
                @click="
                    openUrl(
                        'https://github.com/Meloong-Git/PCL/blob/fd7b722346523d9574678a8a4a02928d31cd1e0c/LICENCE',
                    ).catch(handleError)
                "
            >
                Plain Craft Launcher · {{ t('license') }} <ExternalIcon />
            </button>
            <details v-for="[title, content] in notices" :key="title">
                <summary>{{ title }}</summary>
                <pre>{{ content }}</pre>
            </details>
            <nav>
                <button type="button" @click="openUrl(base + 'tree/v1.11.6').catch(handleError)">
                    {{ t('original') }} <ExternalIcon />
                </button>
                <button
                    type="button"
                    @click="
                        openUrl('https://www.minecraft.net/en-us/collectibles').catch(handleError)
                    "
                >
                    {{ t('wallSite') }} <ExternalIcon />
                </button>
            </nav>
        </section>
        <section>
            <button type="button" :aria-expanded="showCredits" @click="showCredits = !showCredits">
                {{ t('upstreamLinks') }}<ChevronRightIcon />
            </button>
            <Suspense v-if="showCredits"><OriginalCredits /></Suspense>
        </section>
    </div>
</template>
<style scoped>
.faye-about {
    display: flex;
    flex-direction: column;
    gap: 18px;
    color: var(--color-text-default);
    line-height: 1.6;
    font-size: 14px;
}
.faye-about section {
    padding: 22px;
    background: var(--surface-3);
    border-radius: 24px;
}
header,
nav,
button {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
}
header {
    margin-bottom: 17px;
}
header img {
    width: 64px;
    height: 64px;
}
h2,
h3,
p {
    margin: 0;
}
h2,
h3 {
    font-size: 23px;
    font-weight: 680;
    color: var(--color-text-primary);
    letter-spacing: -0.03em;
}
h3 {
    font-size: 18px;
}
p {
    margin: 9px 0;
}
pre {
    max-height: 42vh;
    padding: 16px;
    font-size: 13px;
    white-space: pre-wrap;
    overflow: auto;
    user-select: text;
    overflow-wrap: anywhere;
}
details {
    padding: 9px 0;
}
summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--color-text-primary);
}
nav {
    margin-top: 15px;
}
button {
    background: var(--surface-4);
    border-radius: 999px;
    padding: 9px 16px;
    font-weight: 600;
    gap: 7px;
}
button:hover {
    background: var(--surface-5);
}
button svg {
    height: 16px;
    width: 16px;
}
</style>
