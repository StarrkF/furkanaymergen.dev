<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'

const { t } = useI18n()

const props = defineProps<{
  data: any[]
}>()

const emit = defineEmits<{
  (e: 'scroll-motion', payload: { progress: number; velocity: number }): void
}>()

const timelineRootRef = ref<HTMLElement | null>(null)
const viewportRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const spineFillRef = ref<HTMLElement | null>(null)
const spineSparkRef = ref<HTMLElement | null>(null)
const progressBarRef = ref<HTMLElement | null>(null)

const activeIndex = ref(0)

// Lightweight desktop drag-to-scroll state
let isDragging = false
let dragStartX = 0
let dragStartScrollLeft = 0
let lastScrollLeft = 0
let lastScrollTs = 0
let decayTimer: ReturnType<typeof setTimeout> | null = null

const formatDate = (date: any) => {
  if (!date) return t('experience.present')
  const d = new Date(date)
  if (isNaN(d.getTime())) return String(date)
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const year = d.getFullYear()
  return `${month}.${year}`
}

const getYearRange = (startDate: any, endDate: any) => {
  const start = new Date(startDate)
  const startYear = isNaN(start.getTime()) ? String(startDate || '') : String(start.getFullYear())
  if (!endDate) {
    return {
      primary: `${startYear} — ${t('experience.present')}`,
      isCurrent: true
    }
  }
  const end = new Date(endDate)
  const endYear = isNaN(end.getTime()) ? String(endDate) : String(end.getFullYear())
  if (startYear === endYear) {
    return { primary: startYear, isCurrent: false }
  }
  return { primary: `${startYear} — ${endYear}`, isCurrent: false }
}

const getYearMonthDifference = (startDate: any, endDate: any) => {
  const start = new Date(startDate)
  const end = endDate ? new Date(endDate) : new Date()
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return ''

  let totalMonths =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth())

  if (end.getDate() < start.getDate()) {
    totalMonths--
  }

  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12

  let result = ''
  if (years > 0) result += years + t('experience.year_suffix')
  if (months > 0) result += months + t('experience.month_suffix')
  return result.trim() || t('experience.less_than_month')
}

const processedData = computed(() => {
  if (!props.data || !Array.isArray(props.data)) return []
  return props.data.map(item => {
    const yearRange = getYearRange(item.start_date, item.end_date)
    return {
      ...item,
      format_start_date: formatDate(item.start_date),
      format_end_date: formatDate(item.end_date),
      month_difference: getYearMonthDifference(item.start_date, item.end_date),
      year_primary: yearRange.primary,
      is_current: yearRange.isCurrent
    }
  })
})

const syncScrollProgress = () => {
  const viewport = viewportRef.value
  if (!viewport) return
  const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth)
  const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, viewport.scrollLeft / maxScroll)) : 1
  const maxIdx = Math.max(0, processedData.value.length - 1)
  activeIndex.value = maxScroll > 0 ? Math.round(ratio * maxIdx) : 0
  if (progressBarRef.value) {
    progressBarRef.value.style.transform = `scaleX(${Math.max(0.08, ratio)})`
  }

  const now = performance.now()
  const dt = Math.max(16, now - lastScrollTs)
  const dx = viewport.scrollLeft - lastScrollLeft
  const velocity = lastScrollTs === 0 ? 0 : Math.max(-2.2, Math.min(2.2, (dx / dt) * 1.6))
  lastScrollLeft = viewport.scrollLeft
  lastScrollTs = now

  emit('scroll-motion', { progress: ratio, velocity })
  if (decayTimer) clearTimeout(decayTimer)
  decayTimer = setTimeout(() => {
    emit('scroll-motion', { progress: ratio, velocity: 0 })
  }, 140)
}

const goToIndex = (idx: number) => {
  const maxIdx = Math.max(0, processedData.value.length - 1)
  const clamped = Math.max(0, Math.min(maxIdx, idx))
  activeIndex.value = clamped

  const viewport = viewportRef.value
  const track = trackRef.value
  if (!viewport || !track) return
  const items = track.querySelectorAll<HTMLElement>('.timeline-item')
  const target = items[clamped]
  if (!target) return
  viewport.scrollTo({ left: Math.max(0, target.offsetLeft - 4), behavior: 'smooth' })
}

const goPrev = () => {
  if (activeIndex.value > 0) goToIndex(activeIndex.value - 1)
}

