<script setup lang="ts">
import { ref, watch } from 'vue'

export type AboutFocusMode = 'layers' | 'globe' | 'code'

const props = defineProps<{
  activeMode: AboutFocusMode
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

    float wave = sin(uTime * 1.4 + aPhase * 6.2831) * 0.05;
    pos += normalize(pos + vec3(0.0001)) * (wave + uPulse * 0.22);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float themeScale = uIsDark > 0.5 ? 1.0 : 1.35;
    gl_PointSize = clamp((2.6 + uPulse * 1.5) * themeScale * uPixelRatio * (11.0 / max(1.0, -mvPos.z)), 1.5, 18.0);

    vMix = t;
    vDepth = clamp((-mvPos.z - 3.5) / 6.0, 0.0, 1.0);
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
      float glow = exp(-d * d * 18.0);
      vec3 col = mix(uSecondaryColor, uPrimaryColor, 0.55 + 0.45 * vMix);
      gl_FragColor = vec4(col, glow * mix(0.85, 0.35, vDepth) * 0.78);
    } else {
      float disc = smoothstep(0.5, 0.12, d);
      vec3 col = mix(uSecondaryColor, uPrimaryColor, 0.5 + 0.5 * vMix);
      gl_FragColor = vec4(col, disc * mix(0.92, 0.55, vDepth) * 0.88);
    }
  }
