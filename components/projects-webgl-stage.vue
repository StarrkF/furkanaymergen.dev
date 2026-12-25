<script setup lang="ts">
import { ref, computed, watch } from 'vue'

export interface StageProjectItem {
  title: string
  image: string
  categoryLabel?: string
}

const props = defineProps<{
  items: StageProjectItem[]
  activeIndex: number
}>()

const emit = defineEmits<{
  (e: 'update:activeIndex', index: number): void
  (e: 'inspect'): void
}>()

const stageRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const webglActive = ref(false)

const activeFallback = computed(() => props.items[props.activeIndex] || props.items[0] || null)

const radialCardVertexShader = /* glsl */ `
  uniform float uVelocity;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Kinetic velocity lean strictly during fast spin (0 at rest)
    pos.z += sin(uv.x * 3.14159265) * clamp(uVelocity, -2.5, 2.5) * 0.09;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const radialCardFragmentShader = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTexAspect;
  uniform float uFocus;
  uniform float uVelocity;
  uniform float uHover;
  uniform vec2 uMouse;
  uniform float uIsDark;
  uniform vec3 uAccentColor;
  uniform vec3 uBorderColor;

  varying vec2 vUv;

  vec2 coverUV(vec2 uv, float texAspect, float planeAspect) {
    vec2 s = vec2(1.0);
    if (texAspect > planeAspect) {
      s.x = planeAspect / max(texAspect, 0.001);
    } else {
      s.y = texAspect / max(planeAspect, 0.001);
    }
    return (uv - 0.5) * s + 0.5;
  }

  float roundedBoxSDF(vec2 centerPos, vec2 halfSize, float radius) {
    return length(max(abs(centerPos) - halfSize + radius, 0.0)) - radius;
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float sdf = roundedBoxSDF(centered, vec2(0.496, 0.496), 0.035);
    float alphaMask = 1.0 - smoothstep(-0.003, 0.003, sdf);
    if (alphaMask < 0.01) discard;

    float borderBand = smoothstep(-0.011, -0.003, sdf) * (1.0 - smoothstep(-0.002, 0.003, sdf));

    vec2 uv = coverUV(vUv, uTexAspect, 16.0 / 9.0);
    // Subtle RGB chromatic edge shimmer strictly while spinning (0 at rest)
    float chroma = abs(uVelocity) * 0.0045;
    vec3 col = vec3(
      texture2D(uTex, clamp(uv + vec2(chroma, 0.0), 0.001, 0.999)).r,
      texture2D(uTex, clamp(uv, 0.001, 0.999)).g,
      texture2D(uTex, clamp(uv - vec2(chroma, 0.0), 0.001, 0.999)).b
    );

    // Focus depth dimming
    float dim = mix(uIsDark > 0.5 ? 0.42 : 0.72, 1.0, uFocus);
    col *= dim;

    // Subtle cursor specular sheen on front active panel
    float spec = exp(-distance(vUv, uMouse) * 3.8) * uFocus * uHover * (uIsDark > 0.5 ? 0.12 : 0.08);
    col += vec3(spec);

    // Crisp glowing rim border
    vec3 borderCol = mix(uBorderColor, uAccentColor, uFocus * (0.65 + uHover * 0.35));
    vec3 finalCol = mix(col, borderCol, clamp(borderBand * 0.9, 0.0, 1.0));

    float depthAlpha = mix(0.45, 1.0, uFocus);
    gl_FragColor = vec4(finalCol, alphaMask * depthAlpha);
    #include <colorspace_fragment>
  }
`

const reflectionFragmentShader = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTexAspect;
  uniform float uFocus;
  uniform float uIsDark;

  varying vec2 vUv;

  vec2 coverUV(vec2 uv, float texAspect, float planeAspect) {
    vec2 s = vec2(1.0);
    if (texAspect > planeAspect) {
      s.x = planeAspect / max(texAspect, 0.001);
    } else {
      s.y = texAspect / max(planeAspect, 0.001);
    }
    return (uv - 0.5) * s + 0.5;
  }

  float roundedBoxSDF(vec2 centerPos, vec2 halfSize, float radius) {
    return length(max(abs(centerPos) - halfSize + radius, 0.0)) - radius;
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float sdf = roundedBoxSDF(centered, vec2(0.496, 0.496), 0.035);
    float alphaMask = 1.0 - smoothstep(-0.003, 0.003, sdf);
    if (alphaMask < 0.01) discard;

    // Flip vertically for floor mirror reflection
    vec2 mirroredUv = vec2(vUv.x, 1.0 - vUv.y);
    vec2 texUv = coverUV(mirroredUv, uTexAspect, 16.0 / 9.0);
    vec3 col = texture2D(uTex, clamp(texUv, 0.001, 0.999)).rgb;

    float fade = pow(clamp(vUv.y, 0.0, 1.0), 3.0);
    float strength = (uIsDark > 0.5 ? 0.24 : 0.13) * uFocus;
    gl_FragColor = vec4(col, alphaMask * fade * strength);
    #include <colorspace_fragment>
  }
