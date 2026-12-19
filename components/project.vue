<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const DEFAULT_PROJECT_IMAGE = '/images/project-default.svg'

const { tm, t } = useI18n()
const sectionRef = ref<HTMLElement | null>(null)
const pinStageRef = ref<HTMLElement | null>(null)
const viewportRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const progressBarRef = ref<HTMLElement | null>(null)

const activeFilter = ref('all')
const activeIndex = ref(0)

let activePinTrigger: ScrollTrigger | null = null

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
  if (category === 'fullstack') return has(s, 'fullstack', 'laravel', 'nuxt', 'vue', 'spring')
  if (category === 'desktop') return has(s, 'electron', 'masaüstü', 'desktop')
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
  if (has(s, 'electron', 'masaüstü', 'desktop')) return 'Desktop App'
  if (s.includes('fullstack') || (s.includes('laravel') && has(s, 'vue', 'nuxt'))) return 'Fullstack System'
  if (has(s, 'vue', 'nuxt', 'tailwind', 'pixel')) return 'Frontend & UI'
  if (has(s, 'laravel', 'spring', 'api', 'docker')) return 'Backend & API'
  return 'Web Application'
}

const filteredProjects = computed(() => {
  if (activeFilter.value === 'all') return projects.value
  return projects.value.filter(p => isCategory(p, activeFilter.value))
})

const hasValidLink = (url?: string) => Boolean(url && !url.includes('#'))

const getProjectImage = (project: any): string => {
  return project?.image && typeof project.image === 'string'
    ? project.image
    : DEFAULT_PROJECT_IMAGE
}