const goNext = () => {
  if (activeIndex.value < processedData.value.length - 1) goToIndex(activeIndex.value + 1)
}

const onPointerDown = (event: PointerEvent) => {
  if (event.pointerType === 'touch' || event.button !== 0) return
  const target = event.target as HTMLElement | null
  if (target?.closest('a, button')) return
  const viewport = viewportRef.value
  if (!viewport) return
  isDragging = true
  dragStartX = event.clientX
  dragStartScrollLeft = viewport.scrollLeft
  viewport.classList.add('timeline-viewport--dragging')
}

const onPointerMove = (event: PointerEvent) => {
  if (!isDragging) return
  const viewport = viewportRef.value
  if (!viewport) return
  const dx = event.clientX - dragStartX
  viewport.scrollLeft = dragStartScrollLeft - dx
}

const onPointerUp = () => {
  if (!isDragging) return
  isDragging = false
  viewportRef.value?.classList.remove('timeline-viewport--dragging')
}

const onWheel = (event: WheelEvent) => {
  const viewport = viewportRef.value
  if (!viewport) return
  if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
  const maxScroll = viewport.scrollWidth - viewport.clientWidth
  if (maxScroll <= 1) return

  const canScrollRight = event.deltaY > 0 && viewport.scrollLeft < maxScroll - 1
  const canScrollLeft = event.deltaY < 0 && viewport.scrollLeft > 1
  if (!canScrollRight && !canScrollLeft) return

  event.preventDefault()
  viewport.scrollLeft += event.deltaY
}

watch(
  () => props.data,
  () => {
    activeIndex.value = 0
    if (viewportRef.value) {
      viewportRef.value.scrollLeft = 0
      requestAnimationFrame(syncScrollProgress)
    }
  }
)

onMounted(() => {
  const viewport = viewportRef.value
  if (viewport) {
    viewport.addEventListener('scroll', syncScrollProgress, { passive: true })
    requestAnimationFrame(syncScrollProgress)
  }
  window.addEventListener('pointerup', onPointerUp, { passive: true })
  window.addEventListener('pointercancel', onPointerUp, { passive: true })
})

onBeforeUnmount(() => {
  if (decayTimer) clearTimeout(decayTimer)
  viewportRef.value?.removeEventListener('scroll', syncScrollProgress)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
})

useGsapSection(
  timelineRootRef,
  ({ gsap, mm, root }) => {
    mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)'
      },
      (context) => {
        const { motion, desktop } = context.conditions || {}
        if (!motion) return

        const nodes = Array.from(root.querySelectorAll<HTMLElement>('.timeline-node'))
        const items = Array.from(root.querySelectorAll<HTMLElement>('.timeline-item'))

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: 'top 84%',
            once: true
          }
        })

        if (spineFillRef.value) {
          tl.fromTo(
            spineFillRef.value,
            { scaleX: 0 },
            { scaleX: 1, transformOrigin: 'left center', duration: 0.9, ease: 'power3.out' },
            0
          )
        }

        if (spineSparkRef.value) {
          tl.fromTo(
            spineSparkRef.value,
            { left: '0%', autoAlpha: 0.4 },
            { left: '100%', autoAlpha: 1, duration: 0.9, ease: 'power3.out' },
            0
          )
        }

        if (nodes.length) {
          tl.fromTo(
            nodes,
            { scale: 0.65, autoAlpha: 0.4 },
            {
              scale: 1,
              autoAlpha: 1,
              duration: 0.5,
              stagger: 0.08,
              ease: 'back.out(2)',
              onStart: () => {
                nodes.forEach(n => n.classList.add('timeline-node--ignited'))
              }
            },
            0.08
          )
        }

        items.forEach((item, index) => {
          const isEven = index % 2 === 0
          const card = item.querySelector<HTMLElement>('.timeline-card-wrap')
          const year = item.querySelector<HTMLElement>('.timeline-year-wrap')
          const delay = 0.1 + index * 0.08

          if (card) {
            tl.fromTo(
              card,
              desktop
                ? { y: isEven ? -22 : 22, autoAlpha: 0 }
                : { x: 28, autoAlpha: 0 },
              {
                x: 0,
                y: 0,
                autoAlpha: 1,
                duration: 0.6,
                ease: 'power3.out',
                clearProps: 'transform,opacity,visibility'
              },
              delay
            )
          }

          if (year) {
            tl.fromTo(
              year,
              desktop
                ? { y: isEven ? 12 : -12, autoAlpha: 0 }
                : { autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.5,
                ease: 'power2.out',
                clearProps: 'transform,opacity,visibility'
              },
              delay + 0.06
            )
          }
        })
      }
    )
  },
  [() => props.data]
)
</script>

