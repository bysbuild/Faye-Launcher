<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import { CheckIcon, ChevronRightIcon, FolderOpenIcon, RefreshCwIcon } from '@modrinth/assets'
import { open } from '@tauri-apps/plugin-dialog'
import { computed, ref, watch } from 'vue'

import { errorText } from '@/helpers/error-text'
import { invoke } from '@/helpers/invoke'
import { addMinecraftRoot, readMinecraftRoots } from '@/helpers/minecraft-roots'

import { environment } from './experience'
import { useFayeText } from './messages'
import { finishFolder } from './model'

const t = useFayeText()
const emit = defineEmits<{ create: []; library: []; busy: [state: boolean] }>()
const choice = ref(environment.value?.nearbyRoot ?? '')
const failed = ref('')
const ready = ref(false)
const busy = ref(false)
const initial = readMinecraftRoots()
const normalized = (path: string) => finishFolder(path).replaceAll('\\', '/').toLowerCase()
const known = computed(() =>
    initial.some((item) => normalized(choice.value) === normalized(item.path)),
)
watch(environment, (value) => {
    if (!choice.value && value?.nearbyRoot) choice.value = value.nearbyRoot
})

async function pick() {
    try {
        const path = await open({ directory: true, multiple: false, title: t('linkChoice') })
        if (typeof path !== 'string') return
        choice.value = finishFolder(path)
        failed.value = ''
        ready.value = false
    } catch (error) {
        failed.value = errorText(error)
    }
}

async function link() {
    if (busy.value || !choice.value) return
    busy.value = true
    emit('busy', true)
    failed.value = ''
    const path = normalized(choice.value)
    const related = (s: string) => normalized(s).includes(path)
    try {
        if (!(await invoke<boolean>('faye_game_folder', { path: choice.value }))) {
            failed.value = t('emptyRoot')
            return
        }
        const { report, kept } = await addMinecraftRoot(
            choice.value,
            (result) =>
                !result.errors.some(related) &&
                (initial.length > 0 ||
                    (!result.errors.length && result.imported + result.updated > 0)),
        )
        if (!kept)
            failed.value =
                report.errors.filter(related).join('\n') ||
                report.errors.join('\n') ||
                t('emptyRoot')
        else if (!initial.length && !report.updated && !report.imported)
            failed.value = t('emptyRoot')
        else ready.value = true
    } catch (error) {
        failed.value = errorText(error)
    } finally {
        busy.value = false
        emit('busy', false)
    }
}
</script>
<template>
    <div class="faye-stack">
        <p class="faye-note">{{ t('linkDescription') }}</p>
        <button type="button" class="faye-row" :disabled="busy" @click="pick">
            <FolderOpenIcon />
            <span
                ><strong>{{
                    t(
                        known
                            ? 'knownRoot'
                            : choice && choice === environment?.nearbyRoot
                              ? 'sameFolder'
                              : 'linkChoice',
                    )
                }}</strong>
                <small v-if="choice" class="folder-path">{{ choice }}</small>
                <small v-else>PCL · HMCL · Minecraft Launcher</small>
            </span>
            <ChevronRightIcon />
        </button>
        <p v-if="failed" role="alert" class="faye-note warning">
            {{ t('linkFailed') }}<br />{{ failed }}
        </p>
        <p v-else-if="ready" role="status" class="faye-note">{{ t('linkDone') }}</p>
        <div class="faye-buttons">
            <button v-if="choice" type="button" :disabled="busy" @click="pick">
                {{ t('addOther') }}
            </button>
            <button v-if="ready" type="button" class="blue" @click="emit('library')">
                <CheckIcon />{{ t('inLibrary') }}
            </button>
            <button v-else-if="choice" type="button" class="blue" :disabled="busy" @click="link">
                <RefreshCwIcon v-if="busy" class="animate-spin" />{{
                    t(busy ? 'linkBusy' : known ? 'refresh' : 'linkAction')
                }}
            </button>
            <button v-else type="button" class="blue" @click="pick">{{ t('pickFolder') }}</button>
        </div>
        <button type="button" class="faye-inline" :disabled="busy" @click="emit('create')">
            {{ t('linkCopy') }} {{ t('copyAction') }}<ChevronRightIcon />
        </button>
    </div>
</template>
