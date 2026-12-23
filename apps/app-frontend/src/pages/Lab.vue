<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import {
    DownloadIcon,
    GridIcon,
    ImagesIcon,
    SearchIcon,
    StarIcon,
    WorldIcon,
} from '@modrinth/assets'
import { Combobox, defineMessages, EmptyState, StyledInput, useVIntl } from '@modrinth/ui'
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { openPanel } from '@/components/faye/experience'
import { useFayeText } from '@/components/faye/messages'
import { toolTone } from '@/components/faye/tool-layout'
import {
    getLabCategoryFilter,
    getLabFavoriteFilter,
    getLabFavoriteToolIds,
    type LabCategoryFilter,
    type LabFavoriteFilter,
    setLabCategoryFilter,
    setLabFavoriteFilter,
    setLabFavoriteToolIds,
} from '@/helpers/lab-preferences'
import { labTools } from '@/lab/registry'
import { strongholdMessages } from '@/lab/stronghold/messages'
import { useTheming } from '@/store/state'

const { formatMessage } = useVIntl()
const ft = useFayeText()
const theme = useTheming()
const search = ref('')
const category = ref<LabCategoryFilter>(getLabCategoryFilter())
const favoriteFilter = ref<LabFavoriteFilter>(getLabFavoriteFilter())
const favoriteToolIds = ref<string[]>(getLabFavoriteToolIds())
// Temporarily hide the mod translation entry while retaining its route and implementation.
const availableTools = labTools.filter((tool) => tool.id !== 'mod-translation')
const messages = defineMessages({
    title: { id: 'app.lab.title', defaultMessage: 'Lab' },
    toolCount: { id: 'app.lab.tool-count', defaultMessage: '{count} tool' },
    toolCountPlural: { id: 'app.lab.tool-count-plural', defaultMessage: '{count} tools' },
    search: { id: 'app.lab.search', defaultMessage: 'Search tools' },
    allTools: { id: 'app.lab.category.all', defaultMessage: 'All tools' },
    creation: { id: 'app.lab.category.creation', defaultMessage: 'Creation' },
    maintenance: { id: 'app.lab.category.maintenance', defaultMessage: 'Maintenance' },
    world: { id: 'app.lab.category.world', defaultMessage: 'World' },
    enter: { id: 'app.lab.enter', defaultMessage: 'Enter' },
    favoriteFilterAll: { id: 'app.lab.favorite-filter.all', defaultMessage: 'All' },
    favoriteFilterFavorite: {
        id: 'app.lab.favorite-filter.favorite',
        defaultMessage: 'Favorited',
    },
    favoriteFilterUnfavorite: {
        id: 'app.lab.favorite-filter.unfavorite',
        defaultMessage: 'Not favorited',
    },
    favoriteAdd: { id: 'app.lab.favorite.add', defaultMessage: 'Add to favorites' },
    favoriteRemove: { id: 'app.lab.favorite.remove', defaultMessage: 'Remove from favorites' },
    noResults: { id: 'app.lab.no-results', defaultMessage: 'No tools match your search.' },
    noFavorites: {
        id: 'app.lab.no-favorites',
        defaultMessage: 'You have not favorited any tools yet.',
    },
    gradientTextTitle: {
        id: 'app.lab.gradient-text.title',
        defaultMessage: 'Gradient text generator',
    },
    gradientTextDescription: {
        id: 'app.lab.gradient-text.description',
        defaultMessage: 'Create Minecraft-ready gradient text without a browser.',
    },
    recipeGeneratorTitle: {
        id: 'app.lab.recipe-generator.title',
        defaultMessage: 'Recipe generator',
    },
    recipeGeneratorDescription: {
        id: 'app.lab.recipe-generator.description',
        defaultMessage: 'Create Minecraft Java data pack recipes from local item and tag data.',
    },
    seedMapTitle: { id: 'app.lab.seed-map.title', defaultMessage: 'Seed map' },
    seedMapDescription: {
        id: 'app.lab.seed-map.description',
        defaultMessage:
            'Explore a Minecraft seed locally with biomes, structures, and saved markers.',
    },
    schematicPreviewTitle: {
        id: 'app.lab.schematic-preview.title',
        defaultMessage: 'Schematic workshop',
    },
    schematicPreviewDescription: {
        id: 'app.lab.schematic-preview.description',
        defaultMessage: 'Quickly preview and edit your schematics.',
    },
    modTranslationTitle: {
        id: 'app.lab.mod-translation.title',
        defaultMessage: 'Mod translation',
    },
    modTranslationDescription: {
        id: 'app.lab.mod-translation.description',
        defaultMessage: 'Translate any Minecraft mod JAR into Simplified Chinese.',
    },
    skinEditorTitle: { id: 'app.lab.skin-editor.title', defaultMessage: 'Skin editor' },
    skinEditorDescription: {
        id: 'app.lab.skin-editor.description',
        defaultMessage: 'Create and edit Minecraft player skins locally.',
    },
    commandGeneratorTitle: {
        id: 'app.lab.command-generator.title',
        defaultMessage: 'Command generator',
    },
    commandGeneratorDescription: {
        id: 'app.lab.command-generator.description',
        defaultMessage: 'Generate Minecraft Java Edition commands with visual NBT editing.',
    },
    bannerDesignerTitle: {
        id: 'app.lab.banner-designer.title',
        defaultMessage: 'Banner designer',
    },
    bannerDesignerDescription: {
        id: 'app.lab.banner-designer.description',
        defaultMessage: 'Design Minecraft banners with every Java Edition pattern and dye.',
    },
})

