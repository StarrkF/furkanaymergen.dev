<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  cameraZ: number
  velocity: number
  isPlaying: boolean
}>()

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const streakVertexShader = /* glsl */ `
  uniform float uTravel;
  uniform float uWarp;
  uniform float uPixelRatio;
  uniform float uIsDark;

  attribute float aSpeed;
  attribute float aTemp;

  varying float vDepth;
  varying float vTemp;
  varying float vWarp;

  void main() {
    vec3 pos = position;
    // Wrap Z continuously in [-44, 6] (span 50) purely on GPU
    float span = 50.0;
    pos.z = mod(pos.z + uTravel * aSpeed + 44.0, span) - 44.0;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float camDist = max(1.2, -mvPos.z);

    float themeScale = uIsDark > 0.5 ? 1.0 : 1.3;
    float baseSize = 1.9 + uWarp * 2.8;
    gl_PointSize = clamp(baseSize * themeScale * uPixelRatio * (12.0 / camDist), 1.2, 22.0);

    vDepth = smoothstep(-44.0, -5.0, pos.z) * (1.0 - smoothstep(1.0, 6.0, pos.z));
    vTemp = aTemp;
    vWarp = uWarp;
    gl_Position = projectionMatrix * mvPos;
  }
`

const streakFragmentShader = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform float uIsDark;

  varying float vDepth;
  varying float vTemp;
  varying float vWarp;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    if (uIsDark > 0.5) {
      float glow = exp(-d * d * 20.0);
      vec3 col = mix(uSecondaryColor, uPrimaryColor, clamp(vTemp * 0.65 + vWarp * 0.45, 0.0, 1.0));
      float alpha = glow * vDepth * (0.58 + vWarp * 0.4);
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
    } else {
      float disc = smoothstep(0.5, 0.12, d);
      vec3 col = mix(uSecondaryColor, uPrimaryColor, clamp(vTemp * 0.65 + vWarp * 0.45, 0.0, 1.0));
      float alpha = disc * vDepth * (0.72 + vWarp * 0.24);
      gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
    }
  }
