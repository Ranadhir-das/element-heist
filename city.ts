import * as T from 'three'
import {
  city,
  car,
  box,
  sign,
  group,
  allowed,
  facades,
  renderer,
} from './world'
import { glow, waterTex, waterBump } from './scenery'

function buildPoliceUnit(isBike: boolean) {
  const unit = car(city, isBike ? 'Bike' : 'Car', isBike ? 'PoliceBike' : 'PoliceCar')
  const sirenY = isBike ? 1.56 : 1.72
  const sirenZ = isBike ? -0.44 : -0.05
  const siren = group(unit, 0, sirenY, sirenZ)
  unit.visible = false
  box(siren, 0x102242, 0, 0, 0, isBike ? 0.92 : 1.18, 0.14, 0.24)
  const lights = [-1, 1].map((side) => {
    const b = box(
      siren,
      side > 0 ? 0xff3b30 : 0x26b4ff,
      (isBike ? 0.28 : 0.38) * side,
      0.11,
      0,
      isBike ? 0.28 : 0.36,
      0.17,
      0.22,
    )
    glow(b, 0, 0, 0, isBike ? 6.5 : 8.2, side > 0 ? 0xff1f2d : 0x29a9ff)
    return b
  })
  if (isBike) {
    sign(
      unit,
      'KOLKATA POLICE',
      0,
      1.27,
      -0.88,
      1.32,
      0.25,
      '#0b1f3f',
      '#7eeeff',
      192,
    ).rotation.y = Math.PI
  }
  return { unit, lights, path: [] as { x: number; z: number }[], isBike }
}

const patrols = [buildPoliceUnit(false), buildPoliceUnit(true)]

let pending = false,
  caught = false,
  catchCooldown = 0

function spawnUnitNear(entry: (typeof patrols)[0], p: { x: number; z: number }, offsets: [number, number][]) {
  entry.path = []
  const rad = entry.isBike ? 1.18 : 2.15
  for (const [ox, oz] of offsets) {
    if (allowed(p.x + ox, p.z + oz, rad)) {
      entry.unit.position.set(p.x + ox, 0, p.z + oz)
      return true
    }
  }
  return false
}

export function pursue(p, stars = 1) {
  pending = true
  caught = false
  catchCooldown = 0
  const ok0 = spawnUnitNear(patrols[0], p, [
    [20, 0],
    [-20, 0],
    [0, 20],
    [0, -20],
    [14, 0],
    [-14, 0],
    [0, 14],
    [0, -14],
  ])
  if (stars >= 2) {
    spawnUnitNear(patrols[1], p, [
      [-22, 12],
      [22, -12],
      [0, -22],
      [0, 22],
      [-14, 0],
      [14, 0],
    ])
  } else {
    patrols[1].unit.visible = false
    patrols[1].path = []
  }
  if (!ok0) pending = false
}

export function reinforcePatrol(p) {
  if (!pending) {
    pursue(p, 2)
    return
  }
  if (!patrols[1].unit.visible) {
    if (
      spawnUnitNear(patrols[1], p, [
        [-22, 14],
        [22, -14],
        [0, -24],
        [0, 24],
        [-15, 0],
        [15, 0],
      ])
    ) {
      patrols[1].unit.visible = true
    }
  }
}

export function calmPatrol() {
  pending = false
  caught = false
  for (const entry of patrols) {
    entry.unit.visible = false
    entry.path = []
  }
}

export function officers() {
  return patrols.filter((e) => e.unit.visible).map((e) => e.unit.position)
}

export function officer() {
  return patrols[0].unit.visible
    ? patrols[0].unit.position
    : patrols[1].unit.visible
      ? patrols[1].unit.position
      : null
}

export function nearestOfficerDist(p) {
  let best = Infinity
  for (const e of patrols) {
    if (!e.unit.visible) continue
    const d = Math.hypot(e.unit.position.x - p.x, e.unit.position.z - p.z)
    if (d < best) best = d
  }
  return best
}

