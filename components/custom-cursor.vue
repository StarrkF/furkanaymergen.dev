<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'

const isTouchDevice = ref(false)
const isVisible = ref(false)
const isHovering = ref(false)
const isClicking = ref(false)
const isTextInput = ref(false)

const coreRef = ref<HTMLElement | null>(null)
const ringRef = ref<HTMLElement | null>(null)
const trail1Ref = ref<HTMLElement | null>(null)
const trail2Ref = ref<HTMLElement | null>(null)
const auraRef = ref<HTMLElement | null>(null)
const rippleRef = ref<HTMLElement | null>(null)

type Vec = { x: number; y: number }
type Spring = { x: number; y: number; vx: number; vy: number }

let mousePos: Vec = { x: -100, y: -100 }
let lastTime = 0
let animationId: number | null = null

const corePos: Vec = { x: -100, y: -100 }
const ringSpring: Spring = { x: -100, y: -100, vx: 0, vy: 0 }
const trail1Spring: Spring = { x: -100, y: -100, vx: 0, vy: 0 }
const trail2Spring: Spring = { x: -100, y: -100, vx: 0, vy: 0 }
const auraSpring: Spring = { x: -100, y: -100, vx: 0, vy: 0 }

let lastTarget: EventTarget | null = null
let finePointer: MediaQueryList | null = null
let reducedMotion: MediaQueryList | null = null
let isPointerAllowed = false

let lastAngle = 0
let ringScaleX = 1
let ringScaleY = 1
let coreScale = 1

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, textarea, select, label, .hover-target, .tab, .glass-card, .btn, .swiper-button-prev, .swiper-button-next, .cursor-pointer, summary, [data-cursor="hover"]'

const stopAnimation = () => {
  if (animationId !== null) cancelAnimationFrame(animationId)
  animationId = null
}

const wakeAnimation = () => {
  if (isPointerAllowed && !document.hidden && isVisible.value && animationId === null) {
    lastTime = performance.now()
    animationId = requestAnimationFrame(animate)
  }
}

const isInteractive = (el: EventTarget | null): boolean =>
  el instanceof Element && !!el.closest(INTERACTIVE_SELECTOR)

const isTextEditable = (el: EventTarget | null): boolean => {
  if (!(el instanceof Element)) return false
  const target = el.closest('input, textarea, [contenteditable="true"]')
  if (!target) return false
  if (target instanceof HTMLInputElement) {
    return ['text', 'email', 'password', 'search', 'tel', 'url', 'number', 'date'].includes(target.type)
  }
  return true
}

const getRingTarget = (): Vec => {
  if (!isHovering.value || !(lastTarget instanceof Element)) {
    return { x: mousePos.x, y: mousePos.y }
  }
  const el = lastTarget.closest(INTERACTIVE_SELECTOR)
  if (!el) return { x: mousePos.x, y: mousePos.y }
  const rect = el.getBoundingClientRect()
  if (rect.width > 280 || rect.height > 180) return { x: mousePos.x, y: mousePos.y }
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  // Manyetik çekim: element merkezine %28 kay
  return {
    x: mousePos.x + (cx - mousePos.x) * 0.28,
    y: mousePos.y + (cy - mousePos.y) * 0.28,
  }
}

const updateHoverState = (target: EventTarget | null) => {
  if (target === lastTarget) return
  lastTarget = target
  isHovering.value = isInteractive(target)
  isTextInput.value = isTextEditable(target)
}

const onMouseMove = (e: PointerEvent) => {
  if (!isPointerAllowed || document.hidden || (e.pointerType !== 'mouse' && e.pointerType !== 'pen')) return
  if (e.clientX < 0 || e.clientY < 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) {
    onMouseLeave()
    return
  }
  if (!coreRef.value || !ringRef.value) return
  if (!isVisible.value) {
    isVisible.value = true
    corePos.x = e.clientX; corePos.y = e.clientY
    ringSpring.x = e.clientX; ringSpring.y = e.clientY; ringSpring.vx = 0; ringSpring.vy = 0
    trail1Spring.x = e.clientX; trail1Spring.y = e.clientY; trail1Spring.vx = 0; trail1Spring.vy = 0
    trail2Spring.x = e.clientX; trail2Spring.y = e.clientY; trail2Spring.vx = 0; trail2Spring.vy = 0
    auraSpring.x = e.clientX; auraSpring.y = e.clientY; auraSpring.vx = 0; auraSpring.vy = 0
  }
  mousePos.x = e.clientX
  mousePos.y = e.clientY
  updateHoverState(e.target)
  wakeAnimation()
}

