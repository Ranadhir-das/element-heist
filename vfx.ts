// Next-Gen GPU-Accelerated Particle System + Shockwave Rings + Dynamic VFX PointLight + Popups
// Single-draw-call GLSL THREE.Points for 480 HDR burst particles & 520 ambient atmospheric motes!
import * as T from 'three'
import { city, room } from './world'

export type VfxKind =
  | 'eat'
  | 'scan'
  | 'seal'
  | 'solve'
  | 'hijack'
  | 'fine'
  | 'escape'
  | 'medkit'
  | 'unlock'
  | 'spark'
  | 'turbo'
  | 'dust'
  | 'flame'
  | 'bubble'
  | 'smoke'
  | 'solid'

export interface FloatPopup {
  id: number
  text: string
  tone: 'good' | 'warn' | 'bad' | 'info' | 'gold'
  createdAt: number
}

interface BurstParticle {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  grav: number
  drag: number
  swirl: number
  bounce: boolean
  age: number
  life: number
  s0: number
  s1: number
  r0: number
  g0: number
  b0: number
  r1: number
  g1: number
  b1: number
  hdrBoost: number
  spark: number
  inRoom: boolean
  active: boolean
}

interface RingWave {
  mesh: T.Mesh
  age: number
  life: number
  s0: number
  s1: number
  rise: number
  inRoom: boolean
  active: boolean
}

const MAX_BURST = 480
const MAX_RINGS = 16
const AMBIENT_CITY_COUNT = 380
const AMBIENT_VAULT_COUNT = 160

const burstPool: BurstParticle[] = []
const rings: RingWave[] = []
const ringGeo = new T.TorusGeometry(0.55, 0.019, 8, 40)

// GPU BufferAttributes for single-draw-call Burst Particle System
const bPos = new Float32Array(MAX_BURST * 3)
const bCol = new Float32Array(MAX_BURST * 3)
const bSize = new Float32Array(MAX_BURST)
const bAlpha = new Float32Array(MAX_BURST)
const bSpark = new Float32Array(MAX_BURST)

let burstPoints: T.Points | null = null
let burstGeo: T.BufferGeometry | null = null
let cityAmbient: T.Points | null = null
let vaultAmbient: T.Points | null = null
let rainLines: T.LineSegments | null = null
let vfxLight: T.PointLight | null = null
let lightEnergy = 0
let lightDecay = 3.5

let initialized = false
let cursorP = 0
let cursorR = 0

const tmpC = new T.Color()

const BURST_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aSpark;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSpark;
  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vSpark = aSpark;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.2, -mvPos.z);
    gl_PointSize = clamp(aSize * (340.0 / dist), 1.5, 96.0);
    gl_Position = projectionMatrix * mvPos;
  }
`

const BURST_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSpark;
  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(uv, uv);
    if (r2 > 1.0) discard;
    float core = exp(-r2 * 4.6);
    // Optional 4-point specular star cross for metallic sparks, magic & atomic energy
    float star = exp(-abs(uv.x) * 7.5) * exp(-abs(uv.y) * 1.9)
               + exp(-abs(uv.y) * 7.5) * exp(-abs(uv.x) * 1.9);
    float shape = mix(core, max(core, star * 0.72), vSpark);
    float alpha = clamp(shape * vAlpha, 0.0, 1.0);
    gl_FragColor = vec4(vColor * (0.75 + 0.65 * core), alpha);
  }
`

