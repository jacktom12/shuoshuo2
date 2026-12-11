<script setup>
import { ref, computed, onMounted } from 'vue'
import AppIcon from './components/AppIcon.vue'
import CategoryMenu from './components/CategoryMenu.vue'
import ThemePicker from './components/ThemePicker.vue'
import ShortCard from './components/ShortCard.vue'
import SkeletonCard from './components/SkeletonCard.vue'
import { useShorts, CATS } from './composables/useShorts.js'
import { useTheme } from './composables/useTheme.js'
import { dbOpen, dbResolve, dbKey, dbResolved } from './lib/douban.js'

const {
  rows, counts, q, cat, loading, loadingMore, error,
  hasQuery, canLoadMore, title, load, setCat, token,
} = useShorts()

const { current: theme, themes } = useTheme()

// 移动端分类抽屉
const drawerOpen = ref(false)

const skeletonCount = computed(() => (loading.value ? 5 : 0))
const showEmpty = computed(() => !loading.value && !error.value && rows.value.length === 0)

onMounted(() => {
  load(true)
})

/* ---------- 豆瓣直达 ---------- */
function onDouban(item) {
  dbOpen(item, token)
}

function onPrefetchDouban(item) {
  const key = dbKey(item)
  if (dbResolved(item)) return
  dbResolve(item, token).then((url) => {
    if (!url) return
    window.__seeDbHref = { ...(window.__seeDbHref || {}), [key]: url }
  })
}
</script>

