<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import { ChevronRightIcon, FolderOpenIcon } from '@modrinth/assets'
import { injectNotificationManager } from '@modrinth/ui'
import { getVersion } from '@tauri-apps/api/app'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import mark from '@/assets/faye/mark.png'
import { openPath } from '@/helpers/utils.js'

import { environment, prepareFaye } from './experience'
import { useFayeText } from './messages'

const t = useFayeText()
const { handleError } = injectNotificationManager()
const router = useRouter()
const version = ref('1.11.6')
onMounted(() => {
    prepareFaye(false)
    void getVersion()
        .then((value) => (version.value = value))
        .catch(handleError)
})
</script>
<template>
    <div class="flex flex-col gap-4 text-[var(--color-text-default)]">
        <section class="rounded-3xl bg-surface-3 p-6">
            <div class="flex items-center gap-4">
                <img :src="mark" width="56" height="56" alt="" />
                <div>
                    <h2 class="m-0 text-xl font-bold text-[var(--color-text-primary)]">
                        Faye Launcher
                    </h2>
                    <span class="text-sm"
                        >{{ t('versionLabel') }} · {{ version }} · Windows x64</span
                    >
                </div>
            </div>
            <p class="my-5 text-sm leading-relaxed">{{ t('updatePolicy') }}</p>
            <button
                v-if="environment"
                type="button"
                class="inline-flex items-center gap-2 rounded-full bg-surface-4 px-4 py-2 font-semibold hover:bg-surface-5"
                @click="openPath(environment.dataDir).catch(handleError)"
            >
                <FolderOpenIcon />{{ t('openDir') }}
            </button>
        </section>
        <section class="rounded-3xl bg-surface-3 p-6">
            <h3 class="m-0 mb-3 text-base font-semibold text-[var(--color-text-primary)]">
                2026.12.23 · Faye 1
            </h3>
            <ul class="mb-4 pl-5 text-sm leading-loose">
                <li>{{ t('lookHome') }} · {{ t('compact') }} · {{ t('looks') }}</li>
                <li>{{ t('find') }} (Ctrl K) · {{ t('check') }} · {{ t('link') }}</li>
                <li>{{ t('telemetry') }}</li>
            </ul>
            <button
                type="button"
                class="inline-flex items-center gap-2 rounded-full bg-surface-4 px-4 py-2 font-semibold hover:bg-surface-5"
                @click="router.push('/settings#about')"
            >
                {{ t('license') }}<ChevronRightIcon />
            </button>
        </section>
    </div>
</template>
