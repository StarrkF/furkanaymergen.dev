import { computed, onMounted, onBeforeUnmount } from 'vue'

const SECTION_IDS = ['home', 'about', 'experiences', 'projects', 'goals', 'contact'] as const
const NAV_SECTION_IDS = new Set(['about', 'experiences', 'projects', 'goals'])

export type SectionId = (typeof SECTION_IDS)[number]

let subscribers = 0
let rafId = 0
let scrollHeight = 0
let resizeObserver: ResizeObserver | null = null
let cachedOffsets: Array<{ id: SectionId; top: number }> = []

export function useScrollTelemetry() {
  const scrollProgress = useState<number>('scroll-progress', () => 0)
  const isScrolled = useState<boolean>('scroll-is-scrolled', () => false)
  const isIndicatorVisible = useState<boolean>('scroll-indicator-visible', () => false)
  const activeSection = useState<SectionId>('scroll-active-section', () => 'home')

  const activeNavHref = computed(() =>
    NAV_SECTION_IDS.has(activeSection.value) ? `#${activeSection.value}` : ''
  )

  const measureOffsets = () => {
    if (!import.meta.client) return
    const winScroll = window.scrollY
    scrollHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const next: Array<{ id: SectionId; top: number }> = []
    for (const id of SECTION_IDS) {
      const el = document.getElementById(id)
      if (el) {
        next.push({ id, top: el.getBoundingClientRect().top + winScroll })
      }
    }
    cachedOffsets = next
  }

  const syncScroll = () => {
    if (!import.meta.client) return
    const winScroll = window.scrollY
    if (!cachedOffsets.length) measureOffsets()

    scrollProgress.value =
      scrollHeight > 0 ? Math.min(100, Math.max(0, (winScroll / scrollHeight) * 100)) : 0
    isScrolled.value = winScroll > 40
    isIndicatorVisible.value = winScroll > 100

    const probeY = winScroll + window.innerHeight * 0.35
    let current: SectionId = 'home'
    for (let i = cachedOffsets.length - 1; i >= 0; i--) {
      if (probeY >= cachedOffsets[i].top - 72) {
        current = cachedOffsets[i].id
        break
      }
    }
    activeSection.value = current
  }

  const onScroll = () => {
    if (rafId) return
    rafId = window.requestAnimationFrame(() => {
      rafId = 0
      syncScroll()
    })
  }

  const refreshOffsets = () => {
    measureOffsets()
    syncScroll()
  }

  onMounted(() => {
    subscribers++
    if (subscribers === 1) {
      resizeObserver = new ResizeObserver(refreshOffsets)
      resizeObserver.observe(document.body)
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', refreshOffsets, { passive: true })
      refreshOffsets()
    } else {
      syncScroll()
    }
  })

  onBeforeUnmount(() => {
    subscribers = Math.max(0, subscribers - 1)
    if (subscribers === 0) {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', refreshOffsets)
      resizeObserver?.disconnect()
      resizeObserver = null
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
      cachedOffsets = []
    }
  })

  return {
    scrollProgress,
    isScrolled,
    isIndicatorVisible,
    activeSection,
    activeNavHref,
    refreshOffsets
  }
}
