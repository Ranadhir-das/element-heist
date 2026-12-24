// High-FPS Pooled 3D Particle, Shockwave Ring & Floating Stat Popup VFX Engine
import * as T from 'three'
import { city, room } from './world'
import { soft } from './scenery'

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

interface Particle {
  sprite: T.Sprite
  vx: number
  vy: number
  vz: number
  grav: number
  swirl: number
  age: number
  life: number
  s0: number
  s1: number
  baseOp: number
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

const MAX_PARTICLES = 150
const MAX_RINGS = 14

const particles: Particle[] = []
const rings: RingWave[] = []
const ringGeo = new T.TorusGeometry(0.55, 0.02, 8, 36)

let initialized = false
let cursorP = 0
let cursorR = 0

function ensurePool() {
  if (initialized) return
  initialized = true
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const mat = new T.SpriteMaterial({
      color: 0xffffff,
      map: soft,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const sprite = new T.Sprite(mat)
    sprite.visible = false
    city.add(sprite)
    particles.push({
      sprite,
      vx: 0,
      vy: 0,
      vz: 0,
      grav: 0,
      swirl: 0,
      age: 0,
      life: 1,
      s0: 0.3,
      s1: 0.05,
      baseOp: 0.9,
      inRoom: false,
      active: false,
    })
  }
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

function spawnParticle(
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  color: number,
  life: number,
  s0: number,
  s1: number,
  grav: number,
  swirl: number,
  inRoom: boolean,
  baseOp = 0.92,
) {
  ensurePool()
  const p = particles[cursorP++ % MAX_PARTICLES]
  attachParent(p.sprite, inRoom)
  p.sprite.position.set(x, y, z)
  ;(p.sprite.material as T.SpriteMaterial).color.setHex(color)
  ;(p.sprite.material as T.SpriteMaterial).opacity = baseOp
  p.sprite.scale.setScalar(s0)
  p.sprite.visible = true
  p.vx = vx
  p.vy = vy
  p.vz = vz
  p.grav = grav
  p.swirl = swirl
  p.age = 0
  p.life = life
  p.s0 = s0
  p.s1 = s1
  p.baseOp = baseOp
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
  ;(r.mesh.material as T.MeshBasicMaterial).opacity = 0.86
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
    const n = Math.round(14 * countMult)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.22 + Math.random() * 0.45
      spawnParticle(
        px + Math.cos(a) * r,
        py - 0.1 + Math.random() * 0.5,
        pz + Math.sin(a) * r,
        Math.cos(a) * 0.45,
        1.1 + Math.random() * 1.1,
        Math.sin(a) * 0.45,
        pick(cols),
        0.75 + Math.random() * 0.45,
        0.28 + Math.random() * 0.18,
        0.04,
        -0.15,
        2.4,
        inRoom,
      )
    }
    if (countMult >= 1) emitRing(pos, 0x58ffdc, 2.7, 0.72, inRoom, 0.22, 1.3)
  } else if (kind === 'scan') {
    const cols = [0x45fff0, 0x58c8ff, 0xa8fff6, 0xffd25a]
    const n = Math.round(16 * countMult)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.3 + Math.random() * 0.75
      spawnParticle(
        px + Math.cos(a) * r,
        py + (Math.random() - 0.3) * 0.7,
        pz + Math.sin(a) * r,
        -Math.cos(a) * 0.75,
        0.65 + Math.random() * 0.85,
        -Math.sin(a) * 0.75,
        pick(cols),
        0.65 + Math.random() * 0.4,
        0.26 + Math.random() * 0.18,
        0.05,
        0,
        4.2,
        inRoom,
      )
    }
    if (countMult >= 1) emitRing(pos, 0x45fff0, 2.9, 0.65, inRoom, 1.25, 0.4)
  } else if (kind === 'seal') {
    const cols = [0x58ffdc, 0xffd25a, 0x6bff9b, 0x35e6ff]
    const n = Math.round(22 * countMult)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const spd = 1.1 + Math.random() * 1.6
      spawnParticle(
        px,
        py + 0.15,
        pz,
        Math.cos(a) * spd,
        0.7 + Math.random() * 1.5,
        Math.sin(a) * spd,
        pick(cols),
        0.7 + Math.random() * 0.45,
        0.34,
        0.04,
        -1.2,
        3.2,
        inRoom,
      )
    }
    if (countMult >= 1) {
      emitRing(pos, 0xffd25a, 2.5, 0.6, inRoom, 0.85, 0.45)
      emitRing(pos, 0x58ffdc, 3.2, 0.75, inRoom, 0.25, 0.85)
    }
  } else if (kind === 'solve' || kind === 'flame' || kind === 'bubble' || kind === 'smoke' || kind === 'solid') {
    const palette =
      kind === 'flame'
        ? [0xff5522, 0xff9f2e, 0xffe066, 0xffffff]
        : kind === 'bubble'
          ? [0x45fff0, 0x72d6ff, 0xc4fbff, 0x58ffdc]
          : kind === 'smoke'
            ? [0xdbe8f2, 0x99b8cc, 0x70ffe6, 0xffffff]
            : [0x58ffdc, 0xffd25a, 0x6bff9b, 0x63b8ff]
    const n = Math.round(32 * countMult)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 1.4 + Math.random() * 2.8
      spawnParticle(
        px,
        py + 0.2,
        pz,
        Math.cos(a) * spd,
        1.5 + Math.random() * 2.6,
        Math.sin(a) * spd,
        pick(palette),
        0.95 + Math.random() * 0.65,
        0.42 + Math.random() * 0.25,
        0.06,
        kind === 'bubble' ? 0.8 : -2.2,
        kind === 'bubble' ? 2.5 : 1.1,
        inRoom,
      )
    }
    if (countMult >= 1) {
      emitRing(pos, palette[0], 3.8, 0.84, inRoom, 0.35, 1.3)
      emitRing(pos, palette[1], 2.7, 0.65, inRoom, 1.05, 0.85)
    }
  } else if (kind === 'hijack') {
    const cols = [0xff5a2c, 0xffbe2e, 0xff2b3a, 0xffe79b]
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 1.6 + Math.random() * 2.8
      spawnParticle(
        px,
        py - 0.15,
        pz,
        Math.cos(a) * spd,
        0.9 + Math.random() * 1.8,
        Math.sin(a) * spd,
        pick(cols),
        0.62 + Math.random() * 0.38,
        0.42,
        0.06,
        -3.2,
        0,
        inRoom,
      )
    }
    emitRing(pos, 0xff4832, 4.2, 0.72, inRoom, 0.22, 0.3)
  } else if (kind === 'fine') {
    const cols = [0xff2a38, 0x29a9ff, 0xff7043, 0xffffff]
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 1.8 + Math.random() * 3.0
      spawnParticle(
        px,
        py + 0.2,
        pz,
        Math.cos(a) * spd,
        1.2 + Math.random() * 2.1,
        Math.sin(a) * spd,
        pick(cols),
        0.75 + Math.random() * 0.45,
        0.44,
        0.05,
        -2.6,
        0,
        inRoom,
      )
    }
    emitRing(pos, 0xff2e3d, 4.6, 0.78, inRoom, 0.25, 0.45)
    emitRing(pos, 0x26b4ff, 3.4, 0.62, inRoom, 0.85, 0.55)
  } else if (kind === 'escape' || kind === 'unlock') {
    const cols = [0x58ffdc, 0xffd25a, 0x6bff8b, 0x8ef2ff]
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2
      const spd = 1.3 + Math.random() * 1.9
      spawnParticle(
        px,
        py,
        pz,
        Math.cos(a) * spd,
        1.4 + Math.random() * 1.9,
        Math.sin(a) * spd,
        pick(cols),
        0.82 + Math.random() * 0.42,
        0.36,
        0.04,
        -1.5,
        1.8,
        inRoom,
      )
    }
    emitRing(pos, 0xffd25a, 3.8, 0.78, inRoom, 0.3, 1.1)
  } else if (kind === 'medkit') {
    const cols = [0x4effa6, 0xffffff, 0x58ffdc]
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      spawnParticle(
        px + Math.cos(a) * 0.55,
        py - 0.5 + (i % 5) * 0.2,
        pz + Math.sin(a) * 0.55,
        0,
        1.5 + Math.random() * 0.8,
        0,
        pick(cols),
        0.85,
        0.34,
        0.05,
        0,
        3.6,
        inRoom,
      )
    }
    emitRing(pos, 0x4effa6, 3.0, 0.75, inRoom, 0.2, 1.45)
  } else if (kind === 'spark') {
    const cols = [0xffd04a, 0xff7b29, 0xffffff]
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 2.2 + Math.random() * 3.0
      spawnParticle(
        px,
        py - 0.2,
        pz,
        Math.cos(a) * spd,
        1.0 + Math.random() * 1.8,
        Math.sin(a) * spd,
        pick(cols),
        0.38 + Math.random() * 0.22,
        0.3,
        0.03,
        -6.5,
        0,
        inRoom,
      )
    }
  } else if (kind === 'turbo') {
    const cols = [0x3ef5ff, 0x58ffdc, 0xffaa33]
    for (let i = 0; i < 3; i++) {
      spawnParticle(
        px + (Math.random() - 0.5) * 0.45,
        (pos.y || 0) + 0.48 + Math.random() * 0.2,
        pz + (Math.random() - 0.5) * 0.45,
        (Math.random() - 0.5) * 0.8,
        0.35 + Math.random() * 0.45,
        (Math.random() - 0.5) * 0.8,
        pick(cols),
        0.34 + Math.random() * 0.16,
        0.48,
        0.1,
        0.2,
        0,
        inRoom,
        0.78,
      )
    }
  } else if (kind === 'dust') {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2
      spawnParticle(
        px + Math.cos(a) * 0.22,
        (pos.y || 0) + 0.18,
        pz + Math.sin(a) * 0.22,
        Math.cos(a) * 0.9,
        0.45 + Math.random() * 0.4,
        Math.sin(a) * 0.9,
        0xe8dec9,
        0.38,
        0.32,
        0.55,
        -0.4,
        0,
        inRoom,
        0.38,
      )
    }
  }
}

export function stepVfx(dt: number, inRoom: boolean) {
  if (!initialized) return
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    if (!p.active) continue
    p.age += dt
    if (p.age >= p.life) {
      p.active = false
      p.sprite.visible = false
      continue
    }
    if (p.inRoom !== inRoom) {
      p.sprite.visible = false
      continue
    }
    p.sprite.visible = true
    const t = p.age / p.life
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
    p.sprite.position.x += p.vx * dt
    p.sprite.position.y += p.vy * dt
    p.sprite.position.z += p.vz * dt
    const sc = p.s0 + (p.s1 - p.s0) * t
    p.sprite.scale.setScalar(Math.max(0.01, sc))
    ;(p.sprite.material as T.SpriteMaterial).opacity = p.baseOp * (1 - t * t)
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
    ;(r.mesh.material as T.MeshBasicMaterial).opacity = 0.85 * (1 - t)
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