export function chase(p, dt, time, heat, stars, active, onCatch) {
  if (!heat) {
    pending = false
    caught = false
    for (const e of patrols) {
      e.unit.visible = false
      e.path = []
    }
    return
  }
  patrols[0].unit.visible = !!pending
  patrols[1].unit.visible = !!(pending && stars >= 2)
  if (!pending || !active) return
  if (catchCooldown > 0) catchCooldown = Math.max(0, catchCooldown - dt)

  for (let idx = 0; idx < patrols.length; idx++) {
    const entry = patrols[idx]
    if (!entry.unit.visible) continue
    const q = entry.unit.position
    const rad = entry.isBike ? 1.15 : 2.08
    if (
      !entry.path.length ||
      Math.hypot(p.x - entry.path.at(-1).x, p.z - entry.path.at(-1).z) > 1.5
    ) {
      entry.path.push({ x: p.x, z: p.z })
      if (entry.path.length > 60) entry.path.shift()
    }
    const distToPlayer = Math.hypot(q.x - p.x, q.z - p.z)
    const catchDist = entry.isBike ? 3.5 : 4.2
    if (distToPlayer < catchDist) {
      if (!caught && catchCooldown <= 0) {
        caught = true
        catchCooldown = 6
        onCatch()
      }
    } else {
      const targetPt = distToPlayer < 16 ? p : entry.path[0] || p
      const dx = targetPt.x - q.x
      const dz = targetPt.z - q.z
      const d = Math.hypot(dx, dz)
      const chaseSpeed = (entry.isBike ? 14.4 : 13.0) + (stars >= 2 ? 1.6 : 0)
      const k = Math.min(1, (dt * chaseSpeed) / Math.max(0.01, d))
      entry.unit.rotation.y = Math.atan2(dx, dz)
      const movedX = allowed(q.x + dx * k, q.z, rad)
      if (movedX) q.x += dx * k
      const movedZ = allowed(q.x, q.z + dz * k, rad)
      if (movedZ) q.z += dz * k
      // Smooth corner slide if blocked by a building
      if (!movedX && !movedZ) {
        const perpX = -dz / Math.max(0.01, d)
        const perpZ = dx / Math.max(0.01, d)
        const slide = dt * chaseSpeed * 0.7
        if (allowed(q.x + perpX * slide, q.z + perpZ * slide, rad)) {
          q.x += perpX * slide
          q.z += perpZ * slide
        }
      }
      if (entry.path.length && Math.hypot(entry.path[0].x - q.x, entry.path[0].z - q.z) < 1.8) {
        entry.path.shift()
      }
      entry.unit.userData.wheels.forEach((w) => (w.rotation.x += dt * 26))
    }
    // Smooth 2.2Hz alternating red/blue beacon (strictly <= 3 flashes/sec WCAG safety!)
    const phase = Math.floor(time * 4.4 + idx) % 2
    entry.lights.forEach((m, i) => (m.visible = phase === i))
  }
}

const waterMat = new T.MeshStandardMaterial({
  color: 0x1c758f,
  map: waterTex,
  bumpMap: waterBump,
  bumpScale: 0.14,
  roughness: 0.16,
  metalness: 0.48,
})
const water = new T.Mesh(new T.RingGeometry(248, 1050, 128), waterMat)
water.position.y = -1.8
water.rotation.x = -Math.PI / 2
water.receiveShadow = true
city.add(water)

export function animateWater(now, phase) {
  waterTex.offset.set(now * 0.015, Math.sin(now * 0.35) * 0.04)
  waterBump.offset.set(-now * 0.012, Math.cos(now * 0.3) * 0.03)
  let k = Math.max(0, Math.sin(phase * Math.PI * 2))
  waterMat.color.setRGB(0.05 + 0.08 * k, 0.22 + 0.26 * k, 0.31 + 0.28 * k)
}

let tier = 0,
  slow = 0,
  sampled = 0
export function adapt(t, active) {
  if (!active || tier >= 2) return
  sampled++
  if (t > 0.056) slow++
  if (sampled > 32) {
    if (slow > 14) {
      tier++
      if (tier === 2) renderer.shadowMap.enabled = false
      renderer.setPixelRatio(
        Math.min(renderer.getPixelRatio(), tier === 1 ? 1.0 : 0.78),
      )
      renderer.setSize(innerWidth, innerHeight)
    }
    sampled = slow = 0
  }
}

export function drawCity(pos, drone) {
  for (let f of facades) {
    let range = Math.hypot(pos.x - f.x, pos.z - f.z)
    f.detail.visible = !drone && range < (tier ? 38 : 56)
    f.f.visible = !drone && range < (tier === 2 ? 64 : 102)
    f.lod.visible = !f.f.visible && (drone || range < (tier === 2 ? 165 : 260))
  }
}
