<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'

const { tm, t } = useI18n()
const projects = ref<any[]>([])
const activeFilter = ref('all')
const activeSlideIndex = ref(0)
const swiperInstance = ref<any>(null)

watchEffect(() => {
  const p = tm('project.items')
  projects.value = Array.isArray(p) ? p : []
})

const isCategory = (project: any, category: string) => {
  const s = ((project?.title || '') + ' ' + (project?.summary || '')).toLowerCase()
  if (category === 'all') return true
  if (category === 'fullstack') return s.includes('fullstack') || s.includes('laravel') || s.includes('nuxt') || s.includes('vue')
  if (category === 'frontend') return s.includes('vue') || s.includes('nuxt') || s.includes('tailwind') || s.includes('ui') || s.includes('pixel')
  if (category === 'backend') return s.includes('laravel') || s.includes('spring') || s.includes('java') || s.includes('docker') || s.includes('api') || s.includes('kütüphane') || s.includes('library')
  return true
}

const categories = computed(() => [
  { id: 'all', label: t('project.categories.all'), count: projects.value.length },
  { id: 'fullstack', label: t('project.categories.fullstack'), count: projects.value.filter(p => isCategory(p, 'fullstack')).length },
  { id: 'frontend', label: t('project.categories.frontend'), count: projects.value.filter(p => isCategory(p, 'frontend')).length },
  { id: 'backend', label: t('project.categories.backend'), count: projects.value.filter(p => isCategory(p, 'backend')).length }
])

const getProjectCategoryLabel = (project: any) => {
  const s = ((project?.title || '') + ' ' + (project?.summary || '')).toLowerCase()
  if (s.includes('fullstack') || (s.includes('laravel') && (s.includes('vue') || s.includes('nuxt')))) return 'Fullstack System'
  if (s.includes('vue') || s.includes('nuxt') || s.includes('tailwind') || s.includes('pixel')) return 'Frontend & UI'
  if (s.includes('laravel') || s.includes('spring') || s.includes('api') || s.includes('docker')) return 'Backend & API'
  return 'Web Application'
}

const filteredProjects = computed(() => {
  if (activeFilter.value === 'all') return projects.value
  return projects.value.filter(p => isCategory(p, activeFilter.value))
})

interface TechBadge {
  name: string
}

const getTechStack = (title: string, summary: string): TechBadge[] => {
  const s = (title + ' ' + summary).toLowerCase()
  const badges: TechBadge[] = []
  if (s.includes('laravel')) badges.push({ name: 'Laravel' })
  if (s.includes('vue 3') || s.includes('vue')) badges.push({ name: 'Vue 3' })
  if (s.includes('nuxt 3') || s.includes('nuxt')) badges.push({ name: 'Nuxt 3' })
  if (s.includes('spring')) badges.push({ name: 'Spring Boot' })
  if (s.includes('java') && !s.includes('script')) badges.push({ name: 'Java' })
  if (s.includes('docker')) badges.push({ name: 'Docker' })
  if (s.includes('tailwind')) badges.push({ name: 'Tailwind' })
  if (s.includes('unity') || s.includes('c#')) badges.push({ name: 'Unity C#' })
  if (s.includes('swagger') || s.includes('api') || s.includes('rest')) badges.push({ name: 'REST API' })
  if (s.includes('action') || s.includes('ci/cd')) badges.push({ name: 'CI/CD' })
  if (badges.length === 0) badges.push({ name: 'Fullstack' })
  return badges
}

const setFilter = (catId: string) => {
  activeFilter.value = catId
  activeSlideIndex.value = 0
  if (swiperInstance.value) {
    swiperInstance.value.slideTo(0)
  }
}

const onSwiperInit = (swiper: any) => {
  swiperInstance.value = swiper
}

const onSlideChange = (swiper: any) => {
  activeSlideIndex.value = swiper.realIndex || 0
}

const slidePrev = () => {
  if (swiperInstance.value) swiperInstance.value.slidePrev()
}

const slideNext = () => {
  if (swiperInstance.value) swiperInstance.value.slideNext()
}

