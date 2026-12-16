<script setup lang="ts">
import { ref, computed } from 'vue'

const { t, tm } = useI18n()
const activeTab = ref(1)

const reversed = (v: unknown) => Array.isArray(v) ? [...v].reverse() : []

const tabs = computed(() => [
  { id: 1, icon: 'briefcase', label: t('experience.work_life_tab'), items: reversed(tm('experience.work_life')) },
  { id: 2, icon: 'graduation', label: t('experience.education_tab'), items: reversed(tm('experience.education')) }
])

const currentItems = computed(() => tabs.value.find(tab => tab.id === activeTab.value)?.items ?? [])
</script>

<template>
  <section id="experiences" class="min-h-screen py-20 px-4 sm:px-6 lg:px-12 relative z-10">
    <div class="max-w-6xl mx-auto">
      
      <!-- Section Title -->
      <section-title
        :badge="$t('experience.badge')"
        :subtitle="$t('experience.subtitle')"
      >
        {{ $t('experience.title') }}
      </section-title>

      <!-- Glassmorphic Tab Switcher -->
      <div data-aos="fade-up" class="flex justify-center mt-10 mb-14 sm:mb-16">
        <div class="p-1.5 rounded-full glass-panel flex items-center gap-2 shadow-sm">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            @click="activeTab = tab.id"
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

      <!-- Timeline Container -->
      <div class="relative">
        <Transition name="fade" mode="out-in">
          <div :key="activeTab">
            <timeline :data="currentItems" />
          </div>
        </Transition>
      </div>

    </div>
  </section>
</template>