// GPU-Animated Ambient Atmospheric Particle Shader (Sunlit Kolkata dust motes / Night fireflies / Vault cryo-vapor!)
const AMBIENT_VERT = /* glsl */ `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform vec3 uOrigin;
  uniform vec3 uBox;
  uniform float uRise;
  uniform float uSize;
  varying float vFade;
  varying float vTwinkle;
  void main() {
    vec3 p = position;
    // Smooth GPU wind curl + gentle upward buoyancy wrapped cleanly around active player volume!
    p.x += sin(uTime * (0.35 + aSeed.x * 0.45) + aSeed.y * 12.0) * 1.4 + uTime * 0.32;
    p.z += cos(uTime * (0.3 + aSeed.z * 0.4) + aSeed.x * 11.0) * 1.4;
    p.y += uTime * uRise * (0.55 + aSeed.z * 0.85) + sin(uTime * 0.9 + aSeed.y * 9.0) * 0.25;

    // Seamless modulo wrap inside uBox centered on uOrigin (always surrounds player across entire city!)
    vec3 rel = mod(p - uOrigin + uBox * 0.5, uBox) - uBox * 0.5;
    vec3 worldP = uOrigin + rel;
    worldP.y = max(0.35, mod(p.y, uBox.y) + 0.35);

    vec4 mvPos = modelViewMatrix * vec4(worldP, 1.0);
    float dist = max(1.0, -mvPos.z);
    float edgeFade = 1.0 - smoothstep(uBox.x * 0.32, uBox.x * 0.5, length(rel.xz));
    float yFade = smoothstep(0.25, 1.2, worldP.y) * (1.0 - smoothstep(uBox.y * 0.78, uBox.y, worldP.y));
    vFade = edgeFade * yFade;
    vTwinkle = 0.55 + 0.45 * sin(uTime * (2.2 + aSeed.x * 3.0) + aSeed.y * 20.0);
    gl_PointSize = clamp(uSize * (0.6 + aSeed.z * 0.85) * (240.0 / dist), 1.5, 22.0);
    gl_Position = projectionMatrix * mvPos;
  }
`

const AMBIENT_FRAG = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying float vFade;
  varying float vTwinkle;
  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(uv, uv);
    if (r2 > 1.0) discard;
    float glow = exp(-r2 * 4.2);
    vec3 col = mix(uColorA, uColorB, vTwinkle);
    gl_FragColor = vec4(col, glow * vFade * vTwinkle * uOpacity);
  }
