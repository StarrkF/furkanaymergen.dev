<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  category: string
  activeIndex: number
}>()

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const morphVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uPulse;
  uniform float uPixelRatio;
  uniform float uIsDark;

  attribute vec3 aTarget;
  attribute float aPhase;

  varying float vMix;
  varying float vDepth;

  void main() {
    float t = uMorph * uMorph * (3.0 - 2.0 * uMorph);
    vec3 pos = mix(position, aTarget, t);

    // Subtle organic breathing & slide impulse expansion
    float wave = sin(uTime * 1.3 + aPhase * 6.28) * 0.06;
    pos += normalize(pos + vec3(0.0001)) * (wave + uPulse * 0.28);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float themeScale = uIsDark > 0.5 ? 1.0 : 1.38;
    gl_PointSize = (2.8 + uPulse * 1.4) * themeScale * uPixelRatio * (14.0 / max(1.0, -mvPos.z));
    vMix = t;
    vDepth = clamp((-mvPos.z - 4.0) / 8.0, 0.0, 1.0);
    gl_Position = projectionMatrix * mvPos;
  }
`

const morphFragmentShader = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform float uIsDark;

  varying float vMix;
  varying float vDepth;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    if (uIsDark > 0.5) {
      float glow = pow(1.0 - d * 2.0, 1.8);
      vec3 col = mix(uSecondaryColor, uPrimaryColor, 0.55 + 0.45 * vMix);
      float alpha = glow * mix(0.75, 0.28, vDepth) * 0.65;
      gl_FragColor = vec4(col, alpha);
    } else {
      float disc = smoothstep(0.5, 0.12, d);
      vec3 col = mix(uSecondaryColor, uPrimaryColor, 0.45 + 0.55 * vMix);
      float alpha = disc * mix(0.92, 0.52, vDepth) * 0.92;
      gl_FragColor = vec4(col, alpha);
    }
  }
`

type FormationKey = 'all' | 'fullstack' | 'desktop' | 'frontend' | 'backend'

function buildFormations(count: number): Record<FormationKey, Float32Array> {
  const all = new Float32Array(count * 3)
  const fullstack = new Float32Array(count * 3)
  const frontend = new Float32Array(count * 3)
  const backend = new Float32Array(count * 3)

  const gridSide = Math.ceil(Math.sqrt(count))
  const cubeSide = Math.ceil(Math.cbrt(count))

  for (let i = 0; i < count; i++) {
    const i3 = i * 3

    // 1. ALL: Fibonacci Architectural Lattice Sphere
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
    const theta = Math.PI * (1 + Math.sqrt(5)) * i
    const r = 2.65
    all[i3] = r * Math.sin(phi) * Math.cos(theta)
    all[i3 + 1] = r * Math.cos(phi)
    all[i3 + 2] = r * Math.sin(phi) * Math.sin(theta)

    // 2. FULLSTACK: Interlocking Double-Torus Pipeline
    const half = i % 2 === 0
    const u = (i / count) * Math.PI * 2 * 6
    const v = ((i * 13) % count) / count * Math.PI * 2
    const R = 1.95
    const tube = 0.58
    const tx = (R + tube * Math.cos(v)) * Math.cos(u)
    const ty = (R + tube * Math.cos(v)) * Math.sin(u)
    const tz = tube * Math.sin(v)
    if (half) {
      fullstack[i3] = tx - 0.55
      fullstack[i3 + 1] = ty * 0.85
      fullstack[i3 + 2] = tz
    } else {
      fullstack[i3] = tx + 0.55
      fullstack[i3 + 1] = tz
      fullstack[i3 + 2] = ty * 0.85
    }

    // 3. FRONTEND: Parametric Undulating UI Wave Grid
    const gx = (i % gridSide) / Math.max(1, gridSide - 1) - 0.5
    const gz = Math.floor(i / gridSide) / Math.max(1, gridSide - 1) - 0.5
    const wx = gx * 6.4
    const wz = gz * 4.6
    frontend[i3] = wx
    frontend[i3 + 1] = Math.sin(wx * 1.1) * Math.cos(wz * 1.1) * 0.85
    frontend[i3 + 2] = wz

    // 4. BACKEND / DESKTOP: Structured 3D Matrix Cube
    const cx = i % cubeSide
    const cy = Math.floor(i / cubeSide) % cubeSide
    const cz = Math.floor(i / (cubeSide * cubeSide)) % cubeSide
    const norm = Math.max(1, cubeSide - 1)
    backend[i3] = (cx / norm - 0.5) * 3.8
    backend[i3 + 1] = (cy / norm - 0.5) * 3.8
    backend[i3 + 2] = (cz / norm - 0.5) * 3.8
  }

  return { all, fullstack, frontend, backend, desktop: backend }
}

let applyCategoryMorph: ((cat: string) => void) | null = null
let spinImpulse = 0

