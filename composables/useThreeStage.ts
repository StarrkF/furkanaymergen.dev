import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import type * as ThreeNamespace from 'three'

export type ThreeModule = typeof ThreeNamespace

export interface ThreeThemePalette {
  isDark: boolean
  bg: string
  primary: string
  accent: string
  secondary: string
  surface: string
  line: string
  fog: string
}

export interface ThreeFrameState {
  elapsed: number
  delta: number
  pointerX: number
  pointerY: number
  pointerVelX: number
  pointerVelY: number
  pointerSpeed: number
  hovered: boolean
  pulse: number
  isMobile: boolean
  width: number
  height: number
}

export interface ThreeSceneHandle {
  update: (state: ThreeFrameState) => void
  render?: (state: ThreeFrameState) => void
  onClick?: (ndcX: number, ndcY: number) => void
  onResize?: (width: number, height: number, isMobile: boolean) => void
  onThemeChange?: (palette: ThreeThemePalette) => void
  dispose?: () => void
}

export interface ThreeBuildContext {
  THREE: ThreeModule
  scene: ThreeNamespace.Scene
  camera: ThreeNamespace.PerspectiveCamera
  renderer: ThreeNamespace.WebGLRenderer
  palette: ThreeThemePalette
  isMobile: boolean
  width: number
  height: number
}

export function getThreeThemePalette(mode: string): ThreeThemePalette {
  const isDark = mode !== 'light'
  if (isDark) {
    return {
      isDark: true,
      bg: '#141518',
      primary: '#c3f53c',
      accent: '#c3f53c',
      secondary: '#b6bbc5',
      surface: '#1b1c20',
      line: '#2e323c',
      fog: '#141518'
    }
  }
  return {
    isDark: false,
    bg: '#f7f7f8',
    primary: '#3a7d00',
    accent: '#5a9e00',
    secondary: '#1e293b',
    surface: '#ffffff',
    line: '#64748b',
    fog: '#f7f7f8'
  }
}

