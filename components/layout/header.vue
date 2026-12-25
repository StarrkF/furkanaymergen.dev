<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { gsap } from 'gsap'
import { normalizeThemePreference } from '~/utils/theme.mjs'

const colorMode = useColorMode()
const { locale, tm } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const { scrollProgress, isScrolled, activeNavHref: activeHref } = useScrollTelemetry()

const mobileMenuOpen = ref(false)
const hoveredHref = ref('')

const navRef = ref<HTMLElement | null>(null)
const navRailRef = ref<HTMLElement | null>(null)
const navGlowRef = ref<HTMLElement | null>(null)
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
  const rail = navRailRef.value
  const glow = navGlowRef.value
  const nav = navRef.value
  if (!rail || !glow || !nav) return

  const targetEl = href ? linkRefs.value[href] : null
  if (!targetEl) {
    gsap.to([rail, glow], {
      opacity: 0,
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
    gsap.set([rail, glow], { x, width, opacity: 1 })
  } else {
    gsap.to([rail, glow], {
      x,
      width,
      opacity: 1,
      duration: 0.36,
      ease: 'power3.out',
      overwrite: 'auto'
    })
  }
}

const handleResize = () => {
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
  if (navRef.value) {
    navRef.value.style.setProperty('--ho', '0')
  }
  moveIndicatorTo(activeHref.value)
}

const onNavPointerMove = (e: PointerEvent) => {
  if (e.pointerType === 'touch' || !navRef.value) return
  const rect = navRef.value.getBoundingClientRect()
  navRef.value.style.setProperty('--hx', `${(e.clientX - rect.left).toFixed(1)}px`)
  navRef.value.style.setProperty('--hy', `${(e.clientY - rect.top).toFixed(1)}px`)
  navRef.value.style.setProperty('--ho', '1')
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

watch(mobileMenuOpen, (open) => {
  if (!import.meta.client) return
  document.documentElement.style.overflow = open ? 'hidden' : ''
})

const scrollTop = () => {
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('resize', handleResize, { passive: true })
  window.addEventListener('keydown', handleKeydown)
  nextTick(() => moveIndicatorTo(activeHref.value, true))
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('keydown', handleKeydown)
  if (import.meta.client) {
    document.documentElement.style.overflow = ''
  }
})
</script>

<template>
  <header
    class="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 transition-[padding] duration-500 ease-out"
    :class="isScrolled ? 'py-2 sm:py-2.5' : 'py-3 sm:py-4'"
  >
    <!-- Modular Tri-Island Command Deck -->
    <div
      class="w-full mx-auto flex items-center justify-between gap-2.5 sm:gap-3 transition-[max-width] duration-500 ease-out"
      :class="isScrolled ? 'max-w-6xl' : 'max-w-7xl'"
    >
      <!-- Island 1: Brand Identity Pod -->
      <div
        class="relative rounded-2xl px-3 sm:px-4 py-2 border backdrop-blur-xl transition-all duration-500 shrink-0 group overflow-hidden"
        :class="
          isScrolled
            ? 'bg-base-100/85 border-base-content/15 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.45)]'
            : 'bg-base-100/65 border-base-content/10 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.22)]'
        "
      >
        <span
          aria-hidden="true"
          class="pointer-events-none absolute top-0 left-4 right-4 h-px bg-linear-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        ></span>
        <a
          href="#home"
          @click.prevent="scrollTop"
          class="no-underline focus:outline-hidden block"
        >
          <app-logo size="md" />
        </a>
      </div>

      <!-- Island 2: Kinetic Architectural Navigation Dock (Desktop) -->
      <nav
        ref="navRef"
        @pointermove="onNavPointerMove"
        @mouseleave="onNavLeave"
        aria-label="Primary Navigation"
        class="nav-dock hidden lg:flex relative items-center gap-0.5 px-2 py-1.5 rounded-2xl border backdrop-blur-xl overflow-hidden transition-all duration-500"
        :class="
          isScrolled
            ? 'bg-base-100/88 border-base-content/15 shadow-[0_16px_42px_-16px_rgba(0,0,0,0.48)]'
            : 'bg-base-100/70 border-base-content/12 shadow-[0_8px_26px_-14px_rgba(0,0,0,0.24)]'
        "
      >
        <!-- Cursor-Tracked Perimeter Border Laser Glow -->
        <span aria-hidden="true" class="nav-dock-border pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"></span>

        <!-- Micro Architectural Corner Accents -->
        <span aria-hidden="true" class="pointer-events-none absolute top-1 left-2 w-1 h-1 rounded-full bg-primary/45"></span>
        <span aria-hidden="true" class="pointer-events-none absolute top-1 right-2 w-1 h-1 rounded-full bg-primary/45"></span>

        <!-- GSAP Soft Vertical Beam Prism -->
        <span
          ref="navGlowRef"
          aria-hidden="true"
          class="pointer-events-none absolute left-0 top-1.5 bottom-1.5 rounded-xl bg-linear-to-t from-primary/14 to-transparent opacity-0 will-change-transform"
        ></span>

        <!-- GSAP Sliding Glowing Laser Rail -->
        <span
          ref="navRailRef"
          aria-hidden="true"
          class="pointer-events-none absolute left-0 bottom-0.5 h-[2px] rounded-full bg-primary shadow-[0_0_12px_var(--color-primary)] opacity-0 will-change-transform"
        ></span>

        <!-- Navigation Links with Kinetic Slot-Flip Typography -->
        <a
          v-for="(item, idx) in menuItems"
          :key="item.href"
          :ref="(el) => registerLinkRef(item.href, el)"
          :href="item.href"
          v-smooth-scroll
          @mouseenter="onNavEnter(item.href)"
          @focus="onNavEnter(item.href)"
          class="nav-link relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-heading font-medium rounded-xl transition-colors duration-200"
          :class="activeHref === item.href ? 'text-base-content font-semibold' : 'text-base-content/75 hover:text-base-content'"
        >
          <span
            class="text-[10px] font-mono tabular-nums transition-colors duration-200"
            :class="activeHref === item.href || hoveredHref === item.href ? 'text-primary font-bold' : 'text-base-content/45'"
          >
            {{ String(idx + 1).padStart(2, '0') }}
          </span>
          <span class="nav-kinetic-mask">
            <span class="nav-kinetic-primary">{{ item.name }}</span>
            <span aria-hidden="true" class="nav-kinetic-secondary text-primary font-semibold">{{ item.name }}</span>
          </span>
        </a>

        <!-- Vertical Hairline -->
        <span aria-hidden="true" class="w-px h-4 bg-base-content/12 mx-1.5 shrink-0"></span>

        <!-- Live Scroll-Progress Telemetry Chip -->
        <div
          class="relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-base-200/70 border border-base-content/10 text-[10px] font-mono font-bold tabular-nums text-base-content/75"
          :title="locale === 'tr' ? 'Sayfa İlerlemesi' : 'Scroll Progress'"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
          <span>{{ Math.round(scrollProgress) }}%</span>
        </div>

        <!-- Integrated Bottom Scroll-Progress Bar -->
        <span
          aria-hidden="true"
          class="pointer-events-none absolute bottom-0 left-3 right-3 h-[1.5px] origin-left bg-linear-to-r from-primary/30 via-primary to-primary/40 transition-opacity duration-300 will-change-transform"
          :class="isScrolled ? 'opacity-75' : 'opacity-0'"
          :style="{ transform: `scaleX(${Math.min(1, Math.max(0, scrollProgress / 100))})` }"
        ></span>
      </nav>

      <!-- Island 3: Tactical Utility & CTA Pod -->
      <div
        class="relative rounded-2xl px-2 sm:px-2.5 py-1.5 border backdrop-blur-xl transition-all duration-500 flex items-center gap-1.5 sm:gap-2 shrink-0"
        :class="
          isScrolled
            ? 'bg-base-100/88 border-base-content/15 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.45)]'
            : 'bg-base-100/70 border-base-content/12 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.22)]'
        "
      >
        <!-- Language Switcher Pill -->
        <NuxtLink
          :to="switchLocalePath(locale === 'tr' ? 'en' : 'tr')"
          :prefetch="false"
          class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-base-200/80 text-xs font-mono font-semibold text-base-content/85 transition-all duration-200 cursor-pointer hover:text-primary group"
          :title="locale === 'tr' ? 'Switch to English' : 'Türkçe\'ye Geç'"
        >
          <span class="relative flex w-4 h-4 rounded-full overflow-hidden border border-base-content/25 shadow-xs shrink-0 group-hover:scale-110 transition-transform duration-300">
            <img
              :src="locale === 'tr' ? '/images/tr.png' : '/images/en.png'"
              :alt="locale === 'tr' ? 'Türkçe' : 'English'"
              width="32"
              height="32"
              decoding="async"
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
              <span aria-hidden="true" class="block w-full h-full rounded-xl glass-panel"></span>
            </template>
            <button
              type="button"
              class="flex items-center justify-center w-full h-full rounded-xl hover:bg-base-200/80 text-base-content/80 hover:text-primary transition-colors duration-200 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              :title="$t(colorMode.value === 'dark' ? 'app.theme_switch.to_light' : 'app.theme_switch.to_dark')"
              :aria-label="$t(colorMode.value === 'dark' ? 'app.theme_switch.to_light' : 'app.theme_switch.to_dark')"
              @click="setTheme(colorMode.value === 'dark' ? 'light' : 'dark')"
            >
              <svg v-if="colorMode.value === 'dark'" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-300 group-hover:rotate-45 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
              <svg v-else aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>
              </svg>
            </button>
          </ColorScheme>
        </span>

        <!-- Quick Contact Link Button (Desktop) -->
        <ButtonGlass
          href="#contact"
          v-smooth-scroll
          :label="locale === 'tr' ? 'İletişim' : 'Contact'"
          class="button-glass--compact hidden sm:inline-flex shrink-0 items-center font-heading font-semibold text-xs"
        />

        <!-- Kinetic Morphing 2-Line Hamburger Button (Mobile) -->
        <button
          type="button"
          @click="mobileMenuOpen = !mobileMenuOpen"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-navigation"
          class="lg:hidden flex flex-col items-center justify-center gap-1.5 w-9 h-9 rounded-xl glass-panel text-base-content/90 hover:text-primary hover:border-primary/35 transition-colors cursor-pointer"
          aria-label="Toggle Navigation Menu"
        >
          <span
            class="block w-4 h-0.5 bg-current rounded-full transition-transform duration-300 ease-out"
            :class="mobileMenuOpen ? 'translate-y-[4px] rotate-45 text-primary' : ''"
          ></span>
          <span
            class="block w-4 h-0.5 bg-current rounded-full transition-transform duration-300 ease-out"
            :class="mobileMenuOpen ? '-translate-y-[4px] -rotate-45 text-primary' : ''"
          ></span>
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
        class="lg:hidden fixed inset-0 bg-base-100/70 backdrop-blur-md z-40"
        aria-hidden="true"
      ></div>
    </Transition>

    <!-- Staggered Architectural Mobile Drawer -->
    <Transition name="mobile-sheet">
      <div
        id="mobile-navigation"
        v-if="mobileMenuOpen"
        class="lg:hidden fixed top-20 left-3 right-3 p-5 bg-base-200/95 backdrop-blur-2xl rounded-3xl border border-base-content/14 shadow-[0_24px_64px_rgba(0,0,0,0.55)] z-50 flex flex-col gap-3"
      >
        <span aria-hidden="true" class="pointer-events-none absolute top-0 left-10 right-10 h-px bg-linear-to-r from-transparent via-primary/55 to-transparent"></span>

        <ul class="flex flex-col gap-1.5">
          <li
            v-for="(item, idx) in menuItems"
            :key="item.href"
            class="mobile-nav-item"
            :style="{ transitionDelay: `${idx * 45}ms` }"
          >
            <a
              :href="item.href"
              v-smooth-scroll
              @click="mobileMenuOpen = false"
              class="relative flex items-center justify-between px-4 py-3 rounded-2xl font-heading font-medium text-base transition-colors overflow-hidden"
              :class="activeHref === item.href ? 'bg-primary/12 text-base-content border border-primary/25 font-semibold' : 'text-base-content/85 hover:text-base-content hover:bg-base-content/8 border border-transparent'"
            >
              <span
                v-if="activeHref === item.href"
                aria-hidden="true"
                class="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)]"
              ></span>
              <span class="flex items-center gap-3">
                <span class="text-[11px] font-mono tabular-nums" :class="activeHref === item.href ? 'text-primary font-bold' : 'text-base-content/45'">
                  {{ String(idx + 1).padStart(2, '0') }}
                </span>
                <span>{{ item.name }}</span>
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </a>
          </li>
          <li class="pt-1">
            <ButtonGlass
              href="#contact"
              v-smooth-scroll
              @click="mobileMenuOpen = false"
              :label="$t('header.contact')"
              class="flex items-center font-heading font-semibold text-sm"
            />
          </li>
        </ul>

        <!-- Mobile Language Selector with Flag Images -->
        <div class="flex items-center justify-between p-3 rounded-2xl glass-panel border border-base-content/10 mt-1">
          <span class="text-xs font-mono text-base-content/70 font-semibold">{{ locale === 'tr' ? 'Dil Seçimi' : 'Language' }}</span>
          <div class="flex items-center gap-1.5">
            <NuxtLink
              v-for="lang in [{ code: 'tr', label: 'Türkçe' }, { code: 'en', label: 'English' }]"
              :key="lang.code"
              :to="switchLocalePath(lang.code)"
              :prefetch="false"
              @click="mobileMenuOpen = false"
              class="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
              :class="locale === lang.code ? 'bg-primary/10 text-primary border border-primary/30 shadow-xs' : 'text-base-content/70 hover:bg-base-content/5'"
            >
              <img :src="`/images/${lang.code}.png`" :alt="lang.label" width="16" height="16" class="w-4 h-4 rounded-full object-cover border border-base-content/20 shrink-0" />
              <span>{{ lang.code.toUpperCase() }}</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </Transition>
  </header>
</template>

<style>
.nav-dock {
  --hx: 50%;
  --hy: 50%;
  --ho: 0;
}

.nav-dock-border {
  padding: 1px;
  background: radial-gradient(
    220px circle at var(--hx) var(--hy),
    color-mix(in srgb, var(--color-primary) 55%, transparent),
    transparent 70%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: var(--ho);
}

/* Kinetic Slot-Flip Hover Typography */
.nav-kinetic-mask {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  height: 1.25em;
  line-height: 1.25em;
  overflow: hidden;
}

.nav-kinetic-primary,
.nav-kinetic-secondary {
  display: block;
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.nav-link:hover .nav-kinetic-primary,
.nav-link:focus-visible .nav-kinetic-primary,
.nav-link:hover .nav-kinetic-secondary,
.nav-link:focus-visible .nav-kinetic-secondary {
  transform: translateY(-100%);
}

/* Staggered Mobile Drawer Transition */
.mobile-sheet-enter-active {
  transition: opacity 0.28s ease, transform 0.36s cubic-bezier(0.16, 1, 0.3, 1);
}
.mobile-sheet-leave-active {
  transition: opacity 0.2s ease-in, transform 0.22s ease-in;
}
.mobile-sheet-enter-from,
.mobile-sheet-leave-to {
  opacity: 0;
  transform: translateY(-12px) scale(0.98);
}

.mobile-sheet-enter-active .mobile-nav-item {
  transition: opacity 0.32s ease, transform 0.36s cubic-bezier(0.16, 1, 0.3, 1);
}
.mobile-sheet-enter-from .mobile-nav-item {
  opacity: 0;
  transform: translateX(-12px);
}

@media (prefers-reduced-motion: reduce) {
  .nav-kinetic-primary,
  .nav-kinetic-secondary,
  .mobile-sheet-enter-active,
  .mobile-sheet-leave-active,
  .mobile-sheet-enter-active .mobile-nav-item {
    transition: none;
  }
  .nav-link:hover .nav-kinetic-primary,
  .nav-link:focus-visible .nav-kinetic-primary,
  .nav-link:hover .nav-kinetic-secondary,
  .nav-link:focus-visible .nav-kinetic-secondary {
    transform: none;
  }
}
</style>
