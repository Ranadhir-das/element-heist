import { extra } from './exhibits'
import {
  road,
  roadBump,
  roadNormal,
  roadRoughness,
  paving,
  pavingBump,
  pavingNormal,
  pavingRoughness,
  grassTex,
  labFloor,
  labFloorNormal,
  labFloorRoughness,
  vaultWallTex,
  vaultWallBump,
  vaultWallNormal,
  vaultWallRoughness,
  vaultWallMetalness,
  hazardTex,
  telemetryTex,
  barkTex,
  barkBump,
  barkNormal,
  palmBarkTex,
  leafClusterTex,
  gulmoharClusterTex,
  palmFrondTex,
  fabricBump,
  soft,
  cloudTex,
  faceTexture,
  glow,
  shadow,
  facade,
  glowPhase,
} from './scenery'
import {
  initHDRI,
  initPlanarReflections,
  initPostPipeline,
  resizePostPipeline,
  getGraphicsQuality,
} from './graphics'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import db from 'periodic-table/data.json'
import { cases, shops } from './cases'
import R from '@dimforge/rapier3d-compat'

export const V = T.Vector3,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(59, 1, 0.22, 1200),
  renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })

renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  window.dispatchEvent(new Event('fieldcontextlost'))
})
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.12
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.body.prepend(renderer.domElement)

function resize() {
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2.0))
  renderer.setSize(innerWidth, innerHeight)
  resizePostPipeline(renderer)
}
onresize = resize
resize()

export const sun = new T.DirectionalLight(0xffe4c2, 2.65)
const rimLight = new T.DirectionalLight(0x6ecbff, 0.72),
  sky = new T.HemisphereLight(0xf2f8ff, 0x6c7c96, 1.38)
sun.position.set(-70, 95, 45)
sun.castShadow = true
// High-resolution 2048x2048 Soft PCF Shadows with tight texel-snapped frustum & smooth penumbra!
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.radius = 3.6
sun.shadow.camera.near = 10
sun.shadow.camera.far = 260
sun.shadow.camera.left = -36
sun.shadow.camera.right = 36
sun.shadow.camera.top = 36
sun.shadow.camera.bottom = -36
sun.shadow.bias = -0.00035
sun.shadow.normalBias = 0.035
rimLight.position.set(85, 45, -75)
scene.add(sun, sun.target, rimLight, sky)
scene.background = new T.Color(0x88c9eb)
scene.fog = new T.FogExp2(0xc4dff0, 0.0022)

// Dedicated Soft-Shadow SpotLight inside the Element Containment Vault!
const vaultSpot = new T.SpotLight(0xd8fbff, 34, 22, Math.PI / 2.7, 0.68, 1.35)
vaultSpot.position.set(0.4, 4.9, 1.8)
vaultSpot.target.position.set(0, 0.7, -2.0)
vaultSpot.castShadow = true
vaultSpot.shadow.mapSize.set(1024, 1024)
vaultSpot.shadow.radius = 4.0
vaultSpot.shadow.bias = -0.0004
vaultSpot.shadow.normalBias = 0.025
vaultSpot.visible = false
scene.add(vaultSpot, vaultSpot.target)

export const sunDirection = new T.Vector3(-0.6, 0.7, 0.4)
export let activeVaultAccent = 0x45fff0

// Dynamic sky dome + orbiting sun + drifting clouds
const skyCanvas = document.createElement('canvas')
skyCanvas.width = 4
skyCanvas.height = 128
const skyCtx = skyCanvas.getContext('2d')
const skyTex = new T.CanvasTexture(skyCanvas)
skyTex.colorSpace = T.SRGBColorSpace
const skyDome = new T.Mesh(
  new T.SphereGeometry(980, 24, 16),
  new T.MeshBasicMaterial({
    map: skyTex,
    side: T.BackSide,
    fog: false,
    depthWrite: false,
  }),
)
scene.add(skyDome)

const sunDisc = new T.Sprite(
  new T.SpriteMaterial({
    color: 0xfff0c8,
    map: soft,
    blending: T.AdditiveBlending,
    transparent: true,
    fog: false,
    depthWrite: false,
  }),
)
sunDisc.scale.setScalar(145)
scene.add(sunDisc)

const cloudGroup = new T.Group()
scene.add(cloudGroup)
const cloudSprites = []
for (let i = 0; i < 28; i++) {
  const sp = new T.Sprite(
    new T.SpriteMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.76,
      fog: true,
      depthWrite: false,
    }),
  )
  const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.25
  const rad = 115 + (i % 5) * 95
  const h = 132 + (i % 4) * 26
  sp.position.set(Math.cos(angle) * rad, h, Math.sin(angle) * rad)
  sp.scale.set(98 + (i % 4) * 34, 44 + (i % 3) * 14, 1)
  sp.userData = { angle, rad, speed: 0.006 + (i % 4) * 0.0025 }
  cloudGroup.add(sp)
  cloudSprites.push(sp)
}

let lastSkyBucket = -1
const zenithNight = new T.Color(0x061228),
  zenithDawn = new T.Color(0x375894),
  zenithDay = new T.Color(0x1f73c9),
  horizonNight = new T.Color(0x162a4d),
  horizonDawn = new T.Color(0xff9c63),
  horizonDay = new T.Color(0xbce6f9),
  tmpTop = new T.Color(),
  tmpMid = new T.Color(),
  tmpBot = new T.Color()

let sunDirX = -70,
  sunDirY = 95,
  sunDirZ = 45

export function light(time, high, inside, focusPos = null) {
  let k = Math.max(0, Math.sin(time * Math.PI * 2))
  let dusk = Math.sin(Math.min(1, k * 2.2) * Math.PI)
  let sunAngle = time * Math.PI * 2
  sunDirX = Math.cos(sunAngle) * -85
  sunDirY = Math.max(28, Math.sin(sunAngle) * 115)
  sunDirZ = 52
  const fx = focusPos && !inside ? Math.round(focusPos.x / 2) * 2 : 0
  const fz = focusPos && !inside ? Math.round(focusPos.z / 2) * 2 : 0
  sun.target.position.set(fx, 0, fz)
  sun.position.set(fx + sunDirX, sunDirY, fz + sunDirZ)
  sunDirection.set(sunDirX, sunDirY, sunDirZ).normalize()
  sun.castShadow = !inside && !high && renderer.shadowMap.enabled
  vaultSpot.visible = !!inside
  vaultSpot.castShadow = !!inside && renderer.shadowMap.enabled

  sunDisc.position.set(
    Math.cos(sunAngle) * -560,
    Math.sin(sunAngle) * 460 + 40,
    240,
  )
  sunDisc.visible = !inside && !high && Math.sin(sunAngle) > -0.12
  sunDisc.material.color.setHex(k < 0.35 ? 0xffb36c : 0xfff3cc)

  tmpTop
    .copy(zenithNight)
    .lerp(zenithDawn, Math.min(1, k * 2.5))
    .lerp(zenithDay, k)
  tmpBot
    .copy(horizonNight)
    .lerp(horizonDawn, Math.min(1, k * 3))
    .lerp(horizonDay, Math.max(0, k - 0.15) / 0.85)
  tmpMid.copy(tmpTop).lerp(tmpBot, 0.52)

  const bucket = Math.round(k * 60)
  if (bucket !== lastSkyBucket) {
    lastSkyBucket = bucket
    const g = skyCtx.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#' + tmpTop.getHexString())
    g.addColorStop(0.45, '#' + tmpMid.getHexString())
    g.addColorStop(0.68, '#' + tmpBot.getHexString())
    g.addColorStop(1, '#' + tmpBot.getHexString())
    skyCtx.fillStyle = g
    skyCtx.fillRect(0, 0, 4, 128)
    skyTex.needsUpdate = true
  }

  glowPhase(k)
  skyDome.visible = !inside
  cloudGroup.visible = !inside && !high
  for (let sp of cloudSprites) {
    sp.material.color.setRGB(
      0.28 + 0.72 * Math.min(1, k * 2.2),
      0.34 + 0.62 * k,
      0.48 + 0.48 * k,
    )
    sp.material.opacity = 0.22 + 0.54 * k
  }
  scene.background.copy(tmpBot)
  scene.fog.color.copy(tmpBot)
  // Keep subtle fallback FogExp2 when Fast mode skips depth volumetric fog; stay light when full volumetric fog is active!
  const fastMode = getGraphicsQuality() === 'fast'
  scene.fog.density = inside ? 0.0005 : high ? 0.00045 : fastMode ? 0.0042 : 0.0014
  sun.color.setHex(dusk > 0.45 ? 0xffbc82 : 0xfff3de)
  sun.intensity = inside ? 0.25 : 0.35 + k * 2.4
  rimLight.intensity = 0.35 + 0.45 * (1 - k)
  sky.intensity = inside ? 1.55 : 0.72 + k * 1.12
}

export const group = (p, x = 0, y = 0, z = 0) => {
  let g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}

export const city = group(scene),
  room = group(scene)

const cube = new T.BoxGeometry(),
  round = new T.SphereGeometry(0.5, 20, 14),
  cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16),
  taperCyl = new T.CylinderGeometry(0.32, 0.54, 1, 12),
  domeGeo = new T.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  capsuleGeo = new T.CapsuleGeometry(0.5, 1, 6, 12),
  tireGeo = new T.TorusGeometry(0.31, 0.115, 10, 22),
  mats = new Map()

// Anatomical sculpted Male coat/torso geometry (broad tailored shoulders -> tapered waist -> structured jacket hem)
const torsoGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.01, -0.34),
    new T.Vector2(0.245, -0.33),
    new T.Vector2(0.228, -0.14),
    new T.Vector2(0.196, -0.02),
    new T.Vector2(0.242, 0.14),
    new T.Vector2(0.265, 0.28),
    new T.Vector2(0.225, 0.34),
    new T.Vector2(0.105, 0.36),
    new T.Vector2(0.01, 0.36),
  ],
  18,
)

// Anatomical sculpted Female tailored silhouette (graceful shoulders -> sculpted bust -> cinched waist -> tailored hip flare)
const femaleTorsoGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.01, -0.34),
    new T.Vector2(0.242, -0.33),
    new T.Vector2(0.215, -0.18),
    new T.Vector2(0.158, -0.04),
    new T.Vector2(0.228, 0.14),
    new T.Vector2(0.218, 0.28),
    new T.Vector2(0.185, 0.34),
    new T.Vector2(0.095, 0.36),
    new T.Vector2(0.01, 0.36),
  ],
  18,
)

// Sculpted Female tailored flared trench-dress / blazer-skirt & flowing Kolkata Heritage saree/Anarkali drape
const femaleSkirtGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.275, -0.36),
    new T.Vector2(0.258, -0.18),
    new T.Vector2(0.236, -0.02),
    new T.Vector2(0.175, 0.10),
  ],
  18,
)
const sareeDrapeGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.295, -0.62),
    new T.Vector2(0.272, -0.36),
    new T.Vector2(0.245, -0.12),
    new T.Vector2(0.182, 0.08),
  ],
  20,
)
// Male long coat skirt / heritage kurta lower hem
const coatHemGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.268, -0.26),
    new T.Vector2(0.254, -0.12),
    new T.Vector2(0.238, 0.02),
  ],
  18,
)

export type AgentGender = 'male' | 'female'
export type AgentOutfit = 'trench' | 'blazer' | 'heritage' | 'street'
export type AgentGlasses = 'aviator' | 'wayfarer' | 'visor' | 'none'

export interface AgentAppearance {
  gender: AgentGender
  outfit: AgentOutfit
  glasses: AgentGlasses
  palette: number
}

export const DEFAULT_APPEARANCE: AgentAppearance = {
  gender: 'male',
  outfit: 'trench',
  glasses: 'aviator',
  palette: 0,
}

export const AGENT_PALETTES = [
  {
    id: 0,
    name: 'Midnight Navy',
    swatch: '#1c3754',
    coat: 0x152538,
    trim: 0x26415e,
    shirt: 0xf0f4f8,
    accent: 0x3ee5c5,
    bottom: 0x0e1824,
  },
  {
    id: 1,
    name: 'Obsidian',
    swatch: '#272d36',
    coat: 0x1d222a,
    trim: 0x343d4b,
    shirt: 0xeef1f5,
    accent: 0xe6b85c,
    bottom: 0x12151b,
  },
  {
    id: 2,
    name: 'Burgundy',
    swatch: '#752536',
    coat: 0x5c1d2b,
    trim: 0x852d41,
    shirt: 0xf7eee6,
    accent: 0xf0c975,
    bottom: 0x221218,
  },
  {
    id: 3,
    name: 'Emerald Silk',
    swatch: '#185c4f',
    coat: 0x12473d,
    trim: 0x1f685a,
    shirt: 0xf4f0e4,
    accent: 0xedc872,
    bottom: 0x0d211e,
  },
  {
    id: 4,
    name: 'Ivory Sand',
    swatch: '#cfc1aa',
    coat: 0xd2c5af,
    trim: 0xb19f82,
    shirt: 0x182a3a,
    accent: 0xc9963e,
    bottom: 0x1e2833,
  },
  {
    id: 5,
    name: 'Cobalt Slate',
    swatch: '#265184',
    coat: 0x1c3d66,
    trim: 0x305d94,
    shirt: 0xf2f6fa,
    accent: 0x5cd6ff,
    bottom: 0x122236,
  },
] as const

export const AGENT_OUTFITS: { id: AgentOutfit; name: string; desc: string }[] = [
  { id: 'trench', name: 'Tactical Trench', desc: 'Belted field trench coat with structured lapels' },
  { id: 'blazer', name: 'Executive Suit', desc: 'Tailored formal blazer and crisp attire' },
  { id: 'heritage', name: 'Kolkata Heritage', desc: 'Bandhgala kurta or gold-bordered silk saree' },
  { id: 'street', name: 'Stealth Moto', desc: 'Fitted street jacket with contrast piping' },
]

export const AGENT_GLASSES: { id: AgentGlasses; name: string; desc: string }[] = [
  { id: 'aviator', name: 'Classic Aviators', desc: 'Gold-rimmed teardrop polarized lenses' },
  { id: 'wayfarer', name: 'Executive Wayfarers', desc: 'Matte obsidian frames with smoked lenses' },
  { id: 'visor', name: 'Tactical Shield', desc: 'Wrap-around titanium polarized visor' },
  { id: 'none', name: 'No Eyewear', desc: 'Clear unobstructed face' },
]

export function normalizeAppearance(raw?: Partial<AgentAppearance> | null): AgentAppearance {
  const g: AgentGender = raw?.gender === 'female' ? 'female' : 'male'
  const o: AgentOutfit =
    raw?.outfit && ['trench', 'blazer', 'heritage', 'street'].includes(raw.outfit)
      ? raw.outfit
      : 'trench'
  const gl: AgentGlasses =
    raw?.glasses && ['aviator', 'wayfarer', 'visor', 'none'].includes(raw.glasses)
      ? raw.glasses
      : 'aviator'
  const pal =
    typeof raw?.palette === 'number' && Number.isInteger(raw.palette) && raw.palette >= 0 && raw.palette < AGENT_PALETTES.length
      ? raw.palette
      : 0
  return { gender: g, outfit: o, glasses: gl, palette: pal }
}

// Sculpted motorcycle teardrop fuel tank
const tankGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.01, -0.34),
    new T.Vector2(0.14, -0.31),
    new T.Vector2(0.22, -0.14),
    new T.Vector2(0.25, 0.08),
    new T.Vector2(0.21, 0.25),
    new T.Vector2(0.11, 0.33),
    new T.Vector2(0.01, 0.35),
  ],
  14,
)
tankGeo.rotateX(Math.PI / 2)

// Helper to merge multiple BufferGeometries without extra dependencies
function mergeSimpleGeos(geos) {
  let totalPos = 0,
    totalIdx = 0
  for (const g of geos) {
    totalPos += g.attributes.position.count
    totalIdx += g.index ? g.index.count : g.attributes.position.count
  }
  const pos = new Float32Array(totalPos * 3)
  const norm = new Float32Array(totalPos * 3)
  const uv = new Float32Array(totalPos * 2)
  const idx = new Uint32Array(totalIdx)
  let pOff = 0,
    iOff = 0
  for (const g of geos) {
    const p = g.attributes.position
    const n = g.attributes.normal
    const u = g.attributes.uv
    pos.set(p.array, pOff * 3)
    norm.set(n.array, pOff * 3)
    uv.set(u.array, pOff * 2)
    if (g.index) {
      for (let k = 0; k < g.index.count; k++) idx[iOff + k] = g.index.getX(k) + pOff
      iOff += g.index.count
    } else {
      for (let k = 0; k < p.count; k++) idx[iOff + k] = pOff + k
      iOff += p.count
    }
    pOff += p.count
    g.dispose()
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(pos, 3))
  out.setAttribute('normal', new T.BufferAttribute(norm, 3))
  out.setAttribute('uv', new T.BufferAttribute(uv, 2))
  out.setIndex(new T.BufferAttribute(idx, 1))
  return out
}

// Smooth Rounded-Corner Kolkata Sidewalk Slab (r = 3.2m circular corner fillets + soft top bevel!)
const roundedSlabGeo = (() => {
  const half = 12.48
  const r = 3.2
  const s = new T.Shape()
  s.moveTo(-half + r, -half)
  s.lineTo(half - r, -half)
  s.absarc(half - r, -half + r, r, -Math.PI / 2, 0, false)
  s.lineTo(half, half - r)
  s.absarc(half - r, half - r, r, 0, Math.PI / 2, false)
  s.lineTo(-half + r, half)
  s.absarc(-half + r, half - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-half, -half + r)
  s.absarc(-half + r, -half + r, r, Math.PI, Math.PI * 1.5, false)
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 10,
  })
  g.rotateX(Math.PI / 2)
  g.translate(0, 0.18, 0)
  // Normalize UVs to world-tile 0..1 across 25m slab so sandstone flagstones stay crisp & proportional!
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + half) / 25, (pos.getZ(i) + half) / 25)
  }
  g.computeVertexNormals()
  return g
})()

// Tapered organic tubular geometry helper along a 3D CatmullRomCurve3 (for real curving tree trunks, limbs & palms!)
function taperedTube(
  pts: T.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegs = 12,
  radialSegs = 8,
) {
  const curve = new T.CatmullRomCurve3(pts)
  const geo = new T.TubeGeometry(curve, tubularSegs, 1, radialSegs, false)
  const pos = geo.attributes.position
  const v = new T.Vector3()
  const c = new T.Vector3()
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs
    curve.getPointAt(t, c)
    // Natural organic root flare at base + smooth taper toward crown
    const flare = t < 0.18 ? 1 + (0.18 - t) * 1.9 : 1
    const rad = (rStart + (rEnd - rStart) * t) * flare
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j
      v.fromBufferAttribute(pos, idx)
      v.sub(c).multiplyScalar(rad).add(c)
      pos.setXYZ(idx, v.x, v.y, v.z)
    }
  }
  geo.computeVertexNormals()
  return geo
}

// Sculpted flowing Female hair ponytail / back cascade (sleek clasp -> lush mid-wave -> tapered tip)
const femaleHairTailGeo = (() => {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.04, -0.155),
    new T.Vector3(0, -0.05, -0.235),
    new T.Vector3(0, -0.20, -0.225),
    new T.Vector3(0, -0.35, -0.195),
  ])
  const tubularSegs = 12,
    radialSegs = 10
  const geo = new T.TubeGeometry(curve, tubularSegs, 1, radialSegs, false)
  const pos = geo.attributes.position
  const v = new T.Vector3()
  const c = new T.Vector3()
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs
    curve.getPointAt(t, c)
    const rad = t < 0.25 ? 0.052 + t * 0.22 : Math.max(0.022, 0.108 * (1 - (t - 0.25) * 0.85))
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j
      v.fromBufferAttribute(pos, idx)
      v.sub(c)
      v.x *= rad * 1.18
      v.y *= rad
      v.z *= rad * 0.86
      v.add(c)
      pos.setXYZ(idx, v.x, v.y, v.z)
    }
  }
  geo.computeVertexNormals()
  return geo
})()

