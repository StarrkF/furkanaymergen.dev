<script setup lang="ts">
import { ref, computed } from 'vue'

const { tm, locale } = useI18n()
const sectionRef = ref<HTMLElement | null>(null)
const deckRef = ref<HTMLElement | null>(null)
const railProgressRef = ref<HTMLElement | null>(null)
const activeSlideIndex = ref(0)

const goals = computed(() => {
  const g = tm('goal.items')
  return Array.isArray(g) ? g : []
})

const getPillars = (index: number) => {
  const isTr = locale.value === 'tr'
  const pillarMap: Record<number, { tag: string; chips: string[]; status: string }> = {
    0: {
      tag: isTr ? 'KOD KALİTESİ & MİMARİ' : 'CODE QUALITY & ARCHITECTURE',
      chips: ['SOLID', 'Clean Code', 'Design Patterns'],
      status: isTr ? 'Sürekli Gelişim' : 'Continuous Mastery'
    },
    1: {
      tag: isTr ? 'TAKIM SİNERJİSİ & ÇALIŞMA' : 'TEAM SYNERGY & CULTURE',
      chips: ['Agile & Scrum', 'Knowledge Sharing', 'Mentorship'],
      status: isTr ? 'İletişim Odaklı' : 'Collaboration Focus'
    },
    2: {
      tag: isTr ? 'BACKEND & PERFORMANS' : 'BACKEND & PERFORMANCE',
      chips: ['REST APIs', 'Redis Cache', 'Async Processing'],
      status: isTr ? 'Endüstri Standardı' : 'Industry Standard'
    },
    3: {
      tag: isTr ? 'DEVOPS & BULUT ALTYAPISI' : 'DEVOPS & CLOUD INFRA',
      chips: ['Docker & Linux', 'Nginx & Proxy', 'GitHub Actions'],
      status: isTr ? 'Altyapı Yönetimi' : 'Infrastructure'
    },
    4: {
      tag: isTr ? 'MODERN WEB & AÇIK KAYNAK' : 'MODERN WEB & OPEN SOURCE',
      chips: ['Vue 3 & Nuxt', 'Tailwind CSS', 'Open Source'],
      status: isTr ? 'Paylaşım & Katkı' : 'Open Contribution'
    },
    5: {
      tag: isTr ? 'YEREL LLM & KURUMSAL AI' : 'LOCAL LLMS & ENTERPRISE AI',
      chips: ['Local LLMs', 'AI Workflows', 'Enterprise Integration'],
      status: isTr ? 'Aktif Odak' : 'Current Focus'
    }
  }
  return pillarMap[index] || {
    tag: isTr ? 'MÜHENDİSLİK HEDEFİ' : 'ENGINEERING GOAL',
    chips: ['Engineering', 'Performance', 'Vision'],
    status: isTr ? 'Aktif Hedef' : 'Active Goal'
  }
}

const scrollToGoal = (idx: number) => {
  activeSlideIndex.value = idx
  const cards = deckRef.value?.querySelectorAll<HTMLElement>('.goal-deck-slot')
  const target = cards?.[idx]
  if (!target) return
  const y = target.getBoundingClientRect().top + window.scrollY - 110
  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' })
}

const onPlatePointerMove = (e: PointerEvent) => {
  if (e.pointerType === 'touch') return
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--gx', `${(e.clientX - rect.left).toFixed(1)}px`)
  el.style.setProperty('--gy', `${(e.clientY - rect.top).toFixed(1)}px`)
  el.style.setProperty('--go', '1')
}

const onPlatePointerLeave = (e: PointerEvent) => {
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  el.style.setProperty('--go', '0')
}

useGsapSection(sectionRef, ({ gsap, ScrollTrigger, mm }) => {
  mm.add(
    {
      desktopStack: '(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)',
      verticalReveal: '(max-width: 1023px) and (prefers-reduced-motion: no-preference), (max-height: 679px) and (prefers-reduced-motion: no-preference)'
    },
    (context) => {
      const { desktopStack, verticalReveal } = context.conditions || {}
      const deck = deckRef.value
      if (!deck) return
      const slots = Array.from(deck.querySelectorAll<HTMLElement>('.goal-deck-slot'))
      if (!slots.length) return

      if (desktopStack) {
        deck.classList.add('goals-deck--stacking')

        // Scrub left manifesto vertical progress rail
        if (railProgressRef.value) {
          gsap.fromTo(
            railProgressRef.value,
            { scaleY: 0 },
            {
              scaleY: 1,
              transformOrigin: 'top center',
              ease: 'none',
              scrollTrigger: {
                trigger: deck,
                start: 'top 25%',
                end: 'bottom 75%',
                scrub: 0.4
              }
            }
          )
        }

        // Sync active manifesto index + compress buried cards into 3D stack depth
        slots.forEach((slot, i) => {
          const card = slot.querySelector<HTMLElement>('.goal-plate')

          ScrollTrigger.create({
            trigger: slot,
            start: 'top 46%',
            end: 'bottom 46%',
            onEnter: () => {
              activeSlideIndex.value = i
            },
            onEnterBack: () => {
              activeSlideIndex.value = i
            }
          })

          // Compress card i smoothly as card i+1 slides over it (opaque plates prevent text bleed-through)
          const nextSlot = slots[i + 1]
          if (card && nextSlot) {
            const targetScale = Math.max(0.92, 0.96 - (slots.length - 2 - i) * 0.008)
            gsap.to(card, {
              scale: targetScale,
              y: -8,
              transformOrigin: 'top center',
              ease: 'none',
              scrollTrigger: {
                trigger: nextSlot,
                start: 'top 86%',
                end: 'top 24%',
                scrub: 0.5
              }
            })
          }
        })

        return () => {
          deck.classList.remove('goals-deck--stacking')
        }
      }

      if (verticalReveal) {
        slots.forEach((slot, i) => {
          const card = slot.querySelector<HTMLElement>('.goal-plate') || slot
          gsap.from(card, {
            y: 32,
            rotateX: 5,
            autoAlpha: 0,
            transformPerspective: 900,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: slot,
              start: 'top 86%',
              toggleActions: 'play none none none',
              onEnter: () => {
                activeSlideIndex.value = i
              }
            }
          })
        })
      }
    }
  )
})
</script>