const getTechStack = (project: any): string[] => {
  if (Array.isArray(project?.tech_stack) && project.tech_stack.length > 0) {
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

const isFeaturedCard = (index: number) => activeFilter.value === 'all' && index === 0

const onCardPointerMove = (event: PointerEvent) => {
  if (event.pointerType === 'touch') return
  const card = event.currentTarget as HTMLElement | null
  if (!card) return
  const rect = card.getBoundingClientRect()
  card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
  card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}

const setFilter = (catId: string) => {
  if (activeFilter.value === catId) return
  activeFilter.value = catId
  activeIndex.value = 0
  if (viewportRef.value) {
    viewportRef.value.scrollLeft = 0
  }
}

const goToIndex = (idx: number) => {
  const maxIdx = Math.max(0, filteredProjects.value.length - 1)
  const clamped = Math.max(0, Math.min(maxIdx, idx))
  activeIndex.value = clamped

  if (activePinTrigger) {
    const progress = maxIdx > 0 ? clamped / maxIdx : 0
    const targetY = activePinTrigger.start + (activePinTrigger.end - activePinTrigger.start) * progress
    window.scrollTo({ top: targetY, behavior: 'smooth' })
    return
  }

  const viewport = viewportRef.value
  const track = trackRef.value
  if (!viewport || !track) return
  const cards = track.querySelectorAll<HTMLElement>('.project-card')
  const targetCard = cards[clamped]
  if (!targetCard) return
  viewport.scrollTo({ left: Math.max(0, targetCard.offsetLeft - 16), behavior: 'smooth' })
}

const goPrev = () => {
  if (activeIndex.value > 0) goToIndex(activeIndex.value - 1)
}

const goNext = () => {
  if (activeIndex.value < filteredProjects.value.length - 1) goToIndex(activeIndex.value + 1)
}

useGsapSection(
  sectionRef,
  ({ gsap: g, mm }) => {
    mm.add(
      {
        desktopHorizontal: '(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)',
        fallbackHorizontal: '(max-width: 1023px), (max-height: 679px), (prefers-reduced-motion: reduce)'
      },
      (context) => {
        const { desktopHorizontal, fallbackHorizontal } = context.conditions || {}
        const pinStage = pinStageRef.value
        const viewport = viewportRef.value
        const track = trackRef.value
        if (!pinStage || !viewport || !track) return

        const cards = Array.from(track.querySelectorAll<HTMLElement>('.project-card'))
        if (!cards.length) return

        if (desktopHorizontal) {
          const getDistance = () => Math.max(0, track.scrollWidth - viewport.clientWidth + 48)

          if (getDistance() > 24) {
            viewport.classList.add('projects-viewport--pinned')
            if (progressBarRef.value) {
              g.set(progressBarRef.value, { scaleX: 0.06, transformOrigin: 'left center' })
            }

            const horizontalTween = g.to(track, {
              x: () => -getDistance(),
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: pinStage,
                pin: true,
                pinSpacing: true,
                anticipatePin: 1,
                start: 'top top',
                end: () => `+=${Math.round(getDistance() * 1.05)}`,
                scrub: 0.65,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                  const maxIdx = Math.max(0, cards.length - 1)
                  activeIndex.value = Math.round(self.progress * maxIdx)
                  if (progressBarRef.value) {
                    g.set(progressBarRef.value, { scaleX: Math.max(0.06, self.progress) })
                  }
                }
              }
            })

            activePinTrigger = horizontalTween.scrollTrigger || null

            // Per-card GPU-only parallax & 3D depth-sweep linked to horizontal scroll
            cards.forEach((card, index) => {
              const img = card.querySelector<HTMLElement>('.project-card__img')
              if (img) {
                g.fromTo(
                  img,
                  { xPercent: -5, scale: 1.12 },
                  {
                    xPercent: 5,
                    scale: 1.12,
                    ease: 'none',
                    scrollTrigger: {
                      trigger: card,
                      containerAnimation: horizontalTween,
                      start: 'left right',
                      end: 'right left',
                      scrub: true
                    }
                  }
                )
              }

              if (index > 0) {
                g.fromTo(
                  card,
                  {
                    y: 20,
                    scale: 0.94,
                    rotateY: -6,
                    autoAlpha: 0.65,
                    transformPerspective: 1000
                  },
                  {
                    y: 0,
                    scale: 1,
                    rotateY: 0,
                    autoAlpha: 1,
                    ease: 'power2.out',
                    scrollTrigger: {
                      trigger: card,
                      containerAnimation: horizontalTween,
                      start: 'left 96%',
                      end: 'left 62%',
                      scrub: true
                    }
                  }
                )
              }
            })

            return () => {
              viewport.classList.remove('projects-viewport--pinned')
              activePinTrigger = null
              g.set([track, ...cards], { clearProps: 'transform,opacity,visibility' })
              const imgs = track.querySelectorAll<HTMLElement>('.project-card__img')
              if (imgs.length) g.set(imgs, { clearProps: 'transform' })
            }
          } else {
            // Few cards fit inside the desktop viewport — no pin needed
            activePinTrigger = null
            if (progressBarRef.value) {
              g.set(progressBarRef.value, { scaleX: 1, transformOrigin: 'left center' })
            }
            g.fromTo(
              cards,
              { x: 36, autoAlpha: 0 },
              {
                x: 0,
                autoAlpha: 1,
                duration: 0.45,
                stagger: 0.06,
                ease: 'power3.out',
                clearProps: 'transform,opacity,visibility'
              }
            )
            return () => {
              g.set(cards, { clearProps: 'transform,opacity,visibility' })
            }
          }
        }

        if (fallbackHorizontal) {
          activePinTrigger = null
          viewport.classList.remove('projects-viewport--pinned')

          const updateFromScroll = () => {
            const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth)
            const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, viewport.scrollLeft / maxScroll)) : 1
            const maxIdx = Math.max(0, cards.length - 1)
            activeIndex.value = Math.round(ratio * maxIdx)
            if (progressBarRef.value) {
              progressBarRef.value.style.transform = `scaleX(${Math.max(0.06, ratio)})`
            }
          }

          updateFromScroll()
          viewport.addEventListener('scroll', updateFromScroll, { passive: true })
          return () => {
            viewport.removeEventListener('scroll', updateFromScroll)
          }
        }
      }
    )
  },
  [activeFilter]
)
</script>

