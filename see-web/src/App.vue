<script setup>
import { ref, computed, onMounted } from 'vue'
import AppIcon from './components/AppIcon.vue'
import CategoryNav from './components/CategoryNav.vue'
import ThemePicker from './components/ThemePicker.vue'
import ShortCard from './components/ShortCard.vue'
import SkeletonCard from './components/SkeletonCard.vue'
import { useShorts, CATS, CAT_LABEL } from './composables/useShorts.js'
import { useTheme } from './composables/useTheme.js'
import { dbOpen, dbResolve, dbKey, dbResolved, dbFallback } from './lib/douban.js'

const {
  rows, counts, q, cat, loading, loadingMore, error,
  hasQuery, canLoadMore, title, load, setCat, token,
} = useShorts()

const { current: theme, themes } = useTheme()

// 移动端抽屉
const drawerOpen = ref(false)

const skeletonCount = computed(() => (loading.value ? 5 : 0))
const showEmpty = computed(() => !loading.value && !error.value && rows.value.length === 0)

onMounted(() => {
  load(true)
})

/* ---------- 豆瓣直达 ---------- */
const dbHref = ref({}) // key -> 已解析的直链

function onDouban(item) {
  dbOpen(item, token)
}

function onPrefetchDouban(item) {
  const key = dbKey(item)
  if (dbHref.value[key]) return
  dbResolve(item, token).then((url) => {
    dbHref.value = { ...dbHref.value, [key]: url }
  })
}

// 预热队列：最多 3 并发
const prefetchQueue = []
let inflight = 0
function pumpPrefetch() {
  while (inflight < 3 && prefetchQueue.length) {
    const item = prefetchQueue.shift()
    inflight++
    onPrefetchDouban(item).then(() => {
      inflight--
      pumpPrefetch()
    })
  }
}
function queuePrefetch(items) {
  items.forEach((it) => {
    if (it.category !== 'movie' && it.category !== 'tv') return
    if (dbResolved(it) || dbHref.value[dbKey(it)]) return
    prefetchQueue.push(it)
  })
  pumpPrefetch()
}
</script>

<template>
  <div class="min-h-full bg-base-300 text-base-content">
    <div class="flex min-h-screen">
      <!-- ============ 侧边栏（PC） ============ -->
      <aside
        class="hidden lg:flex w-60 shrink-0 flex-col border-r border-base-content/10 bg-base-200"
      >
        <!-- 品牌 -->
        <div class="flex items-center gap-3 px-5 py-5 border-b border-base-content/10">
          <span
            class="w-9 h-9 rounded-xl grid place-items-center text-white bg-gradient-to-br from-primary to-secondary shadow-lg shadow-primary/20"
          >
            <AppIcon name="layers" :size="19" />
          </span>
          <div class="leading-tight">
            <div class="font-bold tracking-[0.14em] text-sm">SEE</div>
            <div class="text-[11px] text-base-content/45">短链资源库</div>
          </div>
        </div>

        <!-- 分类 -->
        <div class="px-3 py-4">
          <CategoryNav
            :cats="CATS"
            :active="cat"
            :counts="counts"
            :show-counts="hasQuery"
            @change="setCat"
          />
        </div>

        <!-- 底部：主题 + 状态 -->
        <div class="mt-auto px-3 py-4 border-t border-base-content/10 space-y-2">
          <ThemePicker :themes="themes" :current="theme" @select="(t) => (theme = t)" />
          <div class="flex items-center gap-2 px-3 pt-1 text-[11px] text-base-content/40">
            <span class="w-2 h-2 rounded-full bg-success shadow-[0_0_0_3px] shadow-success/20"></span>
            数据已连接 · 线上库
          </div>
        </div>
      </aside>

      <!-- ============ 主区 ============ -->
      <div class="flex-1 min-w-0 flex flex-col">
        <!-- 顶栏 -->
        <header
          class="glass-bar sticky top-0 z-30 bg-base-300/85 border-b border-base-content/10"
        >
          <div class="px-4 sm:px-6 lg:px-8 py-3.5 flex items-center gap-3">
            <!-- 移动端品牌 + 菜单 -->
            <button
              type="button"
              class="btn btn-ghost btn-sm btn-square btn-circle lg:hidden"
              aria-label="打开菜单"
              @click="drawerOpen = true"
            >
              <AppIcon name="list-filter" :size="18" />
            </button>
            <span
              class="lg:hidden w-8 h-8 rounded-lg grid place-items-center text-white bg-gradient-to-br from-primary to-secondary"
            >
              <AppIcon name="layers" :size="17" />
            </span>

            <h1 class="text-lg sm:text-xl font-bold tracking-tight shrink-0">
              {{ title }}
            </h1>

            <!-- 搜索 -->
            <label
              class="input input-bordered flex items-center gap-2 ml-auto w-full sm:w-auto sm:max-w-md sm:flex-1 h-10 bg-base-100/70 focus-within:border-primary focus-within:outline-none"
            >
              <AppIcon name="search" :size="16" class="text-base-content/40" />
              <input
                v-model="q"
                type="search"
                autocomplete="off"
                class="grow bg-transparent text-sm outline-none w-full"
                placeholder="搜索名称 / 短链 / 目标网址 / 类别"
              />
              <button
                v-if="q"
                type="button"
                class="btn btn-ghost btn-xs btn-circle btn-circle text-base-content/40"
                aria-label="清空"
                @click="q = ''"
              >
                <AppIcon name="x" :size="14" />
              </button>
            </label>
          </div>
        </header>

        <!-- 内容 -->
        <main class="flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          <!-- 错误 -->
          <div
            v-if="error"
            class="alert alert-error rounded-xl mb-5"
          >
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

            <!-- 首屏骨架 -->
            <SkeletonCard v-for="i in skeletonCount" :key="'sk-' + i" />

            <!-- 加载更多时的骨架 -->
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
              <span
                v-if="loadingMore"
                class="loading loading-spinner loading-xs"
              ></span>
              {{ loadingMore ? '读取中…' : '加载更多' }}
            </button>
          </div>
        </main>
      </div>
    </div>

    <!-- ============ 移动端抽屉 ============ -->
    <div
      class="fixed inset-0 z-40 lg:hidden"
      :class="drawerOpen ? '' : 'pointer-events-none'"
    >
      <div
        class="absolute inset-0 bg-black/50 transition-opacity duration-200"
        :class="drawerOpen ? 'opacity-100' : 'opacity-0'"
        @click="drawerOpen = false"
      ></div>
      <aside
        class="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-base-200 border-r border-base-content/10 flex flex-col transition-transform duration-200"
        :class="drawerOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <div class="flex items-center gap-3 px-5 py-4 border-b border-base-content/10">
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

        <div class="px-3 py-4 flex-1 overflow-y-auto">
          <CategoryNav
            :cats="CATS"
            :active="cat"
            :counts="counts"
            :show-counts="hasQuery"
            @change="
              (id) => {
                setCat(id)
                drawerOpen = false
              }
            "
          />
        </div>

        <div class="px-3 py-4 border-t border-base-content/10">
          <ThemePicker :themes="themes" :current="theme" @select="(t) => (theme = t)" />
          <div class="flex items-center gap-2 px-3 pt-3 text-[11px] text-base-content/40">
            <span class="w-2 h-2 rounded-full bg-success shadow-[0_0_0_3px] shadow-success/20"></span>
            数据已连接 · 线上库
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
