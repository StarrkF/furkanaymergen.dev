<script setup lang="ts">
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import type { AboutFocusMode } from '~/components/about-story-canvas.vue'

const aboutSectionRef = ref<HTMLElement | null>(null)
const cardRef = ref<HTMLElement | null>(null)
const storyCardRef = ref<HTMLElement | null>(null)
const focusListRef = ref<HTMLElement | null>(null)
const focusBarRef = ref<HTMLElement | null>(null)
const eyebrowLineRef = ref<HTMLElement | null>(null)
const headlineRef = ref<HTMLElement | null>(null)
const exampleItemRefs = ref<Record<string, HTMLElement | null>>({})

const examples: AboutFocusMode[] = ['layers', 'globe', 'code']
const activeExample = ref<AboutFocusMode>('layers')

const registerExampleRef = (key: string, el: any) => {
  exampleItemRefs.value[key] = el instanceof HTMLElement ? el : null
}

const moveFocusBar = (key: AboutFocusMode, instant = false) => {
  if (!import.meta.client) return
  const bar = focusBarRef.value
  const list = focusListRef.value
  const target = exampleItemRefs.value[key]
  if (!bar || !list || !target) return

  const y = target.offsetTop + 12
  const height = Math.max(24, target.offsetHeight - 24)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (instant || reduced) {
    gsap.set(bar, { y, height, opacity: 1 })
  } else {
    gsap.to(bar, {
      y,
      height,
      opacity: 1,
      duration: 0.36,
      ease: 'power3.out',
      overwrite: 'auto'
    })
  }
}

const setActiveExample = (key: AboutFocusMode) => {
  if (activeExample.value === key) return
  activeExample.value = key
  moveFocusBar(key)
}

const onWindowResize = () => {
  moveFocusBar(activeExample.value, true)
}

onMounted(() => {
  nextTick(() => moveFocusBar(activeExample.value, true))
  window.addEventListener('resize', onWindowResize, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onWindowResize)
})

