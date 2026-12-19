<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'

const { locale } = useI18n()
const contactRef = ref<HTMLElement | null>(null)
const portalCardRef = ref<HTMLElement | null>(null)
const ctaTitleRef = ref<HTMLElement | null>(null)
const isActive = useSectionActivity(contactRef, false)

const currentTime = ref('')
let timer: any = null

const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString(locale.value === 'tr' ? 'tr-TR' : 'en-US', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const copyEmail = useCopyEmail(70, 70, 0.8)

useGsapSection(contactRef, ({ gsap, SplitText, mm, root }) => {
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      finePointer: '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
    },
    (context) => {
      const { motion, finePointer } = context.conditions || {}
      if (!motion) return

      const portal = portalCardRef.value
      const orbTop = root.querySelector('.contact-orb-top')
      const orbBottom = root.querySelector('.contact-orb-bottom')
      const seal = root.querySelector('.contact-seal')
      const badge = root.querySelector('.contact-badge')
      const subtitle = root.querySelector('.contact-subtitle')
      const actions = root.querySelectorAll('.contact-action-item')
      const metaItems = root.querySelectorAll('.contact-meta-item')

      // 1. Scrubbed Portal Horizon Expansion (end reachable even on short/mobile viewports)
      if (portal) {
        const portalTl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: 'top 95%',
            end: 'top 58%',
            scrub: 0.5
          }
        })

        portalTl.fromTo(
          portal,
          { scale: 0.94, y: 32 },
          { scale: 1, y: 0, ease: 'none' },
          0
        )

        if (orbTop) {
          portalTl.fromTo(orbTop, { y: -32, scale: 0.88 }, { y: 10, scale: 1.06, ease: 'none' }, 0)
        }
        if (orbBottom) {
          portalTl.fromTo(orbBottom, { y: 32, scale: 0.88 }, { y: -8, scale: 1.06, ease: 'none' }, 0)
        }
      }

      // 2. Seal, SplitText Display Headline & Action Convergence (anchored on unshifted root so direct bottom jumps always trigger)
      const revealTl = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: 'top 92%',
          toggleActions: 'play none none none'
        }
      })

      if (seal) {
        revealTl.from(seal, {
          scale: 0.78,
          autoAlpha: 0,
          duration: 0.65,
          ease: 'back.out(1.7)'
        }, 0)
      }

      if (badge) {
        revealTl.from(badge, {
          y: 14,
          autoAlpha: 0,
          duration: 0.5,
          ease: 'power3.out'
        }, 0.08)
      }

      if (ctaTitleRef.value) {
        const split = SplitText.create(ctaTitleRef.value, {
          type: 'lines,words',
          mask: 'lines',
          aria: 'auto'
        })
        revealTl.from(split.words, {
          yPercent: 110,
          duration: 0.85,
          stagger: 0.035,
          ease: 'expo.out'
        }, 0.14)
      }

      if (subtitle) {
        revealTl.from(subtitle, {
          y: 18,
          autoAlpha: 0,
          duration: 0.65,
          ease: 'power3.out'
        }, '-=0.48')
      }

      if (actions.length) {
        revealTl.from(actions, {
          y: 20,
          autoAlpha: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power3.out'
        }, '-=0.42')
      }

      if (metaItems.length) {
        revealTl.from(metaItems, {
          y: 12,
          autoAlpha: 0,
          duration: 0.5,
          stagger: 0.07,
          ease: 'power2.out'
        }, '-=0.3')
      }

      // 3. Magnetic CTA Attraction on Pointer Devices
      if (finePointer) {
        const magneticTargets = root.querySelectorAll<HTMLElement>('.contact-magnetic')
        return createMagneticEffect(magneticTargets, 0.22, 9)
      }
    }
  )
})