<template>
  <section ref="sectionRef" id="projects" class="py-16 sm:py-20 relative z-10 overflow-x-clip">
    <!-- Section Title (above pinned horizontal stage) -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
      <section-title
        :badge="$t('project.badge')"
        :subtitle="$t('project.summary')"
      >
        {{ $t('project.title') }}
      </section-title>
    </div>

    <!-- Pinned Horizontal Showcase Stage -->
    <div
      ref="pinStageRef"
      class="projects-pin-stage w-full pt-10 pb-8 sm:pt-14 sm:pb-10 lg:pt-20 flex flex-col justify-center"
    >
      <!-- Top Control Bar: Category Filters + Counter + Prev/Next -->
      <div class="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">

        <!-- Category Filter Pills -->
        <div class="flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl glass-panel w-full sm:w-auto border border-base-content/10">
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            @click="setFilter(cat.id)"
            class="px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium transition-all duration-300 cursor-pointer flex items-center gap-1.5"
            :class="[
              activeFilter === cat.id
                ? 'bg-primary text-primary-content hover:bg-primary/90 border border-primary shadow-sm font-bold'
                : 'text-base-content/70 hover:text-base-content hover:bg-base-content/5 border border-transparent'
            ]"
          >
            <span>{{ cat.label }}</span>
            <span
              class="text-[10px] px-1.5 py-0.2 rounded-md tabular-nums"
              :class="activeFilter === cat.id ? 'bg-primary-content/15 text-primary-content' : 'bg-base-content/10 text-base-content/60'"
            >
              {{ cat.count }}
            </span>
          </button>
        </div>

        <!-- Right Controls: Active Index Counter + Prev / Next Buttons -->
        <div class="flex items-center gap-2.5 shrink-0">
          <div class="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl glass-panel border border-base-content/10 text-xs font-mono font-bold tabular-nums text-base-content/70">
            <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true"></span>
            <span class="text-base-content">{{ String(activeIndex + 1).padStart(2, '0') }}</span>
            <span class="text-base-content/35">/</span>
            <span>{{ String(filteredProjects.length).padStart(2, '0') }}</span>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              @click="goPrev"
              :disabled="activeIndex === 0"
              :aria-label="$t('project.prev_project')"
              class="w-9 h-9 rounded-full glass-panel border border-base-content/10 flex items-center justify-center text-base-content/80 hover:text-primary hover:border-primary/35 transition-all duration-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:text-base-content/80 disabled:hover:border-base-content/10 active:scale-95"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6"/>
              </svg>
            </button>
            <button
              type="button"
              @click="goNext"
              :disabled="activeIndex >= filteredProjects.length - 1"
              :aria-label="$t('project.next_project')"
              class="w-9 h-9 rounded-full glass-panel border border-base-content/10 flex items-center justify-center text-base-content/80 hover:text-primary hover:border-primary/35 transition-all duration-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:text-base-content/80 disabled:hover:border-base-content/10 active:scale-95"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </button>
          </div>
        </div>

      </div>

      <!-- Horizontal Viewport & Track -->
      <div
        ref="viewportRef"
        class="projects-viewport w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 overflow-x-auto lg:overflow-hidden snap-x snap-mandatory py-3"
      >
        <div
          ref="trackRef"
          class="projects-track flex flex-nowrap items-stretch gap-6 lg:gap-8 w-max"
        >
          <article
            v-for="(project, index) in filteredProjects"
            :key="project.title"
            @pointermove="onCardPointerMove"
            class="project-card gsap-surface group relative rounded-3xl bg-base-200/95 border border-base-content/10 hover:border-primary/35 overflow-hidden shadow-md hover:shadow-xl flex flex-col w-[84vw] sm:w-[400px] md:w-[430px] lg:w-[460px] xl:w-[500px] shrink-0 snap-start will-change-transform"
          >
            <!-- Top Accent Hairline -->
            <div class="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20 pointer-events-none"></div>

            <!-- Image Preview Stage -->
            <div class="relative overflow-hidden bg-base-300/60 shrink-0 aspect-[16/10]">
              <img
                :src="getProjectImage(project)"
                :alt="project.title"
                loading="lazy"
                decoding="async"
                width="1200"
                height="750"
                class="project-card__img w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />

              <!-- Subtle Gradient Scrim -->
              <div class="absolute inset-0 bg-gradient-to-t from-base-200/75 via-transparent to-base-100/25 pointer-events-none"></div>

              <!-- Accessible Click Overlay for Live Projects -->
              <a
                v-if="hasValidLink(project.link)"
                :href="project.link"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`${project.title} - ${$t('project.button.preview')}`"
                class="absolute inset-0 z-10 cursor-pointer"
              ></a>

              <!-- Top-Left Floating Category (+ Featured) Badges -->
              <div class="absolute top-3.5 left-3.5 right-16 flex flex-wrap items-center gap-1.5 z-20 pointer-events-none">
                <span
                  v-if="isFeaturedCard(index)"
                  class="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-primary text-primary-content shadow-sm"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-primary-content/80"></span>
                  {{ $t('project.featured_badge') }}
                </span>
                <span class="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-full glass-panel text-base-content/90 border border-base-content/15">
                  {{ getProjectCategoryLabel(project) }}
                </span>
              </div>

              <!-- Top-Right Floating Index Pill -->
              <div class="absolute top-3.5 right-3.5 z-20 pointer-events-none">
                <span class="inline-block text-[11px] font-mono font-bold tabular-nums px-2.5 py-1 rounded-full glass-panel text-base-content/85 border border-base-content/15">
                  {{ String(index + 1).padStart(2, '0') }}
                </span>
              </div>

              <!-- Bottom-Left Live Indicator -->
              <div v-if="hasValidLink(project.link)" class="absolute bottom-3.5 left-3.5 z-20 pointer-events-none">
                <span class="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold px-2.5 py-1 rounded-full glass-panel text-base-content/90 border border-base-content/15">
                  <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                  {{ $t('project.live_label') }}
                </span>
              </div>
            </div>

            <!-- Content & Actions Column -->
            <div class="relative z-10 flex flex-col justify-between flex-1">
              <!-- Card Body -->
              <div class="flex-1 flex flex-col justify-between p-5 sm:p-6">
                <div class="space-y-2.5">
                  <h3 class="font-heading font-black text-xl text-base-content group-hover:text-primary transition-colors duration-300 leading-snug">
                    {{ project.title }}
                  </h3>
                  <p class="font-sans text-sm text-base-content/75 leading-relaxed font-normal">
                    {{ project.summary }}
                  </p>
                </div>

                <!-- Tech Stack Badges -->
                <div class="pt-4 mt-5 border-t border-base-content/10">
                  <div class="text-[10px] font-mono uppercase text-base-content/50 mb-2.5 tracking-wider font-semibold">
                    {{ $t('project.tech_stack_label') }}
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <DotChip
                      v-for="tech in getTechStack(project)"
                      :key="tech"
                    >
                      {{ tech }}
                    </DotChip>
                  </div>
                </div>
              </div>

              <!-- Card Footer Actions -->
              <div class="px-5 sm:px-6 py-4 bg-base-200/70 border-t border-base-content/10 flex items-center justify-between gap-3 shrink-0">
                <a
                  v-if="hasValidLink(project.source_code)"
                  :href="project.source_code"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex-1 py-2 px-3 rounded-xl glass-panel hover:bg-base-300/80 text-base-content/90 hover:text-primary font-mono text-xs flex items-center justify-center gap-1.5 transition-all duration-300 hover:border-primary/30 shadow-xs cursor-pointer active:scale-95"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-base-content/70 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>
                  </svg>
                  <span>{{ $t('project.button.source') }}</span>
                </a>
                <span v-else class="text-[11px] font-mono text-base-content/45 italic px-2 inline-flex items-center gap-1.5">
                  <UiIcon name="lock" class="w-3.5 h-3.5 shrink-0" />
                  {{ $t('project.proprietary') }}
                </span>

                <ButtonGlass
                  v-if="hasValidLink(project.link)"
                  :href="project.link"
                  target="_blank"
                  rel="noopener noreferrer"
                  :label="project.cta_label || $t('project.button.preview')"
                  class="button-glass--compact flex-1 font-heading font-semibold text-xs flex items-center cursor-pointer"
                />
              </div>
            </div>
          </article>
        </div>
      </div>

      <!-- Bottom Progress & Quick-Jump Rail -->
      <div class="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 mt-6 flex flex-col sm:flex-row items-center gap-4">
        <!-- Scrubbed Horizontal Progress Track -->
        <div class="w-full sm:flex-1 h-1 rounded-full bg-base-content/10 overflow-hidden" aria-hidden="true">
          <div
            ref="progressBarRef"
            class="h-full w-full bg-gradient-to-r from-primary via-accent to-primary origin-left will-change-transform rounded-full"
            style="transform: scaleX(0.06);"
          ></div>
        </div>

        <!-- Quick-Jump Segment Dots & Desktop Scroll Hint -->
        <div class="flex items-center gap-4 shrink-0">
          <div class="flex items-center gap-1.5" role="tablist" aria-label="Projects">
            <button
              v-for="(project, idx) in filteredProjects"
              :key="`dot-${project.title}`"
              type="button"
              role="tab"
              :aria-selected="activeIndex === idx"
              :aria-label="`${String(idx + 1).padStart(2, '0')} - ${project.title}`"
              @click="goToIndex(idx)"
              class="h-2 rounded-full transition-all duration-300 cursor-pointer"
              :class="activeIndex === idx ? 'w-7 bg-primary' : 'w-2 bg-base-content/25 hover:bg-base-content/50'"
            ></button>
          </div>

          <span class="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-mono text-base-content/55">
            <span>{{ $t('project.scroll_hint') }}</span>
            <span aria-hidden="true">→</span>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.projects-viewport {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.projects-viewport::-webkit-scrollbar {
  display: none;
}

.projects-viewport.projects-viewport--pinned {
  overflow: hidden;
  scroll-snap-type: none;
}

.project-card {
  --spot-x: 50%;
  --spot-y: 50%;
}

.project-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(
    420px circle at var(--spot-x) var(--spot-y),
    color-mix(in srgb, var(--color-primary) 11%, transparent),
    transparent 65%
  );
  opacity: 0;
  transition: opacity 0.35s ease;
  pointer-events: none;
  z-index: 5;
}

@media (hover: hover) and (pointer: fine) {
  .project-card:hover::before {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .project-card::before {
    display: none;
  }
}
</style>
