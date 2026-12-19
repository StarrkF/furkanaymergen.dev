import { nextTick, onBeforeUnmount, onMounted, watch, type Ref, type WatchSource } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Flip } from 'gsap/Flip'

export interface GsapSectionApi {
  gsap: typeof gsap
  ScrollTrigger: typeof ScrollTrigger
  SplitText: typeof SplitText
  Flip: typeof Flip
  mm: gsap.MatchMedia
  root: HTMLElement
}

let pluginsRegistered = false
let fontsRefreshScheduled = false

export function ensureGsapRegistered() {
  if (!import.meta.client) return
  if (!pluginsRegistered) {
    gsap.registerPlugin(ScrollTrigger, SplitText, Flip)
    ScrollTrigger.config({ ignoreMobileResize: true })
    pluginsRegistered = true
  }
  if (!fontsRefreshScheduled && typeof document !== 'undefined' && document.fonts?.ready) {
    fontsRefreshScheduled = true
    document.fonts.ready.then(() => {
      requestAnimationFrame(() => ScrollTrigger.refresh())
    })
  }
}

export function useGsapSection(
  rootRef: Ref<HTMLElement | null>,
  setup: (api: GsapSectionApi) => void | (() => void),
  watchSources: WatchSource[] = []
) {
  const { locale } = useI18n()
  let mm: gsap.MatchMedia | null = null
  let extraCleanup: (() => void) | null = null
  let mounted = false
  let rebuildToken = 0

  const cleanup = () => {
    if (extraCleanup) {
      extraCleanup()
      extraCleanup = null
    }
    if (mm) {
      mm.revert()
      mm = null
    }
  }

  const init = () => {
    if (!import.meta.client || !rootRef.value) return
    ensureGsapRegistered()
    cleanup()
    const root = rootRef.value
    mm = gsap.matchMedia(root)
    const result = setup({ gsap, ScrollTrigger, SplitText, Flip, mm, root })
    if (typeof result === 'function') {
      extraCleanup = result
    }
  }

  const rebuild = async () => {
    if (!mounted || !import.meta.client) return
    const currentToken = ++rebuildToken
    cleanup()
    await nextTick()
    if (!mounted || currentToken !== rebuildToken || !rootRef.value) return
    init()
    requestAnimationFrame(() => {
      if (mounted && currentToken === rebuildToken) {
        ScrollTrigger.refresh()
      }
    })
  }

  onMounted(() => {
    mounted = true
    init()
    requestAnimationFrame(() => {
      if (mounted) ScrollTrigger.refresh()
    })
  })

  watch([locale, ...watchSources], () => {
    rebuild()
  })

  onBeforeUnmount(() => {
    mounted = false
    rebuildToken++
    cleanup()
  })

  return {
    rebuild,
    ScrollTrigger
  }
}

export function createMagneticEffect(
  elements: Iterable<HTMLElement | null | undefined>,
  strength = 0.22,
  maxOffset = 10
): () => void {
  if (!import.meta.client) return () => {}
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) {
    return () => {}
  }

  const cleanups: Array<() => void> = []

  for (const el of elements) {
    if (!el) continue
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' })

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const rect = el.getBoundingClientRect()
      const dx = (event.clientX - (rect.left + rect.width / 2)) * strength
      const dy = (event.clientY - (rect.top + rect.height / 2)) * strength
      xTo(Math.max(-maxOffset, Math.min(maxOffset, dx)))
      yTo(Math.max(-maxOffset, Math.min(maxOffset, dy)))
    }

    const onLeave = () => {
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: 0.7,
        ease: 'elastic.out(1, 0.4)',
        overwrite: 'auto'
      })
    }

    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave, { passive: true })
    cleanups.push(() => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.set(el, { clearProps: 'x,y' })
    })
  }

  return () => {
    for (const fn of cleanups) fn()
  }
}
