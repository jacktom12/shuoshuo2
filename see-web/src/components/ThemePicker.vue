<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import AppIcon from './AppIcon.vue'

defineProps({
  themes: { type: Array, required: true },
  current: { type: String, required: true },
  // down = 向下展开（顶栏）；up = 向上展开（抽屉底部）
  placement: { type: String, default: 'down' },
})

const emit = defineEmits(['select'])

const open = ref(false)
const root = ref(null)

function toggle() {
  open.value = !open.value
}

function close() {
  open.value = false
  // 清掉焦点，避免 daisyUI 的 :focus-within 把面板重新撑开
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

function pick(id) {
  emit('select', id)
  close()
}

function onDocClick(e) {
  if (!open.value) return
  if (root.value && !root.value.contains(e.target)) close()
}

function onKey(e) {
  if (e.key === 'Escape' && open.value) close()
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      class="btn btn-ghost btn-sm w-full justify-between gap-2 px-3 font-normal text-base-content/60 hover:bg-base-content/5"
      aria-label="切换主题"
      :aria-expanded="open"
      @click="toggle"
    >
      <span class="inline-flex items-center gap-2">
        <AppIcon name="palette" :size="15" />
        <span class="text-xs">主题</span>
      </span>
      <span class="flex items-center -space-x-1">
        <span
          v-for="t in themes.filter((x) => x.id === current)"
          :key="t.id"
          class="w-3.5 h-3.5 rounded-full ring-2 ring-base-100 border border-base-content/20"
          :style="{ background: t.swatch[0] }"
        ></span>
        <AppIcon name="chevron-down" :size="13" class="ml-1" />
      </span>
    </button>

    <!--
      自己控制展开：daisyUI 的 dropdown 展开后会给触发器加 pointer-events:none，
      二次点击触发器会失效，所以这里用 Vue 状态驱动展开。
    -->
    <div
      v-show="open"
      class="absolute z-50 w-64 max-w-[calc(100vw-2rem)] rounded-box bg-base-100 border border-base-content/10 shadow-xl p-2 max-h-80 overflow-y-auto"
      :class="placement === 'up' ? 'bottom-full right-0 mb-2' : 'top-full right-0 mt-2'"
    >
      <div class="px-2 py-1.5 text-[11px] text-base-content/45">daisyUI 主题</div>
      <button
        v-for="t in themes"
        :key="t.id"
        type="button"
        class="btn btn-ghost btn-sm w-full justify-start gap-2.5 h-9 px-2 font-normal"
        :class="current === t.id ? 'bg-primary/10 text-primary' : 'text-base-content/70'"
        @click="pick(t.id)"
      >
        <span class="flex items-center -space-x-1 shrink-0">
          <span
            v-for="(c, i) in t.swatch"
            :key="i"
            class="w-3.5 h-3.5 rounded-full border border-base-content/25"
            :style="{ background: c }"
          ></span>
        </span>
        <span class="text-xs truncate">{{ t.name }}</span>
        <AppIcon v-if="current === t.id" name="check" :size="14" class="ml-auto" />
      </button>
    </div>
  </div>
</template>