`

function buildAmbientPoints(
  count: number,
  boxSize: [number, number, number],
  rise: number,
  size: number,
  colorA: number,
  colorB: number,
  opacity: number,
) {
  const pos = new Float32Array(count * 3)
  const seed = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * boxSize[0]
    pos[i * 3 + 1] = Math.random() * boxSize[1]
    pos[i * 3 + 2] = (Math.random() - 0.5) * boxSize[2]
    seed[i * 3] = Math.random()
    seed[i * 3 + 1] = Math.random()
    seed[i * 3 + 2] = Math.random()
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('aSeed', new T.BufferAttribute(seed, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOrigin: { value: new T.Vector3() },
      uBox: { value: new T.Vector3(...boxSize) },
      uRise: { value: rise },
      uSize: { value: size },
      uColorA: { value: new T.Color(colorA) },
      uColorB: { value: new T.Color(colorB) },
      uOpacity: { value: opacity },
    },
    vertexShader: AMBIENT_VERT,
    fragmentShader: AMBIENT_FRAG,
  })
  const pts = new T.Points(geo, mat)
  pts.frustumCulled = false
  pts.renderOrder = 4
  return pts
}

function ensurePool() {
  if (initialized) return
  initialized = true

  for (let i = 0; i < MAX_BURST; i++) {
    burstPool.push({
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      grav: 0,
      drag: 0.96,
      swirl: 0,
      bounce: false,
      age: 0,
      life: 1,
      s0: 0.3,
      s1: 0.05,
      r0: 1,
      g0: 1,
      b0: 1,
      r1: 1,
      g1: 1,
      b1: 1,
      hdrBoost: 1.5,
      spark: 0,
      inRoom: false,
      active: false,
    })
  }

  burstGeo = new T.BufferGeometry()
  burstGeo.setAttribute('position', new T.BufferAttribute(bPos, 3))
  burstGeo.setAttribute('aColor', new T.BufferAttribute(bCol, 3))
  burstGeo.setAttribute('aSize', new T.BufferAttribute(bSize, 1))
  burstGeo.setAttribute('aAlpha', new T.BufferAttribute(bAlpha, 1))
  burstGeo.setAttribute('aSpark', new T.BufferAttribute(bSpark, 1))

  const burstMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: BURST_VERT,
    fragmentShader: BURST_FRAG,
  })
  burstPoints = new T.Points(burstGeo, burstMat)
  burstPoints.frustumCulled = false
  burstPoints.renderOrder = 6
  city.add(burstPoints)

  // Dynamic VFX PointLight (physically lights wet asphalt, agent & armored vault walls during VFX bursts!)
  vfxLight = new T.PointLight(0x58ffdc, 0, 14, 1.8)
  vfxLight.position.set(0, 1.5, 0)
  city.add(vfxLight)

  // GPU Ambient Atmospheric Particle Fields (outdoors & indoors!)
  cityAmbient = buildAmbientPoints(
    AMBIENT_CITY_COUNT,
    [48, 13, 48],
    0.16,
    0.18,
    0xffe6a8,
    0x88f4ff,
    0.42,
  )
  city.add(cityAmbient)

  vaultAmbient = buildAmbientPoints(
    AMBIENT_VAULT_COUNT,
    [12.4, 4.6, 12.4],
    0.34,
    0.16,
    0x4effdf,
    0xffd570,
    0.52,
  )
  room.add(vaultAmbient)

  // GPU-Animated Kolkata Monsoon Falling Rain Streaks (1300 streaks, 1 draw call, zero wrap stretching!)
  const RAIN_COUNT = 1300
  const rPos = new Float32Array(RAIN_COUNT * 6)
  const rOff = new Float32Array(RAIN_COUNT * 6)
  const rSeed = new Float32Array(RAIN_COUNT * 6)
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 44
    const ry = Math.random() * 24
    const rz = (Math.random() - 0.5) * 44
    const len = 0.65 + Math.random() * 0.45
    const s1 = Math.random(),
      s2 = Math.random(),
      s3 = Math.random()
    // Both endpoints share identical center so mod() wrapping NEVER stretches a streak across the sky!
    for (let k = 0; k < 2; k++) {
      rPos[i * 6 + k * 3 + 0] = rx
      rPos[i * 6 + k * 3 + 1] = ry
      rPos[i * 6 + k * 3 + 2] = rz
      rSeed[i * 6 + k * 3 + 0] = s1
      rSeed[i * 6 + k * 3 + 1] = s2
      rSeed[i * 6 + k * 3 + 2] = s3
    }
    rOff[i * 6 + 0] = 0
    rOff[i * 6 + 1] = 0
    rOff[i * 6 + 2] = 0
    rOff[i * 6 + 3] = -0.13
    rOff[i * 6 + 4] = -len
    rOff[i * 6 + 5] = -0.06
  }
  const rGeo = new T.BufferGeometry()
  rGeo.setAttribute('position', new T.BufferAttribute(rPos, 3))
  rGeo.setAttribute('aOffset', new T.BufferAttribute(rOff, 3))
  rGeo.setAttribute('aSeed', new T.BufferAttribute(rSeed, 3))
  const rMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOrigin: { value: new T.Vector3() },
      uIntensity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOffset;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform vec3 uOrigin;
      varying float vAlpha;
      void main() {
        vec3 box = vec3(44.0, 24.0, 44.0);
        vec3 p = position;
        p.y -= uTime * (19.0 + aSeed.x * 8.0);
        p.x -= uTime * 2.2;
        vec3 rel = mod(p - uOrigin + box * 0.5, box) - box * 0.5;
        vec3 wp = uOrigin + rel;
        wp.y = mod(p.y, box.y) + 0.6;
        wp += aOffset;
        float edge = 1.0 - smoothstep(14.0, 22.0, length(rel.xz));
        vAlpha = edge * smoothstep(0.1, 1.4, wp.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(0.8, 0.91, 1.0, vAlpha * uIntensity * 0.62);
      }
    `,
  })
  rainLines = new T.LineSegments(rGeo, rMat)
  rainLines.frustumCulled = false
  rainLines.visible = false
  rainLines.renderOrder = 7
  city.add(rainLines)

  for (let i = 0; i < MAX_RINGS; i++) {
    const mat = new T.MeshBasicMaterial({
      color: 0x58ffdc,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
    })
    const mesh = new T.Mesh(ringGeo, mat)
    mesh.rotation.x = Math.PI / 2
    mesh.visible = false
    city.add(mesh)
    rings.push({
      mesh,
      age: 0,
      life: 0.7,
      s0: 0.4,
      s1: 3.2,
      rise: 0.6,
      inRoom: false,
      active: false,
    })
  }
}

