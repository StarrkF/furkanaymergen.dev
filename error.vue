<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  error?: {
    statusCode?: number
    statusMessage?: string
    message?: string
  }
}>()

const { locale } = useI18n()
const route = useRoute()

const isEnglish = computed(() => locale.value === 'en' || route.path.startsWith('/en'))
const statusCode = computed(() => props.error?.statusCode || 404)
const isNotFound = computed(() => statusCode.value === 404)
const homePath = computed(() => (isEnglish.value ? '/en' : '/'))

const titleText = computed(() => {
  if (isNotFound.value) {
    return isEnglish.value ? 'Page Not Found' : 'Sayfa Bulunamadı'
  }
  return isEnglish.value ? 'Unexpected System Error' : 'Beklenmeyen Bir Hata Oluştu'
})

const descriptionText = computed(() => {
  if (isNotFound.value) {
    return isEnglish.value
      ? 'The address you requested does not exist or may have been moved. You can return directly to the main portfolio below.'
      : 'Aradığınız bağlantı mevcut değil veya taşınmış olabilir. Aşağıdaki bağlantıyla ana portfolyo sayfasına dönebilirsiniz.'
  }
  return isEnglish.value
    ? 'An unexpected error occurred while processing this request. Please return to the homepage and try again.'
    : 'İstek işlenirken beklenmeyen bir hata oluştu. Lütfen ana sayfaya dönüp tekrar deneyin.'
})

useHead(() => ({
  title: `${statusCode.value} — ${titleText.value} | Furkan Aymergen`,
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  htmlAttrs: {
    lang: isEnglish.value ? 'en' : 'tr'
  }
}))

const handleReturnHome = () => {
  clearError({ redirect: homePath.value })
}
</script>

<template>
  <div class="relative min-h-screen bg-base-100 text-base-content selection:bg-primary selection:text-primary-content font-sans flex flex-col items-center justify-center px-4 py-16 overflow-hidden">
    <AmbientBackground />
    <CustomCursor />

    <main class="relative z-10 max-w-xl w-full">
      <div class="rounded-3xl glass-card border border-base-content/15 p-8 sm:p-12 text-center flex flex-col items-center relative overflow-hidden shadow-xl">
        <!-- Top Architectural Laser Hairline -->
        <span
          aria-hidden="true"
          class="pointer-events-none absolute top-0 left-10 right-10 h-px bg-linear-to-r from-transparent via-primary/60 to-transparent"
        ></span>

        <div class="mb-6">
          <app-logo size="lg" :showText="false" :interactive="false" />
        </div>

        <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-base-200 border border-base-content/12 text-xs font-mono font-bold text-base-content/75 mb-5">
          <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span>ERR_{{ statusCode }} // {{ isNotFound ? 'ROUTE_NOT_FOUND' : 'SYSTEM_EXCEPTION' }}</span>
        </div>

        <div class="text-6xl sm:text-7xl font-heading font-black tracking-tight text-gradient-primary leading-none mb-3 tabular-nums">
          {{ statusCode }}
        </div>

        <h1 class="text-2xl sm:text-3xl font-heading font-extrabold text-base-content tracking-tight">
          {{ titleText }}
        </h1>

        <p class="mt-3 text-sm sm:text-base font-sans text-base-content/75 leading-relaxed max-w-md">
          {{ descriptionText }}
        </p>

        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            :href="homePath"
            @click.prevent="handleReturnHome"
            class="button-glass inline-flex items-center font-heading font-semibold text-sm cursor-pointer"
          >
            <span class="button-label">{{ isEnglish ? 'Back to Portfolio' : 'Ana Sayfaya Dön' }}</span>
            <span class="button-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </span>
          </a>
        </div>
      </div>
    </main>
  </div>
</template>
