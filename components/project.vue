<script setup lang="ts">
import { ref, computed } from 'vue'

const { tm, t } = useI18n()
const activeFilter = ref('all')
const { activeIndex, breakpoints, onSwiper, onSlideChange, prev, next } = useSwiperNav()

const projects = computed(() => {
  const p = tm('project.items')
  return Array.isArray(p) ? p : []
})

const text = (p: any) => `${p?.title || ''} ${p?.summary || ''}`.toLowerCase()
const has = (s: string, ...words: string[]) => words.some(w => s.includes(w))

const isCategory = (project: any, category: string) => {
  const s = text(project)
  if (category === 'all') return true
  if (category === 'fullstack') return has(s, 'fullstack', 'laravel', 'nuxt', 'vue')
  if (category === 'frontend') return has(s, 'vue', 'nuxt', 'tailwind', 'ui', 'pixel')
  if (category === 'backend') return has(s, 'laravel', 'spring', 'java', 'docker', 'api', 'kütüphane', 'library')
  return true
}

const categories = computed(() =>
  ['all', 'fullstack', 'frontend', 'backend'].map(id => ({
    id,
    label: t(`project.categories.${id}`),
    count: projects.value.filter(p => isCategory(p, id)).length
  }))
)

const getProjectCategoryLabel = (project: any) => {
  const s = text(project)
  if (s.includes('fullstack') || (s.includes('laravel') && has(s, 'vue', 'nuxt'))) return 'Fullstack System'
  if (has(s, 'vue', 'nuxt', 'tailwind', 'pixel')) return 'Frontend & UI'
  if (has(s, 'laravel', 'spring', 'api', 'docker')) return 'Backend & API'
  return 'Web Application'
}

const filteredProjects = computed(() => {
  if (activeFilter.value === 'all') return projects.value
  return projects.value.filter(p => isCategory(p, activeFilter.value))
})

const getTechStack = (project: any): string[] => {
  const s = text(project)
  const badges: string[] = []
  if (s.includes('laravel')) badges.push('Laravel')
  if (has(s, 'vue 3', 'vue')) badges.push('Vue 3')
  if (has(s, 'nuxt 3', 'nuxt')) badges.push('Nuxt 3')
  if (s.includes('spring')) badges.push('Spring Boot')
  if (s.includes('java') && !s.includes('script')) badges.push('Java')
  if (s.includes('docker')) badges.push('Docker')
  if (s.includes('tailwind')) badges.push('Tailwind')
  if (has(s, 'unity', 'c#')) badges.push('Unity C#')
  if (has(s, 'swagger', 'api', 'rest')) badges.push('REST API')
  if (has(s, 'action', 'ci/cd')) badges.push('CI/CD')
  if (badges.length === 0) badges.push('Fullstack')
  return badges
}

const setFilter = (catId: string) => {
  activeFilter.value = catId
  activeIndex.value = 0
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
        <SliderControls
          :current="activeIndex"
          :total="filteredProjects.length"
          @prev="prev"
          @next="next"
        />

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
          @swiper="onSwiper"
          @slideChange="onSlideChange"
        >
          <swiper-slide
            v-for="(project, index) in filteredProjects"
            :key="'slider-item-' + index"
            class="!h-auto pb-14 flex flex-col"
          >
            <!-- Project Card Container -->
            <SlideCard>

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
                    <DotChip
                      v-for="tech in getTechStack(project)"
                      :key="tech"
                      class="transition-all duration-300 hover:scale-105"
                    >
                      {{ tech }}
                    </DotChip>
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
                <ButtonGlass
                  v-if="project.link && !project.link.includes('#')"
                  :href="project.link"
                  target="_blank"
                  :label="$t('project.button.preview')"
                  class="button-glass--compact flex-1 font-heading font-semibold text-xs flex items-center cursor-pointer"
                />
              </div>

            </SlideCard>
          </swiper-slide>
        </swiper>
      </div>

    </div>
  </section>
</template>
