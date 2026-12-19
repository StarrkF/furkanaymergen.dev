<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const { tm, locale } = useI18n()
const sectionRef = ref<HTMLElement | null>(null)
const tabsBarRef = ref<HTMLElement | null>(null)
const activeTab = ref(1)

const educationData = ref<any[]>([])
const workLifeData = ref<any[]>([])

const loadAndReverseData = () => {
  const edu = tm('experience.education')
  const work = tm('experience.work_life')
  educationData.value = Array.isArray(edu) ? [...edu].reverse() : []
  workLifeData.value = Array.isArray(work) ? [...work].reverse() : []
}

watch(locale, loadAndReverseData, { immediate: true })

const switchTab = (tab: number) => {
  if (activeTab.value === tab) return
  activeTab.value = tab
}

const onTimelineLeave = (el: Element, done: () => void) => {
  if (!import.meta.client || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }
  gsap.to(el, {
    opacity: 0,
    y: -14,
    duration: 0.22,
    ease: 'power2.in',
    onComplete: done
  })
}

const onTimelineEnter = (el: Element, done: () => void) => {
  if (!import.meta.client || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    nextTick(() => ScrollTrigger.refresh())
    return
  }
  gsap.fromTo(
    el,
    { opacity: 0, y: 18 },
    {
      opacity: 1,
      y: 0,
      duration: 0.35,
      ease: 'power3.out',
      onComplete: () => {
        done()
        requestAnimationFrame(() => ScrollTrigger.refresh())
      }
    }
  )
}

useGsapSection(sectionRef, ({ gsap: g, mm }) => {
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    if (tabsBarRef.value) {
      g.from(tabsBarRef.value, {
        y: 20,
        autoAlpha: 0,
        duration: 0.65,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: tabsBarRef.value,
          start: 'top 88%',
          toggleActions: 'play none none none'
        }
      })
    }
  })
})
</script>

<template>
  <section ref="sectionRef" id="experiences" class="min-h-screen py-20 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip">
    <div class="max-w-6xl mx-auto">

      <!-- Section Title -->
      <section-title
        :badge="$t('experience.badge')"
        :subtitle="$t('experience.subtitle')"
      >
        {{ $t('experience.title') }}
      </section-title>

      <!-- Glassmorphic Tab Switcher -->
      <div ref="tabsBarRef" class="flex justify-center mt-8 mb-14 sm:mb-16">
        <div class="p-1.5 rounded-full glass-panel flex items-center gap-2 shadow-sm border border-base-content/10" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 1"
            @click="switchTab(1)"
            class="flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full font-heading font-semibold text-xs sm:text-sm transition-all duration-300 cursor-pointer"
            :class="[
              activeTab === 1
                ? 'bg-primary text-primary-content hover:bg-primary/90 shadow-sm font-bold'
                : 'text-base-content/70 hover:text-base-content hover:bg-base-content/10'
            ]"
          >
            <span><UiIcon name="briefcase" class="w-[1em] h-[1em] inline-block align-middle" /></span>
            <span>{{ $t('experience.work_life_tab') }}</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded-md" :class="activeTab === 1 ? 'bg-primary-content/15 text-primary-content' : 'bg-base-content/10 text-base-content/60'">
              {{ workLifeData.length }}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 2"
            @click="switchTab(2)"
            class="flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full font-heading font-semibold text-xs sm:text-sm transition-all duration-300 cursor-pointer"
            :class="[
              activeTab === 2
                ? 'bg-primary text-primary-content hover:bg-primary/90 shadow-sm font-bold'
                : 'text-base-content/70 hover:text-base-content hover:bg-base-content/10'
            ]"
          >
            <span><UiIcon name="graduation" class="w-[1em] h-[1em] inline-block align-middle" /></span>
            <span>{{ $t('experience.education_tab') }}</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded-md" :class="activeTab === 2 ? 'bg-primary-content/15 text-primary-content' : 'bg-base-content/10 text-base-content/60'">
              {{ educationData.length }}
            </span>
          </button>
        </div>
      </div>

      <!-- Timeline Container -->
      <div class="relative">
        <Transition :css="false" mode="out-in" @leave="onTimelineLeave" @enter="onTimelineEnter">
          <div v-if="activeTab === 1" key="work">
            <timeline :data="workLifeData" type="work" />
          </div>
          <div v-else-if="activeTab === 2" key="edu">
            <timeline :data="educationData" type="edu" />
          </div>
        </Transition>
      </div>

    </div>
  </section>
</template>
