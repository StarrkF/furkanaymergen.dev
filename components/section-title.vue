<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(
  defineProps<{
    badge?: string
    subtitle?: string
    animated?: boolean
    compact?: boolean
  }>(),
  {
    animated: true
  }
)

const { locale } = useI18n()
const rootRef = ref<HTMLElement | null>(null)
const headingRef = ref<HTMLElement | null>(null)

useGsapSection(rootRef, ({ gsap, SplitText, mm, root }) => {
  if (!props.animated) return
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const badgeEl = root.querySelector('.st-badge')
    const subtitleEl = root.querySelector('.st-subtitle')
    const lineLeft = root.querySelector('.st-line-left')
    const lineRight = root.querySelector('.st-line-right')
    const dotEl = root.querySelector('.st-dot')

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: 'top 88%',
        once: true
      }
    })

    if (badgeEl) {
      tl.from(badgeEl, {
        y: 16,
        autoAlpha: 0,
        duration: 0.55,
        ease: 'power3.out'
      }, 0)
    }

    if (headingRef.value) {
      const split = SplitText.create(headingRef.value, {
        type: 'lines,words',
        mask: 'lines',
        aria: 'auto'
      })
      tl.from(split.words, {
        yPercent: 115,
        rotateZ: 1.5,
        duration: 0.85,
        stagger: 0.04,
        ease: 'expo.out'
      }, 0.08)
    }

    if (subtitleEl) {
      tl.from(subtitleEl, {
        y: 18,
        autoAlpha: 0,
        duration: 0.65,
        ease: 'power3.out'
      }, '-=0.52')
    }

    if (dotEl) {
      tl.from(dotEl, {
        scale: 0,
        duration: 0.45,
        ease: 'back.out(2)'
      }, '-=0.45')
    }

    if (lineLeft) {
      tl.from(lineLeft, {
        scaleX: 0,
        transformOrigin: 'right center',
        duration: 0.7,
        ease: 'expo.out'
      }, '-=0.38')
    }

    if (lineRight) {
      tl.from(lineRight, {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.7,
        ease: 'expo.out'
      }, '<')
    }
  })
})
</script>

<template>
  <div ref="rootRef" class="flex flex-col items-center justify-center text-center pb-10 md:pb-14 px-4" :class="compact ? 'pt-16 md:pt-20' : 'pt-20 md:pt-28'">
    <div v-if="badge" class="st-badge inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-base-200 border border-base-content/10 text-base-content/70 text-xs sm:text-sm font-mono tracking-widest uppercase mb-4 shadow-sm">
      <span class="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"></span>
      <span>{{ badge }}</span>
    </div>

    <h2 class="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-heading font-extrabold tracking-tight text-base-content max-w-4xl relative">
      <span ref="headingRef" :key="locale" class="text-base-content inline-block">
        <slot />
      </span>
    </h2>

    <p v-if="subtitle" class="st-subtitle mt-4 text-base sm:text-lg text-base-content/70 max-w-2xl font-sans font-light">
      {{ subtitle }}
    </p>

    <!-- Glowing divider accent -->
    <div class="mt-6 flex items-center justify-center gap-2" aria-hidden="true">
      <div class="st-line-left w-14 h-px bg-linear-to-r from-transparent to-primary/60 will-change-transform"></div>
      <div class="st-dot w-2 h-2 rounded-full bg-accent will-change-transform"></div>
      <div class="st-line-right w-14 h-px bg-linear-to-l from-transparent to-primary/60 will-change-transform"></div>
    </div>
  </div>
</template>
