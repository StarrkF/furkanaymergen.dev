<script setup lang="ts">
import { ref } from 'vue'

const mapRef = ref<HTMLElement | null>(null)
const isActive = useSectionActivity(mapRef)
const stops = [
  { key: 'web', x: 18, y: 72 },
  { key: 'systems', x: 48, y: 40 },
  { key: 'ai', x: 82, y: 24 }
]
const selected = ref(2)
const pulse = ref(0)

function selectStop(index: number) {
  selected.value = index
  pulse.value++
}

useGsapSection(mapRef, ({ gsap, mm, root }) => {
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 85%', once: true } })
      .from(root.querySelectorAll('.terrain'), {
        opacity: 0, scale: 0.6, transformOrigin: 'center', duration: 1.2, stagger: 0.12, ease: 'power3.out'
      })
      .from(root.querySelector('.trail'), { strokeDashoffset: 1, duration: 1.1, ease: 'power2.inOut' }, 0.1)
      .from(root.querySelectorAll('button'), { opacity: 0, duration: 0.45, stagger: 0.25 }, 0.25)
  })
})
</script>

<template>
  <div ref="mapRef" class="pb-5">
    <div class="flex items-center justify-between gap-3">
      <h3 class="font-heading font-bold text-xl">{{ $t('about.journey.title') }}</h3>
      <span class="text-xs font-mono text-base-content/70">{{ $t('about.story_period') }}</span>
    </div>

    <div class="map relative my-5 rounded-2xl overflow-hidden bg-base-200 border border-base-content/10" :class="{ 'motion-paused': !isActive }"
         role="group" :aria-label="$t('about.journey.title')">
      <svg viewBox="0 0 400 250" class="w-full" fill="none" stroke="currentColor" aria-hidden="true">
        <defs>
          <path id="career-contour" d="M-74 -6C-84 -44 -35 -72 2 -58S40 -75 68 -36S90 29 46 44S-2 86 -36 55S-66 24 -74 -6Z" />
        </defs>
        <g v-for="(stop, i) in stops" :key="stop.key" :transform="`translate(${stop.x * 4} ${stop.y * 2.5}) rotate(${i * 75})`">
          <g class="terrain">
            <g class="contours" :class="{ active: selected === i }">
              <g class="wave" :style="{ animationDelay: `${-i * 2}s` }">
                <use v-for="n in 16" :key="n" href="#career-contour" :transform="`scale(${0.25 + n * 0.11}) rotate(${n * 3})`"
                     :opacity="1 - n / 18" :stroke-width="1 / (0.25 + n * 0.11)" />
              </g>
            </g>
          </g>
        </g>
        <path class="trail text-primary" d="M72 180C160 225 104 82 192 100S256 182 328 60"
              stroke-width="2" stroke-linecap="round" pathLength="1" stroke-dasharray="1" />
      </svg>
      <button v-for="(stop, i) in stops" :key="stop.key" type="button"
              class="marker absolute grid place-items-center size-11 rounded-full font-mono text-sm font-bold"
              :style="{ left: `${stop.x}%`, top: `${stop.y}%` }"
              :aria-label="$t(`about.journey.${stop.key}.title`)" :aria-pressed="selected === i"
              @click="selectStop(i)">
        <span v-if="selected === i && pulse" :key="pulse" aria-hidden="true" class="pulse absolute inset-0 rounded-full pointer-events-none"></span>
        0{{ i + 1 }}
      </button>
    </div>

    <div class="grid" aria-live="polite" aria-atomic="true">
      <div v-for="(stop, i) in stops" :key="stop.key" class="caption col-start-1 row-start-1"
           :aria-hidden="selected !== i">
        <h4 class="font-heading text-xl font-bold flex gap-3 items-center">
          <span class="font-mono text-sm text-base-content/60">0{{ i + 1 }}</span>
          {{ $t(`about.journey.${stop.key}.title`) }}
        </h4>
        <p class="mt-2 text-sm leading-relaxed text-base-content/80">{{ $t(`about.journey.${stop.key}.text`) }}</p>
      </div>
    </div>
    <ButtonGlass
      href="#projects"
      v-smooth-scroll
      :label="$t('about.journey.more')"
      class="button-glass--compact mt-4 inline-flex items-center font-heading font-semibold text-xs"
    />
  </div>
</template>

<style scoped>
.map {
  background-image: radial-gradient(color-mix(in srgb, currentColor 12%, transparent) 1px, transparent 1px);
  background-size: 16px 16px;
}

.contours { opacity: 0.24; }
.contours.active { color: var(--color-primary); opacity: 0.72; }

.marker {
  translate: -50% -50%;
  background: var(--color-base-100);
  border: 1px solid currentColor;
  cursor: pointer;
}

.marker[aria-pressed="true"] {
  color: var(--color-primary-content);
  background: var(--color-primary);
  border-color: var(--color-primary);
  box-shadow: 0 0 0 7px color-mix(in srgb, var(--color-primary) 18%, transparent);
}

.caption[aria-hidden="true"] { visibility: hidden; opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .pulse { display: none; }
}

@media (prefers-reduced-motion: no-preference) {
  .wave { animation: drift 8s ease-in-out infinite alternate; }
  .pulse {
    border: 2px solid var(--color-primary);
    animation: ripple 850ms ease-out forwards;
  }
  .contours { transition: opacity 650ms, color 650ms, transform 900ms cubic-bezier(.22, 1, .36, 1); }
  .contours.active { transform: scale(1.3) rotate(12deg); }
  .marker { transition: scale 250ms, background-color 300ms, color 300ms, box-shadow 400ms; }
  .marker:is(:hover, :focus-visible) { scale: 1.1; }
  .marker:active { scale: 0.93; }
  .caption:not([aria-hidden="true"]) { animation: rise 450ms cubic-bezier(.22, 1, .36, 1); }
}

@keyframes drift {
  from { transform: rotate(-10deg) scale(0.94, 1.06); }
  to { transform: rotate(16deg) scale(1.1, 0.92); }
}

@keyframes ripple {
  from { opacity: 0.9; transform: scale(1); }
  to { opacity: 0; transform: scale(3.2); }
}

@keyframes rise {
  from { opacity: 0; transform: translateY(10px); }
}
</style>