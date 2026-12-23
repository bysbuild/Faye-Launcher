<!-- SPDX-FileCopyrightText: Rinth, Inc. and Modrinth contributors -->
<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import { BoxImportIcon, CompassIcon, FolderOpenIcon, PlusIcon } from '@modrinth/assets'
import { defineMessages, injectNotificationManager, useVIntl } from '@modrinth/ui'
import { useRoute } from 'vue-router'

import { openPanel } from '@/components/faye/experience'
import FayeLibraryHero from '@/components/faye/FayeLibraryHero.vue'
import { useFayeText } from '@/components/faye/messages'
import { useCreation } from '@/components/faye/use-creation'
import { useInstanceList } from '@/composables/instances/use-instance-list'
import { useBreadcrumbs } from '@/store/breadcrumbs.js'

const { handleError } = injectNotificationManager()
const route = useRoute()
const t = useFayeText()
const create = useCreation()
const breadcrumbs = useBreadcrumbs()
const { formatMessage } = useVIntl()

const messages = defineMessages({
    library: { id: 'app.library.title', defaultMessage: 'Library' },
    allInstances: { id: 'app.library.tabs.all-instances', defaultMessage: 'All instances' },
    modpacks: { id: 'app.library.tabs.modpacks', defaultMessage: 'Modpacks' },
    servers: { id: 'app.library.tabs.servers', defaultMessage: 'Servers' },
    custom: { id: 'app.library.tabs.custom', defaultMessage: 'Custom' },
})

const filters = [
    { name: 'allInstances', href: '/library' },
    { name: 'modpacks', href: '/library/modpacks' },
    { name: 'servers', href: '/library/servers' },
    { name: 'custom', href: '/library/custom' },
] as const

breadcrumbs.setRootContext({ name: formatMessage(messages.library), link: route.path })

const { data: instances, load } = useInstanceList(handleError)
if (!instances.value) await load().catch(() => {})
</script>

<template>
    <main class="faye-page faye-library" :class="{ 'is-empty': !instances?.length }">
        <header class="faye-heading">
            <h1>
                {{ t('library') }}<small v-if="instances?.length">{{ instances.length }}</small>
            </h1>
            <div v-if="instances?.length" class="faye-group">
                <button class="faye-pill" type="button" @click="openPanel('link')">
                    <FolderOpenIcon />{{ t('link') }}
                </button>
                <button class="faye-pill" type="button" @click="create('import')">
                    <BoxImportIcon />{{ t('archiveImport') }}
                </button>
                <button class="faye-pill primary" type="button" @click="create()">
                    <PlusIcon />{{ t('create') }}
                </button>
            </div>
            <RouterLink v-else class="faye-pill" to="/browse/modpack"
                ><CompassIcon />{{ t('discoverPacks') }}</RouterLink
            >
        </header>
        <template v-if="instances && instances.length > 0">
            <FayeLibraryHero v-if="route.path === '/library'" :instances="instances" />
            <nav class="faye-segments" :aria-label="formatMessage(messages.library)">
                <RouterLink v-for="item in filters" :key="item.href" :to="item.href">
                    {{ formatMessage(messages[item.name]) }}
                </RouterLink>
            </nav>
            <RouterView v-if="route.path.startsWith('/library')" :instances="instances" />
        </template>
        <FayeLibraryHero v-else-if="instances" :instances="[]" />
    </main>
</template>
