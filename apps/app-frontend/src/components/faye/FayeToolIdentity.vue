<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { labTools } from '@/lab/registry'

import { useFayeText } from './messages'
import { toolTone } from './tool-layout'

const route = useRoute()
const t = useFayeText()
const item = computed(() => labTools.find((tool) => tool.route === route?.path))
</script>
<template>
    <component
        :is="'RouterLink'"
        v-if="item"
        to="/lab"
        class="faye-tool-identity faye-glyph"
        :data-tone="toolTone(item.id)"
        :title="t('lab')"
        :aria-label="t('lab')"
    >
        <component :is="item.icon" />
    </component>
</template>
