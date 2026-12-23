<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import { onUnmounted, watch } from 'vue'

import {
    prepareFaye,
    reducedMotion,
    resolvedScene,
    sceneAccent,
    sceneColors,
    showPhoto,
    wallpaper,
} from './experience'

const props = defineProps<{ scenic: boolean; inner: boolean }>()

// Set variables at the document level so teleported popovers, dialogs and
// menus share the wallpaper colour. Keep the user's manual theme untouched.
function clearTint() {
    const root = document.documentElement
    root.classList.remove('faye-tint', 'faye-still')
    root.style.removeProperty('--faye-scene')
}
watch(
    [resolvedScene, sceneAccent, reducedMotion, () => props.scenic],
    ([id, match, still, scenic]) => {
        const root = document.documentElement
        root.style.setProperty('--faye-scene', sceneColors[id])
        root.classList.toggle('faye-tint', match && scenic)
        root.classList.toggle('faye-still', still)
    },
    { immediate: true },
)
onUnmounted(clearTint)
watch(
    () => props.scenic,
    (enabled) => prepareFaye(enabled),
    { immediate: true },
)
</script>

<template>
    <div
        class="faye-backdrop"
        :class="{ scenic, inner, plain: showPhoto, still: reducedMotion }"
        aria-hidden="true"
    >
        <Transition name="scenery">
            <img
                v-if="scenic && wallpaper"
                :key="wallpaper"
                :src="wallpaper"
                alt=""
                draggable="false"
            />
        </Transition>
    </div>
</template>

<style scoped>
.faye-backdrop {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    isolation: isolate;
}
.faye-backdrop.scenic {
    background:
        radial-gradient(ellipse 90% 140% at 101% -8%, #ffcb8e 5%, #f7a897 28%, transparent 64%),
        radial-gradient(ellipse 95% 82% at 12% 110%, #167e9b 2%, #6fcddf 51%, transparent 95%),
        linear-gradient(150deg, #5895ed, #99c5fb 48%, #3975bc);
}
.faye-backdrop img {
    object-fit: cover;
    position: absolute;
    width: 100%;
    height: 100%;
    inset: 0;
    user-select: none;
}
.faye-backdrop::after {
    position: absolute;
    content: '';
    inset: 0;
    background:
        linear-gradient(
            180deg,
            rgb(15 22 37 / 21%),
            transparent 18%,
            transparent 67%,
            rgb(10 24 49 / 25%)
        ),
        radial-gradient(ellipse at 7% 25%, rgb(12 32 55 / 34%), transparent 46%);
    transition: opacity 350ms ease;
}
.faye-backdrop.plain::after {
    opacity: 0;
}
.scenery-enter-active,
.scenery-leave-active {
    transition: opacity 480ms ease;
}
.scenery-enter-from,
.scenery-leave-to {
    opacity: 0;
}
.still *,
.still::after {
    transition: none;
}
@media (prefers-reduced-motion: reduce) {
    .faye-backdrop *,
    .faye-backdrop::after {
        transition: none;
    }
}
</style>
