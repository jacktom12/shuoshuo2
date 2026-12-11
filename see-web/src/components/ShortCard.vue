<script setup>
import AppIcon from './AppIcon.vue'

const props = defineProps({
  item: { type: Object, required: true },
})

const emit = defineEmits(['douban', 'prefetch-douban'])

const CAT_META = {
  movie: { label: '电影', cls: 'badge-primary' },
  tv: { label: '电视剧', cls: 'badge-secondary' },
  file: { label: '文件', cls: 'badge-accent' },
}

const meta = CAT_META[props.item.category] || { label: '未分类', cls: 'badge-ghost' }

function fmt(iso) {
  const d = new Date(iso || '')
  if (isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return (
    p(d.getMonth() + 1) +
    '-' +
    p(d.getDate()) +
    ' ' +
    p(d.getHours()) +
    ':' +
    p(d.getMinutes())
  )
}
</script>

<template>
  <article class="card see-rise bg-base-100 border border-base-content/10 hover:border-primary/50 transition-colors duration-200">
    <div class="card-body p-4 sm:p-5 gap-2.5">
      <div class="flex items-start gap-4">
        <div class="flex-1 min-w-0">
          <!-- 标题 + 类别 -->
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="font-semibold text-[15px] leading-snug break-words">
              {{ item.name }}
            </h3>
            <span class="badge badge-sm badge-outline font-medium" :class="meta.cls">
              {{ meta.label }}
            </span>
          </div>

          <!-- 短链 -->
          <a
            :href="item.shortUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="link-underline mt-1.5 inline-block font-mono text-[13px] text-primary break-all"
          >
            {{ item.shortUrl }}
          </a>

          <!-- 目标地址 -->
          <p class="mt-1 font-mono text-[11px] text-base-content/50 truncate">
            目标：{{ item.url || '—' }}
          </p>

          <!-- 元信息 -->
          <div class="mt-1.5 flex items-center gap-4 text-[11px] text-base-content/50 flex-wrap">
            <span class="inline-flex items-center gap-1.5">
              <AppIcon name="clock" :size="12" />
              <span class="count-badge">{{ fmt(item.created) }}</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <AppIcon name="zap" :size="12" />
              <span class="count-badge">点击 {{ Number(item.hits) || 0 }} 次</span>
            </span>
          </div>
        </div>

        <!-- 操作区 -->
        <div class="flex items-center gap-1.5 shrink-0">
          <template v-if="item.category === 'movie' || item.category === 'tv'">
            <button
              type="button"
              class="btn btn-ghost btn-sm btn-square btn-circle text-success"
              title="在豆瓣查看"
              aria-label="在豆瓣查看"
              @click="emit('douban', item)"
              @pointerenter="emit('prefetch-douban', item)"
            >
              <AppIcon
                name="douban"
                view-box="0 0 48 48"
                :size="19"
                :stroke="2"
              />
            </button>
          </template>
          <a
            :href="item.shortUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-ghost btn-sm btn-square btn-circle"
            title="打开短链"
            aria-label="打开短链"
          >
            <AppIcon name="external-link" :size="17" />
          </a>
        </div>
      </div>
    </div>
  </article>
</template>
