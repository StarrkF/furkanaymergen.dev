<script setup lang="ts">
import { ref, computed } from 'vue'
import { gsap } from 'gsap'

const { t, tm } = useI18n()
const sectionRef = ref<HTMLElement | null>(null)
const tabsBarRef = ref<HTMLElement | null>(null)
const activeTab = ref(1)

const warpPos = ref(0)
const warpVel = ref(0)

const reversed = (v: unknown) => (Array.isArray(v) ? [...v].reverse() : [])

const tabs = computed(() => [
  { id: 1, icon: 'briefcase', label: t('experience.work_life_tab'), items: reversed(tm('experience.work_life')) },
  { id: 2, icon: 'graduation', label: t('experience.education_tab'), items: reversed(tm('experience.education')) }
])

const currentItems = computed(() => tabs.value.find(tab => tab.id === activeTab.value)?.items ?? [])

const switchTab = (tab: number) => {
  if (activeTab.value === tab) return
  warpPos.value = 0
  warpVel.value = tab > activeTab.value ? 1.4 : -1.4
  activeTab.value = tab
}

const onTimelineMotion = (payload: { progress: number; velocity: number }) => {
  warpPos.value = payload.progress * 2.5
  warpVel.value = payload.velocity
}

const onTimelineLeave = (el: Element, done: () => void) => {
  if (!import.meta.client || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }
  gsap.to(el, {
    opacity: 0,
    x: -20,
    duration: 0.22,
    ease: 'power2.in',
    onComplete: done
  })
}

const onTimelineEnter = (el: Element, done: () => void) => {
  if (!import.meta.client || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }
  gsap.fromTo(
    el,
    { opacity: 0, x: 24 },
    {
      opacity: 1,
      x: 0,
      duration: 0.35,
      ease: 'power3.out',
      onComplete: done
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
          once: true
        }
      })
    }
  })
})
</script>

<template>
  <section ref="sectionRef" id="experiences" class="py-16 sm:py-20 px-4 sm:px-6 lg:px-12 relative z-10 overflow-x-clip">
    <!-- Three.js 3D Warp Tunnel Background -->
    <ExperienceWarpCanvas
      :camera-z="warpPos"
      :velocity="warpVel"
      :is-playing="true"
    />

    <div class="max-w-7xl mx-auto relative z-10">

      <!-- Section Title -->
      <section-title
        :badge="$t('experience.badge')"
        :subtitle="$t('experience.subtitle')"
      >
        {{ $t('experience.title') }}
      </section-title>

      <!-- Glassmorphic Tab Switcher -->
      <div ref="tabsBarRef" class="flex justify-center mt-6 mb-8 sm:mb-10">
        <div class="p-1.5 rounded-full glass-panel flex items-center gap-2 shadow-sm border border-base-content/10" role="tablist">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            @click="switchTab(tab.id)"
            class="flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full font-heading font-semibold text-xs sm:text-sm transition-all duration-300 cursor-pointer"
            :class="[
              activeTab === tab.id
                ? 'bg-primary text-primary-content hover:bg-primary/90 shadow-sm font-bold'
                : 'text-base-content/70 hover:text-base-content hover:bg-base-content/10'
            ]"
          >
            <span><UiIcon :name="tab.icon" class="w-[1em] h-[1em] inline-block align-middle" /></span>
            <span>{{ tab.label }}</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded-md" :class="activeTab === tab.id ? 'bg-primary-content/15 text-primary-content' : 'bg-base-content/10 text-base-content/60'">
              {{ tab.items.length }}
            </span>
          </button>
        </div>
      </div>

      <!-- Horizontal Timeline Container -->
      <div class="relative">
        <Transition :css="false" mode="out-in" @leave="onTimelineLeave" @enter="onTimelineEnter">
          <div :key="activeTab">
            <timeline :data="currentItems" @scroll-motion="onTimelineMotion" />
          </div>
        </Transition>
      </div>

    </div>
  </section>
</template>