<template>
  <div ref="timelineRootRef" class="relative w-full">
    <!-- Top Control Strip: Milestone Dots + Progress Bar + Counter + Prev/Next -->
    <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
      <div class="flex items-center gap-3 flex-1 min-w-[200px]">
        <!-- Clickable Milestone Dots -->
        <div class="flex items-center gap-1.5 shrink-0" role="tablist" aria-label="Timeline items">
          <button
            v-for="(item, idx) in processedData"
            :key="`tl-dot-${idx}`"
            type="button"
            role="tab"
            :aria-selected="activeIndex === idx"
            :aria-label="`${String(idx + 1).padStart(2, '0')} - ${item.title}`"
            @click="goToIndex(idx)"
            class="h-2 rounded-full transition-all duration-300 cursor-pointer"
            :class="activeIndex === idx ? 'w-7 bg-primary' : 'w-2 bg-base-content/25 hover:bg-base-content/50'"
          ></button>
        </div>

        <!-- Thin Horizontal Scroll Progress Bar -->
        <div class="flex-1 max-w-xs h-1 rounded-full bg-base-content/10 overflow-hidden" aria-hidden="true">
          <div
            ref="progressBarRef"
            class="h-full w-full bg-linear-to-r from-primary via-accent to-primary origin-left will-change-transform rounded-full"
            style="transform: scaleX(0.08);"
          ></div>
        </div>
      </div>

      <!-- Counter & Prev/Next Buttons -->
      <div class="flex items-center gap-2.5 shrink-0">
        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl glass-panel border border-base-content/10 text-xs font-mono font-bold tabular-nums text-base-content/70">
          <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true"></span>
          <span class="text-base-content">{{ String(activeIndex + 1).padStart(2, '0') }}</span>
          <span class="text-base-content/35">/</span>
          <span>{{ String(processedData.length).padStart(2, '0') }}</span>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            @click="goPrev"
            :disabled="activeIndex === 0"
            :aria-label="$t('experience.prev')"
            class="w-9 h-9 rounded-full glass-panel border border-base-content/10 flex items-center justify-center text-base-content/80 hover:text-primary hover:border-primary/35 transition-all duration-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:text-base-content/80 disabled:hover:border-base-content/10 active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </button>
          <button
            type="button"
            @click="goNext"
            :disabled="activeIndex >= processedData.length - 1"
            :aria-label="$t('experience.next')"
            class="w-9 h-9 rounded-full glass-panel border border-base-content/10 flex items-center justify-center text-base-content/80 hover:text-primary hover:border-primary/35 transition-all duration-200 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:text-base-content/80 disabled:hover:border-base-content/10 active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m9 18 6-6-6-6"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Horizontal Scrollable Timeline Viewport -->
    <div
      ref="viewportRef"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @wheel="onWheel"
      class="timeline-viewport w-full overflow-x-auto snap-x snap-mandatory md:snap-none py-2 cursor-grab active:cursor-grabbing"
    >
      <div
        ref="trackRef"
        class="relative flex flex-nowrap items-stretch gap-5 lg:gap-6 w-max py-4 px-1"
      >
        <!-- Horizontal Multi-Layer Laser Conduit (Top on mobile, Center on md+) -->
        <div class="absolute left-0 right-0 top-[36px] md:top-1/2 md:-translate-y-1/2 h-1.5 pointer-events-none" aria-hidden="true">
          <div class="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-base-content/15 rounded-full"></div>
          <!-- Soft Outer Laser Glow Sheath -->
          <div class="laser-conduit-glow absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-linear-to-r from-primary/35 via-accent/70 to-primary/35 blur-[4px] rounded-full"></div>
          <!-- Crisp Core Beam -->
          <div
            ref="spineFillRef"
            class="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2.5px] bg-linear-to-r from-primary via-accent to-primary rounded-full origin-left will-change-transform shadow-[0_0_14px_color-mix(in_srgb,var(--color-primary)_65%,transparent)]"
          ></div>
          <!-- Traveling Photon Laser Packets (clipped inside track) -->
          <div class="absolute inset-0 overflow-hidden rounded-full">
            <div class="laser-packet"></div>
            <div class="laser-packet laser-packet--secondary"></div>
          </div>
          <!-- Traveling Ignition Spark -->
          <div
            ref="spineSparkRef"
            class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary shadow-[0_0_18px_var(--color-primary)]"
          ></div>
        </div>

        <!-- Horizontal Alternating Milestone Columns -->
        <article
          v-for="(item, index) in processedData"
          :key="`${item.start_date}-${index}`"
          class="timeline-item relative flex flex-col md:grid md:grid-rows-[1fr_84px_1fr] w-[84vw] sm:w-[370px] lg:w-[400px] shrink-0 snap-start"
        >
          <!-- 1. Spine Node & Vertical Laser Stem -->
          <div class="relative h-10 md:h-[84px] flex items-center justify-start md:justify-center pl-6 md:pl-0 md:row-start-2">
            <!-- Vertical Laser Conduit Stem to Card (md+) -->
            <div
              class="laser-stem hidden md:flex flex-col items-center absolute left-1/2 -translate-x-1/2 w-[3px] h-[42px] pointer-events-none overflow-hidden"
              :class="index % 2 === 0 ? 'bottom-1/2' : 'top-1/2'"
              aria-hidden="true"
            >
              <div
                class="w-full h-full rounded-full shadow-[0_0_10px_color-mix(in_srgb,var(--color-primary)_60%,transparent)]"
                :class="index % 2 === 0
                  ? 'bg-linear-to-t from-primary via-accent to-primary/35'
                  : 'bg-linear-to-b from-primary via-accent to-primary/35'"
              ></div>
              <div
                class="laser-stem-pulse"
                :class="index % 2 === 0 ? 'laser-stem-pulse--up' : 'laser-stem-pulse--down'"
                :style="{ animationDelay: `${index * 0.45}s` }"
              ></div>
            </div>

            <!-- Glowing Card-Edge Laser Anchor Dot (md+) -->
            <div
              class="hidden md:block absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)] pointer-events-none z-20"
              :class="index % 2 === 0 ? 'top-0 -translate-y-1/2' : 'bottom-0 translate-y-1/2'"
              aria-hidden="true"
            ></div>

            <!-- Reactor Junction Milestone Node -->
            <div class="timeline-node relative w-9 h-9 md:w-10 md:h-10 rounded-full bg-base-100 border-2 border-base-content/25 flex items-center justify-center shadow-sm z-20 transition-[border-color,box-shadow] duration-500">
              <span
                v-if="activeIndex === index"
                class="laser-node-ring pointer-events-none absolute inset-0 rounded-full border border-primary"
                aria-hidden="true"
              ></span>
              <div class="w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_8px_var(--color-primary)]"></div>
            </div>
          </div>

          <!-- 2. Prominent Year / Date Callout (opposite card on md+) -->
          <div
            class="timeline-year-wrap flex flex-col mt-2 mb-3 pl-1 md:mt-0 md:mb-0 md:pl-0 md:items-center md:text-center will-change-transform"
            :class="index % 2 === 0
              ? 'md:row-start-3 md:self-start md:pt-3'
              : 'md:row-start-1 md:self-end md:pb-3'"
          >
            <div
              class="text-2xl sm:text-3xl font-heading font-black tracking-tight tabular-nums leading-none"
              :class="item.is_current ? 'text-primary' : 'text-base-content'"
            >
              {{ item.year_primary }}
            </div>

            <div class="mt-2 inline-flex flex-wrap items-center gap-1.5 px-3 py-1 rounded-full bg-base-200/95 border border-base-content/10 text-xs font-mono font-semibold text-base-content/75 shadow-xs">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-primary/80 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>
              </svg>
              <span>{{ item.format_start_date }} — {{ item.format_end_date }}</span>
              <span v-if="item.month_difference" class="text-base-content/35">·</span>
              <span v-if="item.month_difference" class="text-base-content/85">{{ item.month_difference }}</span>
            </div>
          </div>

          <!-- 3. Experience Card (alternates top / bottom on md+) -->
          <div
            class="timeline-card-wrap flex flex-col p-5 rounded-3xl glass-card bg-base-100/88 backdrop-blur-xl border border-base-content/14 hover:border-primary/40 group shadow-xl will-change-transform select-none"
            :class="index % 2 === 0
              ? 'md:row-start-1 md:self-end'
              : 'md:row-start-3 md:self-start'"
          >
            <!-- Card Header: Index & Status/Duration -->
            <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-base-content/10">
              <span class="text-xs font-mono font-bold tabular-nums text-base-content/50">
                {{ String(index + 1).padStart(2, '0') }}
              </span>

              <span v-if="item.month_difference" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-base-200 text-base-content/75 border border-base-content/10 text-[11px] font-mono font-medium">
                <span v-if="item.is_current" class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true"></span>
                <span>{{ item.month_difference }}</span>
              </span>
            </div>

            <!-- Role / School Title -->
            <h3 class="text-base sm:text-lg font-heading font-bold text-base-content group-hover:text-primary transition-colors mt-2.5 leading-snug">
              {{ item.title }}
            </h3>

            <!-- Compact Details List -->
            <ul v-if="item.details && item.details.length" class="mt-3 space-y-1.5">
              <li
                v-for="(detail, i) in item.details"
                :key="i"
                class="timeline-detail-item flex items-start gap-2 text-xs sm:text-sm font-sans text-base-content/80 leading-relaxed"
              >
                <span class="text-primary/80 text-xs mt-1 shrink-0">▹</span>
                <span>{{ detail }}</span>
              </li>
            </ul>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.timeline-viewport {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.timeline-viewport::-webkit-scrollbar {
  display: none;
}

.timeline-viewport--dragging {
  scroll-snap-type: none;
  scroll-behavior: auto;
}

.timeline-node--ignited {
  border-color: var(--color-primary);
  box-shadow: 0 0 18px color-mix(in srgb, var(--color-primary) 40%, transparent);
}

/* Horizontal Traveling Photon Laser Packets */
.laser-packet {
  position: absolute;
  top: 50%;
  left: 0;
  width: 140px;
  height: 4px;
  transform: translate3d(-160px, -50%, 0);
  border-radius: 9999px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, var(--color-primary) 85%, transparent) 55%,
    #ffffff 92%,
    transparent 100%
  );
  box-shadow: 0 0 14px color-mix(in srgb, var(--color-primary) 75%, transparent);
  animation: laserStream 3.4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  will-change: transform;
}