useGsapSection(aboutSectionRef, ({ gsap: g, SplitText, mm, root }) => {
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      finePointer: '(hover: hover) and (pointer-fine) and (prefers-reduced-motion: no-preference)',
      finePointerFallback: '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
    },
    (context) => {
      const { motion, finePointerFallback } = context.conditions || {}
      const cleanups: Array<() => void> = []

      if (motion) {
        const storyEl = root.querySelector('.story')
        let split: any = null

        const tl = g.timeline({
          scrollTrigger: { trigger: storyEl || root, start: 'top 85%', once: true }
        })

        if (eyebrowLineRef.value) {
          tl.fromTo(
            eyebrowLineRef.value,
            { scaleX: 0 },
            { scaleX: 1, transformOrigin: 'left center', duration: 0.55, ease: 'power3.out' },
            0
          )
        }

        if (headlineRef.value) {
          split = SplitText.create(headlineRef.value, {
            type: 'lines,words',
            linesClass: 'split-line-mask'
          })
          tl.from(
            split.words,
            {
              yPercent: 110,
              opacity: 0,
              duration: 0.72,
              stagger: 0.028,
              ease: 'power3.out',
              clearProps: 'transform,opacity'
            },
            0.08
          )
        }

        tl.from(
          root.querySelectorAll('.story-part'),
          {
            y: 18,
            autoAlpha: 0,
            duration: 0.65,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            onComplete: () => moveFocusBar(activeExample.value, true)
          },
          0.18
        )

        cleanups.push(() => {
          split?.revert?.()
        })
      }

      // Left Card: Tilt & glare on pointer devices
      if (finePointerFallback && cardRef.value) {
        const el = cardRef.value
        g.set(el, { transformPerspective: 1000, transformStyle: 'preserve-3d' })
        const rotX = g.quickTo(el, 'rotateX', { duration: 0.35, ease: 'power3.out' })
        const rotY = g.quickTo(el, 'rotateY', { duration: 0.35, ease: 'power3.out' })
        const scaleTo = g.quickTo(el, 'scale', { duration: 0.35, ease: 'power3.out' })

        const onMove = (e: PointerEvent) => {
          if (e.pointerType === 'touch') return
          const rect = el.getBoundingClientRect()
          const x = e.clientX - rect.left
          const y = e.clientY - rect.top
          const nx = (x - rect.width / 2) / (rect.width / 2)
          const ny = (y - rect.height / 2) / (rect.height / 2)
          rotX(-ny * 4)
          rotY(nx * 4)
          scaleTo(1.015)
          el.style.setProperty('--glare-x', `${(x / rect.width) * 100}%`)
          el.style.setProperty('--glare-y', `${(y / rect.height) * 100}%`)
          el.style.setProperty('--glare-opacity', '0.45')
        }

        const onLeave = () => {
          rotX(0)
          rotY(0)
          scaleTo(1)
          el.style.setProperty('--glare-opacity', '0')
        }

        el.addEventListener('pointermove', onMove, { passive: true })
        el.addEventListener('pointerleave', onLeave, { passive: true })
        cleanups.push(() => {
          el.removeEventListener('pointermove', onMove)
          el.removeEventListener('pointerleave', onLeave)
          g.set(el, { clearProps: 'rotateX,rotateY,scale' })
          el.style.removeProperty('--glare-x')
          el.style.removeProperty('--glare-y')
          el.style.removeProperty('--glare-opacity')
        })
      }

      // Right Story Card: Holographic Spotlight + Illuminated Border Glow + Subtle 2deg Tilt
      if (finePointerFallback && storyCardRef.value) {
        const el = storyCardRef.value
        g.set(el, { transformPerspective: 1200, transformStyle: 'preserve-3d' })
        const rotX = g.quickTo(el, 'rotateX', { duration: 0.4, ease: 'power3.out' })
        const rotY = g.quickTo(el, 'rotateY', { duration: 0.4, ease: 'power3.out' })

        const onStoryMove = (e: PointerEvent) => {
          if (e.pointerType === 'touch') return
          const rect = el.getBoundingClientRect()
          const x = e.clientX - rect.left
          const y = e.clientY - rect.top
          const nx = (x - rect.width / 2) / (rect.width / 2)
          const ny = (y - rect.height / 2) / (rect.height / 2)
          rotX(-ny * 2)
          rotY(nx * 2)
          el.style.setProperty('--sx', `${x}px`)
          el.style.setProperty('--sy', `${y}px`)
          el.style.setProperty('--so', '1')
        }

        const onStoryLeave = () => {
          rotX(0)
          rotY(0)
          el.style.setProperty('--so', '0')
        }

        el.addEventListener('pointermove', onStoryMove, { passive: true })
        el.addEventListener('pointerleave', onStoryLeave, { passive: true })
        cleanups.push(() => {
          el.removeEventListener('pointermove', onStoryMove)
          el.removeEventListener('pointerleave', onStoryLeave)
          g.set(el, { clearProps: 'rotateX,rotateY' })
          el.style.removeProperty('--sx')
          el.style.removeProperty('--sy')
          el.style.removeProperty('--so')
        })
      }

      return () => {
        for (const fn of cleanups) fn()
      }
    }
  )
})
</script>

