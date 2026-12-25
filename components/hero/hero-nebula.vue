<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'

const { tm, locale } = useI18n()
const sectionRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const isActive = useSectionActivity(sectionRef)

const hero = computed(() => tm('hero'))
const activeFormation = ref(0)

const formationsMeta = computed(() => [
  { id: 0, code: '01', label: locale.value === 'tr' ? 'VORTEX' : 'VORTEX' },
  { id: 1, code: '02', label: locale.value === 'tr' ? 'HELIX' : 'HELIX' },
  { id: 2, code: '03', label: locale.value === 'tr' ? 'HORIZON' : 'HORIZON' }
])

const roles = computed(() => {
  if (Array.isArray(hero.value?.title)) return hero.value.title
  return ['Software Engineer', 'Backend Engineer', 'Computer Engineer']
})

const currentRoleIndex = ref(0)
const currentChar = ref('')
const isDeleting = ref(false)
let typeTimeout: any = null

const typeEffect = () => {
  const currentWord = roles.value[currentRoleIndex.value] || 'Software Engineer'
  if (!isDeleting.value && currentChar.value.length < currentWord.length) {
    currentChar.value = currentWord.substring(0, currentChar.value.length + 1)
  } else if (isDeleting.value && currentChar.value.length > 0) {
    currentChar.value = currentWord.substring(0, currentChar.value.length - 1)
  } else {
    isDeleting.value = !isDeleting.value
    if (!isDeleting.value) {
      currentRoleIndex.value = (currentRoleIndex.value + 1) % roles.value.length
    }
  }
  const speed = isDeleting.value ? 36 : 80
  const delay = !isDeleting.value && currentChar.value.length === currentWord.length ? 2200 : speed
  typeTimeout = setTimeout(typeEffect, delay)
}

watch(isActive, active => {
  clearTimeout(typeTimeout)
  if (active) typeTimeout = setTimeout(typeEffect, 1600)
  else currentChar.value = roles.value[currentRoleIndex.value]
}, { immediate: true })

watch(locale, () => {
  clearTimeout(typeTimeout)
  currentRoleIndex.value = 0
  currentChar.value = ''
  isDeleting.value = false
  if (isActive.value) typeEffect()
  else currentChar.value = roles.value[0]
})

onBeforeUnmount(() => {
  if (typeTimeout) clearTimeout(typeTimeout)
})

const nebulaVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uPixelRatio;
  uniform float uIsDark;
  uniform vec3 uWeights;
  uniform vec3 uMouse3D;
  uniform vec2 uMouseVel;
  uniform float uHover;

  attribute vec3 aFormB;
  attribute vec3 aFormC;
  attribute vec4 aSeed; // x: sizeTier, y: phase, z: colorTemp, w: radialBias

  varying float vEnergy;
  varying float vTemp;
  varying float vAlpha;
  varying float vTier;

  // 3D Simplex Noise + True Finite-Difference Curl
  vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  vec3 snoiseVec3(vec3 x) {
    float s = snoise(x);
    float s1 = snoise(vec3(x.y - 19.1, x.z + 33.4, x.x + 47.2));
    float s2 = snoise(vec3(x.z + 74.2, x.x - 124.5, x.y + 99.4));
    return vec3(s, s1, s2);
  }

  vec3 curlNoise(vec3 p) {
    const float e = 0.14;
    vec3 dx = vec3(e, 0.0, 0.0);
    vec3 dy = vec3(0.0, e, 0.0);
    vec3 dz = vec3(0.0, 0.0, e);

    vec3 p_x0 = snoiseVec3(p - dx);
    vec3 p_x1 = snoiseVec3(p + dx);
    vec3 p_y0 = snoiseVec3(p - dy);
    vec3 p_y1 = snoiseVec3(p + dy);
    vec3 p_z0 = snoiseVec3(p - dz);
    vec3 p_z1 = snoiseVec3(p + dz);

    float x = p_y1.z - p_y0.z - p_z1.y + p_z0.y;
    float y = p_z1.x - p_z0.x - p_x1.z + p_x0.z;
    float z = p_x1.y - p_x0.y - p_y1.x + p_y0.x;
    return normalize(vec3(x, y, z) / (2.0 * e) + vec3(0.0001));
  }

  void main() {
    // 1. Blend smoothly between the 3 precomputed mathematical attractors
    vec3 basePos = position * uWeights.x + aFormB * uWeights.y + aFormC * uWeights.z;

    // 2. Organic divergence-free Curl-Noise filament flow
    float t = uTime * 0.11;
    vec3 curl = curlNoise(basePos * 0.38 + vec3(t, -t * 0.7, t * 0.5));
    float amp = mix(0.22, 0.62, aSeed.w) + uPulse * 0.35;
    vec3 pos = basePos + curl * amp;

    // Gentle orbital breathing
    float phase = aSeed.y * 6.2831;
    pos.y += sin(uTime * 0.65 + phase) * 0.09;

    // 3. Interactive Cursor Vortex & Fluid Wake Field
    vec3 diff = pos - uMouse3D;
    float dist = length(diff);
    float radius = 2.65;
    float influence = smoothstep(radius, 0.0, dist) * uHover;

    if (influence > 0.001) {
      vec3 swirlAxis = normalize(vec3(0.2, 0.35, 1.0));
      vec3 tangent = normalize(cross(swirlAxis, diff + vec3(0.0001)));
      vec3 radial = normalize(diff + vec3(0.0001));
      float velMag = clamp(length(uMouseVel) * 0.28, 0.0, 1.8);
      pos += tangent * influence * (0.68 + velMag * 0.55);
      pos += radial * influence * 0.32;
      pos += vec3(uMouseVel.x, uMouseVel.y, 0.0) * influence * 0.16;
    }

    // 4. Expanding Spherical Shockwave Ripple on Click / Morph
    if (uPulse > 0.001) {
      float rDist = length(basePos);
      float waveFront = (1.0 - uPulse) * 6.8;
      float ring = exp(-pow((rDist - waveFront) * 1.15, 2.0));
      pos += normalize(pos + vec3(0.0001)) * ring * uPulse * 0.85;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float camDist = max(1.2, -mvPos.z);

    // 5. Camera Depth-of-Field Bokeh & Multi-Scale Size Hierarchy
    float focalPlane = 7.4;
    float dof = clamp(abs(camDist - focalPlane) * 0.22, 0.0, 1.25);
    float baseSize = aSeed.x < 0.84 ? 1.55 : (aSeed.x < 0.965 ? 3.2 : 5.4);
    float themeSizeScale = uIsDark > 0.5 ? 1.0 : 1.08;
    float pointSize = (baseSize + dof * 2.2 + influence * 2.4 + uPulse * 1.2) * themeSizeScale * uPixelRatio * (11.5 / camDist);

    gl_PointSize = clamp(pointSize, 1.0, 34.0);
    gl_Position = projectionMatrix * mvPos;

    // 6. Energy & Alpha for Selective Bloom
    float curlEnergy = clamp(length(curl) * 0.55, 0.0, 1.0);
    vEnergy = clamp(curlEnergy * 0.55 + influence * 0.9 + uPulse * 0.55, 0.0, 1.6);
    vTemp = aSeed.z;
    vTier = aSeed.x;
    float darkAlpha = clamp((1.0 - dof * 0.42) * (0.38 + 0.55 * (1.0 - aSeed.w * 0.55) + influence * 0.45), 0.12, 1.0);
    float lightAlpha = clamp((1.0 - dof * 0.34) * (0.42 + 0.48 * (1.0 - aSeed.w * 0.45) + influence * 0.38), 0.20, 0.92);
    vAlpha = uIsDark > 0.5 ? darkAlpha : lightAlpha;
  }
`

const nebulaFragmentShader = /* glsl */ `
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uCoolColor;
  uniform vec3 uHotColor;
  uniform float uIsDark;

  varying float vEnergy;
  varying float vTemp;
  varying float vAlpha;
  varying float vTier;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    if (uIsDark > 0.5) {
      // Soft exponential core + airy radial halo
      float core = exp(-d * d * 26.0);
      float halo = pow(clamp(1.0 - d * 2.0, 0.0, 1.0), 2.1);
      float shape = core * 0.72 + halo * 0.42;

      // Theme-aware color ramp
      vec3 calm = mix(uCoolColor, uSecondaryColor, vTemp);
      vec3 energized = mix(uPrimaryColor, uHotColor, clamp(vEnergy - 0.45, 0.0, 1.0));
      vec3 col = mix(calm, energized, clamp(vEnergy * 0.8 + (vTier > 0.84 ? 0.35 : 0.0), 0.0, 1.0));

      // Hero stars & vortex ridges push above Bloom threshold (in dark mode)
      float bloomBoost = 1.0 + (vTier > 0.96 ? 1.15 : 0.0) + max(0.0, vEnergy - 0.35) * 0.95;
      float alpha = shape * vAlpha * 0.86;
      gl_FragColor = vec4(col * bloomBoost, alpha);
    } else {
      float lightCore = exp(-d * d * 18.0);
      float lightHalo = pow(clamp(1.0 - d * 2.0, 0.0, 1.0), 1.8);
      float lightShape = clamp(lightCore * 0.88 + lightHalo * 0.34, 0.0, 1.0);

      vec3 lightCalm = mix(uCoolColor, uSecondaryColor, vTemp);
      vec3 lightEnergized = mix(uPrimaryColor, uHotColor, clamp(vEnergy - 0.30, 0.0, 1.0));
      vec3 lightCol = mix(lightCalm, lightEnergized, clamp(vEnergy * 0.82 + (vTier > 0.80 ? 0.38 : 0.0), 0.0, 1.0));
      float alpha = clamp(lightShape * vAlpha * 0.78, 0.0, 0.84);
      gl_FragColor = vec4(lightCol, alpha);
    }
  }