.laser-packet--secondary {
  width: 96px;
  opacity: 0.75;
  animation-duration: 4.8s;
  animation-delay: -2.1s;
}

@keyframes laserStream {
  0% {
    transform: translate3d(-160px, -50%, 0);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: translate3d(1720px, -50%, 0);
    opacity: 0;
  }
}

/* Vertical Node-to-Card Photon Bolts */
.laser-stem-pulse {
  position: absolute;
  left: 0;
  width: 100%;
  height: 18px;
  border-radius: 9999px;
  background: linear-gradient(180deg, transparent, #ffffff, var(--color-primary), transparent);
  box-shadow: 0 0 10px var(--color-primary);
  will-change: transform, opacity;
}

.laser-stem-pulse--up {
  bottom: 0;
  animation: stemLaserUp 2.2s ease-in-out infinite;
}

.laser-stem-pulse--down {
  top: 0;
  animation: stemLaserDown 2.2s ease-in-out infinite;
}

@keyframes stemLaserUp {
  0% {
    transform: translateY(10px);
    opacity: 0;
  }
  25% {
    opacity: 1;
  }
  85% {
    opacity: 0.9;
  }
  100% {
    transform: translateY(-48px);
    opacity: 0;
  }
}

@keyframes stemLaserDown {
  0% {
    transform: translateY(-10px);
    opacity: 0;
  }
  25% {
    opacity: 1;
  }
  85% {
    opacity: 0.9;
  }
  100% {
    transform: translateY(48px);
    opacity: 0;
  }
}

/* Active Milestone Reactor Ring */
.laser-node-ring {
  animation: nodePulse 2s cubic-bezier(0.2, 0.8, 0.2, 1) infinite;
}

@keyframes nodePulse {
  0% {
    transform: scale(1);
    opacity: 0.85;
  }
  100% {
    transform: scale(1.75);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .laser-packet,
  .laser-stem-pulse,
  .laser-node-ring {
    animation: none;
    opacity: 0;
  }
}
</style>