const onMouseOver = (e: PointerEvent) => {
  if (!isPointerAllowed || document.hidden || !isVisible.value || e.pointerType === 'touch') return
  updateHoverState(e.target)
  wakeAnimation()
}

const onMouseDown = (e: PointerEvent) => {
  if (!isPointerAllowed || document.hidden || !isVisible.value || e.pointerType === 'touch') return
  isClicking.value = true
  triggerRipple(e.clientX, e.clientY)
  wakeAnimation()
}

const onMouseUp = () => {
  isClicking.value = false
  wakeAnimation()
}

const onMouseLeave = () => {
  isVisible.value = false
  isHovering.value = false
  isClicking.value = false
  isTextInput.value = false
  lastTarget = null
  stopAnimation()
  document.documentElement.classList.remove('custom-cursor-active')
}

const updatePermission = () => {
  isPointerAllowed = !!finePointer?.matches && !reducedMotion?.matches
  isTouchDevice.value = !isPointerAllowed
  onMouseLeave()
}

const onVisibilityChange = () => {
  if (document.hidden) onMouseLeave()
}

const triggerRipple = (x: number, y: number) => {
  if (!rippleRef.value) return
  rippleRef.value.style.left = `${x}px`
  rippleRef.value.style.top = `${y}px`
  rippleRef.value.classList.remove('ripple-active')
  void rippleRef.value.offsetWidth // reflow tetikle
  rippleRef.value.classList.add('ripple-active')
}

/** Standart spring-damper: a = k*(t-x) - c*v (dt: 60fps birimi) */
const springStep = (
  s: Spring, tx: number, ty: number,
  stiffness: number, damping: number, dt: number
) => {
  const ax = (tx - s.x) * stiffness - s.vx * damping
  const ay = (ty - s.y) * stiffness - s.vy * damping
  s.vx += ax * dt
  s.vy += ay * dt
  s.x += s.vx * dt
  s.y += s.vy * dt
}

