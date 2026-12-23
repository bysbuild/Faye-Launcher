<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import { FilterIcon, InfoIcon, LeftArrowIcon } from '@modrinth/assets'
import { useRouter } from 'vue-router'

import { contextOpen, showContext } from './experience'
import { useFayeText } from './messages'

defineProps<{ project?: boolean; filters?: boolean }>()
const t = useFayeText()
const router = useRouter()
</script>
<template>
    <header class="faye-heading faye-discover-heading" :class="{ 'project-tools': project }">
        <button v-if="project" class="faye-pill" type="button" @click="router.back()">
            <LeftArrowIcon />{{ t('back') }}
        </button>
        <h1 v-else>{{ t('discover') }}</h1>
        <button
            v-if="filters || project"
            type="button"
            class="faye-pill"
            :aria-expanded="contextOpen"
            aria-controls="faye-context-panel"
            @click="showContext"
        >
            <InfoIcon v-if="project" /><FilterIcon v-else />
            {{ t(project ? 'versionsInfo' : 'filters') }}
        </button>
    </header>
</template>
