<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

const { tm, t, locale } = useI18n()
const activeFilter = ref('all')
const activeIndex = ref(0)
const modalOpen = ref(false)
const modalPanelRef = ref<HTMLElement | null>(null)
let lastFocusedEl: HTMLElement | null = null

const projects = computed(() => {
  const p = tm('project.items')
  return Array.isArray(p) ? p : []
})

const text = (p: any) => `${p?.title || ''} ${p?.summary || ''}`.toLowerCase()
const has = (s: string, ...words: string[]) => words.some(w => s.includes(w))

const isCategory = (project: any, category: string) => {
  if (category === 'all') return true
  if (project?.category) return project.category === category
  const s = text(project)
  if (category === 'fullstack') return has(s, 'fullstack', 'laravel', 'nuxt', 'vue')
  if (category === 'desktop') return has(s, 'tauri', 'electron', 'rust', 'desktop', 'masaüstü')
  return true
}

const categories = computed(() =>
  ['all', 'fullstack', 'desktop'].map(id => ({
    id,
    label: t(`project.categories.${id}`),
    count: projects.value.filter(p => isCategory(p, id)).length
  }))
)

const getProjectCategoryLabel = (project: any) => {
  if (project?.category_label) return project.category_label
  const s = text(project)
  if (s.includes('fullstack') || (s.includes('laravel') && has(s, 'vue', 'nuxt'))) return 'Fullstack System'
  if (has(s, 'tauri', 'electron', 'rust')) return 'Desktop App'
  return 'Web Application'
}

const filteredProjects = computed(() => {
  if (activeFilter.value === 'all') return projects.value
  return projects.value.filter(p => isCategory(p, activeFilter.value))
})

const stageItems = computed(() =>
  filteredProjects.value.map((p: any) => ({
    title: p?.title || '',
    image: p?.image || '',
    categoryLabel: getProjectCategoryLabel(p)
  }))
)

const activeProject = computed(() => {
  return filteredProjects.value[activeIndex.value] || filteredProjects.value[0] || null
})

const getTechStack = (project: any): string[] => {
  if (Array.isArray(project?.tech_stack) && project.tech_stack.length) {
    return project.tech_stack
  }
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

const formatUrl = (url?: string) => {
  if (!url) return ''
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
}

const selectProject = (idx: number) => {
  const total = filteredProjects.value.length
  if (!total) return
  activeIndex.value = ((idx % total) + total) % total
}

const onStageIndexChange = (idx: number) => {
  selectProject(idx)
}

const prevProject = () => {
  const total = filteredProjects.value.length
  if (!total) return
  activeIndex.value = (activeIndex.value - 1 + total) % total
}

const nextProject = () => {
  const total = filteredProjects.value.length
  if (!total) return
  activeIndex.value = (activeIndex.value + 1) % total
}

const setFilter = (catId: string) => {
  activeFilter.value = catId
  activeIndex.value = 0
}

const openModal = () => {
  if (import.meta.client && document.activeElement instanceof HTMLElement) {
    lastFocusedEl = document.activeElement
  }
  modalOpen.value = true
}

const closeModal = () => {
  modalOpen.value = false
}

const onStageKeydown = (e: KeyboardEvent) => {
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    nextProject()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prevProject()
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (e.target === e.currentTarget) {
      e.preventDefault()
      openModal()
    }
  }
}

watch(modalOpen, async (open) => {
  if (!import.meta.client) return
  document.documentElement.style.overflow = open ? 'hidden' : ''
  if (open) {
    await nextTick()
    modalPanelRef.value?.focus()
  } else if (lastFocusedEl) {
    const target = lastFocusedEl
    lastFocusedEl = null
    await nextTick()
    target.focus({ preventScroll: true })
  }
})

// Modal keyboard navigation & focus trap
const onKeydown = (e: KeyboardEvent) => {
  if (!modalOpen.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    closeModal()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    nextProject()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prevProject()
  } else if (e.key === 'Tab' && modalPanelRef.value) {
    const focusables = modalPanelRef.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
    if (!focusables.length) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === modalPanelRef.value)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (import.meta.client) {
    document.documentElement.style.overflow = ''
  }
})
</script>

