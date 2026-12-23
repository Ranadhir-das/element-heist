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

const patrol = car(city, 'Bike'),
  siren = group(patrol, 0, 1.56, -0.44)
patrol.visible = false
box(siren, 0x162b61, 0, 0, 0, 0.96, 0.14, 0.22)
const lights = [-1, 1].map((side) => {
  let b = box(
    siren,
    side > 0 ? 0xff4039 : 0x30bbff,
    0.3 * side,
    0.12,
    0,
    0.3,
    0.18,
    0.22,
  )
  glow(b, 0, 0, 0, 7.5, side > 0 ? 0xff1122 : 0x33abff)
  return b
})
sign(patrol, 'PATROL', 0, 1.27, -0.88, 1.12, 0.24, '#0c203f', '#72eaff', 128).rotation.y = Math.PI

let path = [],
  pending = false,
  caught = false,
  catchCooldown = 0

export function pursue(p) {
  path = []
  pending = true
  caught = false
  catchCooldown = 0
  for (let a of [18, -18, 12, -12, 9, -9]) {
    if (allowed(p.x + a, p.z, 1.15)) {
      patrol.position.set(p.x + a, 0, p.z)
      return
    }
  }
  pending = false
}

export function calmPatrol() {
  pending = false
  caught = false
  patrol.visible = false
  path = []
}

export function officer() {
  return patrol.visible ? patrol.position : null
}

export function chase(p, dt, time, heat, active, onCatch) {
  patrol.visible = !!(pending && heat > 0)
  if (!heat) {
    pending = false
    caught = false
  }
  if (!patrol.visible || !active) return
  if (catchCooldown > 0) catchCooldown = Math.max(0, catchCooldown - dt)
  if (
    !path.length ||
    Math.hypot(p.x - path.at(-1).x, p.z - path.at(-1).z) > 1.4
  )
    path.push({ x: p.x, z: p.z })
  let q = patrol.position
  if (Math.hypot(q.x - p.x, q.z - p.z) < 3.8) {
    if (!caught && catchCooldown <= 0) {
      caught = true
      catchCooldown = 6
      onCatch()
    }
  } else if (path.length) {
    let first = path[0],
      dx = first.x - q.x,
      dz = first.z - q.z,
      dist = Math.hypot(dx, dz),
      k = Math.min(1, (dt * 12.5) / Math.max(0.01, dist))
    patrol.rotation.y = Math.atan2(dx, dz)
    if (allowed(q.x + dx * k, q.z, 1.13)) q.x += dx * k
    if (allowed(q.x, q.z + dz * k, 1.13)) q.z += dz * k
    if (dist < 1.15) path.shift()
    patrol.userData.wheels.forEach((w) => (w.rotation.x += dt * 25))
  }
  lights.forEach((m, i) => (m.visible = Math.floor(time * 8) % 2 === i))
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