const categoryOptions: LabCategoryFilter[] = ['all', 'creation', 'maintenance', 'world']
const favoriteFilterOptions: LabFavoriteFilter[] = ['all', 'favorite', 'unfavorite']

watch(category, (value) => setLabCategoryFilter(value))
watch(favoriteFilter, (value) => setLabFavoriteFilter(value))
watch(favoriteToolIds, (ids) => setLabFavoriteToolIds(ids))

function isFavorite(toolId: string) {
    return favoriteToolIds.value.includes(toolId)
}

function toggleFavorite(toolId: string) {
    favoriteToolIds.value = isFavorite(toolId)
        ? favoriteToolIds.value.filter((id) => id !== toolId)
        : [...favoriteToolIds.value, toolId]
}

const visibleTools = computed(() => {
    const normalizedSearch = search.value.trim().toLocaleLowerCase()
    const favoriteSet = new Set(favoriteToolIds.value)

    const filtered = availableTools.filter((tool) => {
        const matchingCategory = category.value === 'all' || tool.category === category.value
        const matchingFavorite =
            favoriteFilter.value === 'all' ||
            (favoriteFilter.value === 'favorite' && favoriteSet.has(tool.id)) ||
            (favoriteFilter.value === 'unfavorite' && !favoriteSet.has(tool.id))
        const matchingSearch =
            !normalizedSearch ||
            [toolTitle(tool.id, tool.title), toolDescription(tool.id, tool.description)]
                .join(' ')
                .toLocaleLowerCase()
                .includes(normalizedSearch)

        return matchingCategory && matchingFavorite && matchingSearch
    })

    const favorited = filtered.filter((tool) => favoriteSet.has(tool.id))
    const unfavorited = filtered.filter((tool) => !favoriteSet.has(tool.id))
    return [...favorited, ...unfavorited]
})

const emptyHeading = computed(() => {
    if (favoriteFilter.value === 'favorite' && favoriteToolIds.value.length === 0) {
        return formatMessage(messages.noFavorites)
    }
    return formatMessage(messages.noResults)
})

function toolTitle(toolId: string, fallback: string) {
    if (toolId === 'stronghold') return formatMessage(strongholdMessages.title)
    if (toolId === 'skin-editor') return formatMessage(messages.skinEditorTitle)
    if (toolId === 'gradient-text') return formatMessage(messages.gradientTextTitle)
    if (toolId === 'recipe-generator') return formatMessage(messages.recipeGeneratorTitle)
    if (toolId === 'seed-map') return formatMessage(messages.seedMapTitle)
    if (toolId === 'schematic-preview') return formatMessage(messages.schematicPreviewTitle)
    if (toolId === 'mod-translation') return formatMessage(messages.modTranslationTitle)
    if (toolId === 'command-generator') return formatMessage(messages.commandGeneratorTitle)
    if (toolId === 'banner-designer') return formatMessage(messages.bannerDesignerTitle)
    return fallback
}