const aviatorRimGeo = new T.TorusGeometry(0.058, 0.0065, 8, 22)

const curvedTrunkGeo = taperedTube(
  [
    new T.Vector3(0, 0.2, 0),
    new T.Vector3(0.08, 1.3, -0.05),
    new T.Vector3(-0.06, 2.4, 0.08),
    new T.Vector3(0.04, 3.45, 0.02),
  ],
  0.34,
  0.19,
  12,
  9,
)

const curvedLimbGeo = taperedTube(
  [
    new T.Vector3(0, 0, 0),
    new T.Vector3(0.45, 0.55, 0.08),
    new T.Vector3(1.05, 1.15, -0.06),
    new T.Vector3(1.65, 1.55, 0.04),
  ],
  0.145,
  0.045,
  10,
  7,
)

const curvedPalmGeo = taperedTube(
  [
    new T.Vector3(0, 0.25, 0),
    new T.Vector3(0.18, 2.1, 0.05),
    new T.Vector3(0.46, 4.3, -0.04),
    new T.Vector3(0.32, 6.65, 0.04),
  ],
  0.26,
  0.14,
  14,
  9,
)

// Organic bumpy volumetric canopy core (gives every tree realistic 3D mass & deep inner foliage shadow!)
const canopyCoreGeo = (() => {
  const g = new T.IcosahedronGeometry(1.0, 2)
  const p = g.attributes.position
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n =
      1 +
      0.16 * Math.sin(v.x * 4.3 + v.z * 3.1) +
      0.11 * Math.cos(v.y * 5.2 - v.x * 2.8)
    v.multiplyScalar(n)
    v.y *= 0.72
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
})()

// Smooth molded LatheGeometry stone planter ring around street trees
const planterCurbGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.84, 0.0),
    new T.Vector2(1.06, 0.0),
    new T.Vector2(1.08, 0.26),
    new T.Vector2(1.02, 0.42),
    new T.Vector2(1.05, 0.48),
    new T.Vector2(0.95, 0.52),
    new T.Vector2(0.82, 0.48),
    new T.Vector2(0.82, 0.36),
  ],
  20,
)

// Classic Heritage Kolkata Fluted Cast-Iron Streetlamp Base & Gooseneck Swan-Arm
const lampBaseGeo = new T.LatheGeometry(
  [
    new T.Vector2(0.24, 0.0),
    new T.Vector2(0.22, 0.14),
    new T.Vector2(0.17, 0.36),
    new T.Vector2(0.19, 0.46),
    new T.Vector2(0.13, 0.82),
    new T.Vector2(0.15, 0.94),
    new T.Vector2(0.085, 1.15),
    new T.Vector2(0.068, 4.95),
    new T.Vector2(0.11, 5.05),
    new T.Vector2(0.06, 5.25),
  ],
  14,
)

const lampArmGeo = taperedTube(
  [
    new T.Vector3(0, 4.78, 0),
    new T.Vector3(0.26, 5.18, 0),
    new T.Vector3(0.68, 5.38, 0),
    new T.Vector3(0.92, 5.16, 0),
  ],
  0.042,
  0.028,
  12,
  7,
)

// Sculpted Curved Cantilever Traffic Signal Mast Arm + Hooded Anti-Glare Visor
const signalArmGeo = taperedTube(
  [
    new T.Vector3(0, 4.45, 0),
    new T.Vector3(0.0, 5.05, 0.48),
    new T.Vector3(0.0, 5.28, 1.45),
    new T.Vector3(0.0, 5.24, 2.55),
  ],
  0.095,
  0.068,
  12,
  8,
)

const visorGeo = new T.CylinderGeometry(0.128, 0.116, 0.25, 12, 1, true, Math.PI * 0.45, Math.PI * 1.1)
visorGeo.rotateX(Math.PI / 2)
const visorMat = new T.MeshStandardMaterial({
  color: 0x121920,
  roughness: 0.48,
  metalness: 0.25,
  side: T.DoubleSide,
})

// Realistic 4-plane crossed domed botanical leaf bouquet (looks lush from 360° & overhead!)
const bouquetGeo = (() => {
  const parts = []
  const configs = [
    [0, 0.24, 0],
    [Math.PI / 3, -0.22, 0.08],
    [(2 * Math.PI) / 3, 0.2, -0.06],
    [0.4, -Math.PI / 2 + 0.16, 0.24],
  ]
  for (const [ry, rx, yOff] of configs) {
    const g = new T.PlaneGeometry(1.75, 1.75, 2, 2)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i),
        py = p.getY(i)
      p.setZ(i, -(px * px + py * py) * 0.16)
    }
    g.rotateX(rx)
    g.rotateY(ry)
    g.translate(0, yOff, 0)
    g.computeVertexNormals()
    parts.push(g)
  }
  return mergeSimpleGeos(parts)
})()

// Gracefully arched pinnate Royal Palm frond plane (mapped to alpha-cutout palmFrondTex!)
const palmLeafGeo = (() => {
  const g = new T.PlaneGeometry(1.55, 3.15, 2, 7)
  g.rotateX(-Math.PI / 2)
  g.translate(0, 0, 1.575)
  const p = g.attributes.position
  const u = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i),
      pz = p.getZ(i)
    const t = pz / 3.15
    const arch = Math.sin(t * 2.15) * 0.62 - t * t * 0.96
    const vFold = -Math.abs(px) * 0.18
    p.setY(i, arch + vFold)
    u.setY(i, t)
  }
  g.computeVertexNormals()
  return g
})()

// True sculpted Kolkata Hindustan Ambassador Taxi body silhouette (ExtrudeGeometry + smooth bevels!)
const taxiBodyGeo = (() => {
  const s = new T.Shape()
  s.moveTo(-1.98, 0.42)
  s.lineTo(-2.02, 0.78)
  s.quadraticCurveTo(-1.95, 1.0, -1.52, 1.02)
  s.lineTo(-1.2, 1.04)
  s.lineTo(-0.88, 1.56)
  s.quadraticCurveTo(-0.1, 1.72, 0.64, 1.56)
  s.lineTo(0.98, 1.06)
  s.quadraticCurveTo(1.58, 1.08, 1.98, 0.89)
  s.quadraticCurveTo(2.08, 0.76, 2.02, 0.44)
  s.lineTo(1.88, 0.36)
  s.lineTo(-1.86, 0.36)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 3,
    curveSegments: 10,
  })
  g.translate(0, 0, -0.78)
  g.rotateY(-Math.PI / 2)
  g.computeVertexNormals()
  return g
})()

// Sleek modern fastback sedan body silhouette (ExtrudeGeometry + smooth bevels!)
const sedanBodyGeo = (() => {
  const s = new T.Shape()
  s.moveTo(-1.98, 0.38)
  s.lineTo(-2.02, 0.86)
  s.lineTo(-1.66, 1.01)
  s.lineTo(-1.12, 1.05)
  s.lineTo(-0.62, 1.48)
  s.quadraticCurveTo(0.05, 1.54, 0.56, 1.46)
  s.lineTo(1.06, 1.0)
  s.quadraticCurveTo(1.66, 0.96, 2.03, 0.76)
  s.lineTo(2.02, 0.42)
  s.lineTo(1.86, 0.34)
  s.lineTo(-1.86, 0.34)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, {
    depth: 1.58,
    bevelEnabled: true,
    bevelThickness: 0.13,
    bevelSize: 0.09,
    bevelSegments: 3,
    curveSegments: 10,
  })
  g.translate(0, 0, -0.79)
  g.rotateY(-Math.PI / 2)
  g.computeVertexNormals()
  return g
})()

