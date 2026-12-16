<template>
  <div class="flex-1 w-full rounded-3xl glass-card overflow-hidden flex flex-col justify-between group relative border border-base-content/10 hover:border-base-content/20 transition-all duration-500 hover:-translate-y-2 shadow-md select-none">
    <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
    <div class="absolute -top-16 -right-16 w-36 h-36 bg-base-content/5 rounded-full blur-2xl group-hover:bg-base-content/10 transition-all duration-500 pointer-events-none"></div>
    <slot />
  </div>
</template>