watch(isActive, active => {
  clearInterval(timer)
  if (active) {
    updateTime()
    timer = setInterval(updateTime, 1000)
  }
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <section ref="contactRef" id="contact" :class="{ 'motion-paused': !isActive }" class="py-16 sm:py-24 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip">
    <div class="max-w-7xl mx-auto">

      <!-- Main Glassmorphic Portal CTA Card -->
      <div
        ref="portalCardRef"
        class="contact-portal-card gsap-surface rounded-3xl glass-card border-base-content/15 p-6 sm:p-12 lg:p-16 relative overflow-hidden text-center flex flex-col items-center shadow-md will-change-transform"
      >

        <!-- Glowing background auras -->
        <div class="contact-orb-top absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none will-change-transform"></div>
        <div class="contact-orb-bottom absolute -bottom-32 right-1/4 w-80 h-80 bg-base-content/5 rounded-full blur-3xl pointer-events-none will-change-transform"></div>

        <!-- Holographic Brand Seal -->
        <div class="contact-seal mb-5">
          <app-logo size="lg" :showText="false" class="shadow-sm" />
        </div>

        <!-- Status Tag -->
        <div class="contact-badge inline-flex items-center gap-2 px-4 py-2 rounded-full bg-base-200 border border-base-content/10 text-base-content/70 text-xs sm:text-sm font-mono mb-6 shadow-xs font-semibold">
          <span class="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span>{{ $t('contact.badge') }}</span>
        </div>

        <!-- Grand CTA Title -->
        <h2
          ref="ctaTitleRef"
          :key="locale"
          class="text-3xl sm:text-5xl md:text-6xl font-heading font-black text-base-content max-w-4xl tracking-tight leading-tight"
        >
          {{ $t('contact.title_prefix') }}
          <span class="contact-highlight text-gradient-primary">{{ $t('contact.title_highlight') }}</span>
        </h2>

        <!-- Subtitle -->
        <p class="contact-subtitle mt-4 sm:mt-6 text-base-content/75 text-base sm:text-xl font-sans font-light max-w-2xl leading-relaxed">
          {{ $t('contact.subtitle') }}
        </p>

        <!-- Primary Action Triggers -->
        <div class="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-8 sm:mt-10 w-full">
          <!-- Direct Mail Trigger -->
          <div class="contact-action-item contact-magnetic inline-flex">
            <a
              href="mailto:faymergen98@gmail.com"
              class="button-glass font-heading font-semibold text-sm sm:text-base inline-flex items-center cursor-pointer"
            >
              <span class="button-label">{{ $t('contact.send_email') }}</span>
              <span class="button-icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M7 17 17 7M7 7h10v10"/>
                </svg>
              </span>
            </a>
          </div>

          <!-- Quick Copy Trigger -->
          <div class="contact-action-item contact-magnetic inline-flex">
            <button
              type="button"
              @click="copyEmail"
              class="px-5 sm:px-6 py-3.5 sm:py-4 rounded-2xl glass-panel text-base-content font-mono text-xs sm:text-sm transition-[background-color,border-color,box-shadow] duration-300 shadow-sm flex items-center gap-2 cursor-pointer hover:border-primary/30"
              :title="$t('hero.button.copy_email')"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-base-content/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
              </svg>
              <span class="truncate max-w-[180px] sm:max-w-none">faymergen98@gmail.com</span>
            </button>
          </div>
        </div>

        <!-- Live Clock & Location Badge -->
        <div class="mt-10 sm:mt-12 pt-6 sm:pt-8 border-t border-base-content/10 w-full flex flex-wrap items-center justify-around gap-4 sm:gap-6 text-xs sm:text-sm font-mono text-base-content/60">
          <div class="contact-meta-item flex items-center gap-2">
            <UiIcon name="location" class="w-4 h-4 shrink-0" />
            <span>{{ $t('contact.location') }}</span>
          </div>
          <div class="contact-meta-item flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-primary animate-ping"></span>
            <span>{{ $t('contact.local_time') }} {{ currentTime }} TRT</span>
          </div>
          <div class="contact-meta-item flex items-center gap-2">
            <UiIcon name="message" class="w-4 h-4 shrink-0" />
            <span>{{ $t('contact.collaboration') }}</span>
          </div>
        </div>

      </div>

    </div>
  </section>
</template>

<style scoped>
/* Ensure SplitText inner word wrappers preserve gradient text fill cleanly */
.contact-highlight :deep(div) {
  background: linear-gradient(135deg, var(--color-base-content), var(--color-primary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
</style>