<template>
  <section id="projects" class="min-h-screen py-20 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip flex flex-col justify-center">
    <!-- Category-Morphing Three.js 3D Backdrop -->
    <ProjectsThreeCanvas :category="activeFilter" :active-index="activeIndex" class="opacity-45" />

    <div class="max-w-7xl mx-auto w-full relative z-10">

      <!-- Section Title (GSAP disabled for Projects section) -->
      <section-title
        :badge="$t('project.badge')"
        :subtitle="$t('project.summary')"
        :animated="false"
      >
        {{ $t('project.title') }}
      </section-title>

      <!-- Filter Controls & Slider Navigation Bar -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 mb-4 w-full">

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
          @prev="prevProject"
          @next="nextProject"
        />

      </div>

      <!-- Centerpiece: Full-Width 3D Radial Rotating Gallery -->
      <div
        tabindex="0"
        role="region"
        :aria-label="locale === 'tr' ? '3B Proje Galerisi (Sol/Sağ ok tuşları ile gezinin, detaylar için Enter)' : '3D Project Carousel (Use Left/Right arrows to spin, Enter for details)'"
        @keydown="onStageKeydown"
        class="relative w-full rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <ProjectsWebglStage
          :items="stageItems"
          :active-index="activeIndex"
          @update:active-index="onStageIndexChange"
          @inspect="openModal"
        />

        <!-- Floating Desktop Edge Rotation Arrows -->
        <button
          v-if="filteredProjects.length > 1"
          type="button"
          @click="prevProject"
          :aria-label="$t('project.prev_project')"
          class="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full glass-panel bg-base-100/80 hover:bg-primary text-base-content hover:text-primary-content border border-base-content/15 hover:border-primary items-center justify-center shadow-lg transition-all duration-200 cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>

        <button
          v-if="filteredProjects.length > 1"
          type="button"
          @click="nextProject"
          :aria-label="$t('project.next_project')"
          class="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full glass-panel bg-base-100/80 hover:bg-primary text-base-content hover:text-primary-content border border-base-content/15 hover:border-primary items-center justify-center shadow-lg transition-all duration-200 cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>
      </div>

      <!-- Compact Active Caption + Detail Modal Trigger Bar -->
      <div v-if="activeProject" class="mt-4 flex flex-col items-center gap-3 text-center">
        <div class="inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2 rounded-full glass-panel border border-base-content/12 shadow-sm">
          <span class="inline-flex items-center gap-2 text-sm font-heading font-bold text-base-content">
            <span class="w-2 h-2 rounded-full bg-primary"></span>
            <span>{{ activeProject.title }}</span>
          </span>
          <span class="text-base-content/25 hidden sm:inline">·</span>
          <button
            type="button"
            @click="openModal"
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-content hover:bg-primary/90 text-xs font-mono font-bold transition-all cursor-pointer shadow-xs"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
            </svg>
            <span>{{ locale === 'tr' ? 'Detaylar & Linkler' : 'Details & Links' }}</span>
          </button>
        </div>

        <div class="text-[11px] font-mono text-base-content/60 tracking-wide">
          {{
            locale === 'tr'
              ? 'Sürükleyerek döndür · Yan kartlara tıkla · Detaylar için öndeki resme tıkla'
              : 'Drag to rotate 3D · Click side cards · Click center image for details'
          }}
        </div>
      </div>

      <!-- Quick-Spin Radial Selector Strip -->
      <div class="flex flex-wrap items-center justify-center gap-2 mt-4">
        <button
          v-for="(project, index) in filteredProjects"
          :key="`pill-${activeFilter}-${project.title}-${index}`"
          type="button"
          @click="selectProject(index)"
          class="px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-200 cursor-pointer flex items-center gap-2 border"
          :class="
            activeIndex === index
              ? 'bg-primary text-primary-content border-primary font-bold shadow-sm'
              : 'glass-panel text-base-content/75 border-base-content/10 hover:text-base-content hover:border-primary/40'
          "
        >
          <span class="opacity-70">{{ String(index + 1).padStart(2, '0') }}</span>
          <span>{{ project.title }}</span>
        </button>
      </div>

      <!-- SSR / SEO Crawlable Projects Directory (keeps all project content & ButtonGlass links in SSR HTML) -->
      <div class="sr-only" aria-label="Projects directory">
        <article v-for="(project, index) in filteredProjects" :key="`ssr-${index}`">
          <h3>{{ project.title }}</h3>
          <p>{{ project.summary }}</p>
          <ButtonGlass
            v-if="project.link && !project.link.includes('#')"
            :href="project.link"
            target="_blank"
            :label="project.cta_label || $t('project.button.preview')"
            class="button-glass--compact font-heading font-semibold text-xs inline-flex items-center"
          />
        </article>
      </div>

    </div>

    <!-- Cinematic Animated Project Showcase Modal -->
    <Teleport to="body">
      <Transition name="project-modal">
        <div
          v-if="modalOpen && activeProject"
          role="dialog"
          aria-modal="true"
          :aria-label="activeProject.title"
          class="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 lg:p-10"
          @click.self="closeModal"
        >
          <div
            ref="modalPanelRef"
            tabindex="-1"
            class="project-modal-panel relative max-w-5xl w-full max-h-[90vh] overflow-y-auto rounded-3xl glass-card bg-base-100/95 border border-base-content/15 shadow-2xl focus:outline-hidden"
          >
            <!-- Top Modal Bar -->
            <div class="sticky top-0 z-20 px-5 sm:px-7 py-4 bg-base-100/90 backdrop-blur-md border-b border-base-content/10 flex items-center justify-between gap-4">
              <div class="flex flex-wrap items-center gap-2.5">
                <span class="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-base-200 text-base-content/85 border border-base-content/10">
                  PROJ_#{{ String(activeIndex + 1).padStart(2, '0') }} / {{ String(filteredProjects.length).padStart(2, '0') }}
                </span>
                <span class="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-base-content/80 px-2.5 py-0.5 rounded-md glass-panel border border-base-content/10">
                  <span class="w-1.5 h-1.5 rounded-full bg-primary"></span>
                  <span>{{ getProjectCategoryLabel(activeProject) }}</span>
                </span>
              </div>

              <div class="flex items-center gap-2">
                <button
                  v-if="filteredProjects.length > 1"
                  type="button"
                  @click="prevProject"
                  class="w-9 h-9 rounded-full glass-panel hover:bg-primary text-base-content hover:text-primary-content border border-base-content/15 flex items-center justify-center transition-colors cursor-pointer"
                  :aria-label="$t('project.prev_project')"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="15 18 9 12 15 6"/>
                  </svg>
                </button>
                <button
                  v-if="filteredProjects.length > 1"
                  type="button"
                  @click="nextProject"
                  class="w-9 h-9 rounded-full glass-panel hover:bg-primary text-base-content hover:text-primary-content border border-base-content/15 flex items-center justify-center transition-colors cursor-pointer"
                  :aria-label="$t('project.next_project')"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </button>
                <button
                  type="button"
                  @click="closeModal"
                  class="w-9 h-9 rounded-full glass-panel hover:bg-error/20 hover:text-error border border-base-content/15 flex items-center justify-center transition-colors cursor-pointer ml-1"
                  :aria-label="locale === 'tr' ? 'Kapat' : 'Close'"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            </div>

            <!-- Cross-fading Modal Inner Content (Side-by-Side Split: Fits Single Desktop Screen) -->
            <Transition name="modal-swap" mode="out-in">
              <div
                :key="activeProject.title"
                class="p-5 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center"
              >
                <!-- Left Column: Compact 16:9 Screenshot + Action Links -->
                <div class="lg:col-span-6 space-y-4">
                  <div class="relative w-full aspect-[16/9] max-h-[220px] sm:max-h-[260px] lg:max-h-[300px] rounded-2xl overflow-hidden bg-base-300/35 border border-base-content/10 shadow-md">
                    <div class="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/45 to-transparent pointer-events-none"></div>
                    <img
                      :src="activeProject.image"
                      :alt="activeProject.title"
                      class="w-full h-full object-contain"
                    />
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <ButtonGlass
                      v-if="activeProject.link && !activeProject.link.includes('#')"
                      :href="activeProject.link"
                      target="_blank"
                      :label="activeProject.cta_label || $t('project.button.preview')"
                      class="button-glass--compact w-full font-heading font-semibold text-xs flex items-center cursor-pointer"
                    />

                    <a
                      v-if="activeProject.source_code && !activeProject.source_code.includes('#')"
                      :href="activeProject.source_code"
                      target="_blank"
                      class="w-full py-2.5 px-4 rounded-xl glass-panel hover:bg-base-200 text-base-content/90 hover:text-primary font-mono text-xs flex items-center justify-center gap-1.5 transition-all duration-300 hover:border-primary/30 shadow-xs cursor-pointer active:scale-95"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-base-content/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>
                      </svg>
                      <span>{{ $t('project.button.source') }}</span>
                    </a>
                    <span v-else class="w-full py-2.5 px-3 rounded-xl bg-base-200/60 text-xs font-mono text-base-content/55 italic inline-flex items-center justify-center gap-1.5 border border-base-content/10">
                      <UiIcon name="lock" class="w-3.5 h-3.5 shrink-0" />
                      {{ $t('project.proprietary') }}
                    </span>
                  </div>

                  <a
                    v-if="activeProject.link && !activeProject.link.includes('#')"
                    :href="activeProject.link"
                    target="_blank"
                    class="w-full py-2 px-3 rounded-xl bg-base-200/45 hover:bg-base-200 text-[11px] font-mono text-base-content/75 hover:text-base-content border border-base-content/10 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span class="truncate">{{ formatUrl(activeProject.link) }}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 shrink-0 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                    </svg>
                  </a>
                </div>

                <!-- Right Column: Title, Summary & Tech Stack -->
                <div class="lg:col-span-6 space-y-4">
                  <h3 class="text-2xl sm:text-3xl font-heading font-black text-base-content leading-tight">
                    {{ activeProject.title }}
                  </h3>

                  <p class="text-sm sm:text-[14.5px] font-sans text-base-content/85 leading-relaxed">
                    {{ activeProject.summary }}
                  </p>

                  <div class="pt-3 border-t border-base-content/10">
                    <div class="text-[10px] font-mono uppercase text-base-content/55 mb-2.5 tracking-wider font-semibold">
                      {{ $t('project.tech_stack_label') }}
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                      <DotChip
                        v-for="tech in getTechStack(activeProject)"
                        :key="tech"
                      >
                        {{ tech }}
                      </DotChip>
                    </div>
                  </div>
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<style scoped>
.project-modal-enter-active {
  transition: opacity 0.32s ease;
}
.project-modal-leave-active {
  transition: opacity 0.24s ease;
}
.project-modal-enter-from,
.project-modal-leave-to {
  opacity: 0;
}