`

function buildModeFormations(count: number): Record<AboutFocusMode, Float32Array> {
  const layers = new Float32Array(count * 3)
  const globe = new Float32Array(count * 3)
  const code = new Float32Array(count * 3)

  const gridSide = Math.ceil(Math.sqrt(count))
  const planeLevels = [-1.25, -0.42, 0.42, 1.25]
  const perPlane = Math.max(1, Math.ceil(count / planeLevels.length))
  const planeSide = Math.ceil(Math.sqrt(perPlane))

  for (let i = 0; i < count; i++) {
    const i3 = i * 3

    // 1. LAYERS: 4 Stacked Horizontal Architectural Planes
    const planeIdx = Math.min(planeLevels.length - 1, Math.floor(i / perPlane))
    const localIdx = i % perPlane
    const px = ((localIdx % planeSide) / Math.max(1, planeSide - 1) - 0.5) * 2.5
    const pz = (Math.floor(localIdx / planeSide) / Math.max(1, planeSide - 1) - 0.5) * 2.5
    layers[i3] = px
    layers[i3 + 1] = planeLevels[planeIdx]
    layers[i3 + 2] = pz

    // 2. GLOBE: Fibonacci 3D Geographic Sphere
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
    const theta = Math.PI * (1 + Math.sqrt(5)) * i
    const r = 1.75
    globe[i3] = r * Math.sin(phi) * Math.cos(theta)
    globe[i3 + 1] = r * Math.cos(phi)
    globe[i3 + 2] = r * Math.sin(phi) * Math.sin(theta)

    // 3. CODE: Parametric Undulating 3D UI Wave Grid
    const gx = ((i % gridSide) / Math.max(1, gridSide - 1) - 0.5) * 3.1
    const gz = (Math.floor(i / gridSide) / Math.max(1, gridSide - 1) - 0.5) * 3.1
    code[i3] = gx
    code[i3 + 1] = Math.sin(gx * 1.4) * Math.cos(gz * 1.4) * 0.72
    code[i3 + 2] = gz
  }

  return { layers, globe, code }
}

let applyMode: ((mode: AboutFocusMode) => void) | null = null

const { triggerPulse } = useThreeStage(containerRef, canvasRef, ({ THREE, scene, camera, palette, isMobile }) => {
  camera.fov = 40
  camera.position.set(0, 0.2, 6.2)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()

  const rig = new THREE.Group()
  scene.add(rig)

  const count = isMobile ? 200 : 420
  const formations = buildModeFormations(count)
  const initialMode: AboutFocusMode = props.activeMode || 'layers'

  const posAttr = new THREE.BufferAttribute(new Float32Array(formations[initialMode]), 3)
  const targetAttr = new THREE.BufferAttribute(new Float32Array(formations[initialMode]), 3)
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
      uIsDark: { value: palette.isDark ? 1 : 0 },
      uPrimaryColor: { value: new THREE.Color(palette.primary) },
      uSecondaryColor: { value: new THREE.Color(palette.isDark ? '#b6bbc5' : '#1e293b') }
    }
  })

  const cloud = new THREE.Points(geo, mat)
  rig.add(cloud)

  // Lightweight Wireframe Accents per Mode
  const wireMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    wireframe: true,
    transparent: true,
    opacity: palette.isDark ? 0.15 : 0.24
  })

  const layersGroup = new THREE.Group()
  const planeWireGeo = new THREE.PlaneGeometry(2.4, 2.4, 4, 4)
  ;[-1.25, 0, 1.25].forEach((y) => {
    const m = new THREE.Mesh(planeWireGeo, wireMat)
    m.rotation.x = -Math.PI / 2
    m.position.y = y
    layersGroup.add(m)
  })
  const globeWire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.42, 1), wireMat)
  const codeWire = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.34, 10, 28), wireMat)

  layersGroup.visible = initialMode === 'layers'
  globeWire.visible = initialMode === 'globe'
  codeWire.visible = initialMode === 'code'
  rig.add(layersGroup, globeWire, codeWire)

  let morphProgress = 1
  let isMorphing = false

  applyMode = (mode: AboutFocusMode) => {
    const nextArr = formations[mode] || formations.layers
    const curPos = posAttr.array as Float32Array
    const curTarget = targetAttr.array as Float32Array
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

    layersGroup.visible = mode === 'layers'
    globeWire.visible = mode === 'globe'
    codeWire.visible = mode === 'code'
  }

  return {
    update({ elapsed, delta, pulse }) {
      const dt = Math.max(delta, 0.016)
      mat.uniforms.uTime.value = elapsed
      mat.uniforms.uPulse.value = pulse

      if (isMorphing) {
        morphProgress = Math.min(1, morphProgress + dt / 0.65)
        mat.uniforms.uMorph.value = morphProgress
        if (morphProgress >= 1) isMorphing = false
      }

      rig.rotation.y = elapsed * 0.24
      rig.rotation.x = 0.22 + Math.sin(elapsed * 0.4) * 0.08
      codeWire.rotation.x = elapsed * 0.35
    },
    onResize(_w, _h, mobile) {
      mat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5)
    },
    onThemeChange(nextPalette) {
      mat.blending = nextPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
      mat.needsUpdate = true
      mat.uniforms.uIsDark.value = nextPalette.isDark ? 1 : 0
      mat.uniforms.uPrimaryColor.value.set(nextPalette.primary)
      mat.uniforms.uSecondaryColor.value.set(nextPalette.isDark ? '#b6bbc5' : '#1e293b')
      wireMat.color.set(nextPalette.primary)
      wireMat.opacity = nextPalette.isDark ? 0.15 : 0.24
    },
    dispose() {
      applyMode = null
    }
  }
})

watch(
  () => props.activeMode,
  (mode) => {
    applyMode?.(mode)
    triggerPulse(0.85)
  }
)
</script>

<template>
  <div
    ref="containerRef"
    aria-hidden="true"
    class="about-canvas-mask pointer-events-none absolute -top-8 -right-8 w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] z-0 opacity-85"
  >
    <canvas ref="canvasRef" class="w-full h-full block"></canvas>
  </div>
</template>

<style scoped>
.about-canvas-mask {
  mask-image: radial-gradient(circle at 62% 40%, #000 32%, transparent 78%);
  -webkit-mask-image: radial-gradient(circle at 62% 40%, #000 32%, transparent 78%);
}
</style>