`

const cinematicPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberration: { value: 0.0014 },
    uGrain: { value: 0.022 },
    uVignette: { value: 0.28 },
    uIsDark: { value: 1.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAberration;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uIsDark;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      vec2 offset = centered * dist * uAberration;

      float r = texture2D(tDiffuse, vUv + offset).r;
      vec4 base = texture2D(tDiffuse, vUv);
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, base.g, b);

      // Ultra-fine animated film grain
      float grain = (hash(vUv * vec2(1920.0, 1080.0) + fract(uTime * 17.3)) - 0.5) * uGrain;
      col += grain * (uIsDark > 0.5 ? 1.0 : 0.35);

      // Subtle edge vignette
      float vig = smoothstep(0.95, 0.25, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(max(col, 0.0), base.a);
    }
  `
}

function buildNebulaFormations(count: number) {
  const formA = new Float32Array(count * 3) // 01 VORTEX: Logarithmic Spiral + Core
  const formB = new Float32Array(count * 3) // 02 HELIX: Triple-Strand Quantum Helix
  const formC = new Float32Array(count * 3) // 03 HORIZON: Relativistic Accretion Disk + Polar Jets
  const seeds = new Float32Array(count * 4)

  const arms = 4
  for (let i = 0; i < count; i++) {
    const i3 = i * 3
    const i4 = i * 4
    const u = i / count

    const r1 = Math.random()
    const r2 = Math.random()
    const r3 = Math.random()
    seeds[i4] = Math.random() // sizeTier
    seeds[i4 + 1] = Math.random() // phase
    seeds[i4 + 2] = Math.random() // colorTemp
    seeds[i4 + 3] = Math.pow(r1, 0.65) // radialBias

    // --- Formation A: Neural Spiral Vortex ---
    if (i % 5 === 0) {
      // Dense luminous core sphere
      const phi = Math.acos(1 - 2 * r2)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      const cr = Math.pow(r1, 0.55) * 1.45
      formA[i3] = cr * Math.sin(phi) * Math.cos(theta)
      formA[i3 + 1] = cr * Math.cos(phi) * 0.78
      formA[i3 + 2] = cr * Math.sin(phi) * Math.sin(theta)
    } else {
      const arm = i % arms
      const radius = 0.6 + Math.pow(r1, 0.78) * 4.4
      const spin = radius * 1.35 + (arm / arms) * Math.PI * 2
      const spread = (r2 - 0.5) * (0.45 + radius * 0.14)
      const height = (r3 - 0.5) * (1.2 / (1.0 + radius * 0.45))
      formA[i3] = Math.cos(spin) * radius + spread
      formA[i3 + 1] = height + Math.sin(radius * 1.1) * 0.25
      formA[i3 + 2] = Math.sin(spin) * radius + spread
    }

    // --- Formation B: Triple-Strand Quantum Helix ---
    const strand = i % 3
    const t = (u - 0.5) * 8.2
    const helixAngle = t * 1.45 + (strand * Math.PI * 2) / 3
    const helixR = 1.65 + (r2 - 0.5) * 0.55
    const jitter = (r3 - 0.5) * 0.42
    formB[i3] = t * 0.88 + jitter
    formB[i3 + 1] = Math.sin(helixAngle) * helixR + (r1 - 0.5) * 0.35
    formB[i3 + 2] = Math.cos(helixAngle) * helixR + jitter

    // --- Formation C: Relativistic Event Horizon + Polar Jets ---
    if (i % 7 === 0) {
      // Polar energy jets
      const dir = i % 2 === 0 ? 1 : -1
      const jy = dir * (0.35 + Math.pow(r1, 1.1) * 3.4)
      const jr = 0.08 + Math.abs(jy) * 0.16 * r2
      const ja = r3 * Math.PI * 2
      formC[i3] = Math.cos(ja) * jr
      formC[i3 + 1] = jy
      formC[i3 + 2] = Math.sin(ja) * jr
    } else {
      // Accretion disk with inner photon ring
      const diskR = i % 9 === 0 ? 1.25 + (r1 - 0.5) * 0.2 : 1.3 + Math.pow(r1, 0.72) * 3.9
      const angle = r2 * Math.PI * 2 + diskR * 0.45
      const thickness = (r3 - 0.5) * (0.32 / (1.0 + diskR * 0.35))
      formC[i3] = Math.cos(angle) * diskR
      formC[i3 + 1] = thickness
      formC[i3 + 2] = Math.sin(angle) * diskR
    }
  }

  return { formA, formB, formC, seeds }
}

