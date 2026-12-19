<script setup lang="ts">
import { ref, computed } from 'vue'

const { t } = useI18n()

const props = defineProps<{
  data: any[]
  type?: 'work' | 'edu'
}>()

const timelineRootRef = ref<HTMLElement | null>(null)
const spineFillRef = ref<HTMLElement | null>(null)
const spineSparkRef = ref<HTMLElement | null>(null)

const formatDate = (date: any) => {
  if (!date) return t('experience.present')
  const d = new Date(date)
  if (isNaN(d.getTime())) return String(date)
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const year = d.getFullYear()
  return `${month}.${year}`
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
    return {
      ...item,
      format_start_date: formatDate(item.start_date),
      format_end_date: formatDate(item.end_date),
      month_difference: getYearMonthDifference(item.start_date, item.end_date)
    }
  })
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

        // 1. Live Scrubbed Signal Spine & Traveling Spark Head
        if (spineFillRef.value) {
          const spineTl = gsap.timeline({
            scrollTrigger: {
              trigger: root,
              start: 'top 68%',
              end: 'bottom 68%',
              scrub: 0.4
            }
          })

          spineTl.fromTo(
            spineFillRef.value,
            { scaleY: 0 },
            { scaleY: 1, transformOrigin: 'top center', ease: 'none', duration: 1 },
            0
          )

          if (spineSparkRef.value) {
            spineTl.fromTo(
              spineSparkRef.value,
              { top: '0%', autoAlpha: 0.35 },
              { top: '100%', autoAlpha: 1, ease: 'none', duration: 1 },
              0
            )
          }
        }

        // 2. Threshold Node Ignition & Alternating Directional Card Reveals
        const items = root.querySelectorAll<HTMLElement>('.timeline-item')
        items.forEach((item, index) => {
          const node = item.querySelector<HTMLElement>('.timeline-node')
          const cardWrap = item.querySelector<HTMLElement>('.timeline-card-wrap')
          const details = item.querySelectorAll<HTMLElement>('.timeline-detail-item')

          const itemTl = gsap.timeline({
            scrollTrigger: {
              trigger: item,
              start: 'top 78%',
              toggleActions: 'play none none none'
            }
          })

          if (node) {
            itemTl.fromTo(
              node,
              { scale: 0.65, autoAlpha: 0.4 },
              {
                scale: 1,
                autoAlpha: 1,
                duration: 0.55,
                ease: 'back.out(2.2)',
                onStart: () => node.classList.add('timeline-node--ignited')
              },
              0
            )
          }

          if (cardWrap) {
            const xOffset = desktop ? (index % 2 === 0 ? -36 : 36) : 12
            itemTl.from(
              cardWrap,
              {
                x: xOffset,
                y: desktop ? 22 : 26,
                autoAlpha: 0,
                duration: desktop ? 0.75 : 0.65,
                ease: desktop ? 'expo.out' : 'power3.out'
              },
              0.06
            )
          }

          if (details.length) {
            itemTl.from(
              details,
              {
                y: 10,
                autoAlpha: 0,
                duration: 0.45,
                stagger: 0.045,
                ease: 'power2.out'
              },
              0.25
            )
          }
        })
      }
    )
  },
  [() => props.data, () => props.type]
)
</script>

<template>
  <div ref="timelineRootRef" class="relative max-w-5xl mx-auto py-6">
    <!-- Center Dual-Layer Glowing Signal Conduit -->
    <div class="absolute left-4 md:left-1/2 top-4 bottom-4 w-0.5 -translate-x-1/2 pointer-events-none" aria-hidden="true">
      <!-- Base dormant track -->
      <div class="absolute inset-0 bg-base-content/15 rounded-full"></div>
      <!-- Active scrubbed laser fill -->
      <div
        ref="spineFillRef"
        class="absolute inset-0 bg-linear-to-b from-primary via-accent to-primary rounded-full origin-top will-change-transform shadow-[0_0_12px_color-mix(in_srgb,var(--color-primary)_45%,transparent)]"
      ></div>
      <!-- Traveling energy spark head -->
      <div
        ref="spineSparkRef"
        class="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_14px_var(--color-primary)]"
      ></div>
    </div>

    <div class="space-y-8 sm:space-y-12">
      <div
        v-for="(item, index) in processedData"
        :key="`${props.type || 'tl'}-${index}`"
        class="timeline-item relative flex flex-col md:flex-row items-start"
        :class="index % 2 === 0 ? 'md:flex-row-reverse' : ''"
      >
        <!-- Center Pulsing Milestone Node -->
        <div class="timeline-node absolute left-4 md:left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-base-100 border-2 border-base-content/25 flex items-center justify-center shadow-sm z-20 transition-[border-color,box-shadow] duration-500">
          <div class="w-2.5 h-2.5 rounded-full bg-primary"></div>
        </div>

        <!-- Spacer for opposite side on Desktop -->
        <div class="hidden md:block w-1/2"></div>

        <!-- Content Card Container -->
        <div
          class="timeline-card-wrap w-full md:w-1/2 pl-10 sm:pl-12 md:pl-0 will-change-transform"
          :class="index % 2 === 0 ? 'md:pr-10 lg:pr-12' : 'md:pl-10 lg:pl-12'"
        >
          <div class="p-6 sm:p-8 rounded-3xl glass-card hover:border-primary/30 group shadow-md">

            <!-- Header Info & Date Range -->
            <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-base-content/10">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-base-200 text-base-content/70 border border-base-content/10 text-xs font-mono font-medium">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>
                </svg>
                <span>{{ item.format_start_date }} - {{ item.format_end_date }}</span>
              </span>

              <span v-if="item.month_difference" class="px-2.5 py-0.5 rounded-full bg-base-200 text-base-content/70 border border-base-content/10 text-[11px] font-mono">
                {{ item.month_difference }}
              </span>
            </div>

            <!-- Role Title -->
            <h3 class="text-xl sm:text-2xl font-heading font-bold text-base-content transition-colors mt-4">
              {{ item.title }}
            </h3>

            <!-- Details List -->
            <ul v-if="item.details && item.details.length" class="mt-4 space-y-2.5">
              <li
                v-for="(detail, i) in item.details"
                :key="i"
                class="timeline-detail-item flex items-start gap-2.5 text-sm sm:text-base font-sans text-base-content/80 leading-relaxed"
              >
                <span class="text-primary/80 text-sm mt-0.5 shrink-0">▹</span>
                <span>{{ detail }}</span>
              </li>
            </ul>

          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.timeline-node--ignited {
  border-color: var(--color-primary);
  box-shadow: 0 0 18px color-mix(in srgb, var(--color-primary) 35%, transparent);
}
</style>