function attachParent(obj: T.Object3D, inRoom: boolean) {
  const target = inRoom ? room : city
  if (obj.parent !== target) target.add(obj)
}

function flashLight(
  pos: { x: number; y?: number; z: number },
  hex: number,
  intensity: number,
  inRoom: boolean,
  decay = 3.2,
) {
  ensurePool()
  if (!vfxLight) return
  attachParent(vfxLight, inRoom)
  vfxLight.position.set(pos.x, (pos.y || 0) + 1.3, pos.z)
  vfxLight.color.setHex(hex)
  lightEnergy = Math.max(lightEnergy, intensity)
  lightDecay = decay
  vfxLight.intensity = lightEnergy
}

function spawnParticle(
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  c0Hex: number,
  c1Hex: number,
  life: number,
  s0: number,
  s1: number,
  grav: number,
  swirl: number,
  inRoom: boolean,
  opts: { hdr?: number; spark?: number; bounce?: boolean; drag?: number } = {},
) {
  ensurePool()
  const p = burstPool[cursorP++ % MAX_BURST]
  tmpC.setHex(c0Hex)
  p.r0 = tmpC.r
  p.g0 = tmpC.g
  p.b0 = tmpC.b
  tmpC.setHex(c1Hex)
  p.r1 = tmpC.r
  p.g1 = tmpC.g
  p.b1 = tmpC.b
  p.x = x
  p.y = y
  p.z = z
  p.vx = vx
  p.vy = vy
  p.vz = vz
  p.grav = grav
  p.drag = opts.drag ?? 0.96
  p.swirl = swirl
  p.bounce = !!opts.bounce
  p.age = 0
  p.life = life
  p.s0 = s0
  p.s1 = s1
  p.hdrBoost = opts.hdr ?? 1.65
  p.spark = opts.spark ?? 0
  p.inRoom = inRoom
  p.active = true
}

export function emitRing(
  pos: { x: number; y?: number; z: number },
  color: number,
  maxScale = 3.2,
  life = 0.75,
  inRoom = false,
  yOffset = 0.25,
  rise = 0.55,
) {
  ensurePool()
  const r = rings[cursorR++ % MAX_RINGS]
  attachParent(r.mesh, inRoom)
  r.mesh.position.set(pos.x, (pos.y || 0) + yOffset, pos.z)
  ;(r.mesh.material as T.MeshBasicMaterial).color.setHex(color)
  ;(r.mesh.material as T.MeshBasicMaterial).opacity = 0.9
  r.mesh.scale.setScalar(0.35)
  r.mesh.visible = true
  r.age = 0
  r.life = life
  r.s0 = 0.35
  r.s1 = maxScale
  r.rise = rise
  r.inRoom = inRoom
  r.active = true
}

