<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import { ExternalIcon, RefreshCwIcon, SpinnerIcon } from '@modrinth/assets'
import { Button, defineMessages, NewModal, useVIntl } from '@modrinth/ui'
import { openUrl } from '@tauri-apps/plugin-opener'
import { computed, onUnmounted, ref } from 'vue'

import { useFayeText } from '@/components/faye/messages'
import { begin_device_login, poll_device_login } from '@/helpers/auth'
import type { MinecraftCredential } from '@/helpers/auth-types'
import { errorText } from '@/helpers/error-text'

type DeviceLoginFlow = {
    device_code: string
    user_code: string
    verification_uri: string
    expires_in: number
    interval: number
}

type DeviceLoginPoll =
    | { status: 'pending'; slow_down: boolean }
    | { status: 'complete'; credentials: MinecraftCredential }

const emit = defineEmits<{
    complete: [credentials: MinecraftCredential]
}>()

const { formatMessage } = useVIntl()
const modal = ref<InstanceType<typeof NewModal> | null>(null)
const t = useFayeText()
const busy = ref(false)
const delayed = ref(false)
let requestId = 0
let slowTimer: ReturnType<typeof setTimeout> | undefined
let beginTimeout: ReturnType<typeof setTimeout> | undefined
const deviceFlow = ref<DeviceLoginFlow | null>(null)
const deviceError = ref<string | null>(null)
let devicePollTimer: ReturnType<typeof setTimeout> | undefined
let deviceExpiresAt = 0

const messages = defineMessages({
    title: { id: 'minecraft-login.title', defaultMessage: 'Sign in to Minecraft' },
    deviceStarting: {
        id: 'minecraft-login.device-starting',
        defaultMessage: 'Requesting a device code...',
    },
    deviceDescription: {
        id: 'minecraft-login.device-description',
        defaultMessage: 'Open the page below on any device, then enter this code.',
    },
    deviceExpired: {
        id: 'minecraft-login.device-expired',
        defaultMessage: 'This device code expired. Start again to receive a new code.',
    },
    openVerification: {
        id: 'minecraft-login.open-verification',
        defaultMessage: 'Open verification page',
    },
})

const verificationUrl = computed(() => deviceFlow.value?.verification_uri ?? '')

function clearDevicePolling() {
    if (devicePollTimer !== undefined) {
        clearTimeout(devicePollTimer)
        devicePollTimer = undefined
    }
}

function clearRequestTimers() {
    clearTimeout(slowTimer)
    clearTimeout(beginTimeout)
    delayed.value = false
}

function resetDeviceLogin() {
    requestId++
    clearRequestTimers()
    busy.value = false
    clearDevicePolling()
    deviceFlow.value = null
    deviceError.value = null
    deviceExpiresAt = 0
}

function hide() {
    resetDeviceLogin()
    modal.value?.hide()
}

function showDeviceLogin() {
    modal.value?.show()
    void startDeviceLogin()
}

async function finishLogin(credentials: MinecraftCredential) {
    emit('complete', credentials)
    hide()
}

async function pollDeviceLogin(delay: number, id: number) {
    if (id !== requestId) return
    const deviceCode = deviceFlow.value?.device_code
    if (!deviceCode || Date.now() >= deviceExpiresAt) {
        deviceError.value = formatMessage(messages.deviceExpired)
        return
    }

    try {
        const result = (await poll_device_login(deviceCode)) as DeviceLoginPoll
        if (id !== requestId || deviceFlow.value?.device_code !== deviceCode) return
        if (result.status === 'complete') {
            await finishLogin(result.credentials)
            return
        }
        const nextDelay = result.slow_down ? delay + 5000 : delay
        devicePollTimer = setTimeout(() => void pollDeviceLogin(nextDelay, id), nextDelay)
    } catch (error) {
        if (id === requestId) deviceError.value = errorText(error)
    }
}

async function openDeviceVerification() {
    if (!verificationUrl.value) return
    await openUrl(verificationUrl.value)
}

async function startDeviceLogin() {
    if (busy.value) return
    resetDeviceLogin()
    const id = requestId
    busy.value = true
    slowTimer = setTimeout(() => {
        if (id === requestId) delayed.value = true
    }, 6500)
    beginTimeout = setTimeout(() => {
        if (id !== requestId) return
        resetDeviceLogin()
        deviceError.value = t('deviceCanceled')
    }, 25000)
    try {
        const flow = (await begin_device_login()) as DeviceLoginFlow
        if (id !== requestId) return
        deviceFlow.value = flow
        deviceExpiresAt = Date.now() + flow.expires_in * 1000
        const delay = Math.max(flow.interval || 5, 1) * 1000
        devicePollTimer = setTimeout(() => void pollDeviceLogin(delay, id), delay)
    } catch (error) {
        if (id === requestId) deviceError.value = errorText(error)
    } finally {
        if (id === requestId) {
            busy.value = false
            clearRequestTimers()
        }
    }
}

onUnmounted(resetDeviceLogin)

defineExpose({ showDeviceLogin, hide })
</script>

<template>
    <NewModal ref="modal" :header="formatMessage(messages.title)" :on-hide="resetDeviceLogin">
        <div class="faye-device-login flex flex-col gap-4" aria-live="polite">
            <template v-if="deviceError">
                <p role="alert" class="m-0 text-sm text-red">{{ deviceError }}</p>
                <Button @click="startDeviceLogin"><RefreshCwIcon />{{ t('deviceRetry') }}</Button>
            </template>
            <template v-else-if="deviceFlow">
                <p class="m-0">{{ formatMessage(messages.deviceDescription) }}</p>
                <button
                    class="faye-pill w-full"
                    type="button"
                    :title="formatMessage(messages.openVerification)"
                    @click="openDeviceVerification"
                >
                    <ExternalIcon /><span class="truncate select-text">{{ verificationUrl }}</span>
                </button>
                <code
                    class="select-text rounded-xl bg-surface-3 px-4 py-3 text-center text-xl font-bold tracking-[0.18em] text-[var(--color-text-primary)]"
                >
                    {{ deviceFlow.user_code }}
                </code>
                <p class="m-0 flex items-center gap-2 text-sm">
                    <SpinnerIcon class="animate-spin" />{{ t('deviceWait') }}
                </p>
                <p class="m-0 text-sm text-[var(--color-text-tertiary)]">{{ t('deviceWarn') }}</p>
            </template>
            <template v-else-if="busy">
                <p class="m-0 flex items-center gap-2">
                    <SpinnerIcon class="animate-spin" />{{ formatMessage(messages.deviceStarting) }}
                </p>
                <p class="m-0 text-sm text-[var(--color-text-tertiary)]">
                    {{ t(delayed ? 'deviceSlow' : 'deviceAdvice') }}
                </p>
            </template>
        </div>
    </NewModal>
</template>

<style scoped>
.faye-device-login {
    width: min(26rem, calc(100vw - 7rem));
    max-width: 100%;
    overflow-wrap: anywhere;
}
</style>