const animate = () => {
  animationId = null
  if (!isPointerAllowed || document.hidden || !isVisible.value) return
  if (!coreRef.value || !ringRef.value) { onMouseLeave(); return }

  const now = performance.now()
  const dt = Math.min(Math.max((now - lastTime) / 16.666, 0.5), 3)
  lastTime = now

  const ringTarget = getRingTarget()

  // Core neredeyse anında takip eder
  const coreEase = 1 - Math.pow(0.08, dt)
  corePos.x += (mousePos.x - corePos.x) * coreEase
  corePos.y += (mousePos.y - corePos.y) * coreEase

  // Katmanlı spring'ler — kademeli gecikme kometa efekti yaratır
  springStep(ringSpring,   ringTarget.x,   ringTarget.y,   0.22, 0.58, dt)
  springStep(trail1Spring, ringSpring.x,   ringSpring.y,   0.12, 0.68, dt)
  springStep(trail2Spring, trail1Spring.x, trail1Spring.y, 0.07, 0.75, dt)
  springStep(auraSpring,   mousePos.x,     mousePos.y,     0.10, 0.78, dt)

  // Hız analizi → squash & stretch
  const speed = Math.hypot(ringSpring.vx, ringSpring.vy)
  if (speed > 1.5) lastAngle = Math.atan2(ringSpring.vy, ringSpring.vx)

  // Hedef ölçekler (durum bazlı)
  let targetScaleX = 1
  let targetScaleY = 1
  let targetCoreScale = 1

  if (isTextInput.value) {
    targetScaleX = 0.30
    targetScaleY = 1.80
    targetCoreScale = 0.5
  } else if (isHovering.value) {
    targetScaleX = isClicking.value ? 1.15 : 1.55
    targetScaleY = targetScaleX
    targetCoreScale = 0.55
  } else if (isClicking.value) {
    targetScaleX = 0.78
    targetScaleY = 0.78
    targetCoreScale = 0.85
  }

  const scaleEase = 1 - Math.pow(0.75, dt)
  ringScaleX += (targetScaleX - ringScaleX) * scaleEase
  ringScaleY += (targetScaleY - ringScaleY) * scaleEase
  coreScale += (targetCoreScale - coreScale) * scaleEase

  // Varsayılan durumda hız vektörü boyunca esnet
  let finalScaleX = ringScaleX
  let finalScaleY = ringScaleY
  if (!isHovering.value && !isTextInput.value && speed > 2) {
    const stretch = Math.min(speed * 0.012, 0.42)
    finalScaleX += stretch
    finalScaleY -= stretch * 0.75
  }

  // Transform uygula
  coreRef.value.style.transform =
    `translate3d(${corePos.x}px, ${corePos.y}px, 0) scale(${coreScale})`

  if (ringRef.value) {
    const base = `translate3d(${ringSpring.x}px, ${ringSpring.y}px, 0)`
    const scale = `scale(${finalScaleX}, ${finalScaleY})`
    ringRef.value.style.transform =
      (isHovering.value || isTextInput.value)
        ? `${base} ${scale}`
        : `${base} rotate(${lastAngle}rad) ${scale}`
  }

  if (trail1Ref.value)
    trail1Ref.value.style.transform = `translate3d(${trail1Spring.x}px, ${trail1Spring.y}px, 0)`
  if (trail2Ref.value)
    trail2Ref.value.style.transform = `translate3d(${trail2Spring.x}px, ${trail2Spring.y}px, 0)`
  if (auraRef.value) {
    const auraSpeed = Math.hypot(mousePos.x - auraSpring.x, mousePos.y - auraSpring.y)
    auraRef.value.style.transform =
      `translate3d(${auraSpring.x}px, ${auraSpring.y}px, 0) scale(${1 + Math.min(auraSpeed * 0.008, 0.4)})`
  }

  document.documentElement.classList.add('custom-cursor-active')

  // Yerleşme kontrolü — tüm katmanlar hedeflerine ulaştı mı?
  const settled =
    Math.abs(mousePos.x - corePos.x) < 0.3 &&
    Math.abs(mousePos.y - corePos.y) < 0.3 &&
    Math.hypot(ringTarget.x - ringSpring.x, ringTarget.y - ringSpring.y) < 0.3 &&
    Math.hypot(ringSpring.x - trail1Spring.x, ringSpring.y - trail1Spring.y) < 0.3 &&
    Math.hypot(trail1Spring.x - trail2Spring.x, trail1Spring.y - trail2Spring.y) < 0.3 &&
    Math.hypot(mousePos.x - auraSpring.x, mousePos.y - auraSpring.y) < 0.3

  if (!settled) wakeAnimation()
}

onMounted(() => {
  finePointer = window.matchMedia('(pointer: fine)')
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  finePointer.addEventListener('change', updatePermission)
  reducedMotion.addEventListener('change', updatePermission)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pointermove', onMouseMove, { passive: true })
  window.addEventListener('pointerover', onMouseOver, { passive: true })
  window.addEventListener('pointerdown', onMouseDown, { passive: true })
  window.addEventListener('pointerup', onMouseUp, { passive: true })
  window.addEventListener('pointercancel', onMouseLeave, { passive: true })
  window.addEventListener('blur', onMouseLeave)
  document.addEventListener('pointerleave', onMouseLeave)
  updatePermission()
})

onBeforeUnmount(() => {
  finePointer?.removeEventListener('change', updatePermission)
  reducedMotion?.removeEventListener('change', updatePermission)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('pointermove', onMouseMove)
  window.removeEventListener('pointerover', onMouseOver)
  window.removeEventListener('pointerdown', onMouseDown)
  window.removeEventListener('pointerup', onMouseUp)
  window.removeEventListener('pointercancel', onMouseLeave)
  window.removeEventListener('blur', onMouseLeave)
  document.removeEventListener('pointerleave', onMouseLeave)
  isPointerAllowed = false
  onMouseLeave()
})
</script>

