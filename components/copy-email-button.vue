<script setup lang="ts">
const copyEmail = useCopyEmail()
</script>

<template>
  <button
    type="button"
    @click="copyEmail"
    class="rounded-2xl glass-panel text-base-content font-mono text-xs sm:text-sm transition-all duration-300 shadow-sm flex items-center gap-2 cursor-pointer hover:scale-105 hover:border-primary/30"
    :title="$t('hero.button.copy_email')"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-base-content/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
    </svg>
    <span class="truncate max-w-[180px] sm:max-w-none">faymergen98@gmail.com</span>
  </button>
</template>
