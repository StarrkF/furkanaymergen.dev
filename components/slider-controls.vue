<script setup lang="ts">
defineProps<{ current: number; total: number }>()
defineEmits<{ prev: []; next: [] }>()

const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <div class="flex items-center gap-3 self-end sm:self-auto">
    <!-- Slide Counter -->
    <div class="px-3.5 py-1.5 rounded-xl glass-panel flex items-center gap-2 border border-base-content/10 text-xs font-mono font-bold text-base-content/70">
      <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
      <span>
        <span class="text-base-content">{{ pad(current + 1) }}</span>
        <span class="mx-1 text-base-content/30">/</span>
        <span>{{ pad(total) }}</span>
      </span>
    </div>

    <!-- Glass Prev / Next Arrows -->
    <div class="flex items-center gap-1.5 p-1 rounded-2xl glass-panel border border-base-content/10 shadow-sm">
      <button
        type="button"
        @click="$emit('prev')"
        class="w-8 h-8 rounded-xl hover:bg-primary/10 hover:border-primary/30 text-base-content/80 hover:text-primary flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95"
        aria-label="Previous Slide"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="m15 18-6-6 6-6"/>
        </svg>
      </button>
      <button
        type="button"
        @click="$emit('next')"
        class="w-8 h-8 rounded-xl hover:bg-primary/10 hover:border-primary/30 text-base-content/80 hover:text-primary flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95"
        aria-label="Next Slide"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="m9 18 6-6-6-6"/>
        </svg>
      </button>
    </div>
  </div>
</template>