export function emitVfx(
  pos: { x: number; y?: number; z: number },
  kind: VfxKind,
  inRoom = false,
  countMult = 1,
) {
  ensurePool()
  const px = pos.x
  const py = (pos.y || 0) + 1.05
  const pz = pos.z
  const pick = (arr: number[]) => arr[(Math.random() * arr.length) | 0]

  if (kind === 'eat') {
    const cols = [0x63ffdf, 0xffd25a, 0x6bff8b, 0xfff0be]
    const n = Math.round(24 * countMult)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.22 + Math.random() * 0.48
      spawnParticle(
        px + Math.cos(a) * r,
        py - 0.1 + Math.random() * 0.55,
        pz + Math.sin(a) * r,
        Math.cos(a) * 0.5,
        1.15 + Math.random() * 1.2,
        Math.sin(a) * 0.5,
        pick(cols),
        0xfff6d4,
        0.8 + Math.random() * 0.45,
        0.3 + Math.random() * 0.18,
        0.04,
        -0.12,
        2.6,
        inRoom,
        { hdr: 1.85, spark: 0.65 },
      )
    }
    if (countMult >= 1) {
      emitRing(pos, 0x58ffdc, 2.7, 0.72, inRoom, 0.22, 1.3)
      flashLight(pos, 0x63ffdf, 4.2, inRoom, 3.0)
    }
  } else if (kind === 'scan') {
    const cols = [0x45fff0, 0x58c8ff, 0xa8fff6, 0xffd25a]
    const n = Math.round(28 * countMult)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.35 + Math.random() * 0.85
      spawnParticle(
        px + Math.cos(a) * r,
        py + (Math.random() - 0.35) * 0.75,
        pz + Math.sin(a) * r,
        -Math.cos(a) * 0.85,
        0.75 + Math.random() * 0.9,
        -Math.sin(a) * 0.85,
        pick(cols),
        0xffffff,
        0.7 + Math.random() * 0.4,
        0.28 + Math.random() * 0.16,
        0.04,
        0,
        4.6,
        inRoom,
        { hdr: 2.1, spark: 0.85 },
      )
    }
    if (countMult >= 1) {
      emitRing(pos, 0x45fff0, 2.9, 0.65, inRoom, 1.25, 0.4)
      flashLight(pos, 0x45fff0, 5.5, inRoom, 3.2)
    }
  } else if (kind === 'seal') {
    const cols = [0x58ffdc, 0xffd25a, 0x6bff9b, 0x35e6ff]
    const n = Math.round(34 * countMult)
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * Math.PI * 2
      const spd = 1.2 + Math.random() * 1.8
      spawnParticle(
        px,
        py + 0.15,
        pz,
        Math.cos(a) * spd,
        0.75 + Math.random() * 1.65,
        Math.sin(a) * spd,
        pick(cols),
        0xffe79b,
        0.78 + Math.random() * 0.45,
        0.34,
        0.04,
        -1.3,
        3.4,
        inRoom,
        { hdr: 2.1, spark: 0.9, bounce: true },
      )
    }
    if (countMult >= 1) {
      emitRing(pos, 0xffd25a, 2.5, 0.6, inRoom, 0.85, 0.45)
      emitRing(pos, 0x58ffdc, 3.2, 0.75, inRoom, 0.25, 0.85)
      flashLight(pos, 0xffd25a, 5.8, inRoom, 3.4)
    }
  } else if (
    kind === 'solve' ||
    kind === 'flame' ||
    kind === 'bubble' ||
    kind === 'smoke' ||
    kind === 'solid'
  ) {
    const palette =
      kind === 'flame'
        ? [0xff5522, 0xff9f2e, 0xffe066, 0xffffff]
        : kind === 'bubble'
          ? [0x45fff0, 0x72d6ff, 0xc4fbff, 0x58ffdc]
          : kind === 'smoke'
            ? [0xdbe8f2, 0x99b8cc, 0x70ffe6, 0xffffff]
            : [0x58ffdc, 0xffd25a, 0x6bff9b, 0x63b8ff]
    const n = Math.round(52 * countMult)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 1.5 + Math.random() * 3.2
      spawnParticle(
        px,
        py + 0.2,
        pz,
        Math.cos(a) * spd,
        1.6 + Math.random() * 2.9,
        Math.sin(a) * spd,
        pick(palette),
        palette[0],
        1.0 + Math.random() * 0.7,
        0.42 + Math.random() * 0.25,
        0.05,
        kind === 'bubble' ? 0.85 : -2.6,
        kind === 'bubble' ? 2.6 : 1.1,
        inRoom,
        { hdr: 2.2, spark: kind === 'smoke' ? 0.1 : 0.8, bounce: kind !== 'bubble' },
      )
    }
    if (countMult >= 1) {
      emitRing(pos, palette[0], 3.8, 0.84, inRoom, 0.35, 1.3)
      emitRing(pos, palette[1], 2.7, 0.65, inRoom, 1.05, 0.85)
      flashLight(pos, palette[0], 7.0, inRoom, 2.4)
    }
  } else if (kind === 'hijack') {
    const cols = [0xff5a2c, 0xffbe2e, 0xff2b3a, 0xffe79b]
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 1.8 + Math.random() * 3.2
      spawnParticle(
        px,
        py - 0.15,
        pz,
        Math.cos(a) * spd,
        1.1 + Math.random() * 2.1,
        Math.sin(a) * spd,
        pick(cols),
        0xff3b20,
        0.65 + Math.random() * 0.4,
        0.38,
        0.05,
        -4.2,
        0,
        inRoom,
        { hdr: 2.2, spark: 1.0, bounce: true },
      )
    }
    emitRing(pos, 0xff4832, 4.0, 0.72, inRoom, 0.22, 0.3)
    flashLight(pos, 0xff6229, 5.5, inRoom, 3.8)
  } else if (kind === 'fine') {
    const cols = [0xff2a38, 0x29a9ff, 0xff7043, 0xffffff]
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 1.9 + Math.random() * 3.3
      spawnParticle(
        px,
        py + 0.2,
        pz,
        Math.cos(a) * spd,
        1.3 + Math.random() * 2.2,
        Math.sin(a) * spd,
        pick(cols),
        0x29a9ff,
        0.78 + Math.random() * 0.45,
        0.4,
        0.04,
        -3.2,
        0,
        inRoom,
        { hdr: 2.2, spark: 0.9, bounce: true },
      )
    }
    emitRing(pos, 0xff2e3d, 4.4, 0.78, inRoom, 0.25, 0.45)
    emitRing(pos, 0x26b4ff, 3.2, 0.62, inRoom, 0.85, 0.55)
    flashLight(pos, 0xff2e3d, 6.2, inRoom, 3.2)
  } else if (kind === 'escape' || kind === 'unlock') {
    const cols = [0x58ffdc, 0xffd25a, 0x6bff8b, 0x8ef2ff]
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2
      const spd = 1.4 + Math.random() * 2.1
      spawnParticle(
        px,
        py,
        pz,
        Math.cos(a) * spd,
        1.5 + Math.random() * 2.1,
        Math.sin(a) * spd,
        pick(cols),
        0xffffff,
        0.85 + Math.random() * 0.42,
        0.34,
        0.04,
        -1.6,
        2.0,
        inRoom,
        { hdr: 2.1, spark: 0.9, bounce: true },
      )
    }
    emitRing(pos, 0xffd25a, 3.6, 0.78, inRoom, 0.3, 1.1)
    flashLight(pos, 0xffd25a, 5.2, inRoom, 3.0)
  } else if (kind === 'medkit') {
    const cols = [0x4effa6, 0xffffff, 0x58ffdc]
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2
      spawnParticle(
        px + Math.cos(a) * 0.55,
        py - 0.5 + (i % 6) * 0.18,
        pz + Math.sin(a) * 0.55,
        0,
        1.55 + Math.random() * 0.85,
        0,
        pick(cols),
        0xffffff,
        0.9,
        0.34,
        0.04,
        0,
        3.8,
        inRoom,
        { hdr: 1.9, spark: 0.8 },
      )
    }
    emitRing(pos, 0x4effa6, 3.0, 0.75, inRoom, 0.2, 1.45)
    flashLight(pos, 0x4effa6, 4.8, inRoom, 3.0)
  } else if (kind === 'spark') {
    const cols = [0xffd04a, 0xff7b29, 0xffffff]
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 2.4 + Math.random() * 3.8
      spawnParticle(
        px,
        py - 0.2,
        pz,
        Math.cos(a) * spd,
        1.2 + Math.random() * 2.2,
        Math.sin(a) * spd,
        pick(cols),
        0xff4818,
        0.42 + Math.random() * 0.25,
        0.28,
        0.03,
        -7.8,
        0,
        inRoom,
        { hdr: 2.5, spark: 1.0, bounce: true },
      )
    }
    flashLight(pos, 0xffaa33, 4.5, inRoom, 6.0)
  } else if (kind === 'turbo') {
    const cols = [0x3ef5ff, 0x58ffdc, 0xffaa33]
    for (let i = 0; i < 6; i++) {
      spawnParticle(
        px + (Math.random() - 0.5) * 0.42,
        (pos.y || 0) + 0.44 + Math.random() * 0.2,
        pz + (Math.random() - 0.5) * 0.42,
        (Math.random() - 0.5) * 0.9,
        0.35 + Math.random() * 0.45,
        (Math.random() - 0.5) * 0.9,
        pick(cols),
        0x1d88ff,
        0.34 + Math.random() * 0.16,
        0.46,
        0.08,
        0.25,
        0,
        inRoom,
        { hdr: 2.3, spark: 0.45 },
      )
    }
    flashLight(pos, 0x3ef5ff, 2.4, inRoom, 6.0)
  } else if (kind === 'dust') {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2
      spawnParticle(
        px + Math.cos(a) * 0.24,
        (pos.y || 0) + 0.16,
        pz + Math.sin(a) * 0.24,
        Math.cos(a) * 0.95,
        0.45 + Math.random() * 0.45,
        Math.sin(a) * 0.95,
        0xe8dec9,
        0x9da8b5,
        0.42,
        0.28,
        0.52,
        -0.4,
        0,
        inRoom,
        { hdr: 0.85, spark: 0, drag: 0.92 },
      )
    }
  }
}

