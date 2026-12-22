<script setup lang="ts">
import { ref } from 'vue'

const aboutSectionRef = ref<HTMLElement | null>(null)
const cardRef = ref<HTMLElement | null>(null)
const examples = ['layers', 'globe', 'code']

useGsapSection(aboutSectionRef, ({ gsap, mm, root }) => {
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      finePointer: '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
    },
    (context) => {
      const { motion, finePointer } = context.conditions || {}
      if (!motion) return

      gsap.from(root.querySelectorAll('.story-part'), {
        scrollTrigger: { trigger: root.querySelector('.story'), start: 'top 85%', once: true },
        y: 18, opacity: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out'
      })

      // Tilt & glare on pointer devices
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

        <article class="story lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 xl:p-10 flex flex-col justify-between gap-7 relative overflow-hidden">
          <div aria-hidden="true" class="absolute -right-24 -top-24 size-72 rounded-full border border-primary/10 ring-24 ring-primary/5"></div>
          <div class="story-part relative">
            <p class="flex items-center gap-3 text-xs font-mono tracking-widest uppercase text-base-content/70">
              <span class="w-8 h-px bg-primary"></span>{{ $t('about.story_role') }}
            </p>
            <h3 class="mt-5 font-heading font-bold text-2xl sm:text-3xl xl:text-4xl leading-tight tracking-tight text-balance">{{ $t('about.headline') }}</h3>
            <p class="mt-4 text-base sm:text-lg leading-relaxed text-base-content/80">{{ $t('about.text') }}</p>
          </div>
          <ul class="divide-y divide-base-content/10 border-t border-base-content/10">
            <li v-for="icon in examples" :key="icon" class="story-part group flex gap-4 py-5 last:pb-0">
              <span class="grid place-items-center size-11 shrink-0 rounded-2xl glass-panel text-primary motion-safe:transition-transform motion-safe:group-hover:-rotate-6" aria-hidden="true">
                <UiIcon :name="icon" class="size-5" />
              </span>
              <div>
                <h4 class="font-heading font-bold text-lg">{{ $t(`about.examples.${icon}.title`) }}</h4>
                <p class="mt-1 text-sm leading-relaxed text-base-content/75">{{ $t(`about.examples.${icon}.text`) }}</p>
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

</style>