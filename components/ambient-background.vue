<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'

const ambientRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const isPaused = ref(false)
let animationFrameId: number | null = null

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  baseAlpha: number
  alpha: number
}

let particles: Particle[] = []
let mouse = { x: -1000, y: -1000, radius: 140 }

const initCanvas = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) return

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let previousTime: number | null = null
  let needsResize = true
  const visibleWebglSections = new Set<Element>()
  let webglCovered = false

  const resize = () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    createParticles()
  }

  const createParticles = () => {
    particles = []
    const isMobile = window.innerWidth < 768
    const count = isMobile ? 14 : Math.min(Math.floor((canvas.width * canvas.height) / 42000), 32)
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 1.6 + 0.8,
        baseAlpha: Math.random() * 0.16 + 0.08,
        alpha: Math.random() * 0.16 + 0.08
      })
    }
  }

  const handleMouseMove = (e: MouseEvent) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
  }

  const handleMouseLeave = () => {
    mouse.x = -1000
    mouse.y = -1000
  }

  window.addEventListener('mousemove', handleMouseMove, { passive: true })
  window.addEventListener('mouseleave', handleMouseLeave, { passive: true })

  const maxDistSq = 100 * 100

  const shouldPause = () => document.hidden || reducedMotion.matches || webglCovered

  const render = (time: number) => {
    animationFrameId = null
    if (shouldPause()) return

    if (needsResize) {
      resize()
      needsResize = false
    }

    const delta = previousTime === null ? 1 : Math.min((time - previousTime) / (1000 / 60), 3)
    previousTime = time
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Optimized single-pass line rendering with squared distances
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(128, 128, 128, 0.08)'
    ctx.lineWidth = 0.5
    for (let i = 0; i < particles.length; i++) {
      const pi = particles[i]
      for (let j = i + 1; j < particles.length; j++) {
        const pj = particles[j]
        const dx = pi.x - pj.x
        const dy = pi.y - pj.y
        const distSq = dx * dx + dy * dy

        if (distSq < maxDistSq) {
          ctx.moveTo(pi.x, pi.y)
          ctx.lineTo(pj.x, pj.y)
        }
      }
    }
    ctx.stroke()

    // Update and draw particles with minimal canvas context switches
    ctx.fillStyle = 'rgb(128, 128, 128)'
    for (const p of particles) {
      p.x += p.vx * delta
      p.y += p.vy * delta

      if (p.x < 0) p.x = canvas.width
      if (p.x > canvas.width) p.x = 0
      if (p.y < 0) p.y = canvas.height
      if (p.y > canvas.height) p.y = 0

      // Mouse proximity interaction (squared calculation)
      const mdx = mouse.x - p.x
      const mdy = mouse.y - p.y
      const mDistSq = mdx * mdx + mdy * mdy
      const mRadiusSq = mouse.radius * mouse.radius

      let currentRadius = p.radius
      let currentAlpha = p.baseAlpha

      if (mDistSq < mRadiusSq) {
        const factor = 1 - Math.sqrt(mDistSq) / mouse.radius
        currentRadius += factor * 1.5
        currentAlpha = Math.min(0.6, p.baseAlpha + factor * 0.25)
      }

      ctx.beginPath()
      ctx.arc(p.x, p.y, currentRadius, 0, Math.PI * 2)
      ctx.globalAlpha = currentAlpha
      ctx.fill()
    }
    ctx.globalAlpha = 1

    startRender()
  }

  const startRender = () => {
    if (!shouldPause() && animationFrameId === null) {
      animationFrameId = requestAnimationFrame(render)
    }
  }

  const stopRender = () => {
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId)
    animationFrameId = null
    previousTime = null
  }

  const handleResize = () => {
    needsResize = true
    if (!shouldPause()) startRender()
  }

  const updateMotion = () => {
    const paused = shouldPause()
    isPaused.value = paused
    if (paused) {
      stopRender()
    } else {
      startRender()
    }
  }

  // Pause 2D ambient canvas while full-bleed WebGL stages dominate the viewport
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          visibleWebglSections.add(entry.target)
        } else {
          visibleWebglSections.delete(entry.target)
        }
      }
      const nextCovered = visibleWebglSections.size > 0
      if (nextCovered !== webglCovered) {
        webglCovered = nextCovered
        updateMotion()
      }
    },
    { threshold: [0, 0.45] }
  )

  for (const id of ['home', 'experiences', 'projects']) {
    const el = document.getElementById(id)
    if (el) sectionObserver.observe(el)
  }

  window.addEventListener('resize', handleResize, { passive: true })
  document.addEventListener('visibilitychange', updateMotion)
  reducedMotion.addEventListener('change', updateMotion)
  updateMotion()

  return () => {
    sectionObserver.disconnect()
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('mouseleave', handleMouseLeave)
    document.removeEventListener('visibilitychange', updateMotion)
    reducedMotion.removeEventListener('change', updateMotion)
    stopRender()
  }
}