<template>
  <div
    v-if="!isTouchDevice"
    class="cursor-root pointer-events-none fixed inset-0 z-[999999] overflow-hidden"
    :class="isVisible ? 'cursor-visible' : 'cursor-hidden'"
    aria-hidden="true"
  >
    <!-- 🌌 Ambient Energy Aura — derin gecikmeli yumuşak halo -->
    <div
      ref="auraRef"
      class="cursor-aura absolute top-0 left-0 -ml-16 -mt-16 w-32 h-32 rounded-full will-change-transform"
      :class="[isHovering && 'aura-hover', isTextInput && 'aura-text']"
    ></div>

    <!-- ☄️ Trail 2 — en derin kuyruk -->
    <div
      ref="trail2Ref"
      class="cursor-trail trail-2 absolute top-0 left-0 -ml-3 -mt-3 w-6 h-6 rounded-full will-change-transform"
    ></div>

    <!-- ☄️ Trail 1 — orta kuyruk -->
    <div
      ref="trail1Ref"
      class="cursor-trail trail-1 absolute top-0 left-0 -ml-3.5 -mt-3.5 w-7 h-7 rounded-full will-change-transform"
    ></div>

    <!-- 💫 Ana Yörünge Halkası -->
    <div
      ref="ringRef"
      class="cursor-ring-wrap absolute top-0 left-0 -ml-[18px] -mt-[18px] w-9 h-9 will-change-transform"
    >
      <div
        class="cursor-ring absolute inset-0 rounded-full"
        :class="[
          isHovering && 'ring-hover',
          isTextInput && 'ring-text',
          isClicking && 'ring-clicking',
        ]"
      ></div>

      <!-- Hover: dönen hedef braketleri -->
      <div
        v-if="isHovering && !isTextInput"
        class="ring-brackets absolute inset-[-5px]"
      >
        <span class="bracket bracket-top"></span>
        <span class="bracket bracket-bottom"></span>
        <span class="bracket bracket-left"></span>
        <span class="bracket bracket-right"></span>
      </div>

      <!-- Hover: iç nabız -->
      <div
        v-if="isHovering && !isTextInput"
        class="ring-pulse-dot absolute inset-0 m-auto"
      ></div>
    </div>

    <!-- 🔆 Core Dot — neredeyse anında takip -->
    <div
      ref="coreRef"
      class="cursor-core absolute top-0 left-0 -ml-[3px] -mt-[3px] w-1.5 h-1.5 rounded-full will-change-transform"
      :class="[isHovering && 'core-hover', isTextInput && 'core-text']"
    ></div>

    <!-- 💥 Click Ripple -->
    <div
      ref="rippleRef"
      class="cursor-ripple absolute -ml-6 -mt-6 w-12 h-12 rounded-full"
    ></div>
  </div>
</template>

<style scoped>
/* ── Root görünürlük ─────────────────────────────── */
.cursor-root {
  transition: opacity 0.25s ease;
}
.cursor-visible { opacity: 1; }
.cursor-hidden  { opacity: 0; }

/* ── Core Dot ────────────────────────────────────── */
.cursor-core {
  background: var(--color-primary);
  box-shadow:
    0 0 4px color-mix(in srgb, var(--color-primary) 90%, transparent),
    0 0 12px color-mix(in srgb, var(--color-primary) 50%, transparent);
  transition: background-color 0.2s ease, box-shadow 0.2s ease;
}
.cursor-core.core-hover {
  box-shadow:
    0 0 6px color-mix(in srgb, var(--color-primary) 100%, transparent),
    0 0 18px color-mix(in srgb, var(--color-primary) 60%, transparent),
    0 0 30px color-mix(in srgb, var(--color-primary) 25%, transparent);
}
.cursor-core.core-text {
  background: var(--color-secondary);
  box-shadow:
    0 0 4px color-mix(in srgb, var(--color-secondary) 90%, transparent),
    0 0 10px color-mix(in srgb, var(--color-secondary) 40%, transparent);
}