const targetWeights = [1, 0, 0]
const currentWeights = [1, 0, 0]

const selectFormation = (idx: number) => {
  const safe = ((idx % 3) + 3) % 3
  activeFormation.value = safe
  targetWeights[0] = safe === 0 ? 1 : 0
  targetWeights[1] = safe === 1 ? 1 : 0
  targetWeights[2] = safe === 2 ? 1 : 0
}

const { triggerPulse } = useThreeStage(sectionRef, canvasRef, async ({ THREE, scene, camera, renderer, palette, isMobile, width, height }) => {
  camera.position.set(0, 0.35, isMobile ? 9.2 : 7.4)
  camera.lookAt(0, 0, 0)

  const count = isMobile ? 12000 : 42000
  const { formA, formB, formC, seeds } = buildNebulaFormations(count)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(formA, 3))
  geo.setAttribute('aFormB', new THREE.BufferAttribute(formB, 3))
  geo.setAttribute('aFormC', new THREE.BufferAttribute(formC, 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))

  renderer.toneMappingExposure = palette.isDark ? 1.05 : 1.0

  const mat = new THREE.ShaderMaterial({
    vertexShader: nebulaVertexShader,
    fragmentShader: nebulaFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5) },
      uWeights: { value: new THREE.Vector3(1, 0, 0) },
      uMouse3D: { value: new THREE.Vector3(0, 0, 0) },
      uMouseVel: { value: new THREE.Vector2(0, 0) },
      uHover: { value: 0 },
      uPrimaryColor: { value: new THREE.Color(palette.primary) },
      uSecondaryColor: { value: new THREE.Color(palette.isDark ? '#697799' : '#475569') },
      uCoolColor: { value: new THREE.Color(palette.isDark ? '#dce3f0' : '#243044') },
      uHotColor: { value: new THREE.Color(palette.isDark ? '#f6ffe0' : '#65a30d') },
      uIsDark: { value: palette.isDark ? 1 : 0 }
    }
  })

  const nebula = new THREE.Points(geo, mat)
  nebula.rotation.x = 0.24
  scene.add(nebula)

  // Selective Bloom + Film Grain + Radial Chromatic Aberration (Desktop only for locked 60 FPS)
  let composer: any = null
  let bloomPass: any = null
  let cinematicPass: any = null
  let useComposer = !isMobile

  const initComposer = async () => {
    try {
      const [
        { EffectComposer },
        { RenderPass },
        { UnrealBloomPass },
        { ShaderPass },
        { OutputPass }
      ] = await Promise.all([
        import('three/examples/jsm/postprocessing/EffectComposer.js'),
        import('three/examples/jsm/postprocessing/RenderPass.js'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
        import('three/examples/jsm/postprocessing/ShaderPass.js'),
        import('three/examples/jsm/postprocessing/OutputPass.js')
      ])

      const rt = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
        samples: 0
      })
      composer = new EffectComposer(renderer, rt)
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      composer.setSize(width, height)

      const renderPass = new RenderPass(scene, camera)
      renderPass.clearAlpha = 0
      composer.addPass(renderPass)

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        palette.isDark ? 0.48 : 0.0,
        0.42,
        0.34
      )
      bloomPass.enabled = palette.isDark
      composer.addPass(bloomPass)

      cinematicPass = new ShaderPass(cinematicPostShader)
      cinematicPass.uniforms.uIsDark.value = palette.isDark ? 1.0 : 0.0
      composer.addPass(cinematicPass)

      composer.addPass(new OutputPass())
    } catch {
      composer = null
      useComposer = false
    }
  }

  if (useComposer) {
    await initComposer()
  }

  let hoverLerp = 0
  let currentIsDark = palette.isDark

  return {
    update({ elapsed, delta, pointerX, pointerY, pointerVelX, pointerVelY, hovered, pulse }) {
      const dt = Math.max(delta, 0.016)
      const wLerp = Math.min(1, dt * 3.4)
      currentWeights[0] += (targetWeights[0] - currentWeights[0]) * wLerp
      currentWeights[1] += (targetWeights[1] - currentWeights[1]) * wLerp
      currentWeights[2] += (targetWeights[2] - currentWeights[2]) * wLerp
      mat.uniforms.uWeights.value.set(currentWeights[0], currentWeights[1], currentWeights[2])

      hoverLerp += ((hovered ? 1 : 0) - hoverLerp) * Math.min(1, dt * 5.0)
      mat.uniforms.uHover.value = hoverLerp
      mat.uniforms.uTime.value = elapsed
      mat.uniforms.uPulse.value = pulse

      // Map NDC pointer into nebula local plane
      mat.uniforms.uMouse3D.value.set(pointerX * 4.2, pointerY * 2.6, 0.0)
      mat.uniforms.uMouseVel.value.set(pointerVelX, pointerVelY)

      nebula.rotation.y = elapsed * 0.055 + pointerX * 0.24
      nebula.rotation.x = 0.24 + Math.sin(elapsed * 0.18) * 0.05 - pointerY * 0.14

      if (cinematicPass) {
        cinematicPass.uniforms.uTime.value = elapsed
        cinematicPass.uniforms.uAberration.value = 0.0014 + pulse * 0.0032
      }
    },
    render() {
      if (useComposer && composer && currentIsDark) {
        composer.render()
      } else {
        renderer.render(scene, camera)
      }
    },
    onClick() {
      selectFormation(activeFormation.value + 1)
    },
    onResize(w, h, mobile) {
      camera.position.z = mobile ? 9.2 : 7.4
      mat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5)
      useComposer = !mobile && !!composer
      if (composer) {
        composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
        composer.setSize(w, h)
      }
      if (bloomPass) {
        bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)))
      }
    },
    onThemeChange(nextPalette) {
      currentIsDark = nextPalette.isDark
      renderer.toneMappingExposure = nextPalette.isDark ? 1.05 : 1.0
      mat.blending = nextPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending
      mat.needsUpdate = true
      mat.uniforms.uPrimaryColor.value.set(nextPalette.primary)
      mat.uniforms.uSecondaryColor.value.set(nextPalette.isDark ? '#697799' : '#475569')
      mat.uniforms.uCoolColor.value.set(nextPalette.isDark ? '#dce3f0' : '#243044')
      mat.uniforms.uHotColor.value.set(nextPalette.isDark ? '#f6ffe0' : '#65a30d')
      mat.uniforms.uIsDark.value = nextPalette.isDark ? 1 : 0

      if (bloomPass) {
        bloomPass.enabled = nextPalette.isDark
        bloomPass.strength = nextPalette.isDark ? 0.48 : 0.0
      }
      if (cinematicPass) {
        cinematicPass.uniforms.uIsDark.value = nextPalette.isDark ? 1.0 : 0.0
      }
    },
    dispose() {
      composer?.dispose?.()
      composer = null
      bloomPass = null
      cinematicPass = null
    }
  }
})