let cleanup: (() => void) | undefined

useGsapSection(ambientRef, ({ gsap, mm }) => {
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2
      }
    })

    tl.to('.orb-parallax-1', { yPercent: -18, xPercent: 8, ease: 'none' }, 0)
      .to('.orb-parallax-2', { yPercent: 22, xPercent: -10, ease: 'none' }, 0)
      .to('.orb-parallax-3', { yPercent: -16, xPercent: 12, ease: 'none' }, 0)
      .to('.orb-parallax-4', { yPercent: 18, xPercent: -8, ease: 'none' }, 0)
      .to('.bg-grid-pattern', { y: -48, ease: 'none' }, 0)
  })
})

onMounted(() => {
  cleanup = initCanvas()
})

onBeforeUnmount(() => {
  if (cleanup) cleanup()
})
</script>

<template>
  <div ref="ambientRef" class="fixed inset-0 pointer-events-none z-0 overflow-hidden" :class="{ 'ambient-paused': isPaused }" aria-hidden="true">
    <!-- Ambient Gradient Glowing Orbs (Separate parallax wrappers avoid CSS keyframe conflicts) -->
    <div class="orb-parallax-1 absolute inset-0 will-change-transform">
      <div class="ambient-orb orb-1"></div>
    </div>
    <div class="orb-parallax-2 absolute inset-0 will-change-transform">
      <div class="ambient-orb orb-2"></div>
    </div>
    <div class="orb-parallax-3 absolute inset-0 will-change-transform">
      <div class="ambient-orb orb-3"></div>
    </div>
    <div class="orb-parallax-4 absolute inset-0 will-change-transform">
      <div class="ambient-orb orb-4"></div>
    </div>

    <!-- Particle Canvas -->
    <canvas ref="canvasRef" class="ambient-particles absolute inset-0 w-full h-full"></canvas>

    <!-- Noise Texture Overlay -->
    <div class="absolute inset-0 noise-overlay opacity-[0.12]"></div>

    <!-- Grid Matrix Lines -->
    <div class="absolute -inset-y-16 inset-x-0 bg-grid-pattern opacity-[0.08] will-change-transform"></div>
  </div>
</template>

<style scoped>
.ambient-orb {
  position: absolute;
  border-radius: 9999px;
  filter: blur(100px);
  pointer-events: none;
  opacity: 0.06;
  contain: paint layout;
  will-change: transform;
  transform: translate3d(0, 0, 0);
}

[data-theme='light'] .ambient-orb {
  opacity: 0.04;
}

.ambient-particles {
  opacity: 0.36;
}

[data-theme='light'] .ambient-particles {
  opacity: 0.24;
}

.orb-1 {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, var(--color-primary) 0%, transparent 70%);
  top: -100px;
  left: -80px;
  animation: floatOrb 24s ease-in-out infinite alternate;
}

.orb-2 {
  width: 550px;
  height: 550px;
  background: radial-gradient(circle, var(--color-secondary) 0%, transparent 70%);
  top: 30%;
  right: -150px;
  animation: floatOrb 28s ease-in-out infinite alternate-reverse;
}

.orb-3 {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, color-mix(in srgb, var(--color-primary) 20%, var(--color-secondary)) 0%, transparent 70%);
  bottom: 10%;
  left: 5%;
  animation: floatOrb 30s ease-in-out infinite alternate;
}

.orb-4 {
  width: 450px;
  height: 450px;
  background: radial-gradient(circle, var(--color-secondary) 0%, transparent 70%);
  bottom: -80px;
  right: 10%;
  animation: floatOrb 22s ease-in-out infinite alternate-reverse;
}

.ambient-paused .ambient-orb {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .ambient-orb {
    animation-play-state: paused;
  }
}

@keyframes floatOrb {
  0% {
    transform: translate3d(0px, 0px, 0) scale(1);
  }
  50% {
    transform: translate3d(40px, -30px, 0) scale(1.05);
  }
  100% {
    transform: translate3d(-30px, 35px, 0) scale(0.96);
  }
}

.bg-grid-pattern {
  background-size: 60px 60px;
  background-image: 
    linear-gradient(to right, color-mix(in srgb, var(--color-base-content) 5%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--color-base-content) 5%, transparent) 1px, transparent 1px);
}
</style>
