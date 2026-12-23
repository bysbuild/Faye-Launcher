<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import { ServerIcon, UsersIcon } from '@modrinth/assets'
import { defineMessages, navigateSettled, NavTabs, useVIntl } from '@modrinth/ui'
import { computed, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'

import { useFayeText } from '@/components/faye/messages'

const { formatMessage } = useVIntl()
const route = useRoute()
const ft = useFayeText()
const router = useRouter()

const messages = defineMessages({
    title: { id: 'app.multiplayer.title', defaultMessage: 'Multiplayer' },
    serversTab: { id: 'app.multiplayer.tab.servers', defaultMessage: 'Servers' },
    roomsTab: { id: 'app.multiplayer.tab.rooms', defaultMessage: 'Rooms' },
})

function tabForPath(path: string): 'rooms' | 'servers' {
    return path.startsWith('/multiplayer/rooms') ? 'rooms' : 'servers'
}

const activeTab = ref<'rooms' | 'servers'>(tabForPath(route.path))
watch(
    () => route.path,
    (path) => {
        activeTab.value = tabForPath(path)
    },
)
// 服务器详情页用固定高度布局：控制台内部滚动，命令输入框始终可见
const isStudioMode = computed(() => route.name === 'MultiplayerServerFileStudio')
const isFixedRender = computed(
    () => route.name === 'MultiplayerServerDetail' || route.name === 'MultiplayerServerFileStudio',
)
const tabLinks = computed(() => [
    { label: formatMessage(messages.roomsTab), href: '/multiplayer/rooms', icon: UsersIcon },
    { label: formatMessage(messages.serversTab), href: '/multiplayer/servers', icon: ServerIcon },
])

async function handleTabClick(index: number) {
    const href = tabLinks.value[index]?.href ?? '/multiplayer/servers'
    activeTab.value = tabForPath(href)
    const outcome = await navigateSettled(router, href)
    if (!outcome.ok) activeTab.value = tabForPath(route.path)
}
</script>

<template>
    <div
        :class="
            isStudioMode
                ? 'flex h-full min-h-0 w-full flex-col'
                : isFixedRender
                  ? 'faye-page faye-multi is-fixed h-full min-h-0'
                  : 'faye-page faye-multi min-h-full'
        "
    >
        <header v-if="!isStudioMode" class="faye-heading">
            <h1>{{ ft('multi') }}</h1>
            <NavTabs
                mode="local"
                :active-index="activeTab === 'rooms' ? 0 : 1"
                :links="tabLinks"
                @tab-click="handleTabClick"
            />
        </header>

        <RouterView />
    </div>
</template>