const onSelectFormation = (idx: number) => {
  selectFormation(idx)
  triggerPulse(1.15)
}
</script>

<template>
  <section
    ref="sectionRef"
    id="home"
    :class="{ 'motion-paused': !isActive }"
    class="relative min-h-screen pt-20 sm:pt-24 pb-5 sm:pb-7 px-4 sm:px-6 lg:px-12 flex flex-col justify-between overflow-x-clip cursor-crosshair"
  >
    <!-- 42,000 GPU Curl-Noise Particle Nebula Canvas -->
    <canvas
      ref="canvasRef"
      aria-hidden="true"
      class="hero-canvas-mask pointer-events-none absolute inset-0 w-full h-full z-0"
    ></canvas>

    <!-- Optical DoF Bokeh & Readability Scrim so Monumental Typography Stays Razor Crisp -->
    <div aria-hidden="true" class="hero-optical-blur pointer-events-none absolute inset-0 z-[1]"></div>
    <div aria-hidden="true" class="hero-readability-scrim pointer-events-none absolute inset-0 z-[1]"></div>

    <!-- Top Architectural HUD Strip (Coordinates · Status · 3D Formation Switcher) -->
    <div class="w-full max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 relative z-10 pt-2">
      <div class="hidden md:flex items-center gap-2 px-3 py-1 rounded-full glass-panel text-[11px] font-mono tracking-wider text-base-content/85">
        <span class="w-1.5 h-1.5 rounded-full bg-primary"></span>
        <span>ANKARA · 39.93° N 32.86° E</span>
      </div>

      <div class="glow-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-base-content/90 text-xs sm:text-sm font-mono shadow-sm mx-auto md:mx-0">
        <span class="flex h-2 w-2 relative">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
          <span class="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
        </span>
        <span class="font-medium tracking-wide">{{ $t('hero.badge') }}</span>
      </div>

      <!-- 3D Attractor Formation Switcher -->
      <div
        class="hidden sm:flex items-center gap-1 p-1 rounded-full glass-panel border border-base-content/10"
        role="group"
        aria-label="3D Formation Switcher"
      >
        <button
          v-for="item in formationsMeta"
          :key="item.id"
          type="button"
          @click="onSelectFormation(item.id)"
          class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-1"
          :class="
            activeFormation === item.id
              ? 'bg-primary text-primary-content shadow-xs'
              : 'text-base-content/80 hover:text-base-content hover:bg-base-content/8'
          "
        >
          <span class="opacity-70">{{ item.code }}</span>
          <span>{{ item.label }}</span>
        </button>
      </div>
    </div>

    <!-- Centered Monumental Editorial Poster -->
    <div class="w-full max-w-5xl mx-auto my-auto py-5 sm:py-8 relative z-10 flex flex-col items-center text-center space-y-4 sm:space-y-5">
      <div class="font-mono text-xs sm:text-sm uppercase tracking-[0.26em] text-base-content/90 font-semibold hero-text-crisp">
        {{ $t('hero.greeting') }}
      </div>

      <h1 class="text-4xl sm:text-6xl md:text-7xl lg:text-[5.75rem] font-heading font-black tracking-[-0.04em] text-base-content leading-[0.98] hero-text-crisp">
        M.Furkan Aymergen
      </h1>

      <!-- Dynamic Role Typewriter Line -->
      <p class="sr-only">{{ roles.join(', ') }}</p>
      <div aria-hidden="true" class="flex items-center justify-center min-h-[38px] text-lg sm:text-2xl md:text-[1.65rem] font-heading font-semibold text-base-content gap-1.5 flex-wrap hero-text-crisp">
        <span class="text-primary font-mono text-base sm:text-xl">&lt;</span>
        <span>{{ currentChar }}</span>
        <span class="animate-blink text-primary font-mono font-bold">|</span>
        <span class="text-primary font-mono text-base sm:text-xl">/&gt;</span>
      </div>

      <!-- Narrative -->
      <p class="text-base-content font-sans text-base sm:text-lg md:text-[1.15rem] font-normal sm:font-medium leading-relaxed max-w-xl hero-text-crisp">
        {{ hero.text }}
      </p>

      <!-- Centered Action Triggers -->
      <div class="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2">
        <ButtonGlass
          href="#projects"
          v-smooth-scroll
          :label="hero.button?.about || $t('hero.button.about')"
          class="font-heading font-semibold text-sm sm:text-base inline-flex items-center cursor-pointer"
        />

        <a
          :href="hero.button?.cv?.href || (locale === 'tr' ? '/mfa-cv.pdf' : '/mfa-cv-eng.pdf')"
          target="_blank"
          class="px-6 py-3.5 rounded-2xl glass-panel hover:bg-base-200/90 text-base-content font-heading font-semibold text-sm sm:text-base transition-all duration-300 shadow-sm hover:shadow-md flex items-center gap-2 hover:scale-105 hover:border-primary/30"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-base-content/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          <span>{{ hero.button?.cv?.title || $t('hero.button.cv.title') }}</span>
        </a>

        <CopyEmailButton class="px-4 py-3.5 hover:bg-base-200/90" />
      </div>
    </div>

    <!-- Bottom HUD: Stats Ribbon + Subtle Interaction Cue -->
    <div class="w-full space-y-2.5 relative z-10">
      <HeroStatsBar />
      <div class="text-center text-[11px] font-mono text-base-content/75 tracking-wider uppercase hero-text-crisp">
        {{ locale === 'tr' ? 'İmleci gezdir · Tıkla ve formu değiştir' : 'Swirl cursor · Click to morph attractor' }}
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero-canvas-mask {
  mask-image: linear-gradient(to bottom, #000 0%, #000 84%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 84%, transparent 100%);
}

.hero-optical-blur {
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  mask-image: radial-gradient(ellipse 52% 38% at 50% 45%, #000 0%, rgba(0, 0, 0, 0.85) 45%, transparent 82%);
  -webkit-mask-image: radial-gradient(ellipse 52% 38% at 50% 45%, #000 0%, rgba(0, 0, 0, 0.85) 45%, transparent 82%);
}

.hero-readability-scrim {
  background: radial-gradient(
    ellipse 56% 42% at 50% 45%,
    color-mix(in srgb, var(--color-base-100) 90%, transparent) 0%,
    color-mix(in srgb, var(--color-base-100) 74%, transparent) 44%,
    color-mix(in srgb, var(--color-base-100) 34%, transparent) 72%,
    transparent 100%
  );
}

@media (max-width: 639px) {
  .hero-optical-blur {
    mask-image: radial-gradient(ellipse 86% 46% at 50% 44%, #000 0%, rgba(0, 0, 0, 0.85) 45%, transparent 82%);
    -webkit-mask-image: radial-gradient(ellipse 86% 46% at 50% 44%, #000 0%, rgba(0, 0, 0, 0.85) 45%, transparent 82%);
  }

  .hero-readability-scrim {
    background: radial-gradient(
      ellipse 88% 48% at 50% 44%,
      color-mix(in srgb, var(--color-base-100) 90%, transparent) 0%,
      color-mix(in srgb, var(--color-base-100) 74%, transparent) 44%,
      color-mix(in srgb, var(--color-base-100) 34%, transparent) 72%,
      transparent 100%
    );
  }
}

.hero-text-crisp {
  text-shadow:
    0 2px 18px color-mix(in srgb, var(--color-base-100) 95%, transparent),
    0 1px 3px color-mix(in srgb, var(--color-base-100) 85%, transparent);
}
</style>