<template>
  <div class="min-h-screen bg-base-300 text-base-content flex flex-col">
    <!-- ============ 顶部固定栏 ============ -->
    <header
      class="see-header sticky top-0 z-30 glass-bar bg-base-300/85 border-b border-base-content/10"
    >
      <!-- 第一行：品牌 + 搜索 + 主题 -->
      <div class="px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
        <!-- 移动端菜单按钮 -->
        <button
          type="button"
          class="btn btn-ghost btn-sm btn-square btn-circle lg:hidden"
          aria-label="打开菜单"
          @click="drawerOpen = true"
        >
          <AppIcon name="list-filter" :size="18" />
        </button>

        <!-- 品牌 -->
        <a href="/" class="flex items-center gap-2.5 shrink-0 no-underline">
          <span
            class="w-8 h-8 rounded-lg grid place-items-center text-white bg-gradient-to-br from-primary to-secondary"
          >
            <AppIcon name="layers" :size="17" />
          </span>
          <span class="hidden sm:block leading-tight">
            <span class="block font-bold tracking-[0.14em] text-sm">SEE</span>
            <span class="block text-[11px] text-base-content/45">短链资源库</span>
          </span>
        </a>

        <!-- 搜索 -->
        <label
          class="input input-bordered flex items-center gap-2 ml-auto w-full sm:w-auto sm:max-w-md sm:flex-1 h-10 bg-base-100/70 focus-within:border-primary focus-within:outline-none"
        >
          <AppIcon name="search" :size="16" class="text-base-content/40" />
          <input
            v-model="q"
            type="search"
            autocomplete="off"
            class="see-search-input grow bg-transparent outline-none w-full"
            placeholder="搜索名称 / 短链 / 目标网址 / 类别"
          />
          <button
            v-if="q"
            type="button"
            class="btn btn-ghost btn-xs btn-circle text-base-content/40"
            aria-label="清空搜索"
            @click="q = ''"
          >
            <AppIcon name="x" :size="14" />
          </button>
        </label>

        <!-- 主题（PC 端放顶栏） -->
        <div class="hidden lg:block shrink-0">
          <ThemePicker :themes="themes" :current="theme" @select="(t) => (theme = t)" />
        </div>
      </div>

      <!-- 第二行：daisyUI Menu（PC 横排，移动端竖排放抽屉） -->
      <div class="hidden lg:block px-4 sm:px-6 lg:px-8 pb-2">
        <div class="flex items-center gap-4">
          <CategoryMenu
            :cats="CATS"
            :active="cat"
            :counts="counts"
            horizontal
            @change="setCat"
          />
          <div class="ml-auto flex items-center gap-2 text-[11px] text-base-content/40">
            <span class="w-2 h-2 rounded-full bg-success shadow-[0_0_0_3px] shadow-success/20"></span>
            数据已连接 · 线上库
          </div>
        </div>
      </div>
    </header>

    <!-- ============ 内容区 ============ -->
    <main class="see-main flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <!-- 标题行 -->
      <div class="flex items-baseline gap-3 mb-4">
        <h1 class="text-lg sm:text-xl font-bold tracking-tight">{{ title }}</h1>
        <span v-if="hasQuery" class="text-xs text-base-content/40">搜索「{{ q }}」</span>
      </div>

      <!-- 错误 -->
      <div v-if="error" class="alert alert-error rounded-xl mb-5">
        <AppIcon name="circle-alert" :size="18" />
        <span class="text-sm">{{ error }}</span>
        <button class="btn btn-sm" @click="load(true)">重试</button>
      </div>

      <!-- 列表 -->
      <div class="flex flex-col gap-2.5">
        <ShortCard
          v-for="(it, i) in rows"
          :key="it.shortCode || i"
          :item="it"
          @douban="onDouban"
          @prefetch-douban="onPrefetchDouban"
        />

        <SkeletonCard v-for="i in skeletonCount" :key="'sk-' + i" />
        <template v-if="loadingMore">
          <SkeletonCard v-for="i in 2" :key="'skm-' + i" />
        </template>
      </div>

      <!-- 空状态 -->
      <div v-if="showEmpty" class="py-16 text-center">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-base-content/5 grid place-items-center">
          <AppIcon name="database" :size="24" class="text-base-content/30" />
        </div>
        <p class="mt-4 text-sm text-base-content/45">
          {{ hasQuery ? '没有找到匹配的短链' : '该分类暂无短链' }}
        </p>
      </div>

      <!-- 加载更多 -->
      <div v-if="canLoadMore" class="mt-6 flex justify-center">
        <button
          type="button"
          class="btn btn-outline btn-sm gap-2 px-6 rounded-xl"
          :disabled="loadingMore"
          @click="load(false)"
        >
          <span v-if="loadingMore" class="loading loading-spinner loading-xs"></span>
          {{ loadingMore ? '读取中…' : '加载更多' }}
        </button>
      </div>
    </main>

    <!-- ============ 移动端抽屉 ============ -->
    <!--
      用 v-show 而非 opacity：iOS Safari 会把「贴边 + 满宽 + 有背景色」的元素
      当成工具栏取色源，只写 opacity:0 仍会被采样；display:none 才彻底退出。
    -->
    <div v-show="drawerOpen" class="fixed inset-0 z-40 lg:hidden">
      <div class="absolute inset-0 bg-black/50 see-fade-in" @click="drawerOpen = false"></div>
      <aside class="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-base-200 border-r border-base-content/10 flex flex-col see-slide-in">
        <div class="flex items-center gap-3 px-5 h-16 border-b border-base-content/10 shrink-0">
          <span
            class="w-9 h-9 rounded-xl grid place-items-center text-white bg-gradient-to-br from-primary to-secondary"
          >
            <AppIcon name="layers" :size="19" />
          </span>
          <div class="leading-tight flex-1">
            <div class="font-bold tracking-[0.14em] text-sm">SEE</div>
            <div class="text-[11px] text-base-content/45">短链资源库</div>
          </div>
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-square btn-circle"
            aria-label="关闭"
            @click="drawerOpen = false"
          >
            <AppIcon name="x" :size="17" />
          </button>
        </div>

        <div class="px-3 py-3 flex-1 overflow-y-auto">
          <CategoryMenu
            :cats="CATS"
            :active="cat"
            :counts="counts"
            @change="
              (id) => {
                setCat(id)
                drawerOpen = false
              }
            "
          />
        </div>

        <div class="px-3 py-3 border-t border-base-content/10 shrink-0">
          <ThemePicker
            :themes="themes"
            :current="theme"
            placement="up"
            @select="(t) => (theme = t)"
          />
          <div class="flex items-center gap-2 px-3 pt-3 text-[11px] text-base-content/40">
            <span class="w-2 h-2 rounded-full bg-success shadow-[0_0_0_3px] shadow-success/20"></span>
            数据已连接 · 线上库
          </div>
        </div>
      </aside>
    </div>

    <!-- iOS 底栏取色条（见 style.css 说明） -->
    <div class="see-bottom-tint" aria-hidden="true"></div>
  </div>
</template>