<template>
  <section ref="sectionRef" id="goals" class="py-20 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip">
    <div class="max-w-7xl mx-auto">

      <!-- Section Title -->
      <section-title
        :badge="$t('goal.badge')"
        :subtitle="$t('goal.summary')"
      >
        {{ $t('goal.title') }}
      </section-title>

      <!-- Editorial Split Stage: Sticky Manifesto Rail (left) + Stacking Dossier Deck (right) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mt-8">

        <!-- Left Sticky Manifesto Rail -->
        <aside class="lg:col-span-4 lg:sticky lg:top-28 space-y-5">
          <!-- Compact Vision & Counter Header -->
          <div class="p-5 sm:p-6 rounded-3xl glass-panel border border-base-content/10 shadow-sm space-y-5">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-2 text-xs font-mono font-semibold text-base-content/75">
                <span class="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0"></span>
                <span>{{ locale === 'tr' ? 'Mühendislik Manifestosu' : 'Engineering Manifesto' }}</span>
              </div>
              <div class="px-2.5 py-1 rounded-lg bg-base-200 border border-base-content/10 text-xs font-mono font-bold tabular-nums text-base-content/75">
                <span class="text-base-content">{{ String(activeSlideIndex + 1).padStart(2, '0') }}</span>
                <span class="mx-1 text-base-content/30">/</span>
                <span>{{ String(goals.length).padStart(2, '0') }}</span>
              </div>
            </div>

            <p class="text-xs sm:text-sm font-sans text-base-content/70 leading-relaxed">
              {{ locale === 'tr' ? 'Mimari Standartlar & Mühendislik Vizyonu' : 'Architectural Standards & Engineering Vision' }}
            </p>

            <!-- Desktop Interactive Index List with Scrubbed Vertical Progress Rail -->
            <div class="hidden lg:block relative pl-5 pt-2">
              <div class="absolute left-1 top-3 bottom-3 w-0.5 rounded-full bg-base-content/15 overflow-hidden" aria-hidden="true">
                <div
                  ref="railProgressRef"
                  class="w-full h-full bg-linear-to-b from-primary via-accent to-primary rounded-full origin-top will-change-transform"
                ></div>
              </div>

              <ol class="space-y-1.5">
                <li v-for="(item, idx) in goals" :key="`goal-nav-${idx}`">
                  <button
                    type="button"
                    @click="scrollToGoal(idx)"
                    :aria-current="activeSlideIndex === idx ? 'true' : undefined"
                    class="relative w-full text-left px-3 py-2 rounded-xl text-xs font-mono transition-all duration-200 flex items-center gap-2.5 cursor-pointer overflow-hidden"
                    :class="[
                      activeSlideIndex === idx
                        ? 'bg-primary/12 text-base-content border border-primary/30 font-bold shadow-xs'
                        : 'text-base-content/60 hover:text-base-content hover:bg-base-content/5 border border-transparent'
                    ]"
                  >
                    <span
                      v-if="activeSlideIndex === idx"
                      aria-hidden="true"
                      class="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-primary shadow-[0_0_8px_var(--color-primary)]"
                    ></span>
                    <span
                      class="text-[10px] tabular-nums shrink-0"
                      :class="activeSlideIndex === idx ? 'text-primary font-black' : 'text-base-content/45'"
                    >
                      {{ String(idx + 1).padStart(2, '0') }}
                    </span>
                    <span class="truncate">{{ item.title }}</span>
                  </button>
                </li>
              </ol>
            </div>
          </div>
        </aside>

        <!-- Right Vertical Stacking Architectural Deck -->
        <div ref="deckRef" class="goals-deck lg:col-span-8 flex flex-col gap-6 lg:gap-10">
          <article
            v-for="(item, index) in goals"
            :key="`goal-plate-${index}`"
            class="goal-deck-slot"
            :style="{ '--stack-top': `${6.5 + index * 1.15}rem`, zIndex: index + 1 }"
          >
            <!-- Wide Architectural Manifesto Plate (solid opaque surface prevents buried text bleed) -->
            <div
              @pointermove="onPlatePointerMove"
              @pointerleave="onPlatePointerLeave"
              class="goal-plate gsap-surface w-full rounded-3xl bg-base-200 overflow-hidden flex flex-col justify-between group relative border border-base-content/15 hover:border-primary/35 shadow-[0_-10px_32px_-12px_rgba(0,0,0,0.38),0_12px_28px_-14px_rgba(0,0,0,0.28)] will-change-transform"
            >
              <!-- Cursor-Tracked Spotlight & Perimeter Laser Border -->
              <span aria-hidden="true" class="goal-plate-spotlight pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"></span>
              <span aria-hidden="true" class="goal-plate-border pointer-events-none absolute inset-0 z-20 rounded-3xl transition-opacity duration-300"></span>

              <!-- Top Glowing Accent Hairline -->
              <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/35 to-transparent opacity-60 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div class="absolute -top-16 -right-16 w-40 h-40 bg-base-content/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors duration-500 pointer-events-none"></div>

              <!-- Card Header Bar (opaque so stacked top tabs stay razor crisp) -->
              <div class="px-6 py-4 bg-base-200 border-b border-base-content/10 flex items-center justify-between gap-3 shrink-0">
                <!-- Vision Tag -->
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0"></span>
                  <span class="text-[11px] font-mono font-bold tracking-wider text-base-content/75 uppercase truncate">
                    {{ getPillars(index).tag }}
                  </span>
                </div>

                <!-- Goal ID Badge -->
                <span class="text-[11px] font-mono px-2.5 py-0.5 rounded-lg glass-panel text-base-content/75 font-bold border border-base-content/10 shrink-0">
                  GOAL_#{{ String(index + 1).padStart(2, '0') }}
                </span>
              </div>

              <!-- Card Body Content -->
              <div class="p-6 sm:p-8 flex-1 flex flex-col justify-between">

                <div class="space-y-4">
                  <!-- Icon Box & Principle Title -->
                  <div class="flex items-start gap-4">
                    <div
                      class="w-14 h-14 rounded-2xl bg-base-200 border border-base-content/10 p-3 flex items-center justify-center text-base-content/75 group-hover:text-primary group-hover:border-primary/30 transition-colors duration-300 shrink-0 shadow-sm"
                      v-html="item.icon"
                    ></div>

                    <div class="flex-1 min-w-0">
                      <div class="text-[10px] font-mono uppercase tracking-widest text-base-content/50 font-semibold mb-1">
                        {{ locale === 'tr' ? 'Mimari İlke' : 'Core Principle' }}
                      </div>
                      <h3 class="font-heading text-xl sm:text-2xl font-black text-base-content leading-snug">
                        {{ item.title }}
                      </h3>
                    </div>
                  </div>

                  <!-- Text Summary -->
                  <div
                    v-html="item.text"
                    class="text-sm sm:text-base font-sans text-base-content/80 leading-relaxed font-normal"
                  ></div>
                </div>

                <!-- Focus Pillar Badges -->
                <div class="pt-5 mt-6 border-t border-base-content/10 space-y-3">
                  <div class="text-[10px] font-mono uppercase tracking-wider text-base-content/50 font-bold">
                    {{ $t('goal.key_pillars_label') }}
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <DotChip
                      v-for="(chip, cIdx) in getPillars(index).chips"
                      :key="cIdx"
                    >
                      {{ chip }}
                    </DotChip>
                  </div>
                </div>

              </div>

              <!-- Card Bottom Ribbon -->
              <div class="px-6 py-3.5 bg-base-200 border-t border-base-content/10 flex items-center justify-between text-xs font-mono text-base-content/65 shrink-0">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-primary inline-block"></span>
                  <span class="text-[11px] font-semibold text-base-content/75">{{ getPillars(index).status }}</span>
                </div>
                <div class="flex items-center gap-1 text-[11px] font-bold text-base-content/75">
                  <span>{{ $t('goal.target_label') }} 100%</span>
                  <span>→</span>
                </div>
              </div>

            </div>
          </article>
        </div>

      </div>
    </div>
  </section>
</template>

<style scoped>
/* Sticky vertical card stacking enabled only when desktop viewport + motion allow */
.goals-deck.goals-deck--stacking .goal-deck-slot {
  position: sticky;
  top: var(--stack-top, 6.5rem);
}

.goal-plate {
  --gx: 50%;
  --gy: 50%;
  --go: 0;
}

.goal-plate-spotlight {
  background: radial-gradient(
    420px circle at var(--gx) var(--gy),
    color-mix(in srgb, var(--color-primary) 8%, transparent),
    transparent 70%
  );
  opacity: var(--go);
}

.goal-plate-border {
  padding: 1px;
  background: radial-gradient(
    300px circle at var(--gx) var(--gy),
    color-mix(in srgb, var(--color-primary) 55%, transparent),
    transparent 72%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: var(--go);
}
</style>