// Shared GPU-animated wind uniform for zero-overhead breeze sway across all Kolkata trees & Royal Palms!
const windUniform = { value: 0 }
function applyWindSway(mat: T.MeshStandardMaterial, amp = 0.12) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform
    shader.vertexShader =
      'uniform float uWindTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wpWind = modelMatrix * vec4(transformed, 1.0);
        float sway = sin(uWindTime * 1.85 + wpWind.x * 0.22 + wpWind.z * 0.18) * ${amp.toFixed(3)};
        transformed.x += sway * clamp((position.y + 0.8) * 0.55, 0.0, 1.4);
        transformed.z += sway * 0.65 * clamp((position.y + 0.8) * 0.55, 0.0, 1.4);`,
      )
  }
}

// Shared textured natural PBR materials for realistic trees
const barkMat = new T.MeshStandardMaterial({
  map: barkTex,
  normalMap: barkNormal,
  normalScale: new T.Vector2(1.15, 1.15),
  roughness: 0.92,
  metalness: 0.02,
})
const palmBarkMat = new T.MeshStandardMaterial({
  map: palmBarkTex,
  roughness: 0.9,
  metalness: 0.02,
})
const canopyCoreGreenMat = new T.MeshStandardMaterial({
  color: 0x224c27,
  roughness: 0.88,
  metalness: 0.02,
})
const canopyCoreGulmoharMat = new T.MeshStandardMaterial({
  color: 0x3b4d26,
  roughness: 0.86,
  metalness: 0.02,
})
applyWindSway(canopyCoreGreenMat, 0.06)
applyWindSway(canopyCoreGulmoharMat, 0.06)
const leafCardMat = new T.MeshStandardMaterial({
  map: leafClusterTex,
  alphaTest: 0.38,
  side: T.DoubleSide,
  roughness: 0.78,
  metalness: 0.02,
})
applyWindSway(leafCardMat, 0.08)
const gulmoharCardMat = new T.MeshStandardMaterial({
  map: gulmoharClusterTex,
  alphaTest: 0.38,
  side: T.DoubleSide,
  roughness: 0.76,
  metalness: 0.02,
})
applyWindSway(gulmoharCardMat, 0.09)
const palmFrondMat = new T.MeshStandardMaterial({
  map: palmFrondTex,
  alphaTest: 0.38,
  side: T.DoubleSide,
  roughness: 0.72,
  metalness: 0.02,
})
applyWindSway(palmFrondMat, 0.14)

const carClearcoatMats = new Map()
function carPaintMat(hex) {
  if (!carClearcoatMats.has(hex)) {
    carClearcoatMats.set(
      hex,
      new T.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.19,
        metalness: 0.42,
        clearcoat: 1.0,
        clearcoatRoughness: 0.07,
        envMapIntensity: 1.45,
      }),
    )
  }
  return carClearcoatMats.get(hex)
}

function mesh(p, geo, c, x, y, z, w, h, d) {
  if (!mats.has(c))
    mats.set(
      c,
      new T.MeshStandardMaterial({ color: c, roughness: 0.56, metalness: 0.12 }),
    )
  let m = new T.Mesh(geo, mats.get(c))
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  p.add(m)
  return m
}

export const box = (p, c, ...a) => mesh(p, cube, c, ...a),
  ball = (p, c, ...a) => mesh(p, round, c, ...a),
  cyl = (p, c, ...a) => mesh(p, cylinder, c, ...a)

export function sign(
  p,
  s,
  x,
  y,
  z,
  w,
  h,
  bg = '#092036',
  ink = '#68ffe1',
  res = 256,
) {
  let a = document.createElement('canvas')
  a.width = res
  a.height = Math.min(res, Math.ceil((res * h) / w))
  let ctx = a.getContext('2d')
  let tex = new T.CanvasTexture(a)
  tex.colorSpace = T.SRGBColorSpace
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  )
  m.position.set(x, y, z)
  p.add(m)
  m.userData.write = (s) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, res, a.height)
    ctx.strokeStyle = ink
    ctx.globalAlpha = 0.34
    ctx.lineWidth = Math.max(2, res / 80)
    ctx.strokeRect(3, 3, res - 6, a.height - 6)
    ctx.globalAlpha = 1
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let lines = s.split('|')
    ctx.font =
      'bold ' + Math.floor((a.height * 0.58) / lines.length) + 'px system-ui, Arial'
    lines.forEach((l, i) =>
      ctx.fillText(
        l,
        res / 2,
        (a.height * (i + 0.52)) / lines.length,
        Math.floor(res * 0.9),
      ),
    )
    tex.needsUpdate = true
  }
  m.userData.write(s)
  return m
}

function batch(p, castShadow = true) {
  p.updateWorldMatrix(true, true)
  let buckets = new Map(),
    inv = p.matrixWorld.clone().invert()
  p.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.noBatch) return
    if ((o.material.map || o.material.transparent) && !o.userData.batchMat) return
    let key = o.geometry.uuid + '|' + (o.userData.batchMat ? o.material.uuid : 'p')
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(o)
  })
  for (let list of buckets.values()) {
    const first = list[0]
    const useOwnMat = !!first.userData.batchMat
    let im = new T.InstancedMesh(
      first.geometry,
      useOwnMat
        ? first.material
        : new T.MeshStandardMaterial({
            roughness: 0.5,
            metalness: 0.16,
          }),
      list.length,
    )
    im.castShadow = castShadow && !first.userData.noCastShadow
    im.receiveShadow = true
    const white = new T.Color(0xffffff)
    list.forEach((o, i) => {
      im.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
      im.setColorAt(i, o.userData.tint || (useOwnMat ? white : o.material.color))
      o.removeFromParent()
    })
    p.add(im)
  }
}

const tailoredShape = new RoundedBoxGeometry(1, 1, 1, 2, 0.2)
const rounded = (p, c, ...a) => mesh(p, tailoredShape, c, ...a)
const dark = 0x142030,
  steel = 0x8fa5b5,
  chrome = 0xe3ecf2,
  cream = 0xf4dfba,
  gold = 0xffb312,
  blue = 0x0a4d84

// Next-Gen Customizable 3D Characters (Male/Female silhouettes, 4 tailored outfits/dresses, 4 sculpted sunglasses & woven PBR materials!)
export function human(
  p,
  spy = false,
  shirt = 0x239c91,
  isPartner = false,
  carryCase = true,
  rawAppearance?: Partial<AgentAppearance> | null,
) {
  let g = group(p),
    body = group(g)
  const isCustomAgent = Boolean(spy || isPartner || rawAppearance)
  const app = normalizeAppearance(rawAppearance)
  const isFemale = isCustomAgent
    ? app.gender === 'female'
    : shirt === 0xca4541 || shirt === 0xcad3e5
  const outfit: AgentOutfit = isCustomAgent
    ? app.outfit
    : shirt === 0xca4541 || shirt === 0xcad3e5
      ? 'heritage'
      : shirt === 0x5c72b8
        ? 'blazer'
        : 'heritage'
  const glasses: AgentGlasses = isCustomAgent
    ? app.glasses
    : 'none'
  const pal = AGENT_PALETTES[app.palette] || AGENT_PALETTES[0]

  const skinPalette = [0xc98b64, 0xb0724f, 0xbc7c58, 0x9c6142]
  const skinCol = spy || isPartner ? (isFemale ? 0xc88d68 : 0xc0825d) : skinPalette[Math.abs(shirt) % 4]
  const skinHex = '#' + skinCol.toString(16).padStart(6, '0')
  const hairCol = isFemale ? 0x161116 : spy ? 0x15141a : isPartner ? 0x121d26 : 0x201519
  const hairHex = '#' + hairCol.toString(16).padStart(6, '0')

  const coatCol = isCustomAgent ? pal.coat : shirt
  const trimCol = isCustomAgent ? pal.trim : 0x25384b
  const shirtCol = isCustomAgent ? pal.shirt : 0xf4f6f9
  const accentCol = isCustomAgent ? pal.accent : 0xe8bc5c
  const bottomCol = isCustomAgent ? pal.bottom : 0x1b2636
  const goldTrim = 0xe8be62

  // Sculpted anatomical head (distinct Male & Female facial textures + 3D ears, nose bridge & neck!)
  const headGroup = group(body, 0, isFemale ? 1.675 : 1.69, 0)
  const headMat = new T.MeshStandardMaterial({
    map: faceTexture(
      spy ? 'spy' : isPartner ? 'partner' : 'npc',
      skinHex,
      hairHex,
      isFemale ? 'female' : 'male',
    ),
    roughness: 0.52,
    metalness: 0.03,
  })
  const head = new T.Mesh(round, headMat)
  head.scale.set(isFemale ? 0.312 : 0.33, isFemale ? 0.382 : 0.395, isFemale ? 0.342 : 0.355)
  head.rotation.y = -Math.PI / 2
  head.castShadow = true
  head.receiveShadow = true
  head.userData.noBatch = true
  headGroup.add(head)

  // Sculpted 3D nose bridge, ears, slender/athletic neck & optional pearl/gold stud earrings for female agents
  ball(headGroup, skinCol, 0, -0.02, isFemale ? 0.165 : 0.172, isFemale ? 0.038 : 0.045, 0.064, 0.048)
  for (let side of [-1, 1]) {
    ball(headGroup, skinCol, (isFemale ? 0.152 : 0.162) * side, -0.02, 0, 0.04, 0.074, 0.052)
    if (isFemale) {
      ball(headGroup, goldTrim, 0.158 * side, -0.056, 0.006, 0.022, 0.028, 0.022)
    }
  }
  cyl(body, skinCol, 0, 1.465, 0, isFemale ? 0.106 : 0.125, 0.175, isFemale ? 0.106 : 0.125)

  // Sculpted 3D Designer Sunglasses / Eyewear (Aviators, Wayfarers, Tactical Shield Visor, or None!)
  if (glasses !== 'none') {
    const faceZ = isFemale ? 0.162 : 0.17
    if (glasses === 'aviator') {
      const goldMetal = new T.MeshStandardMaterial({
        color: 0xe6be63,
        roughness: 0.22,
        metalness: 0.9,
        envMapIntensity: 1.4,
      })
      const lensMat = new T.MeshPhysicalMaterial({
        color: 0x0b1f24,
        emissive: 0x081e22,
        emissiveIntensity: 0.18,
        roughness: 0.04,
        metalness: 0.78,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.6,
      })
      for (let side of [-1, 1]) {
        const lx = side * 0.064
        const lens = new T.Mesh(round, lensMat)
        lens.scale.set(0.114, 0.09, 0.024)
        lens.position.set(lx, 0.0, faceZ)
        lens.rotation.y = side * 0.17
        lens.rotation.z = -side * 0.1
        lens.userData.noBatch = true
        headGroup.add(lens)

        const rim = new T.Mesh(aviatorRimGeo, goldMetal)
        rim.scale.set(1.02, 0.82, 0.55)
        rim.position.set(lx, 0.0, faceZ + 0.003)
        rim.rotation.y = side * 0.17
        rim.rotation.z = -side * 0.1
        rim.userData.noBatch = true
        headGroup.add(rim)

        // Slender gold temple arms wrapping back behind ears
        const arm = new T.Mesh(cube, goldMetal)
        arm.scale.set(0.008, 0.009, 0.168)
        arm.position.set(side * (isFemale ? 0.136 : 0.144), 0.014, 0.086)
        arm.userData.noBatch = true
        headGroup.add(arm)
      }
      // Classic aviator double brow bar + bridge
      const brow = new T.Mesh(cube, goldMetal)
      brow.scale.set(0.148, 0.008, 0.01)
      brow.position.set(0, 0.036, faceZ + 0.006)
      brow.userData.noBatch = true
      headGroup.add(brow)
      const bridge = new T.Mesh(cube, goldMetal)
      bridge.scale.set(0.038, 0.008, 0.01)
      bridge.position.set(0, 0.014, faceZ + 0.007)
      bridge.userData.noBatch = true
      headGroup.add(bridge)
    } else if (glasses === 'wayfarer') {
      const frameMat = new T.MeshStandardMaterial({
        color: 0x11151b,
        roughness: 0.28,
        metalness: 0.25,
      })
      const lensMat = new T.MeshPhysicalMaterial({
        color: 0x090e14,
        roughness: 0.05,
        metalness: 0.72,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.5,
      })
      for (let side of [-1, 1]) {
        const lx = side * 0.064
        const frame = new T.Mesh(tailoredShape, frameMat)
        frame.scale.set(0.12, 0.074, 0.022)
        frame.position.set(lx, 0.004, faceZ)
        frame.rotation.y = side * 0.15
        frame.userData.noBatch = true
        headGroup.add(frame)

        const lens = new T.Mesh(tailoredShape, lensMat)
        lens.scale.set(0.1, 0.056, 0.026)
        lens.position.set(lx, 0.004, faceZ + 0.002)
        lens.rotation.y = side * 0.15
        lens.userData.noBatch = true
        headGroup.add(lens)

        // Chrome corner accent pin + tapered obsidian temple arm
        box(headGroup, chrome, side * 0.118, 0.02, faceZ + 0.005, 0.014, 0.007, 0.006)
        const arm = new T.Mesh(cube, frameMat)
        arm.scale.set(0.011, 0.017, 0.172)
        arm.position.set(side * (isFemale ? 0.136 : 0.146), 0.016, 0.086)
        arm.userData.noBatch = true
        headGroup.add(arm)
      }
      // Sculpted wayfarer top brow & keyhole bridge
      const topBar = new T.Mesh(tailoredShape, frameMat)
      topBar.scale.set(0.05, 0.015, 0.02)
      topBar.position.set(0, 0.024, faceZ + 0.004)
      topBar.userData.noBatch = true
      headGroup.add(topBar)
    } else if (glasses === 'visor') {
      const shieldRad = isFemale ? 0.175 : 0.184
      const visor = new T.Mesh(
        new T.CylinderGeometry(shieldRad, shieldRad, 0.078, 22, 1, true, -0.82, 1.64),
        new T.MeshPhysicalMaterial({
          color: 0x0c2c3b,
          emissive: isPartner ? 0x16a8cc : accentCol,
          emissiveIntensity: 0.28,
          roughness: 0.04,
          metalness: 0.85,
          clearcoat: 1.0,
          side: T.DoubleSide,
          envMapIntensity: 1.7,
        }),
      )
      visor.position.set(0, 0.014, 0.004)
      visor.userData.noBatch = true
      headGroup.add(visor)
      // Machined titanium upper brow rim & side ear hinges
      const rim = new T.Mesh(
        new T.CylinderGeometry(shieldRad + 0.004, shieldRad + 0.004, 0.014, 22, 1, true, -0.84, 1.68),
        new T.MeshStandardMaterial({ color: 0xb8cad8, roughness: 0.25, metalness: 0.88, side: T.DoubleSide }),
      )
      rim.position.set(0, 0.052, 0.004)
      rim.userData.noBatch = true
      headGroup.add(rim)
      for (let side of [-1, 1]) {
        cyl(headGroup, 0x9ab0c0, side * (shieldRad - 0.01), 0.01, 0.018, 0.032, 0.034, 0.032).rotation.z =
          Math.PI / 2
      }
    }
  }

  // Distinct Sculpted 3D Hairstyles (Executive Side-Parted Male vs Layered Wave & Flowing Ponytail Female!)
  if (isFemale) {
    mesh(headGroup, domeGeo, hairCol, 0, 0.024, -0.012, 0.342, 0.335, 0.365)
    // Soft voluminous side-swept top wave + framing cheek locks
    ball(headGroup, hairCol, -0.035, 0.142, 0.038, 0.23, 0.092, 0.24).rotation.z = 0.22
    ball(headGroup, hairCol, 0.085, 0.12, 0.032, 0.16, 0.085, 0.2)
    for (let side of [-1, 1]) {
      ball(headGroup, hairCol, side * 0.138, -0.04, -0.01, 0.075, 0.21, 0.145)
    }
    // Lush back hair crown + flowing curved 3D ponytail cascade + brushed gold hair clasp
    ball(headGroup, hairCol, 0, 0.03, -0.105, 0.305, 0.23, 0.22)
    const hairMat = new T.MeshStandardMaterial({ color: hairCol, roughness: 0.56, metalness: 0.08 })
    const tail = new T.Mesh(femaleHairTailGeo, hairMat)
    tail.castShadow = true
    tail.receiveShadow = true
    tail.userData.noBatch = true
    headGroup.add(tail)
    cyl(headGroup, goldTrim, 0, 0.025, -0.175, 0.088, 0.034, 0.076).rotation.x = 0.4
  } else {
    // Tailored executive side-parted male hair with clean tapered sides & sculpted top sweep
    mesh(headGroup, domeGeo, hairCol, 0, 0.028, -0.01, 0.354, 0.335, 0.372)
    ball(headGroup, hairCol, 0.028, 0.155, 0.042, 0.225, 0.095, 0.25).rotation.x = -0.18
    ball(headGroup, hairCol, -0.09, 0.125, 0.02, 0.135, 0.072, 0.2)
    ball(headGroup, hairCol, 0, 0.04, -0.088, 0.32, 0.225, 0.235)
  }

  // Anatomical Contoured Torso (Distinct Male Athletic vs Female Sculpted Silhouette with woven fabric PBR bump!)
  const torsoMat = new T.MeshStandardMaterial({
    color: coatCol,
    bumpMap: fabricBump,
    bumpScale: 0.022,
    roughness: outfit === 'street' ? 0.42 : outfit === 'heritage' ? 0.52 : 0.62,
    metalness: outfit === 'street' ? 0.18 : outfit === 'heritage' ? 0.14 : 0.07,
  })
  const torso = new T.Mesh(isFemale ? femaleTorsoGeo : torsoGeo, torsoMat)
  torso.position.set(0, 1.13, 0)
  torso.scale.set(1.0, 0.98, isFemale ? 0.62 : 0.65)
  torso.castShadow = true
  torso.receiveShadow = true
  torso.userData.noBatch = true
  body.add(torso)

  // Tailored Lower Garments & Outfit-Specific Couture Details!
  const skirtMat = new T.MeshStandardMaterial({
    color: outfit === 'blazer' && isFemale ? bottomCol : coatCol,
    bumpMap: fabricBump,
    bumpScale: 0.02,
    roughness: outfit === 'heritage' ? 0.48 : 0.6,
    metalness: outfit === 'heritage' ? 0.14 : 0.06,
    side: T.DoubleSide,
  })

  if (outfit === 'trench') {
    // Double-breasted belted trench coat with structured shoulder pads, lapels, tie/scarf & flared coat skirt
    const lowerHem = new T.Mesh(isFemale ? femaleSkirtGeo : coatHemGeo, skirtMat)
    lowerHem.position.set(0, isFemale ? 0.88 : 0.84, 0)
    lowerHem.scale.set(isFemale ? 0.96 : 1.0, 1.0, isFemale ? 0.66 : 0.68)
    lowerHem.castShadow = true
    lowerHem.receiveShadow = true
    lowerHem.userData.noBatch = true
    body.add(lowerHem)

    // Structured waist trench belt & brushed metallic buckle
    cyl(body, 0x0b121b, 0, 0.95, 0, isFemale ? 0.34 : 0.42, 0.064, isFemale ? 0.24 : 0.28)
    box(body, goldTrim, 0, 0.95, isFemale ? 0.125 : 0.145, 0.076, 0.052, 0.022)
    // Crisp shirt collar & tie (male) or folded silk neck scarf with gold pin (female)
    box(body, shirtCol, 0, 1.31, isFemale ? 0.118 : 0.125, 0.115, 0.21, 0.03)
    if (isFemale) {
      cyl(body, accentCol, 0, 1.385, 0.015, 0.165, 0.055, 0.155)
      rounded(body, accentCol, 0.04, 1.27, 0.136, 0.058, 0.17, 0.018).rotation.z = -0.18
      ball(body, goldTrim, 0.02, 1.345, 0.145, 0.028, 0.028, 0.02)
    } else {
      box(body, accentCol, 0, 1.245, 0.148, 0.034, 0.22, 0.016)
    }
    for (let j of [-1, 1]) {
      ball(body, coatCol, j * (isFemale ? 0.19 : 0.22), 1.36, 0, isFemale ? 0.14 : 0.168, 0.14, 0.165)
      rounded(body, trimCol, j * (isFemale ? 0.075 : 0.088), 1.29, isFemale ? 0.124 : 0.134, 0.058, 0.25, 0.026).rotation.z =
        -0.26 * j
      // Double-breasted trench brass buttons + pocket flaps
      for (let by of [1.14, 1.04]) {
        ball(body, goldTrim, j * 0.068, by, isFemale ? 0.126 : 0.138, 0.022, 0.022, 0.015)
      }
      rounded(body, 0x0e1824, j * 0.11, 0.99, 0.134, 0.095, 0.024, 0.02)
    }
    // Subtle executive lapel insignia & slim field pack
    box(body, accentCol, -0.115, 1.305, isFemale ? 0.142 : 0.152, 0.05, 0.016, 0.014)
    if (spy || isPartner) {
      rounded(body, 0x162436, 0, 1.19, -0.148, isFemale ? 0.25 : 0.28, 0.31, 0.095)
      box(body, accentCol, 0, 1.24, -0.198, 0.13, 0.022, 0.014)
    }
  } else if (outfit === 'blazer') {
    // Tailored Executive Suit: notched lapels, crisp shirt, tie/pendant, pocket square & pencil skirt (female)
    if (isFemale) {
      const pencilSkirt = new T.Mesh(femaleSkirtGeo, skirtMat)
      pencilSkirt.position.set(0, 0.87, 0)
      pencilSkirt.scale.set(0.86, 1.05, 0.62)
      pencilSkirt.castShadow = true
      pencilSkirt.receiveShadow = true
      pencilSkirt.userData.noBatch = true
      body.add(pencilSkirt)
    }
    cyl(body, 0x0b121b, 0, 0.94, 0, isFemale ? 0.33 : 0.41, 0.052, isFemale ? 0.23 : 0.27)
    box(body, chrome, 0, 0.94, isFemale ? 0.122 : 0.142, 0.062, 0.044, 0.018)
    box(body, shirtCol, 0, 1.31, isFemale ? 0.118 : 0.126, 0.12, 0.23, 0.03)
    if (isFemale) {
      // Delicate gold pendant necklace over silk executive blouse
      cyl(body, goldTrim, 0, 1.37, 0.01, 0.155, 0.014, 0.145)
      ball(body, goldTrim, 0, 1.32, 0.138, 0.028, 0.032, 0.018)
    } else {
      box(body, accentCol, 0, 1.24, 0.148, 0.034, 0.22, 0.016)
      // Crisp folded pocket square
      box(body, shirtCol, 0.115, 1.27, 0.142, 0.052, 0.024, 0.014)
    }
    for (let j of [-1, 1]) {
      ball(body, coatCol, j * (isFemale ? 0.188 : 0.22), 1.36, 0, isFemale ? 0.136 : 0.165, 0.136, 0.16)
      rounded(body, trimCol, j * (isFemale ? 0.074 : 0.088), 1.29, isFemale ? 0.124 : 0.134, 0.056, 0.26, 0.026).rotation.z =
        -0.28 * j
    }
    ball(body, goldTrim, -0.09, 1.30, isFemale ? 0.142 : 0.15, 0.022, 0.022, 0.016)
  } else if (outfit === 'heritage') {
    // Authentic Refined Kolkata Heritage Attire: Silk Saree / Anarkali Drape (Female) & Bandhgala Nehru Kurta (Male)!
    if (isFemale) {
      // Flowing ankle-length silk saree/Anarkali pleats with shimmering metallic gold zari border!
      const sareeSkirt = new T.Mesh(sareeDrapeGeo, skirtMat)
      sareeSkirt.position.set(0, 0.87, 0)
      sareeSkirt.scale.set(0.95, 1.0, 0.68)
      sareeSkirt.castShadow = true
      sareeSkirt.receiveShadow = true
      sareeSkirt.userData.noBatch = true
      body.add(sareeSkirt)
      // Golden zari lower hem border + pleated front highlight
      cyl(body, goldTrim, 0, 0.29, 0, 0.56, 0.07, 0.41)
      cyl(body, goldTrim, 0, 0.94, 0, 0.35, 0.048, 0.245)
      // Sweeping diagonal silk pallu with golden zari trim across chest, left shoulder & cascading down back!
      rounded(body, trimCol, -0.02, 1.18, 0.132, 0.13, 0.44, 0.032).rotation.z = -0.34
      rounded(body, goldTrim, 0.035, 1.18, 0.142, 0.032, 0.45, 0.022).rotation.z = -0.34
      rounded(body, trimCol, -0.08, 1.12, -0.136, 0.15, 0.54, 0.032).rotation.z = 0.22
      rounded(body, goldTrim, -0.145, 1.12, -0.144, 0.03, 0.54, 0.022).rotation.z = 0.22
      // Delicate gold choker necklace
      cyl(body, goldTrim, 0, 1.39, 0.005, 0.148, 0.024, 0.14)
    } else {
      // Regal Kolkata Bandhgala / Nehru Jacket over tailored Kurta hem with mandarin collar & brass buttons
      const kurtaHem = new T.Mesh(coatHemGeo, skirtMat)
      kurtaHem.position.set(0, 0.83, 0)
      kurtaHem.scale.set(1.0, 1.08, 0.68)
      kurtaHem.castShadow = true
      kurtaHem.receiveShadow = true
      kurtaHem.userData.noBatch = true
      body.add(kurtaHem)
      // Embroidered mandarin stand collar + vertical golden placket & brass buttons
      cyl(body, trimCol, 0, 1.41, 0, 0.165, 0.075, 0.155)
      cyl(body, goldTrim, 0, 1.445, 0, 0.168, 0.018, 0.158)
      rounded(body, goldTrim, 0, 1.24, 0.142, 0.028, 0.34, 0.018)
      for (let by of [1.34, 1.26, 1.18, 1.10]) {
        ball(body, goldTrim, 0, by, 0.152, 0.024, 0.024, 0.016)
      }
      box(body, accentCol, 0.115, 1.27, 0.144, 0.055, 0.028, 0.015)
    }
    for (let j of [-1, 1]) {
      ball(body, coatCol, j * (isFemale ? 0.195 : 0.218), 1.355, 0, isFemale ? 0.152 : 0.165, 0.145, 0.16)
    }
  } else {
    // Stealth Moto / Street Jacket: stand collar, diagonal metallic zipper, contrast piping & tactical utility belt!
    cyl(body, trimCol, 0, 1.40, 0, isFemale ? 0.155 : 0.175, 0.075, isFemale ? 0.145 : 0.165)
    rounded(body, chrome, 0.03, 1.20, isFemale ? 0.132 : 0.144, 0.018, 0.36, 0.016).rotation.z = -0.18
    rounded(body, accentCol, -0.02, 1.36, isFemale ? 0.13 : 0.142, 0.12, 0.022, 0.016)
    cyl(body, 0x0b1017, 0, 0.93, 0, isFemale ? 0.35 : 0.43, 0.07, isFemale ? 0.24 : 0.28)
    box(body, accentCol, 0, 0.93, isFemale ? 0.126 : 0.146, 0.074, 0.044, 0.024)
    for (let j of [-1, 1]) {
      ball(body, trimCol, j * (isFemale ? 0.192 : 0.222), 1.36, 0, isFemale ? 0.142 : 0.172, 0.142, 0.168)
      rounded(body, accentCol, j * (isFemale ? 0.13 : 0.15), 1.22, isFemale ? 0.118 : 0.13, 0.024, 0.24, 0.016)
    }
    if (spy || isPartner) {
      rounded(body, 0x162436, 0.19, 0.91, 0.02, 0.07, 0.12, 0.1)
      rounded(body, 0x182636, 0, 1.19, -0.145, isFemale ? 0.24 : 0.27, 0.3, 0.095)
      box(body, accentCol, 0, 1.24, -0.196, 0.13, 0.022, 0.014)
    }
  }
  batch(body)

  // Smooth anatomical CapsuleGeometry legs, arms, articulated elbows/knees & tailored footwear
  let legs = [],
    arms = [],
    knees = [],
    elbows = []
  const armX = isFemale ? 0.236 : 0.285
  const legX = isFemale ? 0.098 : 0.112
  const lowerLegCol =
    isFemale && (outfit === 'blazer' || outfit === 'trench') ? skinCol : bottomCol
  const bootCol = outfit === 'heritage' && isFemale ? goldTrim : 0x101724
  for (let i of [-1, 1]) {
    let l = group(g, i * legX, 0.87, 0),
      a = group(g, i * armX, 1.35, 0)
    let knee = group(l, 0, -0.41, 0)
    // Smooth tapered thigh & calf capsules
    mesh(l, capsuleGeo, bottomCol, 0, -0.2, 0, isFemale ? 0.172 : 0.195, 0.255, isFemale ? 0.18 : 0.205)
    mesh(
      knee,
      capsuleGeo,
      outfit === 'trench' && isFemale ? 0x131b26 : lowerLegCol,
      0,
      -0.18,
      0,
      isFemale ? 0.142 : 0.168,
      0.245,
      isFemale ? 0.15 : 0.178,
    )
    // Tailored footwear (polished Oxford / tall boot / sleek heel pump)
    const shoe = mesh(knee, capsuleGeo, bootCol, 0, -0.395, 0.052, isFemale ? 0.142 : 0.165, 0.125, 0.135)
    shoe.rotation.x = Math.PI / 2
    rounded(knee, isCustomAgent ? accentCol : 0xdce4eb, 0, -0.445, 0.052, isFemale ? 0.146 : 0.17, 0.024, 0.285)
    batch(knee)
    knees.push(knee)

    // Smooth upper arm + articulated forearm + tailored cuff / bangles + smartwatch + rounded hand
    let elbow = group(a, 0, -0.28, 0)
    const sleeveUpperCol = coatCol
    const sleeveLowerCol =
      isFemale && outfit === 'heritage' ? skinCol : coatCol
    mesh(a, capsuleGeo, sleeveUpperCol, 0, -0.135, 0, isFemale ? 0.124 : 0.148, 0.19, isFemale ? 0.128 : 0.152)
    mesh(elbow, capsuleGeo, sleeveLowerCol, 0, -0.115, 0, isFemale ? 0.106 : 0.128, 0.168, isFemale ? 0.11 : 0.132)
    if (isFemale && outfit === 'heritage') {
      // Delicate golden bangles at wrist
      cyl(elbow, goldTrim, 0, -0.245, 0, 0.124, 0.028, 0.124)
      cyl(elbow, accentCol, 0, -0.272, 0, 0.124, 0.02, 0.124)
    } else {
      cyl(elbow, shirtCol, 0, -0.258, 0, isFemale ? 0.118 : 0.14, 0.044, isFemale ? 0.118 : 0.14)
      if ((spy || isPartner) && i > 0) {
        cyl(elbow, accentCol, 0, -0.284, 0, isFemale ? 0.122 : 0.144, 0.028, isFemale ? 0.122 : 0.144)
      }
    }
    const handCol = outfit === 'street' ? 0x161d26 : skinCol
    ball(elbow, handCol, 0, -0.335, 0.01, isFemale ? 0.092 : 0.105, 0.13, isFemale ? 0.096 : 0.11)

    if (i < 0 && (spy || isPartner) && carryCase) {
      // Sleek brushed-aluminum atomic containment briefcase
      box(elbow, dark, 0, -0.44, 0, 0.072, 0.096, 0.155)
      rounded(elbow, 0xd8e6f0, 0, -0.64, 0, 0.15, 0.33, 0.48)
      for (let j of [-1, 1]) {
        box(elbow, 0x354d63, 0, -0.64, 0.18 * j, 0.16, 0.335, 0.024)
        box(elbow, chrome, 0, -0.465, j * 0.155, 0.115, 0.03, 0.058)
      }
      box(elbow, dark, 0, -0.65, 0, 0.16, 0.036, 0.49)
      box(elbow, accentCol, 0, -0.61, -0.245, 0.105, 0.044, 0.015)
    }
    batch(elbow)
    elbows.push(elbow)
    batch(a)
    legs.push(l)
    arms.push(a)
  }

  // Interactive 3D Task Props & VFX for the playable Spy (Holo-Scanner, Clay Chai Cup, Food Plate, Containment Element Orb & Recharge Aura!)
  let taskProps: any = null
  if (spy) {
    const rightHand = elbows[1]
    const leftHand = elbows[0]

    // 1. Handheld Chemical Holo-Scanner + Volumetric Cyan Scan Cone
    const scanner = group(rightHand, 0, -0.36, 0.06)
    const scBody = rounded(scanner, 0x1b2d40, 0, 0, 0.06, 0.1, 0.055, 0.19)
    scBody.userData.noBatch = true
    const scScreen = box(scanner, 0x4effdf, 0, 0.032, 0.04, 0.072, 0.012, 0.1)
    scScreen.material = new T.MeshBasicMaterial({ color: 0x58ffdc })
    scScreen.userData.noBatch = true
    const scanBeam = new T.Mesh(
      new T.ConeGeometry(0.46, 1.35, 16, 1, true),
      new T.MeshBasicMaterial({
        color: 0x58ffdc,
        transparent: true,
        opacity: 0.24,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    scanBeam.rotation.x = -Math.PI / 2
    scanBeam.position.set(0, 0, 0.84)
    scanner.add(scanBeam)
    scanner.visible = false

    // 2. Kolkata Clay Chai Cup / Drink Tumbler + Rising Steam Glow
    const cup = group(rightHand, 0, -0.35, 0.07)
    const cupBody = new T.Mesh(
      new T.CylinderGeometry(0.062, 0.044, 0.12, 12),
      new T.MeshStandardMaterial({ color: 0xb85e38, roughness: 0.85 }),
    )
    const teaTop = new T.Mesh(
      new T.CylinderGeometry(0.056, 0.056, 0.01, 12),
      new T.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.2 }),
    )
    teaTop.position.y = 0.055
    const cupSteam = glow(cup, 0, 0.16, 0, 0.34, 0xfff0d4)
    cup.add(cupBody, teaTop)
    cup.visible = false

    // 3. Kolkata Food Plate (Biryani / Roll / Sweets) + Warm Aroma Glow
    const plate = group(rightHand, 0, -0.36, 0.1)
    const dishBase = new T.Mesh(
      new T.CylinderGeometry(0.145, 0.11, 0.025, 16),
      new T.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.2, metalness: 0.1 }),
    )
    const foodMound = new T.Mesh(
      domeGeo,
      new T.MeshStandardMaterial({ color: 0xf2b544, roughness: 0.5 }),
    )
    foodMound.scale.set(0.22, 0.14, 0.22)
    foodMound.position.y = 0.01
    const garnish = new T.Mesh(
      round,
      new T.MeshStandardMaterial({ color: 0xd94426, roughness: 0.45 }),
    )
    garnish.scale.set(0.07, 0.06, 0.07)
    garnish.position.set(0.04, 0.065, 0.02)
    const plateSteam = glow(plate, 0, 0.16, 0, 0.4, 0xffd578)
    plate.add(dishBase, foodMound, garnish)
    plate.visible = false

    // 4. Floating Swirling Atomic Element Orb (flows from hand into containment briefcase on Seal!)
    const orb = group(g, 0.26, 1.15, 0.32)
    const orbCore = new T.Mesh(
      round,
      new T.MeshBasicMaterial({ color: 0x69ffe2 }),
    )
    orbCore.scale.setScalar(0.18)
    const orbRingA = new T.Mesh(
      new T.TorusGeometry(0.16, 0.012, 8, 24),
      new T.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.9 }),
    )
    const orbRingB = new T.Mesh(
      new T.TorusGeometry(0.21, 0.01, 8, 24),
      new T.MeshBasicMaterial({ color: 0x45e8ff, transparent: true, opacity: 0.78 }),
    )
    orbRingB.rotation.x = Math.PI / 2
    glow(orb, 0, 0, 0, 0.72, 0x58ffdc)
    orb.add(orbCore, orbRingA, orbRingB)
    orb.visible = false

    // 5. Containment Briefcase Activation Pulse Halo
    const briefcasePulse = new T.Mesh(
      new T.TorusGeometry(0.32, 0.022, 8, 28),
      new T.MeshBasicMaterial({
        color: 0x58ffdc,
        transparent: true,
        opacity: 0.85,
        blending: T.AdditiveBlending,
      }),
    )
    briefcasePulse.position.set(0, -0.64, 0)
    briefcasePulse.rotation.y = Math.PI / 2
    briefcasePulse.visible = false
    leftHand.add(briefcasePulse)

    // 6. Rising Energy / Reaction Aura Rings around Agent
    const aura = group(g, 0, 0.2, 0)
    const auraRingMat = new T.MeshBasicMaterial({
      color: 0x58ffdc,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    })
    const auraRing1 = new T.Mesh(new T.TorusGeometry(0.56, 0.018, 8, 32), auraRingMat)
    auraRing1.rotation.x = Math.PI / 2
    const auraRing2 = new T.Mesh(
      new T.TorusGeometry(0.42, 0.014, 8, 32),
      auraRingMat.clone(),
    )
    auraRing2.rotation.x = Math.PI / 2
    aura.add(auraRing1, auraRing2)
    aura.visible = false

    taskProps = {
      scanner,
      scanBeam,
      cup,
      cupSteam,
      plate,
      plateSteam,
      orb,
      orbRingA,
      orbRingB,
      briefcasePulse,
      aura,
      auraRing1,
      auraRing2,
    }
  }

  shadow(g, 0, 0.02, 0, 1.25, 0.78)
  g.userData.body = body
  g.userData.head = headGroup
  g.userData.arms = arms
  g.userData.elbows = elbows
  g.userData.legs = legs
  g.userData.knees = knees
  g.userData.props = taskProps
  g.userData.armX = armX
  g.userData.appearance = app
  g.userData.resetPose = () => {
    g.rotation.x = 0
    g.rotation.z = 0
    body.position.set(0, 0, 0)
    body.rotation.set(0, 0, 0)
    headGroup.rotation.set(0, 0, 0)
    arms[0].position.set(-armX, 1.35, 0)
    arms[1].position.set(armX, 1.35, 0)
    for (let i of [0, 1]) {
      arms[i].rotation.set(0, 0, 0)
      elbows[i].rotation.set(0, 0, 0)
      legs[i].rotation.set(0, 0, 0)
      knees[i].rotation.set(0, 0, 0)
    }
    if (taskProps) {
      taskProps.scanner.visible = false
      taskProps.cup.visible = false
      taskProps.plate.visible = false
      taskProps.orb.visible = false
      taskProps.briefcasePulse.visible = false
      taskProps.aura.visible = false
    }
  }
  g.userData.walk = (s, sprintMix = 0) => {
    const lean = Math.max(0, Math.min(1, sprintMix)) * 0.19
    const hipY = 0.9
    const ct = Math.cos(lean)
    const st = Math.sin(lean)
    const bob = Math.abs(s) * (0.048 + sprintMix * 0.032)
    body.rotation.set(lean, -s * (0.12 + sprintMix * 0.06), s * 0.03)
    body.position.set(0, bob + hipY * (1 - ct), -hipY * st)
    headGroup.rotation.set(-lean * 0.65, s * 0.06, 0)
    // Keep shoulders locked cleanly to the leaning torso during sprint!
    const shY = hipY + 0.45 * ct + bob
    const shZ = 0.45 * st
    arms[0].position.set(-armX, shY, shZ)
    arms[1].position.set(armX, shY, shZ)
    for (let i of [0, 1]) {
      let swing = i ? s : -s
      legs[i].rotation.set(-swing * (1 + sprintMix * 0.2), 0, 0)
      knees[i].rotation.set(Math.max(0, -swing) * (0.72 + sprintMix * 0.38), 0, 0)
      const armMult = (spy || isPartner) && i === 0 ? 0.32 + sprintMix * 0.18 : 0.75 + sprintMix * 0.28
      arms[i].rotation.set(swing * armMult - lean * 0.45, 0, 0)
      elbows[i].rotation.set(-Math.max(0, swing) * 0.45 - 0.1 - sprintMix * 0.42, 0, 0)
    }
  }
  g.userData.jumpPose = (vy) => {
    const up = Math.max(-1, Math.min(1, vy / 5))
    body.rotation.set(0.12 - up * 0.08, 0, 0)
    body.position.set(0, 0.02, 0)
    arms[0].position.set(-armX, 1.35, 0)
    arms[1].position.set(armX, 1.35, 0)
    arms[0].rotation.set(-0.48 - up * 0.32, 0, -0.22)
    arms[1].rotation.set(-0.48 - up * 0.32, 0, 0.22)
    elbows[0].rotation.set(-0.55, 0, 0)
    elbows[1].rotation.set(-0.55, 0, 0)
    legs[0].rotation.set(-0.42 - up * 0.28, 0, -0.06)
    legs[1].rotation.set(0.18 - up * 0.2, 0, 0.06)
    knees[0].rotation.set(0.82 + up * 0.3, 0, 0)
    knees[1].rotation.set(0.45, 0, 0)
  }
  g.userData.idle = (t) => {
    const breath = Math.sin(t * 2.2) * 0.015
    body.position.set(0, breath, 0)
    body.rotation.set(Math.sin(t * 2.2) * 0.015, Math.sin(t * 0.65) * 0.04, Math.sin(t * 0.9) * 0.018)
    arms[0].position.set(-armX, 1.35 + breath, 0)
    arms[1].position.set(armX, 1.35 + breath, 0)
    arms[0].rotation.set(Math.sin(t * 1.4) * 0.03, 0, -0.03)
    arms[1].rotation.set(-Math.sin(t * 1.4) * 0.03, 0, 0.03)
    elbows[0].rotation.set(-0.1, 0, 0)
    elbows[1].rotation.set(-0.1, 0, 0)
    headGroup.rotation.set(Math.sin(t * 1.1) * 0.03, Math.sin(t * 0.75) * 0.11, 0)
  }
  g.userData.sit = () => {
    body.position.set(0, 0, 0)
    body.rotation.set(0.08, 0, 0)
    headGroup.rotation.set(0, 0, 0)
    arms[0].position.set(-armX, 1.35, 0)
    arms[1].position.set(armX, 1.35, 0)
    for (let i of [0, 1]) {
      legs[i].rotation.set(-1.31, 0, 0)
      knees[i].rotation.set(1.47, 0, 0)
      arms[i].rotation.set(-0.95, 0, 0)
      elbows[i].rotation.set(-0.45, 0, 0)
    }
  }
  // Articulated Motorcycle Riding Animation: hip-pivoted torso tuck, shoulder-locked arms gripping steering bars, knees straddling tank & left foot planted at idle!
  g.userData.rideBike = (
    steer = 0,
    speedNorm = 0.5,
    brake = false,
    boost = false,
    time = 0,
  ) => {
    const sp = Math.max(0, Math.min(1.2, speedNorm))
    const footDown = Math.max(0, Math.min(1, 1 - sp * 4.5))
    const tuck = 0.16 + sp * 0.17 + (boost ? 0.11 : 0) - (brake ? 0.08 : 0)
    const vib = Math.sin(time * (15 + sp * 22)) * (0.005 + sp * 0.008)

    // Pivot upper torso cleanly around the hip joint (y = 0.90) so hips stay glued to the leather saddle!
    const hipY = 0.9
    const shDy = 0.45
    const ct = Math.cos(tuck)
    const st = Math.sin(tuck)
    body.rotation.set(tuck, -steer * 0.05, 0)
    body.position.set(0, vib + hipY * (1 - ct), -hipY * st)

    // Lock left & right shoulder joints directly onto the tilted torso's exact shoulder sockets!
    const shY = hipY + shDy * ct + vib
    const shZ = shDy * st
    arms[0].position.set(-armX, shY, shZ)
    arms[1].position.set(armX, shY, shZ)

    // Keep head level on the road ahead and look smoothly into corners!
    headGroup.rotation.set(-tuck * 0.78, -steer * 0.34, -steer * 0.05)

    // Arms reach forward & outward onto swept handlebar grips, adjusting with steering angle
    const armReach = -1.16 - tuck * 0.22
    const steerPull = steer * 0.18
    arms[0].rotation.set(armReach - steerPull, 0.06, -0.2)
    elbows[0].rotation.set(-0.28 - tuck * 0.28 + (boost ? -0.1 : 0), 0, 0)
    arms[1].rotation.set(armReach + steerPull, -0.06, 0.2)
    elbows[1].rotation.set(-0.28 - tuck * 0.28, 0, 0)

    // Right leg (i = 0, -X): straddles fuel tank cleanly, boot planted on right footpeg
    legs[0].rotation.set(-0.84 - sp * 0.06, -0.1, -0.28)
    knees[0].rotation.set(1.32 + sp * 0.08, 0, 0)

    // Left leg (i = 1, +X): lowers smoothly to plant left boot on Kolkata asphalt when stopped, lifts onto peg when rolling!
    legs[1].rotation.set(
      -0.84 * (1 - footDown) + -0.16 * footDown,
      0.1 * (1 - footDown),
      0.28 * (1 - footDown) + 0.38 * footDown,
    )
    knees[1].rotation.set(1.32 * (1 - footDown) + 0.2 * footDown, 0, 0)
  }
  return g
}

const carColors = [0x1c7a85, 0x244678, 0xc22e30, 0xdce4ee, 0x354b5e, 0x187362]
let carColorIdx = 0

// Kolkata Fleet Livery Profiles (Yellow Taxi, Rapido, Uber, Ola, Yatri Sathi, Uber Moto, Kolkata Police)
const FLEET_STYLES: Record<
  string,
  {
    brand: string
    paint: number
    stripe: number
    plate: string
    plateBg: string
    badgeText: string
    badgeBg: string
    badgeInk: string
    topText?: string
    driverShirt: number
    canBook: boolean
    isAmbassador?: boolean
  }
> = {
  'Yellow Taxi': {
    brand: 'Yellow Taxi',
    paint: gold,
    stripe: blue,
    plate: 'WB 04 • KOL',
    plateBg: '#ffcc38',
    badgeText: 'KOLKATA TAXI',
    badgeBg: '#0b2c52',
    badgeInk: '#ffd24a',
    topText: 'YELLOW TAXI',
    driverShirt: 0xf2f4f7,
    canBook: true,
    isAmbassador: true,
  },
  Uber: {
    brand: 'Uber',
    paint: 0xedf2f7,
    stripe: 0x111722,
    plate: 'WB 02 • UBR',
    plateBg: '#ffcc38',
    badgeText: 'UBER',
    badgeBg: '#0a0e14',
    badgeInk: '#ffffff',
    topText: 'UBER • CAB',
    driverShirt: 0x243447,
    canBook: true,
  },
  Ola: {
    brand: 'Ola',
    paint: 0xf3f6f8,
    stripe: 0xc2eb28,
    plate: 'WB 02 • OLA',
    plateBg: '#ffcc38',
    badgeText: 'OLA CABS',
    badgeBg: '#121820',
    badgeInk: '#d2ff3b',
    topText: 'OLA • CAB',
    driverShirt: 0x2a3b42,
    canBook: true,
  },
  'Yatri Sathi': {
    brand: 'Yatri Sathi',
    paint: 0xf0f6fc,
    stripe: 0x1586d6,
    plate: 'WB 04 • YS',
    plateBg: '#ffcc38',
    badgeText: 'YATRI SATHI',
    badgeBg: '#0d4c8c',
    badgeInk: '#ffffff',
    topText: 'YATRI SATHI',
    driverShirt: 0x2b6cb0,
    canBook: true,
  },
  Rapido: {
    brand: 'Rapido',
    paint: 0xffd11a,
    stripe: 0x12161d,
    plate: 'WB 06 • RAP',
    plateBg: '#ffcc38',
    badgeText: 'RAPIDO',
    badgeBg: '#ffd11a',
    badgeInk: '#11161f',
    topText: 'RAPIDO',
    driverShirt: 0xffc81a,
    canBook: true,
  },
  'Uber Moto': {
    brand: 'Uber Moto',
    paint: 0x1a2533,
    stripe: 0x45e8ff,
    plate: 'WB 06 • UBR',
    plateBg: '#ffcc38',
    badgeText: 'UBER MOTO',
    badgeBg: '#0c121a',
    badgeInk: '#78f5ff',
    topText: 'UBER MOTO',
    driverShirt: 0x1e2c3a,
    canBook: true,
  },
  'Street Bike': {
    brand: 'Street Bike',
    paint: 0xd92b28,
    stripe: cream,
    plate: 'WB 06 • KOL',
    plateBg: '#f1f5f4',
    badgeText: 'KOLKATA',
    badgeBg: '#1a2430',
    badgeInk: '#f4dfba',
    driverShirt: 0xf89b56,
    canBook: false,
  },
  'Private Car': {
    brand: 'Car',
    paint: 0x1c7a85,
    stripe: 0x16212e,
    plate: 'WB 02 • EV',
    plateBg: '#f1f5f4',
    badgeText: '',
    badgeBg: '#101822',
    badgeInk: '#ffffff',
    driverShirt: 0xf89b56,
    canBook: false,
  },
  PoliceCar: {
    brand: 'Kolkata Police',
    paint: 0xf2f6fb,
    stripe: 0x0f3b78,
    plate: 'WB 01 • KP',
    plateBg: '#0b1f3f',
    badgeText: 'KOLKATA POLICE',
    badgeBg: '#0c2752',
    badgeInk: '#ffffff',
    driverShirt: 0xf4f7fb,
    canBook: false,
  },
  PoliceBike: {
    brand: 'Kolkata Police',
    paint: 0xf2f6fb,
    stripe: 0x134891,
    plate: 'WB 01 • KP',
    plateBg: '#0b1f3f',
    badgeText: 'POLICE',
    badgeBg: '#0c2752',
    badgeInk: '#7eeeff',
    driverShirt: 0xf4f7fb,
    canBook: false,
  },
}

// Next-Gen Sculpted 3D Kolkata Vehicles (Ambassador Yellow Taxi, Uber, Ola, Yatri Sathi, Rapido, Uber Moto, Kolkata Police)
export function car(p, type, brandKey = '') {
  const defaultBrand =
    type === 'Taxi' ? 'Yellow Taxi' : type === 'Bike' ? 'Rapido' : 'Private Car'
  const style = FLEET_STYLES[brandKey || defaultBrand] || FLEET_STYLES[defaultBrand]
  let g = group(p),
    b = group(g),
    bike = type === 'Bike',
    taxi = !!style.isAmbassador,
    c =
      brandKey === 'Private Car' || (!brandKey && type === 'Car')
        ? carColors[carColorIdx++ % carColors.length]
        : style.paint
  let wheels = []
  let steerPivot: T.Group | null = null
  let tailGlow: T.Sprite | null = null
  shadow(g, 0, 0.045, 0, bike ? 1.45 : 3.7, bike ? 3.0 : 6.2)

  if (bike) {
    tailGlow = glow(b, 0, 0.94, -0.98, 0.58, 0xff2b1f)
  } else {
    for (let i of [-1, 1]) {
      glow(g, i * 0.64, 0.76, 2.2, 1.15, 0xffe8b2)
      glow(g, i * 0.66, 0.78, -2.14, 0.65, 0xff2c1f)
    }
  }

  // Helper for high-detail 3D rubber torus tire + 5-spoke metallic alloy rim + red caliper
  const makeWheel = (parent: T.Object3D, x: number, y: number, z: number, sideSign: number) => {
    const w = group(parent, x, y, z)
    const tire = mesh(w, tireGeo, 0x12161e, 0, 0, 0, 1, 1, 1)
    tire.rotation.y = Math.PI / 2
    cyl(w, 0x222a34, 0, 0, 0, 0.56, 0.22, 0.56).rotation.z = Math.PI / 2
    cyl(w, chrome, 0, 0, 0, 0.48, 0.23, 0.48).rotation.z = Math.PI / 2
    box(w, 0xc92a2a, sideSign * 0.02, 0.07, -0.07, 0.16, 0.14, 0.12)
    for (let s = 0; s < 5; s++) {
      let spoke = box(w, 0x1a2430, 0, 0, 0, 0.24, 0.045, 0.44)
      spoke.rotation.x = (s * Math.PI) / 5
    }
    cyl(w, chrome, 0, 0, 0, 0.16, 0.25, 0.16).rotation.z = Math.PI / 2
    batch(w)
    wheels.push(w)
    return w
  }

  if (bike) {
    // Rear wheel mounted to leaning bike chassis b
    makeWheel(b, 0, 0.41, -0.82, 0)
  } else {
    for (let j of [-1, 1]) {
      for (let i of [-1, 1]) {
        makeWheel(g, i * 0.91, 0.41, j * 1.32, i)
      }
    }
  }

  if (bike) {
    // Detailed Kolkata Street / Rapido / Uber Moto Motorcycle with Articulated Steering Fork & Footpegs!
    for (let i of [-1, 1]) {
      rounded(b, dark, i * 0.18, 0.7, -0.34, 0.075, 0.12, 0.76).rotation.x = -0.36
      cyl(b, gold, i * 0.17, 0.66, -0.56, 0.055, 0.44, 0.055).rotation.x = 0.28
      // Chrome rider footpegs + rubber treads (so boots rest visibly right on the pegs!)
      cyl(b, chrome, i * 0.28, 0.48, -0.04, 0.045, 0.22, 0.045).rotation.z = Math.PI / 2
      cyl(b, 0x141a22, i * 0.35, 0.48, -0.04, 0.068, 0.14, 0.068).rotation.z = Math.PI / 2
    }
    // Ribbed air-cooled engine cylinder + crankcase + curved chrome exhaust muffler
    rounded(b, 0x283340, 0, 0.62, 0.04, 0.4, 0.36, 0.52)
    for (let fy = 0; fy < 4; fy++) {
      box(b, chrome, 0, 0.55 + fy * 0.06, 0.08, 0.43, 0.018, 0.38)
    }
    cyl(b, chrome, 0.26, 0.48, -0.32, 0.095, 1.15, 0.095).rotation.x =
      Math.PI / 2 - 0.16
    cyl(b, chrome, 0.28, 0.56, -0.82, 0.135, 0.48, 0.135).rotation.x =
      Math.PI / 2 - 0.2
    // Sculpted teardrop clearcoat fuel tank
    const tank = new T.Mesh(tankGeo, carPaintMat(c))
    tank.position.set(0, 1.0, 0.26)
    tank.scale.set(1.02, 0.9, 0.96)
    tank.castShadow = true
    tank.userData.noBatch = true
    b.add(tank)
    // Brand racing stripe + stepped dark leather seat + rear mudguard & taillight
    box(b, style.stripe, 0, 1.2, 0.26, 0.11, 0.02, 0.46)
    rounded(b, 0x151b23, 0, 0.96, -0.32, 0.42, 0.15, 0.8)
    rounded(b, c, 0, 0.92, -0.78, 0.34, 0.13, 0.44)
    box(b, 0xff2b20, 0, 0.94, -0.99, 0.22, 0.085, 0.055)
    // Rapido / Uber Moto rear carrier box & branded side plates (attached to b so they lean with the bike!)
    if (style.brand === 'Rapido' || style.brand === 'Uber Moto') {
      rounded(b, style.paint, 0, 1.14, -0.82, 0.44, 0.28, 0.38)
      box(b, style.stripe, 0, 1.14, -0.82, 0.46, 0.06, 0.4)
      for (let side of [-1, 1]) {
        const sTag = sign(
          b,
          style.badgeText,
          side * 0.23,
          1.14,
          -0.82,
          0.36,
          0.16,
          style.badgeBg,
          style.badgeInk,
          128,
        )
        sTag.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2
        sTag.userData.noBatch = true
      }
      const bLabel = sign(
        g,
        style.topText || style.brand,
        0,
        2.08,
        0.05,
        1.45,
        0.34,
        style.badgeBg,
        style.badgeInk,
        192,
      )
      bLabel.name = 'BOOK'
      bLabel.rotation.y = Math.PI
    }
    // Articulated Front Steering Pivot (forks, swept handlebars, grips, mirrors, headlamp, front fender & front wheel!)
    steerPivot = group(b, 0, 1.04, 0.56)
    steerPivot.userData.noBatch = true
    makeWheel(steerPivot, 0, -0.63, 0.26, 0)
    for (let i of [-1, 1]) {
      cyl(steerPivot, chrome, 0.2 * i, -0.33, 0.12, 0.058, 0.9, 0.058).rotation.x = -0.28
      cyl(steerPivot, 0x1f2834, 0.2 * i, -0.08, 0.04, 0.08, 0.28, 0.08).rotation.x = -0.28
    }
    mesh(steerPivot, domeGeo, c, 0, -0.32, 0.26, 0.3, 0.22, 0.68)
    // Ergonomically swept-back cruiser handlebars matching rider hand reach cleanly!
    cyl(steerPivot, dark, 0, 0.26, -0.04, 0.05, 0.54, 0.05).rotation.z = Math.PI / 2
    for (let i of [-1, 1]) {
      const bar = cyl(steerPivot, dark, i * 0.32, 0.26, -0.09, 0.048, 0.26, 0.048)
      bar.rotation.z = Math.PI / 2
      bar.rotation.y = i * 0.36
      const grip = cyl(steerPivot, 0x12161d, i * 0.39, 0.26, -0.12, 0.072, 0.19, 0.072)
      grip.rotation.z = Math.PI / 2
      grip.rotation.y = i * 0.36
      cyl(steerPivot, chrome, i * 0.26, 0.33, -0.05, 0.025, 0.14, 0.025)
      rounded(steerPivot, chrome, i * 0.31, 0.4, -0.06, 0.14, 0.08, 0.04)
      cyl(steerPivot, dark, i * 0.08, 0.27, 0.1, 0.11, 0.07, 0.11).rotation.x = 0.75
    }
    cyl(steerPivot, chrome, 0, 0.14, 0.3, 0.27, 0.18, 0.27).rotation.x = Math.PI / 2
    ball(steerPivot, 0xfff6cf, 0, 0.14, 0.39, 0.22, 0.22, 0.1)
    glow(steerPivot, 0, 0.14, 0.46, 1.15, 0xfff0be)
    batch(steerPivot)
    steerPivot.traverse((o) => {
      o.userData.noBatch = true
    })
    // Rear West Bengal Kolkata bike number plate (attached to b!)
    const rearPlate = sign(
      b,
      style.plate,
      0,
      0.72,
      -1.02,
      0.34,
      0.13,
      style.plateBg,
      style.brand === 'Kolkata Police' ? '#ffffff' : '#0b1624',
      128,
    )
    rearPlate.rotation.y = Math.PI
    rearPlate.userData.noBatch = true
  } else {
    // Sculpted Clearcoat Body Shell (Ambassador Yellow Taxi or Fastback Sedan for Uber / Ola / Yatri Sathi / Police!)
    const shellMesh = new T.Mesh(
      taxi ? taxiBodyGeo : sedanBodyGeo,
      carPaintMat(c),
    )
    shellMesh.castShadow = true
    shellMesh.receiveShadow = true
    shellMesh.userData.noBatch = true
    b.add(shellMesh)

    // Lower dark chassis sill + recessed wheel-well shadows + sculpted fender arches
    rounded(b, 0x111822, 0, 0.38, 0, 1.72, 0.16, 3.84)
    for (let j of [-1, 1]) {
      for (let i of [-1, 1]) {
        cyl(b, 0x0b1017, i * 0.86, 0.44, j * 1.32, 0.94, 0.24, 0.94).rotation.z =
          Math.PI / 2
        if (taxi) {
          cyl(b, chrome, i * 0.65, 0.78, j * 2.04, 0.3, 0.16, 0.3).rotation.x =
            Math.PI / 2
          ball(
            b,
            j === 1 ? 0xfff6cf : 0xff3622,
            i * 0.65,
            0.78,
            j * 2.1,
            0.24,
            0.24,
            0.12,
          )
          if (j === 1) {
            ball(b, 0xff981a, i * 0.76, 0.61, 2.04, 0.12, 0.1, 0.08)
          }
        } else {
          rounded(
            b,
            j === 1 ? 0xe8fbff : 0xff2f28,
            i * 0.62,
            0.73,
            j * 2.06,
            0.44,
            0.12,
            0.1,
          )
        }
      }
    }

    // Authentic Kolkata Livery Waist Stripes (Yellow Taxi blue-white, Yatri Sathi sky-blue, Ola lime, Uber matte-black, Police navy!)
    if (taxi) {
      box(b, blue, 0, 0.84, 0, 1.88, 0.15, 3.88)
      box(b, 0xf3f7fa, 0, 0.75, 0, 1.87, 0.035, 3.84)
    } else if (style.brand === 'Kolkata Police') {
      box(b, 0x0e346b, 0, 0.82, 0, 1.88, 0.18, 3.88)
      box(b, 0x36a2ff, 0, 0.7, 0, 1.87, 0.055, 3.84)
    } else if (style.brand === 'Yatri Sathi' || style.brand === 'Ola' || style.brand === 'Uber') {
      box(b, style.stripe, 0, 0.78, 0, 1.87, 0.11, 3.86)
    } else {
      box(b, 0x16212e, 0, 0.76, 0, 1.86, 0.055, 3.86)
    }

    // Recessed glossy dark-tinted glass windows (windshield, rear glass, side windows!)
    const windowMat = new T.MeshPhysicalMaterial({
      color: 0x112d3d,
      roughness: 0.06,
      metalness: 0.68,
      clearcoat: 1,
      transparent: true,
      opacity: 0.78,
    })
    const frontGlass = new T.Mesh(new T.PlaneGeometry(1.48, 0.56), windowMat)
    frontGlass.position.set(0, 1.35, taxi ? 0.96 : 0.93)
    frontGlass.rotation.x = taxi ? -0.58 : -0.78
    frontGlass.userData.noBatch = true
    b.add(frontGlass)
    const rearGlass = new T.Mesh(new T.PlaneGeometry(1.44, 0.56), windowMat)
    rearGlass.position.set(0, 1.35, taxi ? -1.16 : -1.01)
    rearGlass.rotation.x = taxi ? 0.54 : 0.76
    rearGlass.rotation.y = Math.PI
    rearGlass.userData.noBatch = true
    b.add(rearGlass)
    for (let side of [-1, 1]) {
      const sideGlass = new T.Mesh(
        new T.PlaneGeometry(taxi ? 1.56 : 1.36, 0.44),
        windowMat,
      )
      sideGlass.position.set(side * 0.92, 1.32, -0.1)
      sideGlass.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2
      sideGlass.userData.noBatch = true
      b.add(sideGlass)
      box(b, 0x101822, side * 0.925, 1.32, -0.1, 0.025, 0.46, 0.075)
      rounded(b, c, side * 1.06, 1.14, 0.74, 0.2, 0.11, 0.14)
      rounded(b, dark, side * 0.94, 1.12, 0.74, 0.16, 0.04, 0.045)
      for (let dj of [-0.46, 0.36]) {
        rounded(b, chrome, side * 0.93, 0.95, dj, 0.035, 0.04, 0.18)
      }
      // Crisp Kolkata side-door brand decal (UBER, OLA CABS, YATRI SATHI, KOLKATA TAXI, KOLKATA POLICE!)
      if (style.badgeText) {
        const doorDecal = sign(
          g,
          style.badgeText,
          side * 0.955,
          0.83,
          -0.06,
          1.25,
          0.24,
          style.badgeBg,
          style.badgeInk,
          192,
        )
        doorDecal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2
      }
    }

    // Chrome bumpers with rubber overriders + slatted front chrome radiator grille
    for (let j of [-1, 1]) {
      rounded(b, chrome, 0, 0.47, 2.13 * j, 1.88, 0.14, 0.17)
      rounded(b, 0x151b24, 0, 0.47, 2.18 * j, 1.38, 0.07, 0.1)
      for (let ov of [-0.52, 0.52]) {
        rounded(b, chrome, ov, 0.5, 2.19 * j, 0.08, 0.2, 0.12)
      }
    }
    rounded(b, 0x121b24, 0, 0.74, 2.08, 0.88, 0.32, 0.08)
    for (let gi = -3; gi <= 3; gi++) {
      box(b, chrome, gi * 0.11, 0.74, 2.12, 0.03, 0.26, 0.04)
    }
    box(b, chrome, 0, 0.74, 2.13, 0.84, 0.035, 0.035)

    // Front & rear West Bengal Kolkata license plates
    const plateInk = style.brand === 'Kolkata Police' ? '#ffffff' : '#0b1624'
    sign(
      g,
      style.plate,
      0,
      0.62,
      -2.14,
      0.66,
      0.17,
      style.plateBg,
      plateInk,
      128,
    ).rotation.y = Math.PI
    sign(
      g,
      style.plate.split(' • ')[0],
      0,
      0.56,
      2.18,
      0.52,
      0.13,
      style.plateBg,
      plateInk,
      128,
    )

    if (taxi) {
      // Classic Kolkata Ambassador chrome roof carrier + illuminated TAXI topper
      for (let i of [-1, 1]) box(b, dark, i * 0.6, 1.76, -0.1, 0.05, 0.075, 1.35)
      for (let j of [-1, 0, 1])
        box(b, chrome, 0, 1.77, j * 0.58 - 0.1, 1.26, 0.045, 0.045)
      rounded(b, gold, 0, 1.79, 0.62, 0.54, 0.17, 0.22)
    } else if (style.canBook) {
      // Sleek illuminated app-cab roof pod (UBER / OLA / YATRI SATHI)
      rounded(b, style.stripe, 0, 1.62, 0.18, 0.66, 0.15, 0.24)
    }
    if (style.topText) {
      let label = sign(
        g,
        style.topText,
        0,
        taxi ? 2.52 : 2.34,
        0.1,
        1.95,
        0.38,
        style.badgeBg,
        style.badgeInk,
        256,
      )
      label.name = 'BOOK'
      label.rotation.y = Math.PI
    }
  }
  batch(b)

  let driver = human(bike ? b : g, false, style.driverShirt, false, false)
  driver.scale.setScalar(bike ? 0.76 : 0.72)
  driver.position.set(bike ? 0 : 0.36, bike ? 0.34 : 0.22, bike ? -0.2 : 0.34)
  if (bike) driver.userData.rideBike(0, 0.5, false, false, 0)
  else driver.userData.sit()
  g.userData = {
    type,
    brand: style.brand,
    canBook: style.canBook,
    wheels,
    steerPivot,
    tailGlow,
    driver,
    b,
    axis: 'x',
    dir: 1,
  }
  return g
}

export const towers = [],
  buildingBounds: { x: number; z: number; hx: number; hz: number }[] = [],
  people = [],
  traffic = [],
  facades = [],
  gates = [],
  points = [],
  parks = [],
  foodShops = []

let world
let asphaltMat: T.MeshStandardMaterial | null = null
let roadWetActive = false
const dryRoadCol = new T.Color(0xffffff)
const wetRoadCol = new T.Color(0x96a6b8)

export function setRoadWetness(w: number) {
  if (!asphaltMat) return
  const wet = Math.max(0, Math.min(1, w))
  const wantMap = wet > 0.04
  if (wantMap !== roadWetActive) {
    roadWetActive = wantMap
    asphaltMat.roughnessMap = wantMap ? roadRoughness : null
    asphaltMat.needsUpdate = true
  }
  asphaltMat.roughness = wantMap ? 1.0 - wet * 0.14 : 0.93
  asphaltMat.metalness = 0.02 + wet * 0.1
  asphaltMat.envMapIntensity = 0.24 + wet * 0.62
  asphaltMat.color.copy(dryRoadCol).lerp(wetRoadCol, wet * 0.78)
}

const beaconLights = []
const trafficSignalLights = []
const fountainJets = []
const riverBoats = []

// Helper to create textured bark / botanical leaf meshes that batch cleanly into InstancedMesh per block!
function natMesh(parent, geo, mat, x, y, z, sx, sy, sz, tintHex = 0xffffff, castShadow = true) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.scale.set(sx, sy, sz)
  m.castShadow = castShadow
  m.receiveShadow = true
  m.userData.batchMat = true
  m.userData.noCastShadow = !castShadow
  if (tintHex !== 0xffffff) m.userData.tint = new T.Color(tintHex)
  parent.add(m)
  return m
}

// Next-Gen Photorealistic Natural Kolkata Trees (curved gnarled TubeGeometry trunks + organic volumetric canopy + layered botanical foliage!)
function buildTree(parent, detail, tx, tz, variant) {
  // Smooth molded LatheGeometry stone planter curb + terracotta soil bed
  const planter = mesh(parent, planterCurbGeo, 0xe8dcc4, tx, 0.16, tz, 1, 1, 1)
  planter.rotation.y = variant * 0.5
  cyl(parent, 0xb83c2d, tx, 0.48, tz, 1.96, 0.1, 1.96)
  cyl(parent, 0x3b2c22, tx, 0.54, tz, 1.66, 0.06, 1.66)

  // Every 4th tree is a graceful curving Kolkata Royal Palm with ringed bark & 12 arching feathery fronds!
  if (variant % 4 === 2) {
    const palmYaw = variant * 0.9 + (variant % 2 ? 0 : Math.PI)
    const trunk = natMesh(
      parent,
      curvedPalmGeo,
      palmBarkMat,
      tx,
      0.16,
      tz,
      1.0,
      1.0,
      1.0,
    )
    trunk.rotation.y = palmYaw
    const topX = tx + Math.cos(palmYaw) * 0.32
    const topZ = tz - Math.sin(palmYaw) * 0.32
    const topY = 6.72
    cyl(parent, 0x2d6e3e, topX, topY - 0.15, topZ, 0.34, 0.76, 0.34)
    for (let c = 0; c < 4; c++) {
      const ca = c * 1.57 + variant
      ball(detail, 0x56722b, topX + Math.cos(ca) * 0.22, topY - 0.46, topZ + Math.sin(ca) * 0.22, 0.22, 0.25, 0.22)
    }
    for (let f = 0; f < 12; f++) {
      const tier = f < 5 ? 1 : 0
      const ang = ((f % (tier ? 5 : 7)) / (tier ? 5 : 7)) * Math.PI * 2 + tier * 0.45 + variant * 0.3
      const frond = natMesh(
        parent,
        palmLeafGeo,
        palmFrondMat,
        topX,
        topY + 0.14 + tier * 0.16,
        topZ,
        tier ? 0.94 : 1.18,
        1.0,
        tier ? 0.9 : 1.14,
        tier ? 0xe5f5de : 0xcce3c4,
        false,
      )
      frond.rotation.y = ang
      frond.rotation.x = tier ? -0.44 : -0.06
    }
    shadow(detail, tx, 0.19, tz, 5.8, 5.8)
    return
  }

  // Organic curving, gnarled TubeGeometry hardwood trunk + 5 naturally curving forked boughs!
  const trunkRot = variant * 1.25
  const trunk = natMesh(parent, curvedTrunkGeo, barkMat, tx, 0.18, tz, 1.0, 1.0, 1.0)
  trunk.rotation.y = trunkRot

  for (let br = 0; br < 5; br++) {
    const a = (br / 5) * Math.PI * 2 + variant * 0.65
    const bough = natMesh(
      parent,
      curvedLimbGeo,
      barkMat,
      tx,
      3.15 + (br % 2) * 0.28,
      tz,
      0.85 + (br % 3) * 0.12,
      0.88 + (br % 2) * 0.15,
      0.88,
    )
    bough.rotation.y = a
    bough.rotation.z = 0.06 * ((br % 2) - 0.5)
  }

  // Deep volumetric 3D shaded canopy inner mass + 11 lush organic botanical leaf bouquets!
  const gulmohar = variant % 5 === 0
  const foliageMat = gulmohar ? gulmoharCardMat : leafCardMat
  const coreMat = gulmohar ? canopyCoreGulmoharMat : canopyCoreGreenMat
  const tints = gulmohar
    ? [0xffffff, 0xf8e9dc, 0xe8efe0, 0xfce0ce, 0xe2eed8]
    : [0xffffff, 0xebf5e4, 0xd4e6cf, 0xf2f8de, 0xcde0c7]

  // Soft 3D inner volumetric crown lobes (gives tree real mass & natural shaded depth from every angle!)
  for (const [cx, cy, cz, sx, sy, sz] of [
    [0, 5.35, 0, 1.95, 1.55, 1.95],
    [1.05, 4.85, 0.55, 1.32, 1.12, 1.32],
    [-1.05, 4.9, -0.45, 1.35, 1.1, 1.28],
    [0.15, 4.8, -1.05, 1.28, 1.08, 1.28],
  ]) {
    const core = natMesh(
      parent,
      canopyCoreGeo,
      coreMat,
      tx + cx,
      cy,
      tz + cz,
      sx,
      sy,
      sz,
      0xffffff,
      true,
    )
    core.rotation.y = variant + cx
  }

  const crownNodes = [
    [0, 5.85, 0, 2.3],
    [1.52, 5.05, 0.55, 1.95],
    [-1.48, 5.1, 0.7, 1.92],
    [0.55, 5.15, -1.52, 1.88],
    [-1.0, 4.95, -1.28, 1.85],
    [1.0, 4.65, 1.48, 1.78],
    [-1.58, 4.55, -0.35, 1.75],
    [1.58, 4.55, -0.65, 1.75],
    [0.0, 4.65, 1.58, 1.78],
    [0.85, 5.65, -0.75, 1.72],
    [-0.85, 5.6, 0.8, 1.72],
  ]
  for (let k = 0; k < crownNodes.length; k++) {
    const [ox, oy, oz, sc] = crownNodes[k]
    const rot = variant * 1.1 + k * 0.72
    const cx = ox * Math.cos(rot * 0.3) - oz * Math.sin(rot * 0.3)
    const cz = ox * Math.sin(rot * 0.3) + oz * Math.cos(rot * 0.3)
    const bq = natMesh(
      parent,
      bouquetGeo,
      foliageMat,
      tx + cx,
      oy + (k % 3) * 0.14,
      tz + cz,
      sc,
      sc * 0.84,
      sc,
      tints[k % tints.length],
      k < 4,
    )
    bq.rotation.set((k % 3 - 1) * 0.14, rot, (k % 2 - 0.5) * 0.12)
  }

  shadow(detail, tx, 0.19, tz, 7.2, 7.2)
}

// Authentic Ornate Heritage Kolkata Cast-Iron Double-Gooseneck Streetlamp with Warm Teardrop Lanterns!
function buildStreetLamp(parent, detail, lx, lz) {
  const lampMetal = 0x16292d
  const brass = 0xd6a64c
  // Fluted cast-iron colonial base + tapered column
  mesh(parent, lampBaseGeo, lampMetal, lx, 0.16, lz, 1, 1, 1)
  cyl(parent, brass, lx, 1.12, lz, 0.24, 0.08, 0.24)
  cyl(parent, brass, lx, 4.92, lz, 0.22, 0.08, 0.22)
  ball(parent, brass, lx, 5.38, lz, 0.16, 0.22, 0.16)
  // Twin gracefully arched gooseneck brackets + sculpted lantern hoods & frosted glowing globes!
  for (let side of [-1, 1]) {
    const arm = mesh(parent, lampArmGeo, lampMetal, lx, 0.16, lz, 1, 1, 1)
    arm.rotation.y = side < 0 ? Math.PI : 0
    arm.userData.noCastShadow = true
    const gx = lx + side * 0.92
    // Lantern crown hood + brass collar + warm frosted glass luminaire
    mesh(parent, domeGeo, lampMetal, gx, 5.38, lz, 0.42, 0.26, 0.42)
    cyl(parent, brass, gx, 5.36, lz, 0.38, 0.05, 0.38)
    const bulb = new T.Mesh(
      round,
      new T.MeshStandardMaterial({
        color: 0xfff0c8,
        emissive: 0xffc666,
        emissiveIntensity: 1.35,
        roughness: 0.2,
      }),
    )
    bulb.position.set(gx, 5.2, lz)
    bulb.scale.set(0.28, 0.34, 0.28)
    bulb.userData.noBatch = true
    parent.add(bulb)
    glow(detail, gx, 5.16, lz, 3.8, 0xffc466)
  }
}

// Synchronized 4-Way Kolkata Intersection Signal Phase Engine (24s cycle: 9.5s Green, 2.5s Amber per axis!)
export type SignalColor = 'green' | 'amber' | 'red'
export function getSignalState(time: number, ix: number, iz: number): {
  ew: SignalColor
  ns: SignalColor
  ewRem: number
  nsRem: number
} {
  const offset = (((Math.round(ix / 36) + Math.round(iz / 36)) % 4) + 4) % 4 * 3.0
  const cyc = ((time + offset) % 24 + 24) % 24
  if (cyc < 9.5) {
    return { ew: 'green', ns: 'red', ewRem: 9.5 - cyc, nsRem: 12.0 - cyc }
  }
  if (cyc < 12.0) {
    return { ew: 'amber', ns: 'red', ewRem: 12.0 - cyc, nsRem: 12.0 - cyc }
  }
  if (cyc < 21.5) {
    return { ew: 'red', ns: 'green', ewRem: 24.0 - cyc, nsRem: 21.5 - cyc }
  }
  return { ew: 'red', ns: 'amber', ewRem: 24.0 - cyc, nsRem: 24.0 - cyc }
}

// Sculpted 3D Kolkata Cantilever Traffic Signal Gantry with Hooded 3-Aspect Fresnel Lenses (Red / Amber / Green)!
function buildTrafficGantry(detail, x, z) {
  const gx = 10.65,
    gz = 10.65
  const ix = x + 18,
    iz = z + 18
  // Concrete footing + galvanized steel mast with yellow/black Kolkata safety bands
  cyl(detail, 0x8f989e, gx, 0.25, gz, 0.52, 0.36, 0.52)
  cyl(detail, 0x1e2b36, gx, 2.55, gz, 0.22, 4.5, 0.22)
  for (let b = 0; b < 4; b++) {
    cyl(detail, b % 2 ? 0x161e26 : 0xf5be2e, gx, 0.65 + b * 0.34, gz, 0.245, 0.3, 0.245)
  }
  // Curved overhead cantilever arm reaching out over the avenue + short side bracket for N-S signal head
  mesh(detail, signalArmGeo, 0x263542, gx, 0.15, gz, 1, 1, 1)
  rounded(detail, 0x263542, gx + 0.36, 3.85, gz, 0.68, 0.1, 0.1)

  const makeHead = (hx: number, hy: number, hz: number, rotY: number) => {
    const head = group(detail, hx, hy, hz)
    head.rotation.y = rotY
    head.userData.noBatch = true
    // Rounded matte-black aluminum housing + high-visibility Kolkata yellow backplate trim
    rounded(head, 0x141b22, 0, 0, 0, 0.44, 1.18, 0.28)
    rounded(head, 0xf2b924, 0, 0, -0.06, 0.52, 1.26, 0.06)

    const mkLens = (ly: number, offCol: number) => {
      // Sculpted overhanging anti-glare top visor hood over each lens!
      const visor = new T.Mesh(visorGeo, visorMat)
      visor.position.set(0, ly + 0.02, 0.22)
      visor.userData.noBatch = true
      head.add(visor)
      // Recessed domed Fresnel glass lens
      const mat = new T.MeshBasicMaterial({ color: offCol })
      const lens = new T.Mesh(round, mat)
      lens.position.set(0, ly, 0.145)
      lens.scale.set(0.22, 0.22, 0.1)
      lens.userData.noBatch = true
      head.add(lens)
      return lens
    }
    const red = mkLens(0.35, 0x2c0d0d)
    const amber = mkLens(0.0, 0x2e2209)
    const green = mkLens(-0.35, 0x0b2c1a)
    const halo = glow(head, 0, 0, 0.28, 1.85, 0x2cff82)
    return { red, amber, green, halo }
  }

  // Dual back-to-back synchronized heads (zero z-fighting, visible cleanly from all 4 approaches!)
  const ewHead = makeHead(gx - 0.15, 4.86, gz + 2.38, -Math.PI / 2)
  const ewHeadBack = makeHead(gx + 0.15, 4.86, gz + 2.38, Math.PI / 2)
  const nsHead = makeHead(gx + 0.56, 3.85, gz + 0.15, 0)
  const nsHeadBack = makeHead(gx + 0.56, 3.85, gz - 0.15, Math.PI)
  trafficSignalLights.push({
    ix,
    iz,
    ewHeads: [ewHead, ewHeadBack],
    nsHeads: [nsHead, nsHeadBack],
  })
}

function buildParkBlock(f, detail, x, z, idx) {
  parks.push({ x, z })
  // Lush green Maidan park lawn inside stone curb walls
  const lawn = box(f, 0x2e7542, 0, 0.21, 0, 21, 0.12, 21)
  lawn.material = new T.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
  lawn.userData.noBatch = true
  // Cross stone park paths
  box(f, 0xd8cdb8, 0, 0.25, 0, 21.2, 0.08, 3.0)
  box(f, 0xd8cdb8, 0, 0.25, 0, 3.0, 0.08, 21.2)
  // Central marble plaza & animated sparkling fountain
  cyl(f, 0xeee5d5, 0, 0.32, 0, 7.6, 0.18, 7.6)
  cyl(f, 0xf2ebde, 0, 0.65, 0, 5.2, 0.7, 5.2)
  cyl(f, 0x2cb7d4, 0, 0.85, 0, 4.4, 0.35, 4.4)
  cyl(f, 0xf5efe4, 0, 1.45, 0, 1.3, 1.5, 1.3)
  cyl(f, 0xeee6d6, 0, 2.2, 0, 2.4, 0.25, 2.4)
  const jet = cyl(f, 0x9cf8ff, 0, 2.95, 0, 0.42, 1.4, 0.42)
  jet.material = new T.MeshBasicMaterial({
    color: 0x9ef8ff,
    transparent: true,
    opacity: 0.72,
  })
  jet.userData.noBatch = true
  fountainJets.push({ jet, offset: idx * 1.1 })
  glow(detail, 0, 3.2, 0, 4.5, 0x7ef7ff)
  // Park benches + flowering corner hedges
  for (let side of [-1, 1]) {
    box(detail, 0x6f442c, side * 5.2, 0.62, 5.2, 2.2, 0.12, 0.65)
    box(detail, 0x6f442c, side * 5.2, 0.98, 5.45, 2.2, 0.52, 0.1)
    for (let leg of [-0.9, 0.9])
      box(detail, 0x16222c, side * 5.2 + leg, 0.4, 5.2, 0.1, 0.45, 0.6)
  }
  // White marble Victoria-style gazebo pavilion on alternating parks
  if (idx % 2 === 0) {
    cyl(f, 0xf7f2e8, 0, 3.9, 0, 4.2, 0.28, 4.2)
    mesh(f, domeGeo, 0xfaf6ee, 0, 4.0, 0, 4.0, 2.5, 4.0)
    cyl(f, gold, 0, 5.45, 0, 0.16, 0.7, 0.16)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      cyl(f, 0xf5eee2, Math.cos(a) * 1.75, 2.15, Math.sin(a) * 1.75, 0.24, 3.5, 0.24)
    }
  }
}

function buildKolkataLandmarks(streets) {
  // Waterfront stone promenade seawall + warm embankment bollards
  for (let a = 0; a < 120; a++) {
    let r = (a * Math.PI) / 60
    let sx = Math.sin(r) * 249.5,
      sz = Math.cos(r) * 249.5
    let wall = box(streets, 0xb8967d, sx, 1.5, sz, 13.4, 3.0, 1.2)
    wall.rotation.y = r
    let cap = box(streets, 0xf0e2cc, sx, 3.15, sz, 13.5, 0.34, 1.45)
    cap.rotation.y = r
  }
  // Grand Howrah-style cantilevered steel bridge across the western Hooghly River
  const bridge = group(city, -320, 0, -20)
  for (let side of [-1, 1]) {
    const z = side * 125
    for (let leg of [-1, 1]) {
      box(bridge, 0x9cb4c2, leg * 16, 46, z, 4.6, 92, 4.6)
    }
    box(bridge, 0x8ea6b5, 0, 86, z, 36, 5, 5)
    box(bridge, 0x8ea6b5, 0, 58, z, 34, 4, 4)
    box(bridge, 0x8ea6b5, 0, 28, z, 36, 4.5, 4.5)
    glow(bridge, 0, 94, z, 16, 0xff4238)
  }
  box(bridge, 0x5c7280, 0, 18, 0, 28, 3.5, 440)
  for (let i = -8; i <= 8; i++) {
    const z = i * 22
    const h = 24 + Math.cos((i / 8) * Math.PI * 0.5) * 56
    for (let leg of [-1, 1]) {
      box(bridge, 0x92aab8, leg * 15, 18 + h / 2, z, 1.8, h, 1.8)
    }
  }
  batch(bridge, false)

  // Traditional wooden Hooghly river boats gently bobbing outside the seawall
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.3
    const rad = 282 + (i % 3) * 28
    const boat = group(city, Math.cos(ang) * rad, -1.2, Math.sin(ang) * rad)
    boat.rotation.y = ang + Math.PI / 2
    rounded(boat, 0x704129, 0, 0.3, 0, 2.4, 0.9, 8.2)
    rounded(boat, 0xe8d5b5, 0, 1.15, -0.4, 2.0, 1.1, 3.8)
    glow(boat, 0, 1.5, 3.4, 2.8, 0xffcc6b)
    batch(boat, false)
    boat.userData = { baseY: -1.2, offset: i * 0.85, ang, rad }
    riverBoats.push(boat)
  }
}

export async function init() {
  // Yield one paint cycle so the animated splash screen renders smoothly first
  await new Promise((r) => setTimeout(r, 40))
  initHDRI(renderer, scene)
  initPlanarReflections(city, room)
  initPostPipeline(renderer)
  await R.init()
  world = new R.World({ x: 0, y: 0, z: 0 })
  let streets = group(city)

  // Dry-by-default PBR Kolkata Asphalt (smoothly turns wet & reflective ONLY during/after monsoon rain!)
  asphaltMat = new T.MeshStandardMaterial({
    map: road,
    normalMap: roadNormal,
    normalScale: new T.Vector2(0.75, 0.75),
    roughnessMap: null,
    roughness: 0.92,
    metalness: 0.03,
    envMapIntensity: 0.28,
  })
  let asphalt = new T.Mesh(new T.CircleGeometry(252, 160), asphaltMat)
  asphalt.rotation.x = -Math.PI / 2
  asphalt.receiveShadow = true
  city.add(asphalt)

  buildKolkataLandmarks(streets)

  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++)
      if (Math.hypot(i, j) < 6.61) points.push([i * 36, j * 36])
  points.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))

  let priority = [
    'C',
    'Ca',
    'H',
    'O',
    'Na',
    'Cl',
    'Fe',
    'Cu',
    'Mg',
    'Ag',
    'Zn',
    'N',
  ]
  let rows = [...db].sort(
    (a, b) =>
      (priority.indexOf(a.symbol) + 1 || 99) -
        (priority.indexOf(b.symbol) + 1 || 99) ||
      ((a.atomicNumber * 53) % 119) - ((b.atomicNumber * 53) % 119),
  )

  const pavingMat = new T.MeshStandardMaterial({
    map: paving,
    normalMap: pavingNormal,
    normalScale: new T.Vector2(0.75, 0.75),
    roughnessMap: pavingRoughness,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.75,
  })

  for (let [i, [x, z]] of points.entries()) {
    let d = rows[i],
      s = d?.symbol,
      gas = d?.groupBlock === 'noble gas',
      hot = ['alkali metal', 'halogen'].includes(d?.groupBlock),
      metal = d?.groupBlock?.includes('metal') && !hot,
      isPark = !d && i % 2 === 0
    let n = d
      ? gas
        ? 5 + (i % 6)
        : hot
          ? 40 + (i % 61)
          : 10 + (i % 16)
      : 4 + (i % 4)
    let f = group(city, x, 0, z),
      detail = group(city, x, 0, z),
      lod = group(city, x, 0, z)
    facades.push({ x, z, detail, f, lod })

    // Smooth Rounded-Corner Sandstone Sidewalk Slab (r = 3.2m street fillets!) + Sweeping Curved Kolkata Curbs
    let slab = new T.Mesh(roundedSlabGeo, pavingMat)
    slab.position.set(x, 0, z)
    slab.castShadow = false
    slab.receiveShadow = true
    slab.userData.noBatch = true
    streets.add(slab)
    if (!isPark) shadow(detail, 0, 0.19, 6.2, 23.5, 13.5)

    // Straight curb runs between rounded corners (-9.28 .. +9.28)
    for (let k = -4; k <= 4; k++)
      for (let j of [-1, 1]) {
        let c = k % 2 ? 0xc24335 : 0xf4e8d4
        rounded(streets, c, x + 2.04 * k, 0.14, z + j * 12.48, 2.02, 0.24, 0.2)
        rounded(streets, c, x + j * 12.48, 0.14, z + 2.04 * k, 0.2, 0.24, 2.02)
      }
    // Smoothly curving quarter-circle Kolkata red/cream corner kerbstones around all 4 rounded corners (exact tangent alignment, zero gaps!)
    const cr = 3.2,
      co = 9.28
    for (let sx of [-1, 1]) {
      for (let sz of [-1, 1]) {
        const cx = x + sx * co
        const cz = z + sz * co
        for (let seg = 0; seg < 8; seg++) {
          const t = (seg + 0.5) / 8
          const ang = t * (Math.PI / 2)
          const px = cx + sx * Math.cos(ang) * cr
          const pz = cz + sz * Math.sin(ang) * cr
          const tx = -sx * Math.sin(ang)
          const tz = sz * Math.cos(ang)
          const curbSeg = rounded(
            streets,
            seg % 2 ? 0xc24335 : 0xf4e8d4,
            px,
            0.14,
            pz,
            0.72,
            0.24,
            0.22,
          )
          curbSeg.rotation.y = Math.atan2(-tz, tx)
        }
      }
    }

    // Crisp road center dashes + white stop lines + dual zebra crossings
    for (let k = -2; k <= 2; k++) {
      box(streets, 0xffc642, x + k * 5.2, 0.015, z + 18, 2.8, 0.02, 0.14)
      box(streets, 0xffc642, x + 18, 0.015, z + k * 5.2, 0.14, 0.02, 2.8)
    }
    for (let k = -3; k <= 3; k++) {
      box(streets, 0xf2f4f7, x + k * 1.1, 0.016, z + 13.85, 0.54, 0.022, 2.15)
      if (i % 2 === 0)
        box(streets, 0xf2f4f7, x + 13.85, 0.016, z + k * 1.1, 2.15, 0.022, 0.54)
    }
    // Crisp intersection traffic stop lines right before zebra crossings on approaching lanes!
    if (Math.abs(x) <= 108 && Math.abs(z) <= 108) {
      box(streets, 0xf4f7fa, x + 11.4, 0.018, z + 20.2, 0.34, 0.022, 4.1)
      box(streets, 0xf4f7fa, x + 15.8, 0.018, z + 11.4, 4.1, 0.022, 0.34)
    }

    // Kolkata tram tracks, sleepers & overhead catenary arch along central boulevard
    if (z === 0) {
      for (let k of [-1, 1]) {
        box(streets, 0xb8ccd8, x, 0.026, 18 + k * 0.76, 36, 0.036, 0.12)
      }
      for (let t = -16; t <= 16; t += 4) {
        box(streets, 0x464f5a, x + t, 0.014, 18, 0.35, 0.02, 2.0)
      }
      if (Math.abs(x) <= 144) {
        cyl(streets, 0x1d2b36, x + 9.2, 3.8, 12.2, 0.16, 7.6, 0.16)
        rounded(streets, 0x1d2b36, x + 9.2, 7.45, 15.8, 0.14, 0.14, 7.2)
        box(streets, 0x3b5364, x, 7.35, 18.0, 36, 0.04, 0.04)
      }
    }

    // Sculpted 3D Hooded Cantilever Traffic Signals at all central & arterial intersections (synchronized E-W & N-S Red/Amber/Green!)
    if (Math.abs(x) <= 108 && Math.abs(z) <= 108) {
      buildTrafficGantry(detail, x, z)
      world.createCollider(
        R.ColliderDesc.cuboid(0.34, 2.4, 0.34).setTranslation(x + 10.65, 2.4, z + 10.65),
      )
    }

    if (isPark) {
      buildParkBlock(f, detail, x, z, i)
      // Central fountain collider keeps physics identical to buildings
      world.createCollider(R.ColliderDesc.cuboid(3.4, 2, 3.4).setTranslation(x, 2, z))
    } else {
      let accent = !d
        ? 0xcf723c
        : gas
          ? 0x29ecff
          : hot
            ? 0xff8a3d
            : metal
              ? 0x5be8c8
              : 0x62b4ff
      let col = d ? [0x214e68, 0x245c67, 0x3b4866, 0x3d6172][i % 4] : 0xcb773c
      const style = !d
        ? 'heritage'
        : gas
          ? 'cylinder'
          : hot
            ? 'industrial'
            : 'glass'

      facade(lod, i, n, !d, false, style)
      facade(f, i, n, !d, true, style)

      if (d) {
        let frame = 0x183044
        for (let side of [-1, 1]) {
          for (let a = 0; a < 13; a++)
            box(
              detail,
              frame,
              side * (2.65 + a * 0.57),
              0.91,
              7.91,
              0.058,
              1.54,
              0.09,
            )
          for (let y of [0.46, 1.63])
            box(detail, steel, side * 6.05, y, 7.93, 7, 0.062, 0.12)
          box(detail, 0xf2e4cc, side * 2.52, 1.66, 7.9, 0.44, 3.05, 0.5)
          box(detail, 0xc79246, side * 2.52, 3.2, 7.9, 0.56, 0.16, 0.56)
        }
        // Panoramic glass lift column
        let cabin = box(f, 0x69d8f4, -5, n * 1.7, 8.7, 2.34, n * 3.4, 0.38)
        cabin.material = new T.MeshStandardMaterial({
          color: 0x90ebff,
          opacity: 0.44,
          transparent: true,
          roughness: 0.08,
          metalness: 0.55,
        })
        for (let j of [-1, 1])
          box(f, chrome, -5 + j * 1.2, n * 1.7, 8.78, 0.11, n * 3.4, 0.14)
        for (let j = 0; j < Math.min(n, 14); j++)
          box(detail, steel, -5, j * 3.4, 8.92, 2.54, 0.13, 0.14)
        glow(detail, 0, 4.41, 8.2, 9.2, accent)

        if (gas) {
          // Noble gas dome observatory crown + luminous horizontal rings
          mesh(f, domeGeo, 0x67e8f9, 0, n * 3.4 + 0.2, 0, 11.5, 6.2, 11.5)
          cyl(f, accent, 0, n * 3.4 + 0.15, 0, 16.4, 0.34, 16.4)
        } else {
          // Stepped architectural crown + mechanical penthouse + glowing neon trim + AC units
          for (let k = 0; k < n; k++) {
            if (k % 2 === 0 || k === n - 1)
              box(f, k % 4 ? steel : cream, 0, 3.4 * (k + 1), 0, 16.55, 0.3, 15.55)
          }
          for (let j of [-4, -2, 0, 2, 4])
            box(f, 0x6f8799, j * 1.98, n * 1.7, 0, 0.19, n * 3.4, 15.46)
          for (let j of [-1, 1])
            for (let k of [-2, 0, 2])
              box(f, steel, j * 8.04, n * 1.7, k * 3.2, 0.32, n * 3.4, 0.24)
          box(f, steel, 0, n * 3.4 + 1.15, 0, 11.4, 2.3, 10.4)
          box(f, col, 0, n * 3.4 + 2.6, 0, 7.2, 1.3, 7.2)
          box(f, accent, 0, n * 3.4 + 0.2, 0, 16.8, 0.3, 15.8)
          if (hot) {
            // Dual industrial stacks for reactive alkali/halogen towers
            for (let sx of [-3.6, 3.6])
              cyl(f, 0x455361, sx, n * 3.4 + 3.8, -2.5, 1.3, 4.2, 1.3)
          }
          if (n >= 14) {
            const spireH = Math.min(19, 6 + n * 0.2)
            cyl(f, chrome, 0, n * 3.4 + 3.2 + spireH / 2, 0, 0.22, spireH, 0.22)
            if (i < 34) {
              const tip = glow(f, 0, n * 3.4 + 3.3 + spireH, 0, 4.4, 0xff3b30)
              beaconLights.push({ tip, offset: i * 0.9 })
            }
          }
        }
        box(f, 0x296078, -5, n * 1.7, 7.92, 2.34, n * 3.4, 1.24)
      } else {
        // Heritage Kolkata mansion cornice, clay roof parapet & terracotta water tank
        box(f, 0xf2dec0, 0, n * 3.4 + 0.35, 0, 16.8, 0.65, 15.8)
        box(f, 0xb8563c, 0, n * 3.4 + 0.95, 0, 16.4, 0.55, 15.4)
        cyl(f, 0x22303c, 4.2, n * 3.4 + 2.1, -3.5, 2.2, 2.0, 2.2)
        for (let side of [-1, 1]) {
          box(f, 0xf2dec0, side * 7.9, n * 1.7, 7.55, 0.5, n * 3.4, 0.4)
          box(f, 0xf2dec0, side * 7.9, n * 1.7, -7.55, 0.5, n * 3.4, 0.4)
        }
      }

      // Solid Ground-Floor Architectural Plinth Wall, Smooth Cylindrical Corner Columns & Beveled Entrance Portico!
      const plinthCol = !d ? 0x8e563b : hot ? 0x2a343f : 0x1b3449
      const trimCol = !d ? 0xf2dec0 : 0x8daec2
      rounded(f, plinthCol, 0, 1.72, -7.56, 16.45, 3.38, 0.44)
      for (let side of [-1, 1]) {
        rounded(f, plinthCol, side * 8.12, 1.72, 0, 0.44, 3.38, 15.48)
        rounded(f, plinthCol, side * 5.28, 1.72, 7.62, 5.75, 3.38, 0.44)
        // Smooth cylindrical rounded architectural corner columns rising full building height (zero harsh boxy corners!)
        cyl(f, trimCol, side * 8.08, n * 1.7 + 0.17, 7.56, 0.78, n * 3.4, 0.78)
        cyl(f, trimCol, side * 8.08, n * 1.7 + 0.17, -7.56, 0.78, n * 3.4, 0.78)
        rounded(f, trimCol, side * 8.2, 3.44, 0, 0.56, 0.22, 15.68)
      }
      rounded(f, trimCol, 0, 3.44, -7.64, 16.68, 0.22, 0.56)
      // Smooth beveled sandstone entrance threshold step + rounded overhanging canopy
      rounded(f, 0xd8cdb8, 0, 0.24, 8.2, 5.2, 0.22, 1.35)
      rounded(f, cream, 0, 3.36, 8.05, 7.2, 0.36, 2.65)
      rounded(f, 0x1e364a, 0, 3.18, 8.05, 6.8, 0.1, 2.4)
      // 100% Solid Building Wall Physics Colliders (matches full exterior wall + corner buttresses + lift shaft!)
      world.createCollider(
        R.ColliderDesc.cuboid(8.36, 6, 7.98).setTranslation(x, 4, z),
      )
      buildingBounds.push({ x, z, hx: 8.36, hz: 7.98 })
      if (d) {
        // Solid collider for protruding panoramic glass lift column
        world.createCollider(
          R.ColliderDesc.cuboid(1.42, 6, 0.85).setTranslation(x - 5, 4, z + 8.35),
        )
        buildingBounds.push({ x: x - 5, z: z + 8.35, hx: 1.42, hz: 0.85 })
      }
    }

    // (Tree planter & shop colliders are created cleanly alongside their aligned visual meshes below!)

    if (d) {
      let items = [
        ...new Set([
          s,
          ...cases
            .flatMap((r) => [
              r[3] === s ? r[4] : null,
              r[5] === s ? r[6] : null,
            ])
            .filter(Boolean),
          ...(extra[s] || []),
        ]),
      ]
      let t = { ...d, x, z, n, items, i, gas }
      towers.push(t)
      sign(
        detail,
        '[' + s + ']  ' + d.name.toUpperCase(),
        0,
        4.46,
        8.0,
        7.6,
        1.65,
        '#071b2d',
        hot ? '#ffae66' : gas ? '#6ef7ff' : '#69ffe2',
        512,
      )
      let gate = [-1, 1].map((j) => {
        const door = box(detail, 0x12384e, j * 0.89, 1.63, 7.83, 1.72, 2.96, 0.14)
        door.material = new T.MeshPhysicalMaterial({
          color: 0x16445c,
          emissive: 0x0a2b3d,
          emissiveIntensity: 0.45,
          roughness: 0.12,
          metalness: 0.55,
          clearcoat: 0.85,
        })
        door.userData.noBatch = true
        return door
      })
      gates.push(gate)
      box(detail, 0x16263b, 2.19, 1.57, 8.13, 0.44, 0.74, 0.22)
      sign(
        detail,
        '1 2 3|4 5 6|7 8 9|• 0 ✓',
        2.19,
        1.57,
        8.26,
        0.4,
        0.65,
        '#071a2b',
        '#69ffe2',
        128,
      )
      for (let side of [-1, 1]) {
        box(detail, chrome, side * 1.95, 1.58, 7.92, 0.1, 2.86, 0.16)
        glow(detail, side * 1.95, 2.98, 8.18, 0.95, 0xffbe54)
      }
      sign(
        detail,
        'ATOMIC ARCHIVE   /   ' + s + '   •   ' + n + ' LEVELS',
        0,
        3.12,
        9.34,
        5.9,
        0.42,
        '#0f2437',
        '#ffde9e',
      )
    }

    if (i < shops.length) {
      const isFood = i < 35
      let c = isFood
        ? i < 10
          ? 0xa82e24
          : i < 27
            ? 0x1d5f69
            : 0xc95a22
        : 0x1d6682
      // Detailed Kolkata roadside restaurant / café kiosk with rounded beveled counter, glass showcase & seating!
      rounded(detail, 0xf2e4cc, 6, 1.58, 8.2, 4.1, 2.85, 0.38)
      rounded(detail, c, 6, 0.88, 9.0, 4.0, 1.4, 1.75)
      rounded(detail, 0xf5e3c4, 6, 1.56, 9.85, 4.15, 0.16, 0.64)
      // Translucent glass food showcase with glowing display trays, brass biryani handis & tea kettle
      if (isFood) {
        foodShops.push({ i, name: shops[i], x: x + 6, z: z + 10.5, tx: x, tz: z })
        const caseGlass = box(detail, 0xbef5ff, 6, 1.88, 9.55, 2.6, 0.52, 0.54)
        caseGlass.material = new T.MeshStandardMaterial({
          color: 0xd8f8ff,
          roughness: 0.1,
          metalness: 0.3,
          transparent: true,
          opacity: 0.34,
        })
        caseGlass.userData.noBatch = true
        // Warm brass Biryani handis, sweet platters & chai kettle inside counter
        cyl(detail, 0xe8a830, 5.15, 1.78, 9.55, 0.46, 0.36, 0.46)
        ball(detail, 0xd43a24, 5.15, 1.98, 9.55, 0.42, 0.16, 0.42)
        for (let k = 0; k < 4; k++) {
          box(detail, k % 2 ? 0xf6c95e : 0xe87b48, 5.8 + k * 0.44, 1.7, 9.56, 0.34, 0.14, 0.34)
        }
        cyl(detail, chrome, 7.6, 1.78, 9.45, 0.26, 0.34, 0.26)
        // Sidewalk outdoor café bistro table + 2 chairs with backrests + wooden menu chalkboard easel!
        cyl(detail, 0x5c3624, 9.15, 0.88, 9.65, 0.88, 0.08, 0.88)
        cyl(detail, 0x16222c, 9.15, 0.46, 9.65, 0.1, 0.78, 0.1)
        cyl(detail, 0x16222c, 9.15, 0.12, 9.65, 0.48, 0.06, 0.48)
        for (let st of [-0.62, 0.62]) {
          cyl(detail, 0x8c5132, 9.15 + st, 0.56, 9.65, 0.34, 0.07, 0.34)
          cyl(detail, 0x16222c, 9.15 + st, 0.3, 9.65, 0.07, 0.48, 0.07)
          rounded(detail, 0x734026, 9.15 + st * 1.24, 0.82, 9.65, 0.06, 0.42, 0.32)
        }
        // Standing sidewalk A-frame chalkboard menu easel beside counter
        const easel = rounded(detail, 0x543220, 3.65, 0.72, 10.1, 0.56, 0.92, 0.12)
        easel.rotation.x = -0.18
        sign(detail, 'TODAY’S|MENU|★', 3.65, 0.74, 10.19, 0.46, 0.74, '#13241f', '#ffde8a', 128).rotation.x = -0.18
        // Friendly 3D shopkeeper standing clearly visible behind the serving counter
        if (i < 22) {
          const vendor = human(detail, false, i % 2 ? 0xf3e4c6 : 0xffb84d)
          vendor.position.set(6, 0.52, 9.05)
          vendor.scale.setScalar(0.92)
          vendor.userData.noBatch = true
        }
        // Bright clean OPEN · MENU CARD badge below main signboard
        sign(
          detail,
          'OPEN  ·  MENU CARD',
          6,
          1.22,
          10.18,
          2.25,
          0.32,
          '#0d281f',
          '#69ffe2',
          256,
        )
      }
      // Raised sloped striped canopy awning + warm hanging cafe bulbs + bold restaurant signboard
      box(detail, cream, 6, 3.06, 9.1, 4.4, 0.16, 2.95)
      sign(
        detail,
        shops[i],
        6,
        2.74,
        10.58,
        4.35,
        0.64,
        isFood ? (i < 10 ? '#781d16' : '#124652') : '#113c52',
        '#fff2c4',
        512,
      )
      for (let j = 0; j < 12; j++)
        box(
          detail,
          j % 2 ? cream : c,
          3.95 + j * 0.365,
          3.16,
          9.35,
          0.365,
          0.09,
          3.05,
        ).rotation.x = 0.16
      for (let j of [-1, 1]) {
        cyl(detail, chrome, 6 + j * 1.92, 2.32, 9.75, 0.065, 1.55, 0.065)
        ball(detail, 0xffe49c, 6 + j * 1.15, 2.86, 10.1, 0.16, 0.18, 0.16)
      }
      glow(detail, 6, 2.55, 10.15, 4.2, isFood ? 0xffc660 : 0x76e0ff)
      // Solid static collider around the shop kiosk so nobody clips into the counter!
      world.createCollider(
        R.ColliderDesc.cuboid(2.15, 1.6, 1.05).setTranslation(x + 6, 1.6, z + 9.0),
      )
    }

    for (let j of [-1, 1]) {
      buildTree(f, detail, 9.6 * j, 9.5, i + (j > 0 ? 1 : 0))
      // Solid tree planter collider aligned with rounded sidewalk inset!
      world.createCollider(
        R.ColliderDesc.cuboid(0.95, 1.8, 0.95).setTranslation(x + 9.6 * j, 1.8, z + 9.5),
      )
    }

    // Ornate Heritage Kolkata Cast-Iron Double-Gooseneck Streetlamps along both avenues
    buildStreetLamp(f, detail, -7.8, 11.45)
    buildStreetLamp(f, detail, 11.45, -7.8)

    if (d) gates[i].forEach((m) => detail.remove(m))
    batch(detail, false)
    if (d) detail.add(...gates[i])
    batch(f, true)

    if (i < 42) {
      const npcOutfits: AgentOutfit[] = ['heritage', 'blazer', 'street', 'trench', 'heritage', 'blazer']
      const npcGlasses: AgentGlasses[] = ['none', 'wayfarer', 'none', 'aviator', 'none', 'none']
      let npc = human(
        city,
        false,
        [0xca4541, 0xffc563, 0x009899, 0xcad3e5, 0x5c72b8, 0xd87b3e][i % 6],
        false,
        false,
        {
          gender: i % 2 === 0 ? 'female' : 'male',
          outfit: npcOutfits[i % npcOutfits.length],
          glasses: npcGlasses[i % npcGlasses.length],
          palette: (i + 1) % AGENT_PALETTES.length,
        },
      )
      people.push({ npc, x, z, i })
    }
  }

  batch(streets, false)
  world.step()

  // Authentic Kolkata Fleet Mix: Yellow Taxi, Rapido, Uber, Ola, Yatri Sathi, Uber Moto, Street Bike & Private Cars!
  const kolkataFleet: [string, string][] = [
    ['Taxi', 'Yellow Taxi'],
    ['Bike', 'Rapido'],
    ['Car', 'Uber'],
    ['Car', 'Yatri Sathi'],
    ['Car', 'Ola'],
    ['Bike', 'Uber Moto'],
    ['Taxi', 'Yellow Taxi'],
    ['Bike', 'Rapido'],
    ['Car', 'Private Car'],
    ['Bike', 'Street Bike'],
    ['Car', 'Uber'],
    ['Taxi', 'Yellow Taxi'],
  ]
  for (let i = 0; i < 48; i++) {
    let [type, brandKey] = kolkataFleet[i % kolkataFleet.length]
    let m = car(city, type, brandKey)
    if (i === 0) {
      // Iconic Kolkata Yellow Taxi stand parked cleanly alongside College Street curb (zero curb overlap & clear of driving lane!)
      m.position.set(-5.2, 0, 13.72)
      m.rotation.y = Math.PI / 2
      m.userData.axis = 'x'
      m.userData.dir = 1
      m.userData.stand = true
    } else if (i === 1) {
      // Iconic bright yellow-black Rapido Bike Taxi stand tucked cleanly along curb
      m.position.set(3.8, 0, 13.52)
      m.rotation.y = -Math.PI / 2
      m.userData.axis = 'x'
      m.userData.dir = -1
      m.userData.stand = true
    } else if (i === 2) {
      // Live Uber cab cruising smoothly down College Street
      m.position.set(-16, 0, 20.2)
      m.userData.axis = 'x'
      m.userData.dir = 1
    } else if (i < 28) {
      const dir = i % 2 ? 1 : -1
      const laneZ = 18 + 36 * (((i + 3) % 7) - 3) + (dir > 0 ? 2.2 : -2.2)
      const startX = ((i * 53) % 340) - 170
      m.position.set(startX, 0, laneZ)
      m.userData.axis = 'x'
      m.userData.dir = dir
    } else {
      const dir = i % 2 ? 1 : -1
      const laneX = 18 + 36 * (((i - 28) % 7) - 3) + (dir > 0 ? -2.2 : 2.2)
      const startZ = ((i * 59) % 340) - 170
      m.position.set(laneX, 0, startZ)
      m.userData.axis = 'z'
      m.userData.dir = dir
    }
    traffic.push(m)
  }
}

const cuboids = new Map()
export function allowed(x, z, r) {
  if (Math.hypot(x, z) >= 247 - r) return false
  // Fast deterministic solid building wall check (zero tunneling even at high speed!)
  for (let i = 0; i < buildingBounds.length; i++) {
    const b = buildingBounds[i]
    if (Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r) {
      return false
    }
  }
  let shape = cuboids.get(r)
  if (!shape) {
    shape = new R.Cuboid(r, 1, r)
    cuboids.set(r, shape)
  }
  return !world.intersectionWithShape(
    { x, y: 1, z },
    { x: 0, y: 0, z: 0, w: 1 },
    shape,
  )
}

// ---- High-Security Reinforced Interior Element Storage Vault ----
const shell = group(room)
const labFloorMesh = box(shell, 0x3b5468, 0, -0.1, 0, 14.4, 0.24, 14.4)
labFloorMesh.material = new T.MeshStandardMaterial({
  map: labFloor,
  normalMap: labFloorNormal,
  normalScale: new T.Vector2(0.65, 0.65),
  roughnessMap: labFloorRoughness,
  roughness: 1.0,
  metalness: 0.34,
  envMapIntensity: 1.35,
})
labFloorMesh.userData.noBatch = true

// Hazard safety border around the central Element Storage Bay floor
const hazardMat = new T.MeshStandardMaterial({
  map: hazardTex,
  roughness: 0.45,
  metalness: 0.18,
})
for (const [hx, hz, hw, hd] of [
  [0, -4.15, 4.6, 0.32],
  [0, 0.15, 4.6, 0.32],
  [-2.15, -2.0, 0.32, 4.6],
  [2.15, -2.0, 0.32, 4.6],
]) {
  const hm = new T.Mesh(new T.BoxGeometry(hw, 0.03, hd), hazardMat)
  hm.position.set(hx, 0.025, hz)
  hm.receiveShadow = true
  hm.userData.noBatch = true
  shell.add(hm)
}

// Solid Coffered Structural Ceiling with Steel Beams & Recessed Skylight Panels
box(shell, 0x0d1926, 0, 5.25, 0, 14.8, 0.42, 14.8)
for (let bx of [-4.4, 0, 4.4]) {
  box(shell, 0x1b2e40, bx, 4.94, 0, 0.36, 0.26, 13.8)
}
for (let bz of [-4.2, 0.4, 4.6]) {
  box(shell, 0x1b2e40, 0, 4.94, bz, 13.8, 0.26, 0.36)
}
for (let lx of [-3.4, 0, 3.4]) {
  for (let lz of [-3.2, 2.2]) {
    box(shell, 0x9cfdf4, lx, 5.02, lz, 2.2, 0.05, 1.0)
  }
}

const vaultWallMat = new T.MeshStandardMaterial({
  map: vaultWallTex,
  normalMap: vaultWallNormal,
  normalScale: new T.Vector2(0.9, 0.9),
  roughnessMap: vaultWallRoughness,
  roughness: 1.0,
  metalnessMap: vaultWallMetalness,
  metalness: 0.88,
  envMapIntensity: 1.35,
})
const telemetryMat = new T.MeshBasicMaterial({
  map: telemetryTex,
  toneMapped: false,
})

const vaultAccentMats: T.MeshBasicMaterial[] = []
function makeAccentStrip(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const mat = new T.MeshBasicMaterial({ color: 0x2df0e5 })
  vaultAccentMats.push(mat)
  const m = new T.Mesh(cube, mat)
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  m.userData.noBatch = true
  parent.add(m)
  return m
}

export const posters = []
for (let i = 0; i < 4; i++) {
  let p = group(shell)
  p.rotation.y = (i * Math.PI) / 2
  // Thick solid textured armored vault wall (0.72m deep — zero clipping or light leak!)
  const wallMesh = new T.Mesh(new T.BoxGeometry(14.4, 5.2, 0.72), vaultWallMat)
  wallMesh.position.set(0, 2.55, -7.02)
  wallMesh.receiveShadow = true
  wallMesh.userData.noBatch = true
  p.add(wallMesh)

  // Glowing perimeter vault LED strips + armored steel baseboard + reinforced pilasters
  makeAccentStrip(p, 0, 4.76, -6.62, 13.6, 0.08, 0.09)
  makeAccentStrip(p, 0, 0.58, -6.63, 13.6, 0.05, 0.07)
  box(p, 0x273e52, 0, 0.27, -6.58, 13.8, 0.54, 0.22)
  // Heavy angled corner vault buttress
  box(p, 0x132536, -6.52, 2.55, -6.52, 0.88, 5.1, 0.88)
  box(p, 0x45637a, -6.12, 2.55, -6.12, 0.14, 5.1, 0.14)

  if (i === 0) {
    // BACK ELEMENT STORAGE WALL (directly behind the specimen vault pedestal!)
    // Sculpted Armored Containment Blast-Arch Alcove
    box(p, 0x102030, 0, 2.55, -6.48, 5.6, 4.8, 0.36)
    for (let sx of [-2.65, 2.65]) {
      box(p, 0x2b465e, sx, 2.55, -6.28, 0.52, 4.9, 0.58)
      // Vertical glowing Cryo-Coolant Containment Pipe + Glass Jacket
      const tubeCore = makeAccentStrip(p, sx * 0.78, 2.5, -6.26, 0.16, 3.85, 0.16)
      tubeCore.scale.set(0.14, 3.8, 0.14)
      const tubeGlass = new T.Mesh(
        new T.CylinderGeometry(0.17, 0.17, 3.9, 12),
        new T.MeshPhysicalMaterial({
          color: 0xbef5ff,
          transparent: true,
          opacity: 0.28,
          roughness: 0.08,
        }),
      )
      tubeGlass.position.set(sx * 0.78, 2.5, -6.26)
      tubeGlass.userData.noBatch = true
      p.add(tubeGlass)
      for (let cy of [0.65, 2.5, 4.35]) {
        cyl(p, gold, sx * 0.78, cy, -6.26, 0.38, 0.16, 0.38)
      }
    }
    // Armored overhead Vault Header Beam + Backlit Containment Label
    box(p, 0x233b50, 0, 4.64, -6.24, 5.8, 0.44, 0.56)
    sign(
      p,
      'ELEMENT CONTAINMENT VAULT',
      0,
      4.64,
      -5.94,
      4.4,
      0.34,
      '#061726',
      '#6effe4',
      384,
    )
    // Recessed Glowing Spectroscopy Telemetry Monitor on left flank of storage wall
    box(p, 0x102030, -4.55, 2.65, -6.48, 2.35, 1.85, 0.24)
    const mon = new T.Mesh(new T.PlaneGeometry(2.1, 1.6), telemetryMat)
    mon.position.set(-4.55, 2.65, -6.34)
    mon.userData.noBatch = true
    p.add(mon)
  } else if (i === 1 || i === 3) {
    // SIDE STORAGE WALLS: Reinforced Specimen Locker Cabinets flanking the Lab Poster!
    for (let sx of [-4.65, 4.65]) {
      box(p, 0x162b3d, sx, 1.75, -6.28, 1.85, 3.4, 0.62)
      box(p, 0x2a455c, sx, 3.52, -6.24, 1.96, 0.16, 0.7)
      // Glowing tinted sample cabinet glass door + chrome handle
      const cabGlass = new T.Mesh(
        new T.PlaneGeometry(1.48, 2.45),
        new T.MeshPhysicalMaterial({
          color: 0x3ad6e8,
          emissive: 0x0b3a4a,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.36,
          roughness: 0.1,
        }),
      )
      cabGlass.position.set(sx, 1.9, -5.95)
      cabGlass.userData.noBatch = true
      p.add(cabGlass)
      for (let sy of [1.2, 1.9, 2.6]) {
        box(p, 0x456b82, sx, sy, -6.18, 1.44, 0.06, 0.36)
        cyl(p, 0x58ffdc, sx - 0.35, sy + 0.18, -6.16, 0.14, 0.28, 0.14)
        cyl(p, 0xffc857, sx + 0.32, sy + 0.16, -6.16, 0.14, 0.24, 0.14)
      }
      box(p, chrome, sx + 0.68, 1.85, -5.92, 0.05, 0.42, 0.08)
    }
  }

  let m = sign(
    p,
    'LAB',
    i === 0 ? 0 : i === 2 ? -3.4 : 0,
    i === 0 ? 2.68 : 2.74,
    i === 0 ? -6.26 : -6.58,
    i === 0 ? 3.55 : i % 2 ? 6.6 : 4.8,
    i === 0 ? 2.45 : 2.65,
    '#081e33',
    '#6effe4',
    512,
  )
  posters.push(m)
  if (i === 2) {
    // Reinforced Street Exit / Lift Blast Doors on front entry wall
    box(p, 0x263f54, 2.2, 1.98, -6.5, 3.65, 4.0, 0.42)
    box(p, steel, 2.2, 1.94, -6.34, 3.25, 3.82, 0.22)
    box(p, dark, 2.2, 1.9, -6.2, 0.09, 3.8, 0.08)
    sign(p, 'STREET / LIFT', 2.2, 4.22, -6.35, 3.2, 0.6, '#082035', '#70ffe6', 256)
  } else if (i === 0) {
    // Compact lift control keypad console on right flank of back storage wall
    box(p, 0x162b3d, 4.55, 2.0, -6.38, 2.2, 3.8, 0.42)
    box(p, steel, 4.55, 1.94, -6.22, 1.86, 3.55, 0.16)
    box(p, dark, 4.55, 1.9, -6.12, 0.08, 3.5, 0.06)
    sign(p, 'LIFT', 4.55, 4.18, -6.28, 2.1, 0.56, '#082035', '#70ffe6', 256)
  }
}

// Heavy Armored Octagonal Element Storage Pedestal Console
cyl(shell, 0x142434, 0, 0.58, -2, 2.15, 1.16, 2.15)
cyl(shell, 0x243e54, 0, 0.18, -2, 2.46, 0.34, 2.46)
cyl(shell, gold, 0, 1.18, -2, 2.12, 0.07, 2.12)
cyl(shell, 0x2de8dc, 0, 1.24, -2, 1.98, 0.06, 1.98)
makeAccentStrip(shell, 0, 0.62, -0.94, 0.9, 0.14, 0.12)
batch(shell, false)

const labHalo = new T.Mesh(
  new T.TorusGeometry(1.22, 0.028, 8, 42),
  new T.MeshBasicMaterial({ color: 0x45fff0, transparent: true, opacity: 0.66 }),
)
labHalo.rotation.x = Math.PI / 2
labHalo.position.set(0, 1.32, -2)
const labHalo2 = new T.Mesh(
  new T.TorusGeometry(0.96, 0.018, 8, 36),
  new T.MeshBasicMaterial({ color: 0xffcc58, transparent: true, opacity: 0.6 }),
)
labHalo2.rotation.x = Math.PI / 2
labHalo2.position.set(0, 1.62, -2)
// Translucent Holographic Containment Glass Cylinder around the stored specimen
const vaultShield = new T.Mesh(
  new T.CylinderGeometry(1.16, 1.16, 2.2, 24, 1, true),
  new T.MeshBasicMaterial({
    color: 0x45fff0,
    transparent: true,
    opacity: 0.11,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
)
vaultShield.position.set(0, 2.34, -2)
// Volumetric Skylight Light Shaft Cones streaming down over the Element Containment Pedestal!
const vaultShaftMat = new T.MeshBasicMaterial({
  color: 0x58ffdc,
  transparent: true,
  opacity: 0.065,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
  depthWrite: false,
})
const vaultShaft = new T.Mesh(
  new T.CylinderGeometry(1.15, 2.35, 4.95, 24, 1, true),
  vaultShaftMat,
)
vaultShaft.position.set(0, 2.52, -2)
room.add(labHalo, labHalo2, vaultShield, vaultShaft)

export function themeVault(accentHex: number, alert = false) {
  const col = alert ? 0xff4532 : accentHex
  activeVaultAccent = col
  for (const m of vaultAccentMats) m.color.setHex(col)
  ;(labHalo.material as T.MeshBasicMaterial).color.setHex(col)
  ;(vaultShield.material as T.MeshBasicMaterial).color.setHex(col)
  ;(vaultShield.material as T.MeshBasicMaterial).opacity = alert ? 0.18 : 0.1
  vaultShaftMat.color.setHex(col)
  vaultShaftMat.opacity = alert ? 0.1 : 0.065
  vaultSpot.color.setHex(alert ? 0xffa898 : 0xdafbff)
}

export const jar = group(room, 0, 1.25, -2),
  fluid = cyl(jar, 0x1bafcc, 0, 0.39, 0, 0.76, 0.75, 0.76)
fluid.material = fluid.material.clone()
for (let [y, r, h] of [
  [0.52, 0.86, 1],
  [1.16, 0.41, 0.42],
]) {
  let m = cyl(jar, 0xb1edff, 0, y, 0, r, h, r)
  m.material = new T.MeshPhysicalMaterial({
    color: 0xc3ecff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    iridescence: 0.52,
    envMapIntensity: 1.55,
  })
}
cyl(jar, gold, 0, 1.39, 0, 0.52, 0.17, 0.52)
export const tag = sign(
  jar,
  '',
  0,
  0.54,
  0.445,
  0.77,
  0.35,
  '#f2efdb',
  '#0a273a',
  256,
)

// Sleek translucent holographic waypoint marker (ground ring + soft vertical beam + spinning floating diamond!)
export const beacon = group(city)
const beaconRay = new T.Mesh(
  new T.CylinderGeometry(0.24, 0.42, 34, 16, 1, true),
  new T.MeshBasicMaterial({
    color: 0x58ffdc,
    transparent: true,
    opacity: 0.14,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
)
beaconRay.position.y = 17
const beaconRing = new T.Mesh(
  new T.TorusGeometry(0.96, 0.042, 8, 36),
  new T.MeshBasicMaterial({
    color: 0x58ffdc,
    transparent: true,
    opacity: 0.72,
    blending: T.AdditiveBlending,
  }),
)
beaconRing.rotation.x = Math.PI / 2
beaconRing.position.y = 0.08
const beaconRingInner = new T.Mesh(
  new T.TorusGeometry(0.62, 0.026, 8, 32),
  new T.MeshBasicMaterial({
    color: 0xffcf5a,
    transparent: true,
    opacity: 0.65,
    blending: T.AdditiveBlending,
  }),
)
beaconRingInner.rotation.x = Math.PI / 2
beaconRingInner.position.y = 0.12
const beaconDiamond = new T.Mesh(
  new T.OctahedronGeometry(0.32, 0),
  new T.MeshBasicMaterial({
    color: 0x69ffe2,
    transparent: true,
    opacity: 0.85,
  }),
)
beaconDiamond.position.y = 2.65
beacon.add(beaconRay, beaconRing, beaconRingInner, beaconDiamond)

export const aerial = new T.OrthographicCamera(-270, 270, 270, -270, 0.1, 1800)
aerial.position.set(0, 860, 0)
aerial.up.set(0, 0, -1)
aerial.lookAt(0, 0, 0)
export function overhead() {
  const a = cam.aspect
  aerial.left = -280 * Math.max(1, a)
  aerial.right = -aerial.left
  aerial.top = 280 / Math.min(1, a)
  aerial.bottom = -aerial.top
  aerial.updateProjectionMatrix()
  return aerial
}

const bottle = group(jar),
  solids = group(jar),
  gasJar = group(jar),
  rack = group(jar)
for (let o of [...jar.children]) if (o !== tag && o.isMesh) bottle.add(o)

function glassBody(parent, x, y, r, h) {
  let m = cyl(parent, 0x99eeff, x, y, 0, r, h, r)
  m.material = new T.MeshPhysicalMaterial({
    color: 0xa4e2ff,
    roughness: 0.1,
    transparent: true,
    opacity: 0.24,
  })
  return m
}
glassBody(solids, 0, 0.65, 1.1, 1.3)
cyl(solids, steel, 0, 0.04, 0, 1.25, 0.08, 1.25)
cyl(solids, steel, 0, 1.31, 0, 1.1, 0.06, 1.1)
cyl(solids, dark, 0, 1.41, 0, 0.17, 0.18, 0.17)
let pieces = []
for (let i = 0; i < 7; i++) {
  let m = box(
    solids,
    0xd9dfe2,
    0.29 * Math.sin(i * 3),
    0.21 + i * 0.084,
    0.22 * Math.cos(i * 3),
    0.32,
    0.24,
    0.25,
  )
  m.rotation.y = i
  m.rotation.z = i * 0.25
  m.material = m.material.clone()
  pieces.push(m)
}
cyl(gasJar, steel, 0, 0.72, 0, 0.78, 1.31, 0.78)
ball(gasJar, steel, 0, 1.32, 0, 0.78, 0.46, 0.78)
cyl(gasJar, dark, 0, 1.57, 0, 0.23, 0.19, 0.23)
box(gasJar, gold, 0, 1.7, 0, 0.42, 0.08, 0.13)
for (let y of [0.17, 1.14]) cyl(gasJar, dark, 0, y, 0, 0.8, 0.14, 0.8)
for (let i = -1; i <= 1; i++) {
  glassBody(rack, i * 0.41, 0.85, 0.31, 1.48)
  cyl(rack, 0x26a7bd, i * 0.41, 0.59, 0, 0.267, 0.75, 0.267)
  cyl(rack, cream, i * 0.41, 1.63, 0, 0.34, 0.14, 0.34)
}
box(rack, dark, 0, 0.13, 0, 1.51, 0.21, 0.6)
box(rack, steel, 0, 0.95, 0, 1.51, 0.1, 0.54)
for (let i of [-1, 1]) box(rack, steel, 0.71 * i, 0.57, 0, 0.07, 0.89, 0.41)

export function vessel(state, a) {
  let st = state.toLowerCase()
  solids.visible = st.includes('solid')
  rack.visible = st.includes('aqueous')
  gasJar.visible = st.includes('gas')
  bottle.visible = !solids.visible && !rack.visible && !gasJar.visible
  tag.position.y = 0.85
  tag.position.z = solids.visible ? 0.575 : 0.45
  tag.scale.x = 1.23
  for (let m of pieces)
    m.material.color.set(
      {
        Cu: 0xad6031,
        Au: 0xe7bd30,
        Fe: 0x777b88,
        CuO: 0x232834,
        'Fe₂O₃': 0xb54225,
      }[a] || 0xe3ecf0,
    )
}

export function animateEnvironment(now, inside) {
  windUniform.value = now
  if (inside) {
    labHalo.rotation.z = now * 0.65
    labHalo.position.y = 1.32 + Math.sin(now * 2.2) * 0.04
    labHalo2.rotation.z = -now * 0.9
    labHalo2.position.y = 1.56 + Math.cos(now * 2.4) * 0.05
    vaultShaft.rotation.y = now * 0.22
    vaultShaftMat.opacity = 0.055 + Math.sin(now * 1.9) * 0.018
    return
  }
  beaconDiamond.rotation.y = now * 1.9
  beaconDiamond.position.y = 2.65 + Math.sin(now * 3.2) * 0.22
  const ringPulse = 1 + Math.sin(now * 3.4) * 0.08
  beaconRing.scale.setScalar(ringPulse)
  beaconRingInner.rotation.z = -now * 1.4
  for (let sp of cloudSprites) {
    const a = sp.userData.angle + now * sp.userData.speed
    sp.position.x = Math.cos(a) * sp.userData.rad
    sp.position.z = Math.sin(a) * sp.userData.rad
  }
  for (let b of beaconLights) {
    b.tip.visible = Math.sin(now * 3.1 + b.offset) > 0.25
  }
  for (let s of trafficSignalLights) {
    const st = getSignalState(now, s.ix, s.iz)
    const paintHead = (h: any, col: SignalColor) => {
      h.red.material.color.setHex(col === 'red' ? 0xff2b2b : 0x2c0d0d)
      h.amber.material.color.setHex(col === 'amber' ? 0xffb824 : 0x2e2209)
      h.green.material.color.setHex(col === 'green' ? 0x1eff82 : 0x0b2c1a)
      h.halo.position.y = col === 'red' ? 0.35 : col === 'amber' ? 0.0 : -0.35
      h.halo.material.color.setHex(
        col === 'red' ? 0xff2b2b : col === 'amber' ? 0xffb824 : 0x1eff82,
      )
    }
    for (const h of s.ewHeads) paintHead(h, st.ew)
    for (const h of s.nsHeads) paintHead(h, st.ns)
  }
  for (let fj of fountainJets) {
    fj.jet.scale.y = 0.85 + Math.sin(now * 5.2 + fj.offset) * 0.22
  }
  for (let boat of riverBoats) {
    boat.position.y = boat.userData.baseY + Math.sin(now * 1.4 + boat.userData.offset) * 0.16
    boat.rotation.z = Math.sin(now * 1.1 + boat.userData.offset) * 0.05
  }
}
