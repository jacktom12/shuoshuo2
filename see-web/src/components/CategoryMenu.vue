<script setup>
import AppIcon from './AppIcon.vue'

defineProps({
  cats: { type: Array, required: true },
  active: { type: String, required: true },
  counts: { type: Object, default: () => ({}) },
  showCounts: { type: Boolean, default: true },
  horizontal: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])
</script>

<template>
  <ul
    class="menu see-menu w-full"
    :class="horizontal ? 'menu-horizontal' : 'menu-vertical'"
    :aria-label="horizontal ? '分类导航' : '分类'"
  >
    <li v-for="c in cats" :key="c.id">
      <button
        type="button"
        :class="active === c.id ? 'menu-active' : ''"
        :aria-current="active === c.id ? 'page' : undefined"
        @click="emit('change', c.id)"
      >
        <AppIcon :name="c.icon" :size="16" />
        <span>{{ c.label }}</span>
        <span
          v-if="showCounts"
          class="badge badge-sm count-badge badge-ghost"
          :class="active === c.id ? 'menu-active-badge' : ''"
        >
          {{ counts[c.id] || 0 }}
        </span>
      </button>
    </li>
  </ul>
</template>