`

function wrapAngle(a: number) {
  let res = a
  while (res > Math.PI) res -= Math.PI * 2
  while (res < -Math.PI) res += Math.PI * 2
  return res
}

function getSlotAngle(index: number, total: number) {
  if (total <= 1) return 0
  if (total === 2) return index === 0 ? 0 : 1.15
  return (index / total) * Math.PI * 2
}

let syncExternalIndex: ((idx: number) => void) | null = null
let rebuildItems: ((items: StageProjectItem[], idx: number) => void) | null = null

useThreeStage(stageRef, canvasRef, ({ THREE, scene, camera, renderer, palette, isMobile, width, height }) => {
  const CARD_W = 4.0
  const CARD_H = 2.25
  const ORBIT_R = 4.15
  const ORBIT_Y = 0.18
  const ORBIT_Z = -0.55

  const updateCameraForAspect = (w: number, h: number) => {
    const aspect = w / Math.max(1, h)
    const camZ = aspect >= 1.7 ? 8.4 : Math.min(11.6, 8.4 * (1.7 / Math.max(0.85, aspect)))
    camera.fov = 36
    camera.aspect = aspect
    camera.position.set(0, 0.36, camZ)
    camera.lookAt(0, -0.06, 0)
    camera.updateProjectionMatrix()
  }
  updateCameraForAspect(width, height)

  // Curved 16:9 Panel Geometry
  const createCurvedPanelGeo = (w: number, h: number, segX = 28, segY = 12) => {
    const geo = new THREE.PlaneGeometry(w, h, segX, segY)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const normX = x / (w * 0.5)
      pos.setZ(i, -(normX * normX) * 0.16)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    return geo
  }

  const sharedCardGeo = createCurvedPanelGeo(CARD_W, CARD_H, 28, 12)

  // Texture Cache
  const fallbackData = new Uint8Array([20, 21, 24, 255])
  const fallbackTex = new THREE.DataTexture(fallbackData, 1, 1, THREE.RGBAFormat)
  fallbackTex.colorSpace = THREE.SRGBColorSpace
  fallbackTex.needsUpdate = true

  const textureCache = new Map<string, { tex: any; aspect: number }>()
  const loader = new THREE.TextureLoader()
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4)

  const loadTexture = (url: string): Promise<{ tex: any; aspect: number }> => {
    const cached = textureCache.get(url)
    if (cached) return Promise.resolve(cached)
    return new Promise((resolve) => {
      loader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          tex.minFilter = THREE.LinearMipmapLinearFilter
          tex.magFilter = THREE.LinearFilter
          tex.anisotropy = maxAniso
          tex.needsUpdate = true
          const img = tex.image as HTMLImageElement | undefined
          const aspect = img?.naturalWidth && img?.naturalHeight ? img.naturalWidth / img.naturalHeight : 16 / 9
          const entry = { tex, aspect }
          textureCache.set(url, entry)
          resolve(entry)
        },
        undefined,
        () => resolve({ tex: fallbackTex, aspect: 16 / 9 })
      )
    })
  }

  // 3D Rotating Architectural Turntable Dial
  const dialGroup = new THREE.Group()
  dialGroup.position.set(0, -CARD_H * 0.5 - 0.16, ORBIT_Z)
  scene.add(dialGroup)

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: palette.isDark ? 0.36 : 0.45,
    side: THREE.DoubleSide
  })
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(ORBIT_R - 0.03, ORBIT_R + 0.03, 96), outerRingMat)
  outerRing.rotation.x = -Math.PI / 2
  dialGroup.add(outerRing)

  const innerRingMat = new THREE.MeshBasicMaterial({
    color: palette.line,
    transparent: true,
    opacity: palette.isDark ? 0.28 : 0.38,
    side: THREE.DoubleSide
  })
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(ORBIT_R * 0.58, ORBIT_R * 0.58 + 0.015, 72), innerRingMat)
  innerRing.rotation.x = -Math.PI / 2
  dialGroup.add(innerRing)

  const tickCount = 48
  const tickPositions = new Float32Array(tickCount * 6)
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2
    const r0 = ORBIT_R * 0.94
    const r1 = i % 4 === 0 ? ORBIT_R * 1.03 : ORBIT_R * 0.99
    tickPositions[i * 6] = Math.cos(a) * r0
    tickPositions[i * 6 + 1] = 0
    tickPositions[i * 6 + 2] = Math.sin(a) * r0
    tickPositions[i * 6 + 3] = Math.cos(a) * r1
    tickPositions[i * 6 + 4] = 0
    tickPositions[i * 6 + 5] = Math.sin(a) * r1
  }
  const tickGeo = new THREE.BufferGeometry()
  tickGeo.setAttribute('position', new THREE.BufferAttribute(tickPositions, 3))
  const tickMat = new THREE.LineBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: palette.isDark ? 0.35 : 0.42
  })
  dialGroup.add(new THREE.LineSegments(tickGeo, tickMat))

  // Subtle Orbiting Depth Sparks
  const sparkCount = isMobile ? 24 : 40
  const sparkPos = new Float32Array(sparkCount * 3)
  const sparkSeeds = new Float32Array(sparkCount)
  for (let i = 0; i < sparkCount; i++) {
    const a = (i / sparkCount) * Math.PI * 2
    const r = ORBIT_R * (0.65 + (i % 5) * 0.14)
    sparkPos[i * 3] = Math.cos(a) * r
    sparkPos[i * 3 + 1] = ((i % 7) - 3) * 0.35
    sparkPos[i * 3 + 2] = Math.sin(a) * r + ORBIT_Z
    sparkSeeds[i] = Math.random() * Math.PI * 2
  }
  const sparkGeo = new THREE.BufferGeometry()
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3))
  sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(sparkSeeds, 1))
  const sparkMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute float aSeed;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 1.1 + aSeed) * 0.12;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = 2.6 * (10.0 / max(1.0, -mv.z));
        vAlpha = 0.25 + 0.3 * sin(uTime * 1.6 + aSeed);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(uColor, smoothstep(0.5, 0.05, d) * clamp(vAlpha, 0.0, 0.75));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(palette.primary) }
    }
  })
  const sparks = new THREE.Points(sparkGeo, sparkMat)
  scene.add(sparks)

  // Panel Carousel Group
  const carouselGroup = new THREE.Group()
  scene.add(carouselGroup)

  interface PanelEntry {
    index: number
    group: any
    cardMesh: any
    cardMat: any
    reflMat: any
  }

  let panels: PanelEntry[] = []
  let currentPalette = palette
  let currentAngle = getSlotAngle(props.activeIndex, props.items.length)
  let targetAngle = currentAngle
  let angleVel = 0
  let hoverLerp = 0
  let isDragging = false

  const clearPanels = () => {
    for (const p of panels) {
      carouselGroup.remove(p.group)
      p.cardMat.dispose()
      p.reflMat.dispose()
    }
    panels = []
  }

  const buildPanels = async (items: StageProjectItem[], idx: number) => {
    clearPanels()
    const total = items.length
    if (!total) return

    items.forEach((item, i) => {
      const group = new THREE.Group()

      const cardMat = new THREE.ShaderMaterial({
        vertexShader: radialCardVertexShader,
        fragmentShader: radialCardFragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uTex: { value: fallbackTex },
          uTexAspect: { value: 16 / 9 },
          uFocus: { value: i === idx ? 1 : 0 },
          uVelocity: { value: 0 },
          uHover: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
          uIsDark: { value: currentPalette.isDark ? 1 : 0 },
          uAccentColor: { value: new THREE.Color(currentPalette.primary) },
          uBorderColor: { value: new THREE.Color(currentPalette.isDark ? '#323642' : '#cbd5e1') }
        }
      })

      const cardMesh = new THREE.Mesh(sharedCardGeo, cardMat)
      cardMesh.userData = { panelIndex: i }
      group.add(cardMesh)

      const reflMat = new THREE.ShaderMaterial({
        vertexShader: radialCardVertexShader,
        fragmentShader: reflectionFragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTex: { value: fallbackTex },
          uTexAspect: { value: 16 / 9 },
          uFocus: { value: i === idx ? 1 : 0 },
          uVelocity: { value: 0 },
          uIsDark: { value: currentPalette.isDark ? 1 : 0 }
        }
      })

      const reflMesh = new THREE.Mesh(sharedCardGeo, reflMat)
      reflMesh.position.y = -CARD_H - 0.16
      group.add(reflMesh)

      carouselGroup.add(group)
      panels.push({ index: i, group, cardMesh, cardMat, reflMat })

      if (item.image) {
        loadTexture(item.image).then((entry) => {
          cardMat.uniforms.uTex.value = entry.tex
          cardMat.uniforms.uTexAspect.value = entry.aspect
          reflMat.uniforms.uTex.value = entry.tex
          reflMat.uniforms.uTexAspect.value = entry.aspect
          if (i === idx && entry.tex !== fallbackTex) {
            webglActive.value = true
          }
        })
      }
    })

    const initialSlot = getSlotAngle(idx, total)
    currentAngle = initialSlot
    targetAngle = initialSlot
  }

  buildPanels(props.items, props.activeIndex)

  const snapToNearest = (projectedAngle: number) => {
    const total = panels.length
    if (total <= 1) return 0
    if (total === 2) {
      const d0 = Math.abs(projectedAngle - 0)
      const d1 = Math.abs(projectedAngle - 1.15)
      const best = d0 <= d1 ? 0 : 1
      targetAngle = getSlotAngle(best, total)
      return best
    }
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < total; i++) {
      const dist = Math.abs(wrapAngle(getSlotAngle(i, total) - projectedAngle))
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }
    const delta = wrapAngle(getSlotAngle(bestIdx, total) - currentAngle)
    targetAngle = currentAngle + delta
    return bestIdx
  }

  syncExternalIndex = (nextIdx: number) => {
    const total = panels.length
    if (!total) return
    const slot = getSlotAngle(nextIdx, total)
    if (total === 2) {
      targetAngle = slot
    } else {
      const delta = wrapAngle(slot - currentAngle)
      targetAngle = currentAngle + delta
    }
  }

  rebuildItems = (nextItems: StageProjectItem[], nextIdx: number) => {
    buildPanels(nextItems, nextIdx)
  }

  // Drag-to-spin + Raycaster click interaction
  const raycaster = new THREE.Raycaster()
  let dragStartX = 0
  let dragLastX = 0
  let dragMoved = 0
  let dragVel = 0

  const onStagePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    isDragging = true
    dragStartX = e.clientX
    dragLastX = e.clientX
    dragMoved = 0
    dragVel = 0
    stageRef.value?.setPointerCapture?.(e.pointerId)
  }

  const onStagePointerMove = (e: PointerEvent) => {
    if (!isDragging) return
    const dx = e.clientX - dragLastX
    dragLastX = e.clientX
    dragMoved += Math.abs(dx)
    const dAngle = dx * -0.0065
    targetAngle += dAngle
    if (panels.length === 2) {
      targetAngle = Math.max(-0.25, Math.min(1.4, targetAngle))
    }
    dragVel = dAngle * 14
  }

  const onStagePointerUp = (e: PointerEvent) => {
    if (!isDragging) return
    isDragging = false
    try {
      stageRef.value?.releasePointerCapture?.(e.pointerId)
    } catch {}

    if (dragMoved < 10 && stageRef.value) {
      // Clean click: raycast against curved cards
      const rect = stageRef.value.getBoundingClientRect()
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      )
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObjects(panels.map((p) => p.cardMesh), false)
      if (hits.length > 0) {
        const hitIdx = hits[0].object.userData?.panelIndex
        if (typeof hitIdx === 'number') {
          if (hitIdx === props.activeIndex) {
            emit('inspect')
          } else {
            syncExternalIndex?.(hitIdx)
            emit('update:activeIndex', hitIdx)
          }
          return
        }
      }
    }

    // Inertial coast + magnetic snap
    const projected = targetAngle + Math.max(-0.6, Math.min(0.6, dragVel * 0.14))
    const best = snapToNearest(projected)
    if (best !== props.activeIndex) {
      emit('update:activeIndex', best)
    }
  }

  const el = stageRef.value
  el?.addEventListener('pointerdown', onStagePointerDown)
  el?.addEventListener('pointermove', onStagePointerMove)
  el?.addEventListener('pointerup', onStagePointerUp)
  el?.addEventListener('pointercancel', onStagePointerUp)

  return {
    update({ elapsed, delta, pointerX, pointerY, hovered }) {
      const dt = Math.max(delta, 0.016)
      const prevAngle = currentAngle
      const follow = isDragging ? 0.32 : Math.min(1, dt * 6.5)
      currentAngle += (targetAngle - currentAngle) * follow

      const instVel = (currentAngle - prevAngle) / Math.max(dt, 0.008)
      angleVel += (instVel - angleVel) * Math.min(1, dt * 10)
      hoverLerp += ((hovered ? 1 : 0) - hoverLerp) * Math.min(1, dt * 6.0)

      const total = panels.length
      for (let i = 0; i < total; i++) {
        const p = panels[i]
        const rel = total === 2 ? getSlotAngle(i, total) - currentAngle : wrapAngle(getSlotAngle(i, total) - currentAngle)
        const x = Math.sin(rel) * ORBIT_R
        const z = Math.cos(rel) * ORBIT_R + ORBIT_Z
        const y = ORBIT_Y + Math.cos(rel) * 0.08
        const focus = Math.pow(Math.max(0, (Math.cos(rel) + 1) * 0.5), 1.6)

        p.group.position.set(x, y, z)
        p.group.rotation.y = Math.sin(rel) * 0.72 + (hovered && !isDragging ? pointerX * 0.05 * focus : 0)
        p.group.rotation.x = hovered && !isDragging ? -pointerY * 0.04 * focus : 0

        p.cardMat.uniforms.uFocus.value = focus
        p.cardMat.uniforms.uVelocity.value = angleVel
        p.cardMat.uniforms.uHover.value = hoverLerp
        p.cardMat.uniforms.uMouse.value.set(pointerX * 0.5 + 0.5, pointerY * 0.5 + 0.5)
        p.reflMat.uniforms.uFocus.value = focus
        p.reflMat.uniforms.uVelocity.value = angleVel
      }

      dialGroup.rotation.y = -currentAngle
      sparks.rotation.y = elapsed * 0.06
      sparkMat.uniforms.uTime.value = elapsed
    },
    onResize(w, h) {
      updateCameraForAspect(w, h)
    },
    onThemeChange(nextPalette) {
      currentPalette = nextPalette
      outerRingMat.color.set(nextPalette.primary)
      outerRingMat.opacity = nextPalette.isDark ? 0.36 : 0.45
      innerRingMat.color.set(nextPalette.line)
      innerRingMat.opacity = nextPalette.isDark ? 0.28 : 0.38
      tickMat.color.set(nextPalette.primary)
      tickMat.opacity = nextPalette.isDark ? 0.35 : 0.42
      sparkMat.blending = nextPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
      sparkMat.needsUpdate = true
      sparkMat.uniforms.uColor.value.set(nextPalette.primary)

      for (const p of panels) {
        p.cardMat.uniforms.uIsDark.value = nextPalette.isDark ? 1 : 0
        p.cardMat.uniforms.uAccentColor.value.set(nextPalette.primary)
        p.cardMat.uniforms.uBorderColor.value.set(nextPalette.isDark ? '#323642' : '#cbd5e1')
        p.reflMat.uniforms.uIsDark.value = nextPalette.isDark ? 1 : 0
      }
    },
    dispose() {
      syncExternalIndex = null
      rebuildItems = null
      el?.removeEventListener('pointerdown', onStagePointerDown)
      el?.removeEventListener('pointermove', onStagePointerMove)
      el?.removeEventListener('pointerup', onStagePointerUp)
      el?.removeEventListener('pointercancel', onStagePointerUp)
      clearPanels()
      sharedCardGeo.dispose()
      textureCache.forEach(({ tex }) => tex?.dispose?.())
      textureCache.clear()
      fallbackTex.dispose()
    }
  }
})

watch(
  () => props.activeIndex,
  (idx) => {
    syncExternalIndex?.(idx)
  }
)

watch(
  () => props.items,
  (nextItems) => {
    rebuildItems?.(nextItems, props.activeIndex)
  }
)
</script>

<template>
  <div
    ref="stageRef"
    class="relative w-full h-[340px] sm:h-[460px] lg:h-[550px] rounded-3xl overflow-hidden select-none cursor-grab active:cursor-grabbing touch-pan-y"
  >
    <!-- SSR & Non-WebGL High-Resolution Fallback -->
    <img
      v-if="activeFallback?.image"
      :src="activeFallback.image"
      :alt="activeFallback.title"
      loading="lazy"
      class="absolute inset-0 w-full h-full object-contain p-4 transition-opacity duration-500"
      :class="webglActive ? 'opacity-0 pointer-events-none' : 'opacity-100'"
    />
    <!-- Interactive Three.js 3D Radial Carousel -->
    <canvas
      ref="canvasRef"
      aria-hidden="true"
      class="relative z-10 w-full h-full block"
    ></canvas>
  </div>
</template>