export function updateAmbientParticles(
  time: number,
  playerPos: T.Vector3,
  phase: number,
  inRoom: boolean,
  vaultAccentHex = 0x45fff0,
) {
  ensurePool()
  if (cityAmbient) {
    cityAmbient.visible = !inRoom
    if (!inRoom) {
      const u = (cityAmbient.material as T.ShaderMaterial).uniforms
      u.uTime.value = time
      u.uOrigin.value.set(playerPos.x, 0, playerPos.z)
      const k = Math.max(0, Math.sin(phase * Math.PI * 2))
      // Sunlit golden dust motes by day -> luminous emerald-gold Kolkata fireflies & mist at night!
      u.uColorA.value.setHex(k < 0.25 ? 0x69ffe2 : 0xffe6a3)
      u.uColorB.value.setHex(k < 0.25 ? 0xffcb52 : 0xa8f2ff)
      u.uOpacity.value = 0.28 + (1 - k) * 0.34
    }
  }
  if (vaultAmbient) {
    vaultAmbient.visible = inRoom
    if (inRoom) {
      const u = (vaultAmbient.material as T.ShaderMaterial).uniforms
      u.uTime.value = time
      u.uOrigin.value.set(0, 0, 0)
      u.uColorA.value.setHex(vaultAccentHex || 0x4effdf)
      u.uColorB.value.setHex(0xffd570)
    }
  }
}

