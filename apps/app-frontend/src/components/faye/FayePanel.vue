<!-- SPDX-FileCopyrightText: 2026 Faye Launcher contributors -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->
<script setup lang="ts">
import {
    BoxImportIcon,
    ChevronRightIcon,
    CoffeeIcon,
    CompassIcon,
    DatabaseBackupIcon,
    DownloadIcon,
    FileTextIcon,
    FolderOpenIcon,
    GridIcon,
    ImageIcon,
    ImagesIcon,
    InfoIcon,
    LayersIcon,
    LibraryIcon,
    MapIcon,
    PackageIcon,
    PaletteIcon,
    PinIcon,
    PlusIcon,
    SearchIcon,
    SettingsIcon,
    ShieldCheckIcon,
    ShirtIcon,
    StarIcon,
    UsersIcon,
    WorldIcon,
    XIcon,
} from '@modrinth/assets'
import { formatLoaderLabel, injectNotificationManager } from '@modrinth/ui'
import { type Component, computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import InstanceIcon from '@/components/ui/InstanceIcon.vue'
import { getLastBrowseContentProjectType } from '@/helpers/browse-display-mode'
import type { ThemePackNavPage } from '@/helpers/theme-packs'
import type { GameInstance } from '@/helpers/types'
import { openPath } from '@/helpers/utils.js'
import { useTheming } from '@/store/state'

import { closeSurfaces, environment, openPanel, type Panel, reducedMotion } from './experience'
import FayeCheck from './FayeCheck.vue'
import FayeLink from './FayeLink.vue'
import FayeLooks from './FayeLooks.vue'
import { type Label, useFayeText } from './messages'
import { matchQuery, orderGames, selectedIndex } from './model'

const props = defineProps<{
    pages?: ThemePackNavPage[]
    kind: Panel
    target: GameInstance | null
    instances: readonly GameInstance[]
    accent: string
    custom: boolean
    user: string
}>()
const emit = defineEmits<{
    setup: []
    account: []
    stop: [id: string]
    select: [game: GameInstance]
    create: [mode: 'custom' | 'import']
}>()
const { handleError } = injectNotificationManager()
const router = useRouter()
const theme = useTheming()
const dialog = ref<HTMLDialogElement>()
const field = ref<HTMLInputElement>()
const busy = ref(false)
const query = ref('')
const active = ref(0)
const t = useFayeText()
const stopId = props.target?.id
const stopName = props.target?.name
const title = computed<Label>(() =>
    props.kind === 'stop' ? 'stopTitle' : props.kind === 'library' ? 'choose' : props.kind,
)
const searching = computed(() => props.kind === 'find' || props.kind === 'library')
function hide() {
    if (!busy.value) closeSurfaces()
}
function go(path: string) {
    hide()
    void router.push(path).catch(handleError)
}
function routeGame(path = '') {
    const game = props.target
    if (game) go('/instance/' + encodeURIComponent(game.id) + path)
}
function openData() {
    const path = environment.value?.dataDir
    if (path) void openPath(path).catch(handleError)
}

type Action = { title: Label; icon: Component; run: () => void; hints?: string }
type Result = {
    id: string
    title: string
    run: () => void
    icon?: Component
    game?: GameInstance
    detail?: string
}
const tools = computed<Action[]>(() => {
    const local: Action[] = props.target
        ? [
              {
                  title: 'check',
                  icon: ShieldCheckIcon,
                  run: () => openPanel('check'),
                  hints: 'Java memory 检测 内存',
              },
              {
                  title: 'manage',
                  icon: LayersIcon,
                  run: () => routeGame(),
                  hints: '实例管理 模组 切换 mods',
              },
              {
                  title: 'worlds',
                  icon: WorldIcon,
                  run: () => routeGame('/worlds'),
                  hints: 'saves worlds 地图',
              },
              {
                  title: 'logs',
                  icon: FileTextIcon,
                  run: () => routeGame('/logs'),
                  hints: 'logs crash 错误 崩溃 日志',
              },
          ]
        : []
    return [
        ...local,
        {
            title: 'create',
            icon: PlusIcon,
            run: () => emit('create', 'custom'),
            hints: '安装 新建游戏 Minecraft Fabric Forge NeoForge Quilt vanilla',
        },
        {
            title: 'archiveImport',
            icon: BoxImportIcon,
            run: () => emit('create', 'import'),
            hints: 'import zip mrpack MCBBS 迁移',
        },
        {
            title: 'link',
            icon: FolderOpenIcon,
            run: () => openPanel('link'),
            hints: 'PCL HMCL .minecraft 导入 关联 文件夹',
        },
        {
            title: 'modpacks',
            icon: PackageIcon,
            run: () => go('/browse/modpack'),
            hints: 'modpack 整合包',
        },
        {
            title: 'map',
            icon: MapIcon,
            run: () => go('/lab/seed-map'),
            hints: 'biome seed map 群系 地图 查找 结构',
        },
        {
            title: 'schematic',
            icon: GridIcon,
            run: () => go('/lab/schematic-preview'),
            hints: 'litematic 蓝图',
        },
        {
            title: 'editor',
            icon: PaletteIcon,
            run: () => go('/lab/skin-editor'),
            hints: 'skin Blockbench',
        },
        { title: 'shots', icon: ImagesIcon, run: () => go('/screenshots'), hints: '相册 截图' },
        {
            title: 'backups',
            icon: DatabaseBackupIcon,
            run: () => go('/settings#storage-backups'),
            hints: '存档 backup 恢复',
        },
        {
            title: 'java',
            icon: CoffeeIcon,
            run: () => go('/settings#java-performance'),
            hints: 'JVM 内存 memory',
        },
        { title: 'downloads', icon: DownloadIcon, run: () => go('/downloads') },
        {
            title: 'looks',
            icon: ImageIcon,
            run: () => openPanel('looks'),
            hints: '主题 theme personalization 个性化 墙纸 颜色 背景 时钟',
        },
        { title: 'setup', icon: StarIcon, run: () => emit('setup'), hints: '引导 初始化' },
        { title: 'seeTools', icon: GridIcon, run: () => go('/lab'), hints: '实验室 翻译 工作台' },
        {
            title: 'about',
            icon: InfoIcon,
            run: () => go('/settings#about'),
            hints: '许可 GPL 源码 美西螈 Axolotl',
        },
    ]
})
const games = computed(() => orderGames(props.instances))
const matches = computed<Result[]>(() => {
    const q = query.value
    const entries = games.value.flatMap<Result>((game) => {
        const loader = game.loader === 'vanilla' ? t('defaultGame') : formatLoaderLabel(game.loader)
        const detail = [
            game.game_version,
            loader,
            game.linked_dot_minecraft ? t('linked') : t('local'),
        ].join(' · ')
        if (!matchQuery(q, [game.name, game.id, game.loader, detail])) return []
        return [
            { id: 'i-' + game.id, title: game.name, game, detail, run: () => emit('select', game) },
        ]
    })
    if (props.kind === 'library') return entries
    const recent =
        !q.trim() && theme.sidebarInstanceCount > 0
            ? entries.slice(0, theme.sidebarInstanceCount)
            : entries
    const actions: Action[] = [
        { title: 'library', icon: LibraryIcon, run: () => go('/library') },
        {
            title: 'discover',
            icon: CompassIcon,
            run: () => go('/browse/' + getLastBrowseContentProjectType()),
            hints: 'mod 模组 Modrinth CurseForge',
        },
        { title: 'skins', icon: ShirtIcon, run: () => go('/skins'), hints: 'skin' },
        { title: 'multi', icon: UsersIcon, run: () => go('/multiplayer'), hints: '服务器 server' },
        { title: 'settings', icon: SettingsIcon, run: () => go('/settings') },
        ...tools.value,
    ]
    const filtered: Result[] = actions
        .filter((item) => matchQuery(q, [item.hints, t(item.title), item.title]))
        .map((item) => ({
            id: 'a-' + item.title,
            icon: item.icon,
            title: t(item.title),
            run: item.run,
        }))
    if (q.trim())
        filtered.push({
            id: 'online',
            icon: CompassIcon,
            title: t('onlineSearch'),
            detail: q.trim(),
            run: () => go('/browse/mod?q=' + encodeURIComponent(q.trim())),
        })
    for (const page of props.pages ?? []) {
        if (matchQuery(q, [page.title])) {
            const path =
                '/theme-pack/' +
                encodeURIComponent(page.packId) +
                '/' +
                encodeURIComponent(page.pageId)
            filtered.push({ id: path, icon: GridIcon, title: page.title, run: () => go(path) })
        }
    }
    return recent.concat(filtered)
})
watch(matches, () => {
    active.value = 0
})
function keys(e: KeyboardEvent) {
    if (e.isComposing || !searching.value || e.target !== field.value) return
    if (e.key === 'Escape') {
        // A search input consumes Escape to erase its text in WebView2.
        // The quick palette should close with a single key press even with a query.
        e.preventDefault()
        e.stopPropagation()
        hide()
    } else if (e.key === 'Enter') {
        e.preventDefault()
        matches.value[active.value]?.run()
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        active.value = selectedIndex(
            active.value,
            e.key === 'ArrowDown' ? 1 : -1,
            matches.value.length,
        )
        const rows = dialog.value?.querySelectorAll<HTMLElement>('.faye-result')
        rows?.[active.value]?.scrollIntoView({ block: 'nearest' })
    }
}
function outside(e: MouseEvent) {
    if (e.target !== dialog.value) return
    const rect = dialog.value.getBoundingClientRect()
    if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
    )
        hide()
}
onMounted(() => {
    dialog.value?.showModal()
    field.value?.focus()
})
onBeforeUnmount(() => dialog.value?.close())
</script>
<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            class="faye-panel"
            :class="['faye-' + kind, { 'faye-reduced': reducedMotion }]"
            :style="{ '--faye-accent': accent }"
            aria-labelledby="faye-panel-title"
            @cancel.prevent="hide"
            @click="outside"
            @keydown="keys"
        >
            <header>
                <h2 id="faye-panel-title">{{ t(title) }}</h2>
                <button type="button" :aria-label="t('close')" :disabled="busy" @click="hide">
                    <XIcon />
                </button>
            </header>
            <template v-if="searching">
                <label class="faye-field"
                    ><SearchIcon />
                    <input
                        ref="field"
                        v-model="query"
                        type="search"
                        :aria-label="t('find')"
                        :placeholder="t(kind === 'library' ? 'searchLocal' : 'searchHint')"
                        maxlength="150"
                    />
                </label>
                <div class="faye-results">
                    <button
                        v-for="(item, index) of matches"
                        :key="item.id"
                        type="button"
                        class="faye-row faye-result"
                        :class="{ focused: index === active }"
                        @pointermove="active = index"
                        @click="item.run"
                    >
                        <InstanceIcon
                            v-if="item.game"
                            class="size-9"
                            :icon-path="item.game.icon_path"
                            :instance-id="item.game.id"
                            :loader="item.game.loader"
                        />
                        <component :is="item.icon" v-else />
                        <span
                            ><strong>{{ item.title }}</strong
                            ><small v-if="item.detail">{{ item.detail }}</small></span
                        >
                        <PinIcon v-if="item.game?.pinned_at" :aria-label="t('pinned')" />
                        <b v-if="item.game && target?.id === item.game.id">{{ t('profile') }}</b>
                        <ChevronRightIcon v-else />
                    </button>
                    <p v-if="!matches.length" class="faye-note">
                        {{ t(!instances.length && !query ? 'noGames' : 'noMatches') }}
                    </p>
                </div>
                <div v-if="kind === 'library'" class="faye-buttons">
                    <button type="button" @click="openPanel('link')">
                        <FolderOpenIcon />{{ t('link') }}
                    </button>
                    <button type="button" class="blue" @click="emit('create', 'custom')">
                        <PlusIcon />{{ t('create') }}
                    </button>
                </div>
            </template>
            <template v-else-if="kind === 'tools'">
                <div class="faye-tool-grid">
                    <button v-for="item in tools" :key="item.title" type="button" @click="item.run">
                        <component :is="item.icon" /><span>{{ t(item.title) }}</span>
                    </button>
                </div>
                <button
                    v-if="environment"
                    type="button"
                    class="faye-row"
                    :title="t('openDir')"
                    @click="openData"
                >
                    <FolderOpenIcon /><span
                        ><strong>{{ t('persistentDirectory') }}</strong
                        ><small>{{ environment.dataDir }}</small></span
                    ><ChevronRightIcon />
                </button>
            </template>
            <FayeLooks v-else-if="kind === 'looks'" :custom="custom" @go="go" />
            <FayeLink
                v-else-if="kind === 'link'"
                @create="emit('create', 'import')"
                @library="go('/library')"
                @busy="busy = $event"
            />
            <template v-else-if="kind === 'check'">
                <FayeCheck
                    v-if="target"
                    :game="target"
                    :user="user"
                    @go="go"
                    @account="emit('account')"
                />
                <p v-else class="faye-note">{{ t('checkHint') }}</p>
            </template>
            <template v-else-if="kind === 'stop'">
                <strong>{{ stopName }}</strong>
                <p class="faye-note">{{ t('stopBody') }}</p>
                <div class="faye-buttons">
                    <button type="button" @click="hide">{{ t('cancel') }}</button>
                    <button
                        type="button"
                        class="danger"
                        :disabled="!stopId || stopId !== target?.id"
                        @click="stopId && emit('stop', stopId)"
                    >
                        {{ t('stop') }}
                    </button>
                </div>
            </template>
        </dialog>
    </Teleport>
</template>

<style src="./panel.css"></style>
