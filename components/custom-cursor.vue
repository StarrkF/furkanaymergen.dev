<script setup lang="ts">
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'

const colorMode = useColorMode()

type CursorMode = 'default' | 'heading' | 'interactive' | 'drag' | 'text'

const isEnabled = ref(false)
const isVisible = ref(false)
const isClicking = ref(false)
const mode = ref<CursorMode>('default')

const coreRef = ref<HTMLElement | null>(null)
const lensRef = ref<HTMLElement | null>(null)
const pulseRef = ref<HTMLElement | null>(null)

let targetX = -100
let targetY = -100
let lensX = -100
let lensY = -100
let vx = 0
let vy = 0
let lastAngle = 0
let scaleX = 1
let scaleY = 1

let rafId: number | null = null
let lastTs = 0
let lastTarget: EventTarget | null = null
let finePointerMql: MediaQueryList | null = null
let reducedMotionMql: MediaQueryList | null = null
let pointerAllowed = false

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], label, summary, select, .cursor-pointer, [data-cursor="hover"]'
const DRAG_SELECTOR = '[data-cursor="drag"], .cursor-grab, .timeline-viewport'
const HEADING_SELECTOR = 'h1, h2, h3'

const resolveMode = (el: EventTarget | null): CursorMode => {
  if (!(el instanceof Element)) return 'default'

  const editable = el.closest('input, textarea, [contenteditable="true"]')
  if (editable) {
    if (
      !(editable instanceof HTMLInputElement) ||
      ['text', 'email', 'password', 'search', 'tel', 'url', 'number', 'date'].includes(editable.type)
    ) {
      return 'text'
    }
  }

  if (el.closest(INTERACTIVE_SELECTOR)) return 'interactive'
  if (el.closest(HEADING_SELECTOR)) return 'heading'
  if (el.closest(DRAG_SELECTOR)) return 'drag'
  return 'default'
}

const updateTargetState = (target: EventTarget | null) => {
  if (target === lastTarget) return
  lastTarget = target
  mode.value = resolveMode(target)
}

