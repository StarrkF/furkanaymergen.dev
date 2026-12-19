<script setup lang="ts">
import { ref, computed } from 'vue'

const { tm, locale } = useI18n()

const aboutSectionRef = ref<HTMLElement | null>(null)
const cardRef = ref<HTMLElement | null>(null)
const bioContainerRef = ref<HTMLElement | null>(null)
const bioTextRef = ref<HTMLElement | null>(null)
const readingLaserRef = ref<HTMLElement | null>(null)

const aboutText = computed(() => tm('about.text'))

const highlights = computed(() => {
  const h = tm('about.highlights')
  return Array.isArray(h) ? h : []
})

const coreSkills = computed(() => [
  { name: locale.value === 'tr' ? 'Fullstack Mimari' : 'Fullstack Architecture', icon: 'layers' },
  { name: 'REST & GraphQL APIs', icon: 'plug' },
  { name: 'Microservices & Redis', icon: 'activity' },
  { name: locale.value === 'tr' ? 'Reaktif Modern UI' : 'Modern Reactive UIs', icon: 'code' },
  { name: 'DevOps & CI/CD', icon: 'workflow' },
  { name: locale.value === 'tr' ? 'Veritabanı Optimizasyonu' : 'Database Optimization', icon: 'database' }
])

useGsapSection(aboutSectionRef, ({ gsap, mm, root }) => {
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      finePointer: '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
    },
    (context) => {
      const { motion, finePointer } = context.conditions || {}
      if (!motion) return

      const portraitStage = root.querySelector('.about-portrait-stage')
      const portraitImgWrap = root.querySelector('.about-portrait-img-wrap')
      const hudBrackets = root.querySelectorAll('.about-hud-bracket')
      const floatBadgeTop = root.querySelector('.about-float-badge-top')
      const floatBadgeBottom = root.querySelector('.about-float-badge-bottom')
      const skillChips = root.querySelectorAll('.about-skill-chip')
      const metricCards = root.querySelectorAll('.about-metric-wrap')
      const pillarWraps = root.querySelectorAll('.about-pillar-wrap')

      // 1. Portrait Dossier Aperture Reveal & HUD Lock-in
      if (portraitStage) {
        const dossierTl = gsap.timeline({
          scrollTrigger: {
            trigger: portraitStage,
            start: 'top 82%',
            toggleActions: 'play none none none'
          }
        })

        dossierTl.fromTo(
          portraitStage,
          { clipPath: 'inset(10% 6% 10% 6% round 1.5rem)', y: 28, autoAlpha: 0 },
          { clipPath: 'inset(0% 0% 0% 0% round 1.5rem)', y: 0, autoAlpha: 1, duration: 1.0, ease: 'expo.out', clearProps: 'clipPath' },
          0
        )

        if (portraitImgWrap) {
          dossierTl.from(portraitImgWrap, {
            scale: 1.12,
            duration: 1.1,
            ease: 'expo.out'
          }, 0.05)
        }

        if (hudBrackets.length) {
          dossierTl.from(hudBrackets, {
            scale: 0.4,
            autoAlpha: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'back.out(2)'
          }, 0.35)
        }
      }

      // 2. Scrubbed Floating Badge Depth Parallax
      if (portraitStage && (floatBadgeTop || floatBadgeBottom)) {
        const badgeTl = gsap.timeline({
          scrollTrigger: {
            trigger: portraitStage,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8
          }
        })
        if (floatBadgeTop) badgeTl.fromTo(floatBadgeTop, { y: 18 }, { y: -18, ease: 'none' }, 0)
        if (floatBadgeBottom) badgeTl.fromTo(floatBadgeBottom, { y: -14 }, { y: 16, ease: 'none' }, 0)
      }

      // 3. Scroll-Scrubbed Narrative Illumination & Reading Laser
      if (bioContainerRef.value && readingLaserRef.value) {
        const paragraphs = bioTextRef.value ? Array.from(bioTextRef.value.querySelectorAll('p')) : []

        const narrativeTl = gsap.timeline({
          scrollTrigger: {
            trigger: bioContainerRef.value,
            start: 'top 76%',
            end: 'bottom 48%',
            scrub: 0.5
          }
        })

        narrativeTl.fromTo(
          readingLaserRef.value,
          { scaleY: 0 },
          { scaleY: 1, transformOrigin: 'top center', ease: 'none', duration: 1 },
          0
        )

        if (paragraphs.length) {
          gsap.set(paragraphs, { opacity: 0.42, x: 8 })
          paragraphs.forEach((p, idx) => {
            const startAt = idx * (0.7 / Math.max(1, paragraphs.length))
            narrativeTl.to(
              p,
              {
                opacity: 1,
                x: 0,
                duration: 0.35,
                ease: 'power2.out'
              },
              startAt
            )
          })
        }
      }

      // 4. Core Focus Skills Tactile Wave
      if (skillChips.length) {
        gsap.from(skillChips, {
          y: 18,
          scale: 0.94,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.05,
          ease: 'back.out(1.4)',
          scrollTrigger: {
            trigger: skillChips[0],
            start: 'top 86%',
            toggleActions: 'play none none none'
          }
        })
      }

      // 5. Micro-Metrics Stagger
      if (metricCards.length) {
        gsap.from(metricCards, {
          y: 24,
          autoAlpha: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: metricCards[0],
            start: 'top 86%',
            toggleActions: 'play none none none'
          }
        })
      }

      // 6. Three Architectural Pillars 3D Perspective Reveal
      if (pillarWraps.length) {
        gsap.from(pillarWraps, {
          y: 36,
          rotateX: 6,
          autoAlpha: 0,
          transformPerspective: 1000,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: pillarWraps[0],
            start: 'top 90%',
            toggleActions: 'play none none none'
          }
        })
      }

      // 7. Zero-Allocation gsap.quickTo 3D Tilt & Glare on Pointer Devices
      const cleanups: Array<() => void> = []
      if (finePointer && cardRef.value) {
        const el = cardRef.value
        gsap.set(el, { transformPerspective: 1000, transformStyle: 'preserve-3d' })
        const rotX = gsap.quickTo(el, 'rotateX', { duration: 0.35, ease: 'power3.out' })
        const rotY = gsap.quickTo(el, 'rotateY', { duration: 0.35, ease: 'power3.out' })
        const scaleTo = gsap.quickTo(el, 'scale', { duration: 0.35, ease: 'power3.out' })

        const onMove = (e: PointerEvent) => {
          if (e.pointerType === 'touch') return
          const rect = el.getBoundingClientRect()
          const x = e.clientX - rect.left
          const y = e.clientY - rect.top
          const nx = (x - rect.width / 2) / (rect.width / 2)
          const ny = (y - rect.height / 2) / (rect.height / 2)
          rotX(-ny * 9)
          rotY(nx * 9)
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
          gsap.set(el, { clearProps: 'rotateX,rotateY,scale' })
          el.style.removeProperty('--glare-x')
          el.style.removeProperty('--glare-y')
          el.style.removeProperty('--glare-opacity')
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
  <section ref="aboutSectionRef" id="about" class="min-h-screen py-20 sm:py-28 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip">
    <!-- Ambient Glow Accent for About Section -->
    <div class="absolute top-1/4 -left-40 w-96 h-96 bg-base-content/5 rounded-full blur-[140px] pointer-events-none"></div>
    <div class="absolute bottom-1/4 -right-40 w-96 h-96 bg-base-content/5 rounded-full blur-[140px] pointer-events-none"></div>

    <div class="max-w-7xl mx-auto">

      <!-- Section Header -->
      <section-title
        :badge="$t('about.badge')"
        :subtitle="$t('about.subtitle')"
      >
        {{ $t('about.title') }}
      </section-title>

      <!-- Main Showcase Bento Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 mt-10 items-start">

        <!-- Column 1: Sticky 3D Portrait Frame Showcase (Col span 5) -->
        <div class="lg:col-span-5 lg:sticky lg:top-28 lg:self-start flex flex-col">
          <div class="about-portrait-stage will-change-transform">
            <div
              ref="cardRef"
              class="tilt-card-container gsap-surface relative w-full rounded-3xl glass-card p-6 sm:p-8 flex flex-col justify-between overflow-hidden group select-none"
            >
              <!-- Dynamic Glare Overlay (driven via CSS custom props, zero Vue re-renders) -->
              <div class="about-glare pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 rounded-3xl"></div>

              <!-- Animated Cyber Frame Line & Ambient Corner Glows -->
              <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/25 to-transparent opacity-75 animate-pulse"></div>
              <div class="absolute -top-24 -left-24 w-48 h-48 bg-base-content/5 rounded-full blur-3xl pointer-events-none"></div>
              <div class="absolute -bottom-24 -right-24 w-48 h-48 bg-base-content/5 rounded-full blur-3xl pointer-events-none"></div>

              <!-- Card Header: HUD System Info -->
              <div class="flex items-center justify-between pb-4 border-b border-base-content/10 z-20">
                <div class="flex items-center gap-2.5">
                  <app-logo size="sm" :showText="false" :interactive="false" />
                  <span class="text-xs font-mono font-bold tracking-wider uppercase text-base-content/70">
                    {{ $t('about.hud_role') }}
                  </span>
                </div>
                <span class="text-[11px] font-mono px-2 py-0.5 rounded-md glass-panel text-base-content/60 font-semibold border border-base-content/10">
                  SYS_ID #1998
                </span>
              </div>

              <!-- Centered Heroic Portrait Presentation -->
              <div class="relative my-6 sm:my-8 flex items-center justify-center z-10">

                <!-- Multi-Layer Soft Ambient Aura -->
                <div class="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-base-content/5 via-primary/5 to-base-content/5 blur-2xl group-hover:blur-3xl group-hover:scale-105 transition-all duration-700 opacity-60 group-hover:opacity-100"></div>

                <!-- Main Portrait Container with 3D Depth & Corner Tech Brackets -->
                <div class="relative w-64 h-72 sm:w-72 sm:h-80 md:w-80 md:h-96 rounded-2xl overflow-hidden bg-base-300/80 border-2 border-base-content/20 group-hover:border-primary/30 shadow-sm group-hover:shadow-md transition-[border-color,box-shadow] duration-500">

                  <!-- Smooth Diagonal Light Shimmer Sweep on Hover -->
                  <div class="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-12 z-20 pointer-events-none"></div>

                  <!-- Futuristic Corner HUD Focus Brackets -->
                  <div class="about-hud-bracket absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-primary/40 group-hover:border-primary/70 transition-colors duration-300 z-20 pointer-events-none"></div>
                  <div class="about-hud-bracket absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-primary/40 group-hover:border-primary/70 transition-colors duration-300 z-20 pointer-events-none"></div>
                  <div class="about-hud-bracket absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-primary/40 group-hover:border-primary/70 transition-colors duration-300 z-20 pointer-events-none"></div>
                  <div class="about-hud-bracket absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-primary/40 group-hover:border-primary/70 transition-colors duration-300 z-20 pointer-events-none"></div>

                  <!-- High Quality Developer Portrait -->
                  <div class="about-portrait-img-wrap w-full h-full will-change-transform">
                    <nuxt-img
                      format="webp"
                      src="/images/mfa-about.png"
                      alt="Furkan Aymergen - Fullstack Engineer"
                      width="700"
                      height="800"
                      sizes="256px sm:288px md:320px"
                      loading="lazy"
                      decoding="async"
                      class="w-full h-full object-cover object-top transition-all duration-700 grayscale group-hover:grayscale-0 group-hover:scale-105 filter contrast-[1.03] brightness-[1.02]"
                    />
                  </div>

                  <!-- Portrait Bottom Ambient Shadow Gradient -->
                  <div class="absolute inset-0 bg-gradient-to-t from-base-300/90 via-transparent to-transparent opacity-80 pointer-events-none"></div>

                  <!-- Floating Holographic Badge 1 (Top-Left) -->
                  <div class="about-float-badge-top absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-panel text-[11px] font-mono font-bold text-base-content border border-base-content/10 shadow-sm backdrop-blur-md will-change-transform">
                    <span><UiIcon name="activity" class="w-[1em] h-[1em] inline-block align-middle" /></span>
                    <span>{{ $t('about.badge_role') }}</span>
                  </div>

                  <!-- Floating Holographic Badge 2 (Bottom-Right) -->
                  <div class="about-float-badge-bottom absolute bottom-4 right-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel text-[11px] font-mono font-bold text-base-content border border-base-content/10 shadow-sm backdrop-blur-md will-change-transform">
                    <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                    <span>{{ $t('about.badge_exp') }}</span>
                  </div>
                </div>
              </div>

              <!-- Card Bottom: Interactive Quick Credentials -->
              <div class="w-full grid grid-cols-2 gap-3 pt-4 border-t border-base-content/10 z-20">
                <div class="p-3.5 rounded-2xl glass-panel text-center group-hover:border-base-content/20 transition-colors">
                  <div class="text-[10px] font-mono text-base-content/60 uppercase tracking-wider font-semibold">
                    {{ $t('about.edu_label') }}
                  </div>
                  <div class="text-xs sm:text-sm font-heading font-bold text-base-content mt-1">
                    {{ $t('about.edu_val') }}
                  </div>
                </div>
                <div class="p-3.5 rounded-2xl glass-panel text-center group-hover:border-base-content/20 transition-colors">
                  <div class="text-[10px] font-mono text-base-content/60 uppercase tracking-wider font-semibold">
                    {{ $t('about.focus_label') }}
                  </div>
                  <div class="text-xs sm:text-sm font-heading font-bold text-base-content mt-1">
                    {{ $t('about.focus_val') }}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        <!-- Column 2: Narrative Bio & Engineering Philosophy (Col span 7) -->
        <div class="lg:col-span-7 flex flex-col justify-between space-y-6">

          <!-- Narrative Card with Scrubbed Reading-Progress Laser -->
          <div ref="bioContainerRef" class="rounded-3xl glass-card gsap-surface p-6 sm:p-10 flex flex-col justify-between hover:border-base-content/20 relative overflow-hidden flex-1">

            <!-- Top Subtle Accent -->
            <div class="flex items-center justify-between gap-3 mb-6 flex-wrap pb-4 border-b border-base-content/10">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="px-3.5 py-1.5 rounded-full bg-base-200 text-base-content/70 border border-base-content/10 text-xs font-mono font-bold flex items-center gap-1.5">
                  <span class="text-primary">●</span>
                  {{ $t('about.story_tag') }}
                </span>
                <span class="px-3 py-1 rounded-full glass-panel text-xs font-mono text-base-content/70">
                  {{ $t('about.story_role') }}
                </span>
              </div>
              <span class="text-xs font-mono text-base-content/40 font-semibold">
                {{ $t('about.story_period') }}
              </span>
            </div>

            <!-- Styled Rich Bio Text + Left Reading Progress Rail -->
            <div class="relative pl-5 sm:pl-6">
              <!-- Vertical Reading Progress Track -->
              <div class="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-base-content/10 overflow-hidden" aria-hidden="true">
                <div
                  ref="readingLaserRef"
                  class="w-full h-full bg-linear-to-b from-primary via-accent to-primary rounded-full origin-top will-change-transform"
                ></div>
              </div>

              <div
                ref="bioTextRef"
                :key="locale"
                class="text-base-content/90 font-sans text-base sm:text-lg leading-relaxed space-y-5 font-normal"
                v-html="aboutText"
              ></div>
            </div>

            <!-- Core Skill Badges Grid -->
            <div class="mt-8 pt-6 border-t border-base-content/10">
              <div class="text-xs font-mono uppercase tracking-wider text-base-content/60 mb-3 font-semibold">
                {{ $t('about.skills_title') }}
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                <div
                  v-for="(skill, sIdx) in coreSkills"
                  :key="sIdx"
                  class="about-skill-chip flex items-center gap-2 px-3 py-2 rounded-xl glass-panel hover:bg-base-200/90 hover:border-base-content/20 transition-[background-color,border-color] duration-300 group/skill"
                >
                  <span class="text-sm shrink-0 group-hover/skill:scale-125 transition-transform"><UiIcon :name="skill.icon" class="w-[1em] h-[1em] inline-block align-middle" /></span>
                  <span class="text-xs font-mono text-base-content/85 font-medium leading-tight">{{ skill.name }}</span>
                </div>
              </div>
            </div>

          </div>

          <!-- Bottom Micro Metrics Ribbon -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="about-metric-wrap">
              <div class="p-4 rounded-2xl glass-card flex items-center gap-3.5 hover:border-base-content/20 h-full">
                <div class="w-10 h-10 rounded-xl bg-base-200 border border-base-content/10 flex items-center justify-center text-base-content/70 text-lg font-bold shrink-0">
                  ✓
                </div>
                <div>
                  <div class="text-xs font-mono text-base-content/60 uppercase">{{ $t('about.metrics.arch_title') }}</div>
                  <div class="text-sm font-heading font-bold text-base-content">{{ $t('about.metrics.arch_val') }}</div>
                </div>
              </div>
            </div>

            <div class="about-metric-wrap">
              <div class="p-4 rounded-2xl glass-card flex items-center gap-3.5 hover:border-base-content/20 h-full">
                <div class="w-10 h-10 rounded-xl bg-base-200 border border-base-content/10 flex items-center justify-center text-base-content/70 text-lg font-bold shrink-0">
                  <UiIcon name="activity" class="w-[1em] h-[1em]" />
                </div>
                <div>
                  <div class="text-xs font-mono text-base-content/60 uppercase">{{ $t('about.metrics.perf_title') }}</div>
                  <div class="text-sm font-heading font-bold text-base-content">{{ $t('about.metrics.perf_val') }}</div>
                </div>
              </div>
            </div>

            <div class="about-metric-wrap">
              <div class="p-4 rounded-2xl glass-card flex items-center gap-3.5 hover:border-base-content/20 h-full">
                <div class="w-10 h-10 rounded-xl bg-base-200 border border-base-content/10 flex items-center justify-center text-base-content/70 text-lg font-bold shrink-0">
                  <UiIcon name="target" class="w-[1em] h-[1em]" />
                </div>
                <div>
                  <div class="text-xs font-mono text-base-content/60 uppercase">{{ $t('about.metrics.ux_title') }}</div>
                  <div class="text-sm font-heading font-bold text-base-content">{{ $t('about.metrics.ux_val') }}</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      <!-- Separate Row: 3 Pillars Cards (isolated from sticky portrait container to prevent overlap) -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10 relative z-20">
        <div
          v-for="(item, idx) in highlights"
          :key="idx"
          class="about-pillar-wrap flex"
        >
          <div class="w-full rounded-3xl glass-card p-6 sm:p-7 hover:border-base-content/20 group relative overflow-hidden flex flex-col justify-between">
            <!-- Card Corner Glow -->
            <div class="absolute -top-12 -right-12 w-28 h-28 bg-base-content/5 rounded-full blur-2xl group-hover:bg-base-content/10 transition-all duration-500 pointer-events-none"></div>

            <div>
              <div class="flex items-center justify-between mb-4">
                <div class="text-3xl p-3.5 rounded-2xl glass-panel group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300">
                  <UiIcon :name="item.icon" class="w-[1em] h-[1em] inline-block align-middle" />
                </div>
                <span class="text-[11px] font-mono px-2.5 py-1 rounded-full glass-panel text-base-content/70 border border-base-content/10 font-semibold">
                  {{ item.tag }}
                </span>
              </div>
              <h3 class="text-lg font-heading font-bold text-base-content transition-colors">
                {{ item.title }}
              </h3>
              <p class="text-sm font-sans text-base-content/75 mt-2.5 leading-relaxed">
                {{ item.desc }}
              </p>
            </div>

            <div class="mt-5 pt-4 border-t border-base-content/10 flex items-center justify-between text-xs font-mono text-base-content/50 group-hover:text-primary transition-colors">
              <span>{{ $t('about.learn_more') }}</span>
              <span class="group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </div>
        </div>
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
</style>