<template>
  <section ref="aboutSectionRef" id="about" class="scroll-mt-10 pb-20 sm:pb-28 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip">
    <!-- Ambient Glow Accent for About Section -->
    <div class="absolute top-1/4 -left-40 w-96 h-96 bg-base-content/5 rounded-full blur-[140px] pointer-events-none"></div>
    <div class="absolute bottom-1/4 -right-40 w-96 h-96 bg-base-content/5 rounded-full blur-[140px] pointer-events-none"></div>

    <div class="max-w-7xl mx-auto">

      <!-- Section Header -->
      <section-title
        compact
        :badge="$t('about.badge')"
        :subtitle="$t('about.subtitle')"
      >
        {{ $t('about.title') }}
      </section-title>

      <!-- Main Showcase Bento Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-10 items-stretch">

        <!-- Column 1: Career map -->
        <div class="lg:col-span-5 flex flex-col">
          <div
            ref="cardRef"
            class="tilt-card-container gsap-surface relative flex-1 rounded-3xl glass-card p-6 sm:p-8 flex flex-col justify-between overflow-hidden"
          >
            <!-- Dynamic Glare Overlay -->
            <div class="about-glare pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-3xl"></div>

            <CareerMap />

            <div class="flex items-center gap-4 pt-5 border-t border-base-content/10">
              <span aria-hidden="true" class="size-2.5 ml-2 shrink-0 rounded-full bg-success ring-6 ring-success/15 motion-safe:animate-pulse"></span>
              <div>
                <p class="font-heading font-bold">{{ $t('about.employment') }}</p>
                <p class="mt-1 text-sm text-base-content/70">{{ $t('about.department') }}</p>
              </div>
            </div>

          </div>
        </div>

        <!-- Column 2: Hibrit Premium Story Card -->
        <article
          ref="storyCardRef"
          class="story gsap-surface lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 xl:p-10 flex flex-col justify-between gap-7 relative overflow-hidden"
        >
          <!-- Three.js Morphing Corner Hologram -->
          <AboutStoryCanvas :active-mode="activeExample" />

          <!-- Cursor-Tracked Holographic Spotlight & Perimeter Border Glow -->
          <div aria-hidden="true" class="story-spotlight pointer-events-none absolute inset-0 z-10 rounded-3xl transition-opacity duration-300"></div>
          <div aria-hidden="true" class="story-border-glow pointer-events-none absolute inset-0 z-20 rounded-3xl transition-opacity duration-300"></div>

          <div class="relative z-10">
            <p class="story-part flex items-center gap-3 text-xs font-mono tracking-widest uppercase text-base-content/70">
              <span ref="eyebrowLineRef" class="w-8 h-px bg-primary origin-left shadow-[0_0_8px_var(--color-primary)]"></span>{{ $t('about.story_role') }}
            </p>
            <h3 ref="headlineRef" class="mt-5 font-heading font-bold text-2xl sm:text-3xl xl:text-4xl leading-tight tracking-tight text-balance">
              {{ $t('about.headline') }}
            </h3>
            <p class="story-part mt-4 text-base sm:text-lg leading-relaxed text-base-content/80">
              {{ $t('about.text') }}
            </p>
          </div>

          <!-- Interactive 3-Pillar Focus List with GSAP Sliding Laser Bar -->
          <ul ref="focusListRef" class="relative z-10 space-y-2 border-t border-base-content/10 pt-5">
            <!-- Sliding Vertical Laser Focus Indicator -->
            <span
              ref="focusBarRef"
              aria-hidden="true"
              class="pointer-events-none absolute left-0 top-0 w-[3px] rounded-full bg-primary shadow-[0_0_14px_var(--color-primary)] opacity-0"
            ></span>

            <li
              v-for="icon in examples"
              :key="icon"
              :ref="(el) => registerExampleRef(icon, el)"
              @pointerenter="setActiveExample(icon)"
              @focusin="setActiveExample(icon)"
              @click="setActiveExample(icon)"
              tabindex="0"
              class="story-part group flex gap-4 pl-4 pr-3 py-4 rounded-2xl transition-colors duration-300 cursor-pointer focus:outline-none"
              :class="activeExample === icon ? 'bg-base-200/55' : 'hover:bg-base-200/35'"
            >
              <span
                class="grid place-items-center size-11 shrink-0 rounded-2xl glass-panel transition-all duration-300"
                :class="
                  activeExample === icon
                    ? 'text-primary border-primary/45 bg-primary/12 shadow-sm scale-105'
                    : 'text-primary/75 group-hover:text-primary motion-safe:group-hover:-rotate-6'
                "
                aria-hidden="true"
              >
                <UiIcon :name="icon" class="size-5" />
              </span>
              <div>
                <h4
                  class="font-heading font-bold text-lg transition-colors duration-300"
                  :class="activeExample === icon ? 'text-primary' : 'text-base-content'"
                >
                  {{ $t(`about.examples.${icon}.title`) }}
                </h4>
                <p class="mt-1 text-sm leading-relaxed text-base-content/75">
                  {{ $t(`about.examples.${icon}.text`) }}
                </p>
              </div>
            </li>
          </ul>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tilt-card-container {
  --glare-x: 50%;
  --glare-y: 50%;
  --glare-opacity: 0;
  transform-style: preserve-3d;
  will-change: transform;
}

.about-glare {
  background: radial-gradient(circle 350px at var(--glare-x) var(--glare-y), rgba(255, 255, 255, 0.16), transparent 70%);
  opacity: var(--glare-opacity);
}

.story {
  --sx: 50%;
  --sy: 50%;
  --so: 0;
  transform-style: preserve-3d;
  will-change: transform;
}

.story-spotlight {
  background: radial-gradient(
    420px circle at var(--sx) var(--sy),
    color-mix(in srgb, var(--color-primary) 10%, transparent),
    transparent 70%
  );
  opacity: var(--so);
}

.story-border-glow {
  padding: 1px;
  background: radial-gradient(
    300px circle at var(--sx) var(--sy),
    color-mix(in srgb, var(--color-primary) 55%, transparent),
    transparent 70%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: var(--so);
}
</style>
