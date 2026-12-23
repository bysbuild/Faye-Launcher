<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import {
    BoxIcon,
    CheckIcon,
    CoffeeIcon,
    RefreshCwIcon,
    SettingsIcon,
    UserRoundIcon,
} from '@modrinth/assets'
import { formatLoaderLabel } from '@modrinth/ui'
import { computed, onUnmounted, ref, watch } from 'vue'

import { get_optimal_jre_key } from '@/helpers/instance'
import { get_jre, get_memory_status } from '@/helpers/jre.js'
import { get as getSettings } from '@/helpers/settings'
import type { GameInstance } from '@/helpers/types'

import { useFayeText } from './messages'

const props = defineProps<{ game: GameInstance; user: string }>()
const emit = defineEmits<{ account: []; go: [href: string] }>()
const t = useFayeText()
const busy = ref(false)
const java = ref('')
const javaPath = ref('')
const available = ref(0)
const allocated = ref(0)
const total = ref(0)
const known = ref(false)
const mib = 1024 * 1024
const limited = computed(() => known.value && allocated.value > available.value)
function size(bytes: number) {
    return (bytes / 1024 ** 3).toFixed(1) + ' GiB'
}
let revision = 0
async function refresh() {
    const id = ++revision
    const game = props.game
    busy.value = true
    known.value = false
    java.value = ''
    javaPath.value = ''
    const results = await Promise.allSettled([
        game.java_path ? get_jre(game.java_path) : get_optimal_jre_key(game.id),
        (async () => {
            const memory = game.memory ?? (await getSettings()).memory
            return get_memory_status(game.id, memory.maximum, memory.automatic)
        })(),
    ])
    if (revision !== id) return
    const [runtime, memory] = results
    javaPath.value =
        game.java_path || (runtime.status === 'fulfilled' ? (runtime.value?.path ?? '') : '')
    if (runtime.status === 'fulfilled' && runtime.value?.parsed_version) {
        java.value = 'Java ' + runtime.value.parsed_version
    } else if (runtime.status === 'fulfilled' && !game.java_path) java.value = t('javaAuto')
    if (
        memory.status === 'fulfilled' &&
        memory.value?.total_bytes > 0 &&
        memory.value.available_bytes >= 0 &&
        memory.value.allocated_mb > 0
    ) {
        available.value = memory.value.available_bytes
        total.value = memory.value.total_bytes
        allocated.value = memory.value.allocated_mb * mib
        known.value = true
    }
    busy.value = false
}
watch(() => [props.game.id, props.game.java_path, props.game.memory], refresh, { immediate: true })
onUnmounted(() => {
    revision++
})
</script>
<template>
    <div class="faye-stack">
        <button
            class="faye-row"
            type="button"
            @click="emit('go', '/instance/' + encodeURIComponent(game.id))"
        >
            <BoxIcon /><span
                ><strong>{{ game.name }}</strong
                ><small>{{ game.game_version }} · {{ formatLoaderLabel(game.loader) }}</small></span
            >
            <b :class="{ warning: game.install_stage !== 'installed' }">{{
                t(game.install_stage === 'installed' ? 'installed' : 'incomplete')
            }}</b>
        </button>
        <button type="button" class="faye-row" @click="emit('account')">
            <UserRoundIcon /><span
                ><strong>{{ t('accountTitle') }}</strong></span
            >
            <b :class="{ warning: !user }">{{ user || t('missingAccount') }}</b>
        </button>
        <button class="faye-row" type="button" @click="emit('go', '/settings#java-performance')">
            <CoffeeIcon /><span
                ><strong>{{ java || t(busy ? 'checking' : 'notRead') }}</strong>
                <small v-if="javaPath" :title="javaPath">{{ javaPath }}</small></span
            >
            <b v-if="game.java_path">{{ t('override') }}</b>
        </button>
        <div class="faye-memory">
            <div>
                <strong>{{ t('memory') }}</strong
                ><b>{{ known ? size(allocated) : t(busy ? 'checking' : 'notRead') }}</b>
            </div>
            <template v-if="known">
                <progress :value="allocated" :max="total" :class="{ warning: limited }" />
                <div>
                    <small
                        >{{ t('memoryAvailable') }} {{ size(available) }} / {{ size(total) }}</small
                    >
                    <small v-if="limited" class="warning">{{ t('memoryLimit') }}</small
                    ><CheckIcon v-else />
                </div>
            </template>
        </div>
        <div class="faye-buttons">
            <button type="button" :disabled="busy" @click="refresh">
                <RefreshCwIcon :class="{ 'animate-spin': busy }" />{{ t('refresh') }}
            </button>
            <button type="button" class="blue" @click="emit('go', '/settings#java-performance')">
                <SettingsIcon />{{ t('java') }}
            </button>
        </div>
    </div>
</template>
