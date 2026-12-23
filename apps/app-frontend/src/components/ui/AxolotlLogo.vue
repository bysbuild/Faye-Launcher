<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<template>
    <div
        aria-label="Faye Launcher"
        class="flex h-full items-center gap-2 font-extrabold text-[var(--color-text-primary)]"
    >
        <img aria-hidden="true" class="aspect-square h-full object-contain" :src="axolotlVisual" />
        <span v-if="!iconOnly" class="faye-wordmark text-base tracking-tight">Faye Launcher</span>
    </div>
</template>

<script setup lang="ts">
import axolotlVisual from '@/assets/faye/mark.png'

defineProps<{
    iconOnly?: boolean
}>()
</script>
