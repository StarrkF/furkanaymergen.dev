<script setup lang="ts">
defineProps<{ href: string; label: string }>()
</script>

<template>
  <a :href="href" class="button-glass">
    <span class="button-label">{{ label }}</span>
    <span class="button-icon" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 17 17 7M7 7h10v10"/>
      </svg>
    </span>
  </a>
</template>
