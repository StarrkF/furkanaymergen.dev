<script setup lang="ts">
import { computed, ref } from 'vue'

const { t } = useI18n()
const statsRootRef = ref<HTMLElement | null>(null)

const stats = computed(() => [
  { target: 5, suffix: '+', value: '5+', label: t('hero.stats.exp'), icon: 'activity' },
  { target: 10, suffix: '+', value: '10+', label: t('hero.stats.projects'), icon: 'layers' },
  { target: 15, suffix: '+', value: '15+', label: t('hero.stats.tools'), icon: 'tools' },
  { target: 100, suffix: '%', value: '100%', label: t('hero.stats.arch'), icon: 'shield' }
])

useGsapSection(statsRootRef, ({ gsap, mm, root }) => {
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const statNumbers = root.querySelectorAll<HTMLElement>('.hero-stat-number')
    statNumbers.forEach((el, idx) => {
      const target = Number(el.dataset.target || 0)
      const suffix = el.dataset.suffix || ''
      if (!target) return
      const proxy = { val: 0 }
      gsap.to(proxy, {
        val: target,
        duration: 1.25,
        delay: 0.2 + idx * 0.08,
        ease: 'power3.out',
        snap: { val: 1 },
        scrollTrigger: {
          trigger: root,
          start: 'top 95%',
          toggleActions: 'play none none none'
        },
        onUpdate: () => {
          el.textContent = `${Math.round(proxy.val)}${suffix}`
        },
        onComplete: () => {
          el.textContent = `${target}${suffix}`
        }
      })
    })
  })
})
</script>

<template>
  <div ref="statsRootRef" class="w-full max-w-6xl mx-auto z-10">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 p-3 sm:p-5 rounded-3xl glass-panel bg-base-200/92 backdrop-blur-xl border border-base-content/12 shadow-lg">
      <div
        v-for="(stat, idx) in stats"
        :key="idx"
        class="flex flex-col items-center justify-center p-2.5 sm:p-3 text-center border-r last:border-r-0 border-base-content/10"
      >
        <div
          class="hero-stat-number text-2xl sm:text-3xl lg:text-4xl font-heading font-black text-base-content tabular-nums"
          :data-target="stat.target"
          :data-suffix="stat.suffix"
        >
          {{ stat.value }}
        </div>
        <div class="text-xs sm:text-sm font-sans font-medium text-base-content/85 mt-1 flex items-center gap-1.5">
          <UiIcon :name="stat.icon" class="w-4 h-4 shrink-0 text-primary" />
          <span>{{ stat.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
