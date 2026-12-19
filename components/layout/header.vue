<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { normalizeThemePreference } from '~/utils/theme.mjs'

const colorMode = useColorMode()
const { locale, tm } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const scrollProgress = useState<number>('scroll-progress', () => 0)

const isScrolled = ref(false)
const mobileMenuOpen = ref(false)
const activeHref = ref('')
const hoveredHref = ref('')

const navRef = ref<HTMLElement | null>(null)
const navPillRef = ref<HTMLElement | null>(null)
const linkRefs = ref<Record<string, HTMLElement | null>>({})

const menuItems = computed<Array<{ href: string; name: string }>>(() => {
  const items = tm('app.menu')
  return Array.isArray(items) ? items : []
})

const registerLinkRef = (href: string, el: any) => {
  linkRefs.value[href] = el instanceof HTMLElement ? el : null
}

const moveIndicatorTo = (href: string, instant = false) => {
  if (!import.meta.client) return
  const pill = navPillRef.value
  const nav = navRef.value
  if (!pill || !nav) return

  const targetEl = href ? linkRefs.value[href] : null
  if (!targetEl) {
    gsap.to(pill, {
      opacity: 0,
      scale: 0.94,
      duration: instant ? 0 : 0.22,
      ease: 'power2.out',
      overwrite: 'auto'
    })
    return
  }

  const navRect = nav.getBoundingClientRect()
  const targetRect = targetEl.getBoundingClientRect()
  const x = targetRect.left - navRect.left
  const width = targetRect.width
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (instant || reduced) {
    gsap.set(pill, { x, width, opacity: 1, scale: 1 })
  } else {
    gsap.to(pill, {
      x,
      width,
      opacity: 1,
      scale: 1,
      duration: 0.36,
      ease: 'power3.out',
      overwrite: 'auto'
    })
  }
}

const syncActiveSection = () => {
  const winScroll = window.scrollY
  isScrolled.value = winScroll > 40

  const probeY = winScroll + window.innerHeight * 0.34
  let found = ''
  for (let i = menuItems.value.length - 1; i >= 0; i--) {
    const item = menuItems.value[i]
    const id = item.href.replace(/^#/, '')
    const el = document.getElementById(id)
    if (el) {
      const top = el.getBoundingClientRect().top + winScroll
      if (probeY >= top - 80) {
        found = item.href
        break
      }
    }
  }
  activeHref.value = found
}

let scrollFrame = 0
const handleScroll = () => {
  if (scrollFrame) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0
    syncActiveSection()
  })
}

const handleResize = () => {
  syncActiveSection()
  moveIndicatorTo(hoveredHref.value || activeHref.value, true)
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && mobileMenuOpen.value) {
    mobileMenuOpen.value = false
  }
}

const onNavEnter = (href: string) => {
  hoveredHref.value = href
  moveIndicatorTo(href)
}

const onNavLeave = () => {
  hoveredHref.value = ''
  moveIndicatorTo(activeHref.value)
}

const setTheme = (theme: string) => {
  colorMode.preference = normalizeThemePreference(theme)
}

watch(() => [colorMode.preference, colorMode.unknown], () => {
  if (colorMode.unknown) return
  const preference = normalizeThemePreference(colorMode.preference, colorMode.value)
  if (colorMode.preference !== preference) colorMode.preference = preference
}, { immediate: true })

watch(activeHref, (nextHref) => {
  if (!hoveredHref.value) {
    moveIndicatorTo(nextHref)
  }
})

watch(locale, async () => {
  await nextTick()
  moveIndicatorTo(hoveredHref.value || activeHref.value, true)
})

const scrollTop = () => {
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleResize, { passive: true })
  window.addEventListener('keydown', handleKeydown)
  syncActiveSection()
  nextTick(() => moveIndicatorTo(activeHref.value, true))
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('keydown', handleKeydown)
  cancelAnimationFrame(scrollFrame)
})
</script>