/* ── Ana Halka ───────────────────────────────────── */
.cursor-ring {
  border: 1.5px solid color-mix(in srgb, var(--color-secondary) 55%, transparent);
  background: color-mix(in srgb, var(--color-secondary) 4%, transparent);
  box-shadow:
    0 0 10px color-mix(in srgb, var(--color-secondary) 15%, transparent),
    inset 0 0 6px color-mix(in srgb, var(--color-secondary) 8%, transparent);
  transition: border-color 0.25s ease, background-color 0.25s ease, box-shadow 0.25s ease;
}
.cursor-ring.ring-hover {
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 10%, transparent);
  box-shadow:
    0 0 16px color-mix(in srgb, var(--color-primary) 35%, transparent),
    0 0 32px color-mix(in srgb, var(--color-primary) 15%, transparent),
    inset 0 0 10px color-mix(in srgb, var(--color-primary) 20%, transparent);
}
.cursor-ring.ring-text {
  border-color: var(--color-secondary);
  background: color-mix(in srgb, var(--color-secondary) 8%, transparent);
  box-shadow:
    0 0 10px color-mix(in srgb, var(--color-secondary) 30%, transparent),
    inset 0 0 8px color-mix(in srgb, var(--color-secondary) 15%, transparent);
}
.cursor-ring.ring-clicking {
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 22%, transparent);
  box-shadow:
    0 0 20px color-mix(in srgb, var(--color-primary) 50%, transparent),
    inset 0 0 12px color-mix(in srgb, var(--color-primary) 25%, transparent);
}

/* ── Dönen braketler ─────────────────────────────── */
.ring-brackets { animation: orbit 5s linear infinite; }
.bracket {
  position: absolute;
  background: var(--color-primary);
  border-radius: 1px;
  box-shadow: 0 0 6px color-mix(in srgb, var(--color-primary) 70%, transparent);
}
.bracket-top    { top: 0;    left: 50%;  transform: translateX(-50%); width: 10px; height: 1.5px; }
.bracket-bottom { bottom: 0; left: 50%;  transform: translateX(-50%); width: 10px; height: 1.5px; }
.bracket-left   { left: 0;   top: 50%;   transform: translateY(-50%); width: 1.5px; height: 10px; }
.bracket-right  { right: 0;  top: 50%;   transform: translateY(-50%); width: 1.5px; height: 10px; }

/* ── İç nabız noktası ────────────────────────────── */
.ring-pulse-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--color-primary);
  box-shadow: 0 0 8px color-mix(in srgb, var(--color-primary) 80%, transparent);
  animation: pulseSoft 1.6s ease-in-out infinite;
}

/* ── Trail kuyrukları ────────────────────────────── */
.cursor-trail { transition: opacity 0.3s ease; }
.trail-1 {
  background: radial-gradient(circle, color-mix(in srgb, var(--color-primary) 30%, transparent) 0%, transparent 70%);
  opacity: 0.75;
}
.trail-2 {
  background: radial-gradient(circle, color-mix(in srgb, var(--color-primary) 20%, transparent) 0%, transparent 70%);
  opacity: 0.50;
}

/* ── Ambient Aura ────────────────────────────────── */
.cursor-aura {
  background: radial-gradient(circle, color-mix(in srgb, var(--color-primary) 22%, transparent) 0%, transparent 60%);
  filter: blur(10px);
  opacity: 0.35;
  transition: opacity 0.35s ease, background 0.35s ease;
}
.cursor-aura.aura-hover {
  background: radial-gradient(circle, color-mix(in srgb, var(--color-primary) 35%, transparent) 0%, transparent 60%);
  opacity: 0.65;
}
.cursor-aura.aura-text {
  background: radial-gradient(circle, color-mix(in srgb, var(--color-secondary) 20%, transparent) 0%, transparent 60%);
  opacity: 0.30;
}

/* ── Click Ripple ────────────────────────────────── */
.cursor-ripple {
  border: 1.5px solid var(--color-primary);
  box-shadow: 0 0 8px color-mix(in srgb, var(--color-primary) 50%, transparent);
  opacity: 0;
  pointer-events: none;
}
.cursor-ripple.ripple-active {
  animation: rippleExpand 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

/* ── Keyframes ───────────────────────────────────── */
@keyframes orbit {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}
@keyframes pulseSoft {
  0%, 100% { transform: scale(1);   opacity: 0.6; }
  50%      { transform: scale(1.4); opacity: 1;   }
}
@keyframes rippleExpand {
  0%   { opacity: 0.8; transform: scale(0.3); }
  100% { opacity: 0;   transform: scale(2.5); }
}
</style>