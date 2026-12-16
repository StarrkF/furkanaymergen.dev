<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'

const { locale } = useI18n()
const contactRef = ref<HTMLElement | null>(null)
const isActive = useSectionActivity(contactRef, false)

const currentTime = ref('')
let timer: any = null

const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString(locale.value === 'tr' ? 'tr-TR' : 'en-US', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

watch(isActive, active => {
  clearInterval(timer)
  if (active) {
    updateTime()
    timer = setInterval(updateTime, 1000)
  }
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <section ref="contactRef" id="contact" :class="{ 'motion-paused': !isActive }" class="py-16 sm:py-24 px-4 sm:px-6 lg:px-12 relative z-10">
    <div class="max-w-7xl mx-auto">
      
      <!-- Main Glassmorphic CTA Card -->
      <div data-aos="zoom-in" class="rounded-3xl glass-card border-base-content/15 p-6 sm:p-12 lg:p-16 relative overflow-hidden text-center flex flex-col items-center shadow-md">
        
        <!-- Glowing background auras -->
        <div class="absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-base-content/5 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute -bottom-32 right-1/4 w-80 h-80 bg-base-content/5 rounded-full blur-3xl pointer-events-none"></div>

        <!-- Holographic Brand Seal -->
        <app-logo size="lg" :showText="false" class="mb-5 shadow-sm" />

        <!-- Status Tag -->
        <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-base-200 border border-base-content/10 text-base-content/70 text-xs sm:text-sm font-mono mb-6 shadow-xs font-semibold">
          <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span>{{ $t('contact.badge') }}</span>
        </div>

        <!-- Grand CTA Title -->
        <h2 class="text-3xl sm:text-5xl md:text-6xl font-heading font-black text-base-content max-w-4xl tracking-tight leading-tight">
          {{ $t('contact.title_prefix') }}
          <span class="text-base-content">{{ $t('contact.title_highlight') }}</span>
        </h2>

        <!-- Subtitle -->
        <p class="mt-4 sm:mt-6 text-base-content/75 text-base sm:text-xl font-sans font-light max-w-2xl leading-relaxed">
          {{ $t('contact.subtitle') }}
        </p>

        <!-- Primary Action Triggers -->
        <div class="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-8 sm:mt-10 w-full">
          <!-- Direct Mail Trigger -->
          <ButtonGlass
            href="mailto:faymergen98@gmail.com"
            :label="$t('contact.send_email')"
            class="font-heading font-semibold text-sm sm:text-base inline-flex items-center cursor-pointer"
          />

          <!-- Quick Copy Trigger -->
          <CopyEmailButton class="px-5 sm:px-6 py-3.5 sm:py-4" />
        </div>

        <!-- Live Clock & Location Badge -->
        <div class="mt-10 sm:mt-12 pt-6 sm:pt-8 border-t border-base-content/10 w-full flex flex-wrap items-center justify-around gap-4 sm:gap-6 text-xs sm:text-sm font-mono text-base-content/60">
          <div class="flex items-center gap-2">
            <UiIcon name="location" class="w-4 h-4 shrink-0" />
            <span>{{ $t('contact.location') }}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-primary animate-ping"></span>
            <span>{{ $t('contact.local_time') }} {{ currentTime }} TRT</span>
          </div>
          <div class="flex items-center gap-2">
            <UiIcon name="message" class="w-4 h-4 shrink-0" />
            <span>{{ $t('contact.collaboration') }}</span>
          </div>
        </div>

      </div>

    </div>
  </section>
</template>