const updateCoreTransform = () => {
  if (!coreRef.value) return
  const scale = isClicking.value ? 0.72 : 1
  coreRef.value.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${scale})`
}

const stopRaf = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  lastTs = 0
}

const wakeRaf = () => {
  if (pointerAllowed && !document.hidden && isVisible.value && rafId === null) {
    lastTs = performance.now()
    rafId = requestAnimationFrame(animate)
  }
}

const animate = (now: number) => {
  rafId = null
  if (!pointerAllowed || document.hidden || !isVisible.value || !lensRef.value) return

  const dt = Math.min(Math.max((now - lastTs) / 1000, 0.001), 0.05)
  lastTs = now

  const prevX = lensX
  const prevY = lensY
  const follow = 1 - Math.exp(-12.5 * dt)
  lensX += (targetX - lensX) * follow
  lensY += (targetY - lensY) * follow

  const instVx = (lensX - prevX) / dt
  const instVy = (lensY - prevY) / dt
  const velFactor = 1 - Math.exp(-14 * dt)
  vx += (instVx - vx) * velFactor
  vy += (instVy - vy) * velFactor

  const speed = Math.hypot(vx, vy)
  if (speed > 35) {
    lastAngle = Math.atan2(vy, vx)
  }

  let targetSX = 1
  let targetSY = 1
  if (isClicking.value) {
    targetSX = 0.82
    targetSY = 0.82
  } else if (mode.value === 'default' && speed > 35) {
    const stretch = Math.min(speed * 0.00022, 0.28)
    targetSX = 1 + stretch
    targetSY = 1 - stretch * 0.65
  }

  const scaleFactor = 1 - Math.exp(-16 * dt)
  scaleX += (targetSX - scaleX) * scaleFactor
  scaleY += (targetSY - scaleY) * scaleFactor

  const rotatePart = mode.value === 'default' && speed > 35 ? ` rotate(${lastAngle}rad)` : ''
  lensRef.value.style.transform = `translate3d(${lensX}px, ${lensY}px, 0) translate(-50%, -50%)${rotatePart} scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`

  const settled =
    Math.abs(targetX - lensX) < 0.1 &&
    Math.abs(targetY - lensY) < 0.1 &&
    Math.abs(targetSX - scaleX) < 0.005 &&
    Math.abs(targetSY - scaleY) < 0.005 &&
    speed < 5

  if (!settled) {
    rafId = requestAnimationFrame(animate)
  }
}

const triggerClickPulse = (x: number, y: number) => {
  const el = pulseRef.value
  if (!el) return
  el.animate(
    [
      { opacity: 0.65, transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(0.55)` },
      { opacity: 0, transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(1.75)` }
    ],
    {
      duration: 380,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fill: 'forwards'
    }
  )
}

const onPointerMove = (e: PointerEvent) => {
  if (!pointerAllowed || document.hidden || (e.pointerType !== 'mouse' && e.pointerType !== 'pen')) return
  if (e.clientX < 0 || e.clientY < 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) {
    hideCursor()
    return
  }

  targetX = e.clientX
  targetY = e.clientY

  if (!isVisible.value) {
    isVisible.value = true
    lensX = targetX
    lensY = targetY
    vx = 0
    vy = 0
    document.documentElement.classList.add('custom-cursor-active')
    nextTick(updateCoreTransform)
  } else {
    updateCoreTransform()
  }

  updateTargetState(e.target)
  wakeRaf()
}

const onPointerOver = (e: PointerEvent) => {
  if (!pointerAllowed || document.hidden || !isVisible.value || e.pointerType === 'touch') return
  updateTargetState(e.target)
  wakeRaf()
}

const onPointerDown = (e: PointerEvent) => {
  if (!pointerAllowed || document.hidden || !isVisible.value || e.pointerType === 'touch') return
  isClicking.value = true
  updateCoreTransform()
  triggerClickPulse(e.clientX, e.clientY)
  wakeRaf()
}

const onPointerUp = () => {
  if (!isClicking.value) return
  isClicking.value = false
  updateCoreTransform()
  wakeRaf()
}

const hideCursor = () => {
  isVisible.value = false
  isClicking.value = false
  mode.value = 'default'
  lastTarget = null
  stopRaf()
  document.documentElement.classList.remove('custom-cursor-active')
}

const updatePermission = () => {
  pointerAllowed = !!finePointerMql?.matches && !reducedMotionMql?.matches
  isEnabled.value = pointerAllowed
  if (!pointerAllowed) hideCursor()
}

const onVisibilityChange = () => {
  if (document.hidden) hideCursor()
}

onMounted(() => {
  finePointerMql = window.matchMedia('(pointer: fine)')
  reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)')
  finePointerMql.addEventListener('change', updatePermission)
  reducedMotionMql.addEventListener('change', updatePermission)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerover', onPointerOver, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })
  window.addEventListener('pointercancel', hideCursor, { passive: true })
  window.addEventListener('blur', hideCursor)
  document.addEventListener('pointerleave', hideCursor)
  updatePermission()
})

onBeforeUnmount(() => {
  finePointerMql?.removeEventListener('change', updatePermission)
  reducedMotionMql?.removeEventListener('change', updatePermission)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerover', onPointerOver)
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', hideCursor)
  window.removeEventListener('blur', hideCursor)
  document.removeEventListener('pointerleave', hideCursor)
  pointerAllowed = false
  hideCursor()
})
</script>

<template>
  <!-- Note: no opacity < 1 or overflow-hidden ancestor trap so mix-blend-difference blends cleanly with headings -->
  <div
    v-if="isEnabled && isVisible"
    aria-hidden="true"
    class="pointer-events-none"
    :class="{ 'is-light': colorMode.value === 'light' }"
  >
    <!-- Silky Weighted Editorial Lens -->
    <div
      ref="lensRef"
      class="cursor-lens fixed top-0 left-0 z-[999998] pointer-events-none flex items-center justify-center will-change-transform"
      :class="`lens-mode-${mode}`"
    >
      <!-- Minimalist Horizontal Glide Chevrons (Draggable 3D Stages) -->
      <svg
        v-if="mode === 'drag'"
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5 text-primary"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="m8 9-3 3 3 3"/><path d="m16 9 3 3-3 3"/>
      </svg>
    </div>

    <!-- 1:1 Precision Core Dot -->
    <div
      ref="coreRef"
      class="cursor-core fixed top-0 left-0 z-[999999] pointer-events-none will-change-transform"
      :class="`core-mode-${mode}`"
    ></div>

    <!-- Tactile Click Pulse -->
    <div
      ref="pulseRef"
      class="cursor-pulse fixed top-0 left-0 z-[999998] pointer-events-none w-9 h-9 rounded-full opacity-0 will-change-transform"
    ></div>
  </div>
</template>

<style scoped>
.cursor-lens {
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 45%, transparent);
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--color-primary) 9%, transparent) 0%,
    transparent 72%
  );
  transition:
    width 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.24s ease,
    background 0.24s ease,
    box-shadow 0.24s ease,
    opacity 0.2s ease;
}

.is-light .cursor-lens {
  border-color: rgba(58, 125, 0, 0.48);
  background: radial-gradient(circle, rgba(58, 125, 0, 0.10) 0%, transparent 72%);
}

/* Heading Mode: Silky Invert-Contrast Editorial Spotlight */
.cursor-lens.lens-mode-heading {
  width: 58px;
  height: 58px;
  border-width: 0;
  background: #ffffff;
  mix-blend-mode: difference;
}

/* Interactive Mode: Luminous Glass Focus Lens */
.cursor-lens.lens-mode-interactive {
  width: 46px;
  height: 46px;
  border-width: 1.25px;
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 14%, transparent);
  box-shadow: 0 0 20px color-mix(in srgb, var(--color-primary) 22%, transparent);
}

.is-light .cursor-lens.lens-mode-interactive {
  border-color: #3a7d00;
  background: rgba(58, 125, 0, 0.12);
  box-shadow: 0 0 18px rgba(58, 125, 0, 0.18);
}

/* Drag Mode: Frosted Glide Lens */
.cursor-lens.lens-mode-drag {
  width: 52px;
  height: 52px;
  border-width: 1.25px;
  border-color: color-mix(in srgb, var(--color-primary) 70%, transparent);
  background: color-mix(in srgb, var(--color-base-100) 80%, transparent);
  box-shadow: 0 6px 22px -6px color-mix(in srgb, var(--color-primary) 28%, transparent);
}

/* Text Input Mode */
.cursor-lens.lens-mode-text {
  width: 2px;
  height: 20px;
  border-radius: 2px;
  border-width: 0;
  background: var(--color-primary);
}

/* Precision Core Dot */
.cursor-core {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: var(--color-primary);
  box-shadow: 0 0 10px color-mix(in srgb, var(--color-primary) 70%, transparent);
  transition: width 0.2s ease, height 0.2s ease, opacity 0.18s ease, background-color 0.2s ease;
}

.is-light .cursor-core {
  background: #141518;
  box-shadow: 0 0 6px rgba(58, 125, 0, 0.45);
}

.cursor-core.core-mode-interactive {
  width: 4px;
  height: 4px;
}

.cursor-core.core-mode-heading,
.cursor-core.core-mode-drag,
.cursor-core.core-mode-text {
  opacity: 0;
}

.cursor-pulse {
  border: 1.5px solid var(--color-primary);
}

.is-light .cursor-pulse {
  border-color: #3a7d00;
}
</style>
