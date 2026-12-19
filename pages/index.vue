<script setup lang="ts">
definePageMeta({ pageTransition: false, key: 'home' })
</script>

<template>
  <main id="main-content" tabindex="-1" class="relative z-10 flex flex-col">
    <Hero />
    <About />
    <Experience />
    <Project />
    <Goal />
    <ContactCta />
  </main>
</template>