export function updateRain(
  time: number,
  playerPos: T.Vector3,
  rainIntensity: number,
  inRoom: boolean,
) {
  ensurePool()
  if (!rainLines) return
  rainLines.visible = !inRoom && rainIntensity > 0.03
  if (rainLines.visible) {
    const u = (rainLines.material as T.ShaderMaterial).uniforms
    u.uTime.value = time
    u.uOrigin.value.set(playerPos.x, 0, playerPos.z)
    u.uIntensity.value = rainIntensity
  }
}

export function stepVfx(dt: number, inRoom: boolean) {
  if (!initialized || !burstGeo || !burstPoints) return
  attachParent(burstPoints, inRoom)

  if (vfxLight && lightEnergy > 0) {
    lightEnergy = Math.max(0, lightEnergy - dt * lightDecay * lightEnergy - dt * 1.2)
    vfxLight.intensity = lightEnergy
    if (vfxLight.parent !== (inRoom ? room : city)) {
      attachParent(vfxLight, inRoom)
    }
  }

  let anyDirty = false
  for (let i = 0; i < MAX_BURST; i++) {
    const p = burstPool[i]
    if (!p.active) {
      if (bAlpha[i] !== 0) {
        bAlpha[i] = 0
        anyDirty = true
      }
      continue
    }
    anyDirty = true
    p.age += dt
    if (p.age >= p.life) {
      p.active = false
      bAlpha[i] = 0
      continue
    }
    const t = p.age / p.life
    const dStep = Math.pow(p.drag, dt * 60)
    p.vx *= dStep
    p.vz *= dStep
    p.vy += p.grav * dt
    if (p.swirl) {
      const ang = p.swirl * dt
      const cs = Math.cos(ang),
        sn = Math.sin(ang)
      const nvx = p.vx * cs - p.vz * sn
      const nvz = p.vx * sn + p.vz * cs
      p.vx = nvx
      p.vz = nvz
    }
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.z += p.vz * dt
    if (p.bounce && p.y < 0.08) {
      p.y = 0.08
      p.vy = Math.abs(p.vy) * 0.42
      p.vx *= 0.72
      p.vz *= 0.72
    }

    if (p.inRoom !== inRoom) {
      bAlpha[i] = 0
      continue
    }
    const i3 = i * 3
    bPos[i3] = p.x
    bPos[i3 + 1] = p.y
    bPos[i3 + 2] = p.z
    const boost = p.hdrBoost * (1 - t * 0.45)
    bCol[i3] = (p.r0 + (p.r1 - p.r0) * t) * boost
    bCol[i3 + 1] = (p.g0 + (p.g1 - p.g0) * t) * boost
    bCol[i3 + 2] = (p.b0 + (p.b1 - p.b0) * t) * boost
    bSize[i] = p.s0 + (p.s1 - p.s0) * t
    bAlpha[i] = (1 - t * t) * Math.min(1, t * 9)
    bSpark[i] = p.spark
  }

  if (anyDirty) {
    ;(burstGeo.attributes.position as T.BufferAttribute).needsUpdate = true
    ;(burstGeo.attributes.aColor as T.BufferAttribute).needsUpdate = true
    ;(burstGeo.attributes.aSize as T.BufferAttribute).needsUpdate = true
    ;(burstGeo.attributes.aAlpha as T.BufferAttribute).needsUpdate = true
    ;(burstGeo.attributes.aSpark as T.BufferAttribute).needsUpdate = true
  }

  for (let i = 0; i < rings.length; i++) {
    const r = rings[i]
    if (!r.active) continue
    r.age += dt
    if (r.age >= r.life) {
      r.active = false
      r.mesh.visible = false
      continue
    }
    if (r.inRoom !== inRoom) {
      r.mesh.visible = false
      continue
    }
    r.mesh.visible = true
    const t = r.age / r.life
    const ease = 1 - (1 - t) * (1 - t)
    r.mesh.scale.setScalar(r.s0 + (r.s1 - r.s0) * ease)
    r.mesh.position.y += r.rise * dt
    ;(r.mesh.material as T.MeshBasicMaterial).opacity = 0.88 * (1 - t)
  }
}

// Floating screen-space VFX badges (+35 ♥, -20 ◆ FINE, CO2 CAPTURED, etc.)
let popupSeq = 1
export const popups: FloatPopup[] = []

export function pushPopup(
  text: string,
  tone: FloatPopup['tone'] = 'info',
  nowSec: number,
) {
  popups.push({ id: popupSeq++, text, tone, createdAt: nowSec })
  while (popups.length > 5) popups.shift()
}

export function prunePopups(nowSec: number) {
  let changed = false
  while (popups.length && nowSec - popups[0].createdAt > 2.1) {
    popups.shift()
    changed = true
  }
  return changed
}