const breakpoints = {
  320: {
    slidesPerView: 1,
    spaceBetween: 16
  },
  768: {
    slidesPerView: 2,
    spaceBetween: 24
  },
  1180: {
    slidesPerView: 3,
    spaceBetween: 28
  }
}
</script>

<template>
  <section id="projects" class="min-h-screen py-20 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip">
    <div class="max-w-7xl mx-auto">

      <!-- Section Title (GSAP disabled for Projects section) -->
      <section-title
        :badge="$t('project.badge')"
        :subtitle="$t('project.summary')"
        :animated="false"
      >
        {{ $t('project.title') }}
      </section-title>

      <!-- Filter Controls & Slider Navigation Bar -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 mb-10 w-full">

        <!-- Category Filter Pills -->
        <div class="flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-2xl glass-panel w-full sm:w-auto border border-base-content/10">
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            @click="setFilter(cat.id)"
            class="px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium transition-all duration-300 cursor-pointer flex items-center gap-1.5"
            :class="[
              activeFilter === cat.id
                ? 'bg-primary text-primary-content hover:bg-primary/90 border border-primary shadow-sm font-bold'
                : 'text-base-content/70 hover:text-base-content hover:bg-base-content/5'
            ]"
          >
            <span>{{ cat.label }}</span>
            <span class="text-[10px] px-1.5 py-0.2 rounded-md" :class="activeFilter === cat.id ? 'bg-primary-content/15 text-primary-content' : 'bg-base-content/10 text-base-content/60'">
              {{ cat.count }}
            </span>
          </button>
        </div>

        <!-- Right Side: Slide Counter & Nav Controls -->
        <div class="flex items-center gap-3 self-end sm:self-auto">
          <!-- Slide Counter -->
          <div class="px-3.5 py-1.5 rounded-xl glass-panel flex items-center gap-2 border border-base-content/10 text-xs font-mono font-bold text-base-content/70">
            <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            <span>
              <span class="text-base-content">{{ String(activeSlideIndex + 1).padStart(2, '0') }}</span>
              <span class="mx-1 text-base-content/30">/</span>
              <span>{{ String(filteredProjects.length).padStart(2, '0') }}</span>
            </span>
          </div>

          <!-- Glass Prev / Next Arrows -->
          <div class="flex items-center gap-1.5 p-1 rounded-2xl glass-panel border border-base-content/10 shadow-sm">
            <button
              type="button"
              @click="slidePrev"
              class="w-8 h-8 rounded-xl hover:bg-primary/10 hover:border-primary/30 text-base-content/80 hover:text-primary flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95"
              aria-label="Previous Slide"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="m15 18-6-6 6-6"/>
              </svg>
            </button>
            <button
              type="button"
              @click="slideNext"
              class="w-8 h-8 rounded-xl hover:bg-primary/10 hover:border-primary/30 text-base-content/80 hover:text-primary flex items-center justify-center transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95"
              aria-label="Next Slide"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </button>
          </div>
        </div>

      </div>

      <!-- Project Swiper Slider -->
      <div class="relative w-full">
        <swiper
          class="w-full overflow-visible py-4"
          :grabCursor="true"
          :slidesPerView="1"
          :pagination="{ clickable: true }"
          :breakpoints="breakpoints"
          :modules="[SwiperPagination]"
          @swiper="onSwiperInit"
          @slideChange="onSlideChange"
        >
          <swiper-slide
            v-for="(project, index) in filteredProjects"
            :key="'slider-item-' + index"
            class="!h-auto pb-14 flex flex-col"
          >
            <!-- Project Card Container -->
            <div class="flex-1 w-full rounded-3xl glass-card overflow-hidden flex flex-col justify-between group relative border border-base-content/10 hover:border-base-content/20 transition-all duration-500 hover:-translate-y-2 shadow-md select-none">

              <!-- Ambient Corner Glow & Glowing Top Line -->
              <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div class="absolute -top-16 -right-16 w-36 h-36 bg-base-content/5 rounded-full blur-2xl group-hover:bg-base-content/10 transition-all duration-500 pointer-events-none"></div>

              <!-- Card Top Header: Terminal Controls & Meta Badges -->
              <div class="px-5 py-3.5 bg-base-200/80 border-b border-base-content/10 flex items-center justify-between gap-3 shrink-0 backdrop-blur-xl">
                <!-- Mac-Style Window Dots -->
                <div class="flex items-center space-x-1.5">
                  <span class="w-2.5 h-2.5 rounded-full bg-base-content/30 inline-block"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-base-content/20 inline-block"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-base-content/10 inline-block"></span>
                </div>

                <!-- Category & Project ID Badges -->
                <div class="flex items-center gap-2">
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded-md glass-panel text-base-content/70 border border-base-content/10 font-semibold">
                    {{ getProjectCategoryLabel(project) }}
                  </span>
                  <span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-base-200 text-base-content/70 border border-base-content/10 font-bold">
                    PROJ_#{{ String(index + 1).padStart(2, '0') }}
                  </span>
                </div>
              </div>

              <!-- Card Main Body -->
              <div class="p-6 sm:p-7 flex-1 flex flex-col justify-between">

                <div class="space-y-3">
                  <!-- Project Title -->
                  <h3 class="text-xl sm:text-2xl font-heading font-black text-base-content transition-colors leading-snug">
                    {{ project.title }}
                  </h3>

                  <!-- Project Narrative Summary -->
                  <p class="text-sm font-sans text-base-content/80 leading-relaxed font-normal">
                    {{ project.summary }}
                  </p>
                </div>

                <!-- Dynamic Tech Stack Badges -->
                <div class="pt-4 mt-4 border-t border-base-content/10">
                  <div class="text-[10px] font-mono uppercase text-base-content/50 mb-2.5 tracking-wider font-semibold">
                    {{ $t('project.tech_stack_label') }}
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <span
                      v-for="tech in getTechStack(project.title, project.summary)"
                      :key="tech.name"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-base-200/90 text-base-content/90 border border-base-content/10 text-xs font-mono group-hover:border-base-content/20 transition-all duration-300 hover:scale-105"
                    >
                      <span class="w-1.5 h-1.5 rounded-full shrink-0 shadow-xs bg-base-content/40"></span>
                      <span>{{ tech.name }}</span>
                    </span>
                  </div>
                </div>

              </div>

              <!-- Card Footer Action Buttons -->
              <div class="px-6 py-4 bg-base-200/60 border-t border-base-content/10 flex items-center justify-between gap-3 shrink-0">
                <!-- Source Code Link -->
                <a
                  v-if="project.source_code && !project.source_code.includes('#')"
                  :href="project.source_code"
                  target="_blank"
                  class="flex-1 py-2.5 px-3 rounded-xl glass-panel hover:bg-base-200 text-base-content/90 hover:text-primary font-mono text-xs flex items-center justify-center gap-1.5 transition-all duration-300 hover:border-primary/30 shadow-xs cursor-pointer active:scale-95"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-base-content/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>
                  </svg>
                  <span>{{ $t('project.button.source') }}</span>
                </a>
                <span v-else class="text-[11px] font-mono text-base-content/40 italic px-2 inline-flex items-center gap-1.5">
                  <UiIcon name="lock" class="w-3.5 h-3.5 shrink-0" />
                  {{ $t('project.proprietary') }}
                </span>

                <!-- Live Preview Link -->
                <a
                  v-if="project.link && !project.link.includes('#')"
                  :href="project.link"
                  target="_blank"
                  class="button-glass button-glass--compact flex-1 font-heading font-semibold text-xs flex items-center cursor-pointer"
                >
                  <span class="button-label">{{ $t('project.button.preview') }}</span>
                  <span class="button-icon" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M7 17 17 7M7 7h10v10"/>
                    </svg>
                  </span>
                </a>
              </div>

            </div>
          </swiper-slide>
        </swiper>
      </div>

    </div>
  </section>
</template>