const { triggerPulse } = useThreeStage(containerRef, canvasRef, ({ THREE, scene, camera, palette, isMobile }) => {
  camera.position.set(0, 0, isMobile ? 9.5 : 8.2)

  const rig = new THREE.Group()
  scene.add(rig)

  const count = isMobile ? 520 : 1350
  const formations = buildFormations(count)

  const getKey = (c: string): FormationKey => {
    if (c === 'fullstack' || c === 'desktop' || c === 'frontend' || c === 'backend') return c
    return 'all'
  }

  const initialKey = getKey(props.category)
  const posAttr = new THREE.BufferAttribute(new Float32Array(formations[initialKey]), 3)
  const targetAttr = new THREE.BufferAttribute(new Float32Array(formations[initialKey]), 3)
  const phases = new Float32Array(count)
  for (let i = 0; i < count; i++) phases[i] = Math.random()

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', posAttr)
  geo.setAttribute('aTarget', targetAttr)
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))

  const mat = new THREE.ShaderMaterial({
    vertexShader: morphVertexShader,
    fragmentShader: morphFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uMorph: { value: 1 },
      uPulse: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5) },
      uPrimaryColor: { value: new THREE.Color(palette.primary) },
      uSecondaryColor: { value: new THREE.Color(palette.secondary) },
      uIsDark: { value: palette.isDark ? 1 : 0 }
    }
  })

  const cloud = new THREE.Points(geo, mat)
  rig.add(cloud)

  // Matching Architectural Wireframe Centerpiece
  const wireMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    wireframe: true,
    transparent: true,
    opacity: palette.isDark ? 0.1 : 0.26
  })
  const wireSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15, 1), wireMat)
  const wireTorus = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.45, 12, 36), wireMat)
  const wireBox = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.9, 2.9, 2, 2, 2), wireMat)
  wireTorus.visible = initialKey === 'fullstack'
  wireBox.visible = initialKey === 'backend' || initialKey === 'desktop'
  wireSphere.visible = initialKey === 'all' || initialKey === 'frontend'
  rig.add(wireSphere, wireTorus, wireBox)

  let morphProgress = 1
  let isMorphing = false

  applyCategoryMorph = (cat: string) => {
    const nextKey = getKey(cat)
    const nextArr = formations[nextKey]
    const curPos = posAttr.array as Float32Array
    const curTarget = targetAttr.array as Float32Array

    // Snapshot current interpolated positions so rapid clicks never snap
    const t = morphProgress * morphProgress * (3 - 2 * morphProgress)
    for (let i = 0; i < curPos.length; i++) {
      curPos[i] = curPos[i] + (curTarget[i] - curPos[i]) * t
      curTarget[i] = nextArr[i]
    }
    posAttr.needsUpdate = true
    targetAttr.needsUpdate = true

    morphProgress = 0
    isMorphing = true
    mat.uniforms.uMorph.value = 0

    wireSphere.visible = nextKey === 'all' || nextKey === 'frontend'
    wireTorus.visible = nextKey === 'fullstack'
    wireBox.visible = nextKey === 'backend' || nextKey === 'desktop'
  }

  return {
    update({ elapsed, delta, pointerX, pointerY, pulse }) {
      mat.uniforms.uTime.value = elapsed
      mat.uniforms.uPulse.value = pulse

      if (isMorphing) {
        morphProgress = Math.min(1, morphProgress + Math.max(delta, 0.016) * 1.15)
        mat.uniforms.uMorph.value = morphProgress
        if (morphProgress >= 1) isMorphing = false
      }

      spinImpulse = Math.max(0, spinImpulse - Math.max(delta, 0.016) * 1.8)
      rig.rotation.y = elapsed * 0.1 + pointerX * 0.32 + spinImpulse * 0.35
      rig.rotation.x = Math.sin(elapsed * 0.2) * 0.1 + pointerY * 0.2

      wireSphere.rotation.y = -elapsed * 0.08
      wireTorus.rotation.x = elapsed * 0.12
      wireBox.rotation.z = elapsed * 0.09
    },
    onResize(_w, _h, mobile) {
      camera.position.z = mobile ? 9.5 : 8.2
      mat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5)
    },
    onThemeChange(nextPalette) {
      mat.blending = nextPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
      mat.needsUpdate = true
      mat.uniforms.uPrimaryColor.value.set(nextPalette.primary)
      mat.uniforms.uSecondaryColor.value.set(nextPalette.secondary)
      mat.uniforms.uIsDark.value = nextPalette.isDark ? 1 : 0
      wireMat.color.set(nextPalette.primary)
      wireMat.opacity = nextPalette.isDark ? 0.1 : 0.26
    },
    dispose() {
      applyCategoryMorph = null
    }
  }
})

watch(
  () => props.category,
  (cat) => {
    applyCategoryMorph?.(cat)
    triggerPulse(0.95)
  }
)

watch(
  () => props.activeIndex,
  () => {
    spinImpulse = 0.85
    triggerPulse(0.65)
  }
)
</script>

<template>
  <div ref="containerRef" aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden z-0">
    <canvas ref="canvasRef" class="w-full h-full opacity-85"></canvas>
    <div class="absolute inset-0 bg-gradient-to-b from-base-100/75 via-transparent to-base-100/85"></div>
  </div>
</template>