function toolDescription(toolId: string, fallback: string) {
    if (toolId === 'stronghold') return formatMessage(strongholdMessages.description)
    if (toolId === 'skin-editor') return formatMessage(messages.skinEditorDescription)
    if (toolId === 'gradient-text') return formatMessage(messages.gradientTextDescription)
    if (toolId === 'recipe-generator') return formatMessage(messages.recipeGeneratorDescription)
    if (toolId === 'seed-map') return formatMessage(messages.seedMapDescription)
    if (toolId === 'schematic-preview') return formatMessage(messages.schematicPreviewDescription)
    if (toolId === 'mod-translation') return formatMessage(messages.modTranslationDescription)
    if (toolId === 'command-generator') return formatMessage(messages.commandGeneratorDescription)
    if (toolId === 'banner-designer') return formatMessage(messages.bannerDesignerDescription)
    return fallback
}

function categoryLabel(value: LabCategoryFilter) {
    if (value === 'all') return formatMessage(messages.allTools)
    return formatMessage(messages[value])
}

function favoriteFilterLabel(value: LabFavoriteFilter) {
    if (value === 'all') return formatMessage(messages.favoriteFilterAll)
    if (value === 'favorite') return formatMessage(messages.favoriteFilterFavorite)
    return formatMessage(messages.favoriteFilterUnfavorite)
}
</script>

<template>
    <main class="faye-page faye-tools-page">
        <header class="faye-heading">
            <h1>{{ ft('lab') }}</h1>
            <button type="button" class="faye-pill" @click="openPanel('tools')">
                <GridIcon />{{ ft('tools') }}
            </button>
        </header>
        <nav class="faye-shortcuts" :aria-label="ft('myTools')">
            <RouterLink class="faye-tile" to="/downloads">
                <span class="faye-glyph" data-tone="blue"><DownloadIcon /></span>
                <span
                    ><strong>{{ ft('downloads') }}</strong></span
                >
            </RouterLink>
            <RouterLink v-if="!theme.isNavItemHidden('worlds')" class="faye-tile" to="/worlds">
                <span class="faye-glyph" data-tone="green"><WorldIcon /></span>
                <span
                    ><strong>{{ ft('worldList') }}</strong></span
                >
            </RouterLink>
            <RouterLink
                v-if="!theme.isNavItemHidden('screenshots')"
                class="faye-tile"
                to="/screenshots"
            >
                <span class="faye-glyph" data-tone="amber"><ImagesIcon /></span>
                <span
                    ><strong>{{ ft('shots') }}</strong></span
                >
            </RouterLink>
        </nav>
        <div class="faye-lab-filters" :aria-label="ft('toolsLibrary')">
            <h2>
                {{ ft('toolsLibrary') }}<small>{{ visibleTools.length }}</small>
            </h2>
            <StyledInput
                v-model="search"
                :icon="SearchIcon"
                :placeholder="formatMessage(messages.search)"
                clearable
                wrapper-class="min-w-[14rem] flex-1"
            />
            <Combobox
                v-model="category"
                :options="categoryOptions.map((value) => ({ value, label: categoryLabel(value) }))"
                width="custom"
                class="w-48 max-[576px]:w-full"
            />
            <Combobox
                v-model="favoriteFilter"
                :options="
                    favoriteFilterOptions.map((value) => ({
                        value,
                        label: favoriteFilterLabel(value),
                    }))
                "
                width="custom"
                class="w-48 max-[576px]:w-full"
            />
        </div>

        <section
            v-if="visibleTools.length"
            :aria-label="ft('toolsLibrary')"
            class="faye-tool-shelf"
        >
            <article v-for="tool in visibleTools" :key="tool.id">
                <RouterLink :to="tool.route">
                    <span class="faye-glyph" :data-tone="toolTone(tool.id)"
                        ><component :is="tool.icon"
                    /></span>
                    <h2>{{ toolTitle(tool.id, tool.title) }}</h2>
                    <p>{{ toolDescription(tool.id, tool.description) }}</p>
                </RouterLink>
                <button
                    class="absolute right-4 top-4 z-20 flex size-8 items-center justify-center rounded-md text-[var(--color-text-tertiary)] transition-colors hover:text-brand focus-visible:outline-none"
                    :aria-label="
                        isFavorite(tool.id)
                            ? formatMessage(messages.favoriteRemove)
                            : formatMessage(messages.favoriteAdd)
                    "
                    :aria-pressed="isFavorite(tool.id)"
                    @click="toggleFavorite(tool.id)"
                >
                    <StarIcon
                        class="size-5"
                        :class="
                            isFavorite(tool.id)
                                ? 'fill-brand text-brand'
                                : 'text-[var(--color-text-tertiary)]'
                        "
                    />
                </button>
            </article>
        </section>

        <EmptyState v-else type="no-search-result" :heading="emptyHeading" aria-live="polite" />
    </main>
</template>
