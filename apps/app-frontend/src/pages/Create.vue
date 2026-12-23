<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import { BoxImportIcon, FolderOpenIcon, LeftArrowIcon, PlusIcon } from '@modrinth/assets'
import { defineMessages, useVIntl } from '@modrinth/ui'
import { inject } from 'vue'
import { useRouter } from 'vue-router'

import { openPanel } from '@/components/faye/experience'
import { useFayeText } from '@/components/faye/messages'

const { formatMessage } = useVIntl()
const router = useRouter()
const ft = useFayeText()

const showModal = inject<
    (options?: {
        skipSetupType?: boolean
        initialMode?: 'custom' | 'import'
        onBack?: () => void
    }) => void
>('showCreationModalWithOptions')

const messages = defineMessages({
    title: {
        id: 'create.title',
        defaultMessage: 'Create Instance',
    },
    subtitle: {
        id: 'create.subtitle',
        defaultMessage: 'Start a new adventure or bring your existing worlds',
    },
    newTitle: {
        id: 'create.new.title',
        defaultMessage: 'Start Fresh',
    },
    newDescription: {
        id: 'create.new.description',
        defaultMessage: 'Create a new Minecraft instance from scratch.',
    },
    importTitle: {
        id: 'create.import.title',
        defaultMessage: 'Import Existing',
    },
    importDescription: {
        id: 'create.import.description',
        defaultMessage: 'Import instances from other launchers or install a modpack.',
    },
    back: {
        id: 'create.back',
        defaultMessage: 'Back to Library',
    },
    pclHmclHint: {
        id: 'create.pcl-hmcl-hint',
        defaultMessage: 'Using PCL / HMCL?',
    },
    addMinecraftFolder: {
        id: 'create.add-minecraft-folder',
        defaultMessage: 'Add .minecraft folder',
    },
})

const navigateBack = () => router.push('/library')

function handleStartFresh() {
    showModal?.({
        skipSetupType: true,
        initialMode: 'custom',
        onBack: () => router.push('/create'),
    })
}

function handleImportExisting() {
    showModal?.({
        skipSetupType: true,
        initialMode: 'import',
        onBack: () => router.push('/create'),
    })
}
</script>

<template>
    <main class="faye-page faye-create">
        <header class="faye-heading">
            <h1>{{ formatMessage(messages.title) }}</h1>
            <button type="button" class="faye-pill" @click="navigateBack">
                <LeftArrowIcon />{{ formatMessage(messages.back) }}
            </button>
        </header>
        <div class="faye-create-grid">
            <button type="button" class="faye-tile" @click="handleStartFresh">
                <span class="faye-glyph"><PlusIcon /></span>
                <span
                    ><strong>{{ ft('install') }}</strong
                    ><small>{{ ft('installHelp') }}</small></span
                >
            </button>
            <button type="button" class="faye-tile" @click="handleImportExisting">
                <span class="faye-glyph" data-tone="violet"><BoxImportIcon /></span>
                <span
                    ><strong>{{ formatMessage(messages.importTitle) }}</strong
                    ><small>{{ formatMessage(messages.importDescription) }}</small></span
                >
            </button>
            <button type="button" class="faye-tile" @click="openPanel('link')">
                <span class="faye-glyph" data-tone="green"><FolderOpenIcon /></span>
                <span
                    ><strong>{{ ft('link') }}</strong
                    ><small>{{ ft('linkExisting') }}</small></span
                >
            </button>
        </div>
    </main>
</template>