.project-modal-enter-active .project-modal-panel {
  transition: transform 0.42s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.32s ease;
}
.project-modal-leave-active .project-modal-panel {
  transition: transform 0.24s ease-in, opacity 0.2s ease-in;
}
.project-modal-enter-from .project-modal-panel {
  opacity: 0;
  transform: translateY(28px) scale(0.92) perspective(1200px) rotateX(6deg);
}
.project-modal-leave-to .project-modal-panel {
  opacity: 0;
  transform: translateY(16px) scale(0.96);
}

.modal-swap-enter-active,
.modal-swap-leave-active {
  transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
}
.modal-swap-enter-from {
  opacity: 0;
  transform: translateX(14px);
}
.modal-swap-leave-to {
  opacity: 0;
  transform: translateX(-14px);
}

@media (prefers-reduced-motion: reduce) {
  .project-modal-enter-active,
  .project-modal-leave-active,
  .project-modal-enter-active .project-modal-panel,
  .project-modal-leave-active .project-modal-panel,
  .modal-swap-enter-active,
  .modal-swap-leave-active {
    transition: none;
  }
  .project-modal-enter-from .project-modal-panel,
  .project-modal-leave-to .project-modal-panel,
  .modal-swap-enter-from,
  .modal-swap-leave-to {
    transform: none;
  }
}
</style>
