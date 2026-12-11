<script setup>
// 骨架占位：首屏 / 搜索 / 加载更多 时填充，形状对齐真实条目
</script>

<template>
  <div class="card bg-base-100 border border-base-content/10 overflow-hidden">
    <div class="card-body p-4 sm:p-5 gap-3">
      <div class="flex items-center gap-3">
        <div class="skeleton h-5 w-5 rounded-md"></div>
        <div class="skeleton h-4 w-2/5 rounded"></div>
        <div class="skeleton h-5 w-12 rounded-full"></div>
      </div>
      <div class="skeleton h-3.5 w-1/3 rounded"></div>
      <div class="skeleton h-3 w-4/5 rounded"></div>
      <div class="flex items-center gap-4 pt-1">
        <div class="skeleton h-3 w-24 rounded"></div>
        <div class="skeleton h-3 w-16 rounded"></div>
      </div>
    </div>
  </div>
</template>