export function useThreeStage(
  containerRef: Ref<HTMLElement | null>,
  canvasRef: Ref<HTMLCanvasElement | null>,
  buildScene: (ctx: ThreeBuildContext) => Promise<ThreeSceneHandle> | ThreeSceneHandle
) {
  const colorMode = useColorMode()
  const resolveMode = () => {
    const val = colorMode.value
    if (val && val !== 'unknown' && val !== 'system') return val
    if (import.meta.client) {
      return document.documentElement.getAttribute('data-theme') || 'dark'
    }
    return 'dark'
  }
  const isVisible = useSectionActivity(containerRef, false)
  const isReady = ref(false)
  const webglUnsupported = ref(false)

  let rafId: number | null = null
  let disposed = false
  let resizeObserver: ResizeObserver | null = null
  let reducedMotionMql: MediaQueryList | null = null
  let renderer: ThreeNamespace.WebGLRenderer | null = null
  let scene: ThreeNamespace.Scene | null = null
  let camera: ThreeNamespace.PerspectiveCamera | null = null
  let sceneHandle: ThreeSceneHandle | null = null

  let width = 1200
  let height = 800
  let isMobile = false
  let pointerX = 0
  let pointerY = 0
  let targetPointerX = 0
  let targetPointerY = 0
  let pointerVelX = 0
  let pointerVelY = 0
  let hovered = false
  let pulse = 0
  let elapsed = 0
  let lastFrameTime = 0

  const triggerPulse = (strength = 1) => {
    pulse = Math.max(pulse, Math.min(1.5, strength))
    if (reducedMotionMql?.matches) {
      renderStaticFrame()
    }
  }

  const makeState = (delta: number): ThreeFrameState => ({
    elapsed,
    delta,
    pointerX,
    pointerY,
    pointerVelX,
    pointerVelY,
    pointerSpeed: Math.min(2.5, Math.hypot(pointerVelX, pointerVelY)),
    hovered,
    pulse,
    isMobile,
    width,
    height
  })

  const updateSize = () => {
    const container = containerRef.value
    if (!container || !renderer || !camera) return
    const rect = container.getBoundingClientRect()
    width = Math.max(1, Math.round(rect.width))
    height = Math.max(1, Math.round(rect.height))
    isMobile = width < 768

    const maxDpr = isMobile ? 1.25 : 1.5
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
    renderer.setSize(width, height, false)

    camera.aspect = width / height
    camera.updateProjectionMatrix()
    sceneHandle?.onResize?.(width, height, isMobile)
  }

  const renderStaticFrame = () => {
    if (!renderer || !scene || !camera || !sceneHandle || disposed) return
    const state = makeState(0)
    sceneHandle.update(state)
    if (sceneHandle.render) {
      sceneHandle.render(state)
    } else {
      renderer.render(scene, camera)
    }
  }

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    lastFrameTime = 0
  }

  const canAnimate = () => {
    return (
      !disposed &&
      isReady.value &&
      isVisible.value &&
      !document.hidden &&
      !reducedMotionMql?.matches
    )
  }

  const tick = (now: number) => {
    rafId = null
    if (!canAnimate() || !renderer || !scene || !camera || !sceneHandle) return

    const delta = lastFrameTime === 0 ? 1 / 60 : Math.min((now - lastFrameTime) / 1000, 0.05)
    lastFrameTime = now
    elapsed += delta

    const prevX = pointerX
    const prevY = pointerY
    const lerp = Math.min(1, delta * 8.0)
    pointerX += (targetPointerX - pointerX) * lerp
    pointerY += (targetPointerY - pointerY) * lerp

    const safeDt = Math.max(delta, 0.008)
    const instVelX = (pointerX - prevX) / safeDt
    const instVelY = (pointerY - prevY) / safeDt
    const velLerp = Math.min(1, delta * 10.0)
    pointerVelX += (instVelX - pointerVelX) * velLerp
    pointerVelY += (instVelY - pointerVelY) * velLerp

    pulse = Math.max(0, pulse - delta * 1.25)

    const state = makeState(delta)
    sceneHandle.update(state)
    if (sceneHandle.render) {
      sceneHandle.render(state)
    } else {
      renderer.render(scene, camera)
    }
    rafId = requestAnimationFrame(tick)
  }

  const syncPlayback = () => {
    if (!isReady.value || disposed) return
    if (canAnimate()) {
      if (rafId === null) {
        lastFrameTime = 0
        rafId = requestAnimationFrame(tick)
      }
    } else {
      stopLoop()
      if (reducedMotionMql?.matches) {
        renderStaticFrame()
      }
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    const container = containerRef.value
    if (!container || e.pointerType === 'touch') return
    const rect = container.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    targetPointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1
    targetPointerY = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
    hovered = true
  }

  const onPointerLeave = () => {
    hovered = false
    targetPointerX = 0
    targetPointerY = 0
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    const target = e.target as HTMLElement | null
    if (target?.closest('a, button, input, textarea, select')) return
    const container = containerRef.value
    if (container) {
      const rect = container.getBoundingClientRect()
      if (rect.width && rect.height) {
        targetPointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1
        targetPointerY = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      }
    }
    triggerPulse(1.1)
    sceneHandle?.onClick?.(targetPointerX, targetPointerY)
  }

  onMounted(async () => {
    if (!import.meta.client) return
    const container = containerRef.value
    const canvas = canvasRef.value
    if (!container || !canvas) return

    reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionMql.addEventListener('change', syncPlayback)
    document.addEventListener('visibilitychange', syncPlayback)

    try {
      const THREE = await import('three')
      if (disposed) return

      const rect = container.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      isMobile = width < 768

      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      })
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5))
      renderer.setSize(width, height, false)

      scene = new THREE.Scene()
      camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
      camera.position.set(0, 0, 7)

      const palette = getThreeThemePalette(resolveMode())
      sceneHandle = await buildScene({
        THREE,
        scene,
        camera,
        renderer,
        palette,
        isMobile,
        width,
        height
      })

      if (disposed) {
        sceneHandle.dispose?.()
        return
      }

      isReady.value = true
      renderStaticFrame()
      syncPlayback()

      resizeObserver = new ResizeObserver(() => {
        updateSize()
        if (!canAnimate()) {
          renderStaticFrame()
        }
      })
      resizeObserver.observe(container)

      container.addEventListener('pointermove', onPointerMove, { passive: true })
      container.addEventListener('pointerleave', onPointerLeave, { passive: true })
      container.addEventListener('pointerdown', onPointerDown, { passive: true })
    } catch {
      webglUnsupported.value = true
    }
  })

  watch(isVisible, () => {
    syncPlayback()
  })

  watch(
    [() => colorMode.value, () => colorMode.preference],
    () => {
      if (!isReady.value || disposed) return
      const palette = getThreeThemePalette(resolveMode())
      sceneHandle?.onThemeChange?.(palette)
      renderStaticFrame()
    }
  )

  onBeforeUnmount(() => {
    disposed = true
    stopLoop()

    reducedMotionMql?.removeEventListener('change', syncPlayback)
    document.removeEventListener('visibilitychange', syncPlayback)
    resizeObserver?.disconnect()

    const container = containerRef.value
    if (container) {
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
      container.removeEventListener('pointerdown', onPointerDown)
    }

    sceneHandle?.dispose?.()
    if (scene) {
      scene.traverse((obj: any) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') {
          obj.geometry.dispose()
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m: any) => m?.dispose?.())
          } else if (typeof obj.material.dispose === 'function') {
            obj.material.dispose()
          }
        }
      })
    }
    renderer?.dispose()
    renderer = null
    scene = null
    camera = null
    sceneHandle = null
  })

  return {
    isReady,
    webglUnsupported,
    triggerPulse
  }
}
