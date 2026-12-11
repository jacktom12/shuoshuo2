<script setup>
import { computed } from 'vue'
import { ICONS } from '../lib/icons.js'

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 18 },
  stroke: { type: [Number, String], default: 1.8 },
  fill: { type: Boolean, default: false },
  // 默认 lucide 24 画布；arcticons 等 48 画布的图标需传 "0 0 48 48"
  viewBox: { type: String, default: '0 0 24 24' },
})

const body = computed(() => ICONS[props.name] || '')
</script>

<template>
  <svg
    :width="size"
    :height="size"
    :viewBox="viewBox"
    :fill="fill ? 'currentColor' : 'none'"
    :stroke="fill ? 'none' : 'currentColor'"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="shrink-0"
    v-html="body"
  />
</template>
