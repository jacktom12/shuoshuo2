<script setup>
import AppIcon from './AppIcon.vue'

defineProps({
  cats: { type: Array, required: true },
  active: { type: String, required: true },
  counts: { type: Object, default: () => ({}) },
  showCounts: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])
</script>

<template>
  <nav class="flex flex-col gap-1" aria-label="分类">
    <button
      v-for="c in cats"
      :key="c.id"
      type="button"
      class="btn btn-ghost btn-block justify-start gap-3 h-11 px-3 rounded-xl font-normal"
      :class="
        active === c.id
          ? 'bg-primary/12 text-primary font-semibold'
          : 'text-base-content/60 hover:bg-base-content/5 hover:text-base-content'
      "
      :aria-current="active === c.id ? 'page' : undefined"
      @click="emit('change', c.id)"
    >
      <AppIcon :name="c.icon" :size="17" />
      <span class="text-sm">{{ c.label }}</span>
      <span
        v-if="showCounts"
        class="badge badge-sm ml-auto count-badge border-primary/40 bg-primary/10 text-primary"
      >
        {{ counts[c.id] || 0 }}
      </span>
    </button>
  </nav>
</template>