<template>
  <header
    class="fixed top-0 left-0 right-0 z-50 flex items-center justify-center px-3 sm:px-5 transition-[padding] duration-500 ease-out"
    :class="isScrolled ? 'py-2 sm:py-3' : 'py-3.5 sm:py-5'"
  >
    <div
      class="header-shell relative w-full mx-auto flex items-center justify-between px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full overflow-hidden transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-out"
      :class="[
        isScrolled
          ? 'max-w-5xl glass-panel shadow-[0_18px_46px_-18px_rgba(0,0,0,0.45)] border-base-content/15'
          : 'max-w-7xl bg-base-200/50 backdrop-blur-xl border border-base-content/10 shadow-[0_8px_28px_-14px_rgba(0,0,0,0.22)]'
      ]"
    >
      <!-- Top Specular Accent Hairline -->
      <span
        aria-hidden="true"
        class="pointer-events-none absolute top-0 left-8 right-8 h-px bg-linear-to-r from-transparent via-primary/40 to-transparent transition-opacity duration-500"
        :class="isScrolled ? 'opacity-100' : 'opacity-45'"
      ></span>

      <!-- Integrated Bottom Scroll Progress Micro-Bar -->
      <span
        aria-hidden="true"
        class="pointer-events-none absolute bottom-0 left-6 right-6 h-[1.5px] origin-left bg-linear-to-r from-primary/30 via-primary to-primary/40 transition-opacity duration-300 will-change-transform"
        :class="isScrolled ? 'opacity-80' : 'opacity-0'"
        :style="{ transform: `scaleX(${Math.min(1, Math.max(0, scrollProgress / 100))})` }"
      ></span>

      <!-- Animated Site Logo -->
      <a
        href="#home"
        @click.prevent="scrollTop"
        class="no-underline focus:outline-hidden shrink-0"
      >
        <app-logo size="md" />
      </a>

      <!-- Desktop Navigation Menu with Sliding GSAP Indicator Pill -->
      <nav
        ref="navRef"
        @mouseleave="onNavLeave"
        aria-label="Primary Navigation"
        class="hidden lg:flex relative items-center gap-0.5 bg-base-content/[0.045] p-1 rounded-full border border-base-content/10 backdrop-blur-lg"
      >
        <!-- Sliding Glass Pill -->
        <span
          ref="navPillRef"
          aria-hidden="true"
          class="pointer-events-none absolute left-0 top-1 bottom-1 rounded-full bg-base-100/90 border border-primary/25 shadow-[0_2px_12px_-4px_color-mix(in_srgb,var(--color-primary)_28%,transparent)] opacity-0 will-change-transform"
        ></span>

        <a
          v-for="(item, idx) in menuItems"
          :key="item.href"
          :ref="(el) => registerLinkRef(item.href, el)"
          :href="item.href"
          v-smooth-scroll
          @mouseenter="onNavEnter(item.href)"
          @focus="onNavEnter(item.href)"
          class="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-heading font-medium rounded-full transition-colors duration-200"
          :class="activeHref === item.href ? 'text-base-content font-semibold' : 'text-base-content/70 hover:text-base-content'"
        >
          <span
            class="text-[10px] font-mono tabular-nums transition-colors duration-200"
            :class="activeHref === item.href ? 'text-primary font-bold' : 'text-base-content/40'"
          >
            {{ String(idx + 1).padStart(2, '0') }}
          </span>
          <span>{{ item.name }}</span>
        </a>
      </nav>

      <!-- Right Action Controls (Segmented Language + Theme Capsule, Contact CTA, Mobile Toggle) -->
      <div class="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <!-- Segmented Utility Capsule -->
        <div class="flex items-center gap-1 p-1 rounded-full bg-base-content/[0.045] border border-base-content/10">
          <!-- Language Switcher Pill -->
          <NuxtLink
            :to="switchLocalePath(locale === 'tr' ? 'en' : 'tr')"
            :prefetch="false"
            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-base-100/70 text-xs font-mono font-semibold text-base-content/85 transition-all duration-200 cursor-pointer hover:text-primary group"
            :title="locale === 'tr' ? 'Switch to English' : 'Türkçe\'ye Geç'"
          >
            <span class="relative flex w-4 h-4 rounded-full overflow-hidden border border-base-content/25 shadow-xs shrink-0 group-hover:scale-110 transition-transform duration-300">
              <nuxt-img
                :src="locale === 'tr' ? '/images/tr.png' : '/images/en.png'"
                :alt="locale === 'tr' ? 'Türkçe' : 'English'"
                width="32"
                height="32"
                class="w-full h-full object-cover"
              />
            </span>
            <span class="uppercase tracking-wider font-bold text-[11px]">{{ locale }}</span>
          </NuxtLink>

          <span aria-hidden="true" class="w-px h-4 bg-base-content/12"></span>

          <!-- Theme Toggle Button (preserves exact wrapper contract for theme-ui.test.mjs) -->
          <span class="flex shrink-0 w-8 h-8 sm:w-9 sm:h-9">
            <ColorScheme>
              <template #placeholder>
                <span aria-hidden="true" class="block w-full h-full rounded-full glass-panel"></span>
              </template>
              <button
                type="button"
                class="flex items-center justify-center w-full h-full rounded-full hover:bg-base-100/70 text-base-content/80 hover:text-primary transition-colors duration-200 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                :title="$t(colorMode.value === 'dark' ? 'app.theme_switch.to_light' : 'app.theme_switch.to_dark')"
                :aria-label="$t(colorMode.value === 'dark' ? 'app.theme_switch.to_light' : 'app.theme_switch.to_dark')"
                @click="setTheme(colorMode.value === 'dark' ? 'light' : 'dark')"
              >
                <svg v-if="colorMode.value === 'dark'" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-300 group-hover:rotate-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="4"/>
                  <path d="M12 2v2"/>
                  <path d="M12 20v2"/>
                  <path d="m4.93 4.93 1.41 1.41"/>
                  <path d="m17.66 17.66 1.41 1.41"/>
                  <path d="M2 12h2"/>
                  <path d="M20 12h2"/>
                  <path d="m6.34 17.66-1.41 1.41"/>
                  <path d="m19.07 4.93-1.41 1.41"/>
                </svg>
                <svg v-else aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-300 group-hover:-rotate-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>
                </svg>
              </button>
            </ColorScheme>
          </span>
        </div>

        <!-- Quick Contact Link Button (Desktop) -->
        <a
          href="#contact"
          v-smooth-scroll
          class="button-glass button-glass--compact hidden sm:inline-flex shrink-0 items-center font-heading font-semibold text-xs"
        >
          <span class="button-label">{{ locale === 'tr' ? 'İletişim' : 'Contact' }}</span>
          <span class="button-icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 17 17 7M7 7h10v10"/>
            </svg>
          </span>
        </a>

        <!-- Mobile Menu Toggle Button -->
        <button
          type="button"
          @click="mobileMenuOpen = !mobileMenuOpen"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-navigation"
          class="lg:hidden flex items-center justify-center w-9 h-9 rounded-full glass-panel text-base-content/90 hover:text-primary hover:border-primary/35 transition-colors cursor-pointer"
          aria-label="Toggle Navigation Menu"
        >
          <svg v-if="!mobileMenuOpen" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16m-7 6h7"/>
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Mobile Backdrop Scrim -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="mobileMenuOpen"
        @click="mobileMenuOpen = false"
        class="lg:hidden fixed inset-0 bg-base-100/60 backdrop-blur-xs z-40"
        aria-hidden="true"
      ></div>
    </Transition>

    <!-- Mobile Drawer Overlay -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 -translate-y-4 scale-[0.98]"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-4 scale-[0.98]"
    >
      <div
        id="mobile-navigation"
        v-if="mobileMenuOpen"
        class="lg:hidden fixed top-20 left-3 right-3 p-5 bg-base-200/95 backdrop-blur-2xl rounded-3xl border border-base-content/15 shadow-[0_24px_64px_rgba(0,0,0,0.55)] z-50 flex flex-col gap-3"
      >
        <!-- Drawer Top Specular Accent -->
        <span aria-hidden="true" class="pointer-events-none absolute top-0 left-10 right-10 h-px bg-linear-to-r from-transparent via-primary/45 to-transparent"></span>

        <ul class="flex flex-col gap-1">
          <li v-for="(item, idx) in menuItems" :key="item.href">
            <a
              :href="item.href"
              v-smooth-scroll
              @click="mobileMenuOpen = false"
              class="flex items-center justify-between px-3.5 py-3 rounded-2xl font-heading font-medium text-base transition-colors"
              :class="activeHref === item.href ? 'bg-primary/12 text-base-content border border-primary/25 font-semibold' : 'text-base-content/85 hover:text-base-content hover:bg-base-content/8 border border-transparent'"
            >
              <span class="flex items-center gap-3">
                <span class="text-[11px] font-mono tabular-nums" :class="activeHref === item.href ? 'text-primary font-bold' : 'text-base-content/45'">
                  {{ String(idx + 1).padStart(2, '0') }}
                </span>
                <span>{{ item.name }}</span>
              </span>
              <span class="flex items-center gap-2">
                <span v-if="activeHref === item.href" class="w-1.5 h-1.5 rounded-full bg-primary"></span>
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </span>
            </a>
          </li>
          <li>
            <a
              href="#contact"
              v-smooth-scroll
              @click="mobileMenuOpen = false"
              class="button-glass flex items-center font-heading font-semibold text-sm mt-2"
            >
              <span class="button-label">{{ $t('header.contact') }}</span>
              <span class="button-icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M7 17 17 7M7 7h10v10"/>
                </svg>
              </span>
            </a>
          </li>
        </ul>

        <!-- Mobile Language Selector with Flag Images -->
        <div class="flex items-center justify-between p-3 rounded-2xl glass-panel border border-base-content/10 mt-1">
          <span class="text-xs font-mono text-base-content/70 font-semibold">{{ locale === 'tr' ? 'Dil Seçimi' : 'Language' }}</span>
          <div class="flex items-center gap-1.5">
            <NuxtLink
              :to="switchLocalePath('tr')"
              :prefetch="false"
              @click="mobileMenuOpen = false"
              class="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
              :class="locale === 'tr' ? 'bg-primary/10 text-primary border border-primary/30 shadow-xs' : 'text-base-content/70 hover:bg-base-content/5'"
            >
              <img src="/images/tr.png" alt="Türkçe" width="16" height="16" class="w-4 h-4 rounded-full object-cover border border-base-content/20 shrink-0" />
              <span>TR</span>
            </NuxtLink>
            <NuxtLink
              :to="switchLocalePath('en')"
              :prefetch="false"
              @click="mobileMenuOpen = false"
              class="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
              :class="locale === 'en' ? 'bg-primary/10 text-primary border border-primary/30 shadow-xs' : 'text-base-content/70 hover:bg-base-content/5'"
            >
              <img src="/images/en.png" alt="English" width="16" height="16" class="w-4 h-4 rounded-full object-cover border border-base-content/20 shrink-0" />
              <span>EN</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </Transition>
  </header>
</template>