`

useThreeStage(containerRef, canvasRef, ({ THREE, scene, camera, palette, isMobile }) => {
  camera.fov = 60
  camera.position.set(0, 0, 7.0)
  camera.lookAt(0, 0, -28)
  camera.updateProjectionMatrix()

  const tunnelGroup = new THREE.Group()
  scene.add(tunnelGroup)

  const Z_MIN = -44
  const Z_MAX = 6
  const Z_SPAN = Z_MAX - Z_MIN

  const wrapZ = (z: number) => {
    const offset = ((z - Z_MIN) % Z_SPAN + Z_SPAN) % Z_SPAN
    return Z_MIN + offset
  }

  // 1. 22 Architectural Warp Portals (alternating Circle, Hexagon, Octagon)
  const buildRingGeo = (radius: number, segments: number) => {
    const pts: any[] = []
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0))
    }
    return new THREE.BufferGeometry().setFromPoints(pts)
  }

  const circleGeo = buildRingGeo(5.1, 48)
  const hexGeo = buildRingGeo(5.55, 6)
  const octGeo = buildRingGeo(5.35, 8)

  interface PortalEntry {
    mesh: any
    mat: any
    baseZ: number
    baseRot: number
  }
  const portals: PortalEntry[] = []
  const portalCount = 22

  for (let i = 0; i < portalCount; i++) {
    const kind = i % 3
    const geo = kind === 0 ? circleGeo : kind === 1 ? hexGeo : octGeo
    const mat = new THREE.LineBasicMaterial({
      color: i % 2 === 0 ? palette.primary : palette.line,
      transparent: true,
      opacity: palette.isDark ? 0.38 : 0.48
    })
    const mesh = new THREE.LineLoop(geo, mat)
    const baseZ = Z_MIN + (i / portalCount) * Z_SPAN
    const baseRot = (i * Math.PI) / 11
    mesh.position.z = baseZ
    mesh.rotation.z = baseRot
    tunnelGroup.add(mesh)
    portals.push({ mesh, mat, baseZ, baseRot })
  }

  // 2. 36 Volumetric Radial Warp Speed-Lines (stretch dynamically with velocity)
  const lineCount = 36
  const lineSeeds: Array<{ x: number; y: number; baseZ: number; speed: number }> = []
  const linePositions = new Float32Array(lineCount * 6)
  for (let i = 0; i < lineCount; i++) {
    const a = (i / lineCount) * Math.PI * 2 + (i % 3) * 0.12
    const r = 3.2 + (i % 5) * 1.15
    lineSeeds.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      baseZ: Z_MIN + (i / lineCount) * Z_SPAN,
      speed: 0.9 + (i % 4) * 0.25
    })
  }
  const speedLineGeo = new THREE.BufferGeometry()
  const speedLineAttr = new THREE.BufferAttribute(linePositions, 3)
  speedLineGeo.setAttribute('position', speedLineAttr)
  const speedLineMat = new THREE.LineBasicMaterial({
    color: palette.primary,
    transparent: true,
    opacity: palette.isDark ? 0.45 : 0.55
  })
  const speedLines = new THREE.LineSegments(speedLineGeo, speedLineMat)
  tunnelGroup.add(speedLines)

  // 3. GPU-Wrapped Time-Streak Particles (1,600 desktop / 560 mobile)
  const starCount = isMobile ? 560 : 1600
  const starPos = new Float32Array(starCount * 3)
  const starSpeeds = new Float32Array(starCount)
  const starTemps = new Float32Array(starCount)

  for (let i = 0; i < starCount; i++) {
    const angle = Math.random() * Math.PI * 2
    const radius = 2.6 + Math.random() * 7.2
    starPos[i * 3] = Math.cos(angle) * radius
    starPos[i * 3 + 1] = Math.sin(angle) * radius
    starPos[i * 3 + 2] = Z_MIN + Math.random() * Z_SPAN
    starSpeeds[i] = 0.7 + Math.random() * 0.8
    starTemps[i] = Math.random()
  }

  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  starGeo.setAttribute('aSpeed', new THREE.BufferAttribute(starSpeeds, 1))
  starGeo.setAttribute('aTemp', new THREE.BufferAttribute(starTemps, 1))

  const starMat = new THREE.ShaderMaterial({
    vertexShader: streakVertexShader,
    fragmentShader: streakFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTravel: { value: 0 },
      uWarp: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5) },
      uIsDark: { value: palette.isDark ? 1 : 0 },
      uPrimaryColor: { value: new THREE.Color(palette.primary) },
      uSecondaryColor: { value: new THREE.Color(palette.isDark ? '#dce3f0' : '#1e293b') }
    }
  })

  const starfield = new THREE.Points(starGeo, starMat)
  tunnelGroup.add(starfield)

  let drift = 0
  let smoothVel = 0
  let currentIsDark = palette.isDark

  return {
    update({ elapsed, delta, pointerX, pointerY, isMobile: mobile }) {
      const dt = Math.max(delta, 0.016)
      drift += (props.isPlaying ? 2.4 : 0.75) * dt
      smoothVel += (props.velocity - smoothVel) * Math.min(1, dt * 10)

      const warpMag = Math.min(1.8, Math.abs(smoothVel))
      const travel = props.cameraZ * 15.0 + drift

      // 1:1 synchronized Z-travel on all 22 warp portals
      for (let i = 0; i < portals.length; i++) {
        const p = portals[i]
        const z = wrapZ(p.baseZ + travel)
        p.mesh.position.z = z
        p.mesh.rotation.z = p.baseRot + elapsed * 0.06 * (i % 2 === 0 ? 1 : -1) + props.cameraZ * 0.35
        const scale = 1 + warpMag * 0.05
        p.mesh.scale.set(scale, scale, 1)

        const fadeIn = Math.max(0, Math.min(1, (z - Z_MIN) / 18))
        const fadeOut = Math.max(0, Math.min(1, (Z_MAX - z) / 5.0))
        const baseOp = currentIsDark ? 0.38 : 0.48
        p.mat.opacity = fadeIn * fadeOut * (baseOp + warpMag * 0.25)
      }

      // Stretch 36 volumetric speed-lines dynamically with velocity
      const lineLen = 0.8 + warpMag * 2.4
      const arr = speedLineAttr.array as Float32Array
      for (let i = 0; i < lineCount; i++) {
        const s = lineSeeds[i]
        const headZ = wrapZ(s.baseZ + travel * s.speed)
        const tailZ = headZ - lineLen * (smoothVel >= -0.05 ? 1 : -1)
        arr[i * 6] = s.x
        arr[i * 6 + 1] = s.y
        arr[i * 6 + 2] = headZ
        arr[i * 6 + 3] = s.x
        arr[i * 6 + 4] = s.y
        arr[i * 6 + 5] = tailZ
      }
      speedLineAttr.needsUpdate = true
      speedLineMat.opacity = (currentIsDark ? 0.26 : 0.34) + warpMag * 0.32

      // Smooth pointer parallax + velocity FOV kick
      const targetCamX = pointerX * 0.55
      const targetCamY = pointerY * 0.32
      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 5.5)
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 5.5)
      camera.lookAt(0, 0, -28)

      const targetFov = 60 + Math.min(14, warpMag * 6.5)
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10)
        camera.updateProjectionMatrix()
      }

      starMat.uniforms.uTravel.value = travel
      starMat.uniforms.uWarp.value = warpMag
      starMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5)
      starfield.rotation.z = elapsed * 0.025 + props.cameraZ * 0.18
    },
    onThemeChange(nextPalette) {
      currentIsDark = nextPalette.isDark
      starMat.blending = nextPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
      starMat.needsUpdate = true
      starMat.uniforms.uIsDark.value = nextPalette.isDark ? 1 : 0
      starMat.uniforms.uPrimaryColor.value.set(nextPalette.primary)
      starMat.uniforms.uSecondaryColor.value.set(nextPalette.isDark ? '#dce3f0' : '#1e293b')

      speedLineMat.color.set(nextPalette.primary)
      portals.forEach((p, idx) => {
        p.mat.color.set(idx % 2 === 0 ? nextPalette.primary : nextPalette.line)
      })
    },
    dispose() {
      circleGeo.dispose()
      hexGeo.dispose()
      octGeo.dispose()
    }
  }
})
</script>

<template>
  <div ref="containerRef" aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden z-0">
    <canvas ref="canvasRef" class="w-full h-full block"></canvas>
    <div class="absolute inset-0 bg-gradient-to-b from-base-100 via-transparent to-base-100"></div>
    <div class="warp-tunnel-vignette absolute inset-0"></div>
  </div>
</template>

<style scoped>
.warp-tunnel-vignette {
  background: radial-gradient(
    ellipse 72% 58% at 50% 50%,
    color-mix(in srgb, var(--color-base-100) 42%, transparent) 0%,
    color-mix(in srgb, var(--color-base-100) 18%, transparent) 55%,
    transparent 100%
  );
}
</style>
