import * as T from 'three'

let seed = 587
function rand() {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}

function tile(painter, size = 512, repeat = true, colorSpace = true) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  painter(canvas.getContext('2d'), size)
  const tex = new T.CanvasTexture(canvas)
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping
  if (colorSpace) tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function noise(c, n, k, density = 0.35) {
  const img = c.getImageData(0, 0, n, n)
  const d = img.data
  const delta = Math.max(4, Math.round(255 * k))
  const step = Math.max(1, Math.round(1 / Math.max(0.05, density)))
  for (let p = 0; p < n * n; p += step) {
    const idx = (p + ((rand() * step) | 0)) * 4
    if (idx + 2 >= d.length) break
    const s = rand() < 0.42 ? delta : -delta
    let r = d[idx] + s,
      g = d[idx + 1] + s,
      b = d[idx + 2] + s
    d[idx] = r < 0 ? 0 : r > 255 ? 255 : r
    d[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : g
    d[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : b
  }
  c.putImageData(img, 0, 0)
}

// High-detail asphalt with micro-aggregate grain, dark wheel tracks, and road sheen
export const road = tile((c, n) => {
  c.fillStyle = '#262d36'
  c.fillRect(0, 0, n, n)
  for (let y of [96, 176, 336, 416]) {
    const g = c.createLinearGradient(0, y - 28, 0, y + 28)
    g.addColorStop(0, 'rgba(12,16,22,0)')
    g.addColorStop(0.5, 'rgba(12,16,22,0.28)')
    g.addColorStop(1, 'rgba(12,16,22,0)')
    c.fillStyle = g
    c.fillRect(0, y - 28, n, 56)
  }
  noise(c, n, 0.1, 0.36)
  for (let j = 0; j < 5; j++) {
    c.strokeStyle = 'rgba(10,14,19,0.5)'
    c.lineWidth = 1.2
    c.beginPath()
    let x = rand() * n,
      y = rand() * n
    c.moveTo(x, y)
    for (let k = 0; k < 14; k++) {
      x += rand() * 18 - 8
      y += rand() * 14 - 4
      c.lineTo(x, y)
    }
    c.stroke()
  }
})
road.repeat.set(82, 82)

export const roadBump = tile(
  (c, n) => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, n, n)
    noise(c, n, 0.22, 0.45)
  },
  256,
  true,
  false,
)
roadBump.repeat.set(82, 82)

// Refined warm Kolkata sandstone promenade flagstones + subtle bump map
export const paving = tile((c, n) => {
  c.fillStyle = '#978d80'
  c.fillRect(0, 0, n, n)
  const tones = ['#ddd5c7', '#d5ccbe', '#e2d9cb', '#d2c9ba', '#dad1c2']
  for (let y = 0; y < 8; y++)
    for (let x = -1; x < 5; x++) {
      const px = x * 128 + (y % 2) * 64
      const py = y * 64
      c.fillStyle = tones[Math.floor(rand() * tones.length)]
      c.fillRect(px + 2.5, py + 2.5, 123, 59)
      c.fillStyle = 'rgba(255,252,245,0.28)'
      c.fillRect(px + 2.5, py + 2.5, 123, 3)
      c.fillRect(px + 2.5, py + 2.5, 3, 59)
      c.fillStyle = 'rgba(65,55,45,0.14)'
      c.fillRect(px + 2.5, py + 58.5, 123, 3)
    }
  noise(c, n, 0.032, 0.2)
})
paving.repeat.set(3, 3)

export const pavingBump = tile(
  (c, n) => {
    c.fillStyle = '#555555'
    c.fillRect(0, 0, n, n)
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 5; x++) {
        c.fillStyle = '#d4d4d4'
        c.fillRect(x * 128 + (y % 2) * 64 + 2.5, y * 64 + 2.5, 123, 59)
      }
    noise(c, n, 0.06, 0.18)
  },
  256,
  true,
  false,
)
pavingBump.repeat.set(3, 3)

// Lush park grass lawn texture for Kolkata Maidan pocket parks
export const grassTex = tile((c, n) => {
  c.fillStyle = '#2d6e3f'
  c.fillRect(0, 0, n, n)
  for (let i = 0; i < 6500; i++) {
    c.fillStyle =
      rand() < 0.45 ? 'rgba(92,168,84,0.34)' : 'rgba(22,64,34,0.32)'
    c.fillRect(rand() * n, rand() * n, 2 + rand() * 3, 2 + rand() * 5)
  }
  // Subtle sunlit lawn stripes
  for (let x = 0; x < n; x += 64) {
    c.fillStyle = 'rgba(130,210,115,0.08)'
    c.fillRect(x, 0, 32, n)
  }
}, 256)
grassTex.repeat.set(3, 3)

// Clean glossy indoor lab floor tiles
export const labFloor = tile((c, n) => {
  c.fillStyle = '#1b2e3d'
  c.fillRect(0, 0, n, n)
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      c.fillStyle = (x + y) % 2 ? '#263e52' : '#2c475c'
      c.fillRect(x * 64 + 1.5, y * 64 + 1.5, 61, 61)
      c.fillStyle = 'rgba(110,255,235,0.06)'
      c.fillRect(x * 64 + 3, y * 64 + 3, 58, 11)
    }
  noise(c, n, 0.025, 0.12)
}, 256)
labFloor.repeat.set(4, 4)

// Animated shimmering Hooghly River water texture + bump map
export const waterTex = tile((c, n) => {
  c.fillStyle = '#12556b'
  c.fillRect(0, 0, n, n)
  for (let i = 0; i < 520; i++) {
    const x = rand() * n,
      y = rand() * n,
      w = 22 + rand() * 52
    c.fillStyle =
      rand() < 0.5 ? 'rgba(145,235,255,0.14)' : 'rgba(6,32,48,0.2)'
    c.fillRect(x, y, w, 2 + rand() * 2.5)
  }
}, 256)
waterTex.repeat.set(24, 24)

export const waterBump = tile(
  (c, n) => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, n, n)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = rand() < 0.5 ? '#bababa' : '#4a4a4a'
      c.fillRect(rand() * n, rand() * n, 18 + rand() * 44, 2 + rand() * 3)
    }
  },
  256,
  true,
  false,
)
waterBump.repeat.set(24, 24)

// High-detail hardwood tree bark diffuse + bump textures
export const barkTex = tile((c, n) => {
  c.fillStyle = '#4e3526'
  c.fillRect(0, 0, n, n)
  for (let i = 0; i < 95; i++) {
    const x = rand() * n
    const w = 2 + rand() * 7
    c.fillStyle =
      rand() < 0.45
        ? 'rgba(34,20,13,0.65)'
        : rand() < 0.78
          ? 'rgba(116,84,60,0.45)'
          : 'rgba(84,96,68,0.22)'
    c.fillRect(x, 0, w, n)
  }
  for (let i = 0; i < 40; i++) {
    c.strokeStyle = 'rgba(22,12,8,0.55)'
    c.lineWidth = 1.5 + rand() * 2.2
    c.beginPath()
    let x = rand() * n
    c.moveTo(x, 0)
    for (let y = 0; y <= n; y += 32) {
      x += (rand() - 0.5) * 9
      c.lineTo(x, y)
    }
    c.stroke()
  }
  noise(c, n, 0.08, 0.25)
}, 256)
barkTex.repeat.set(1, 2)

export const barkBump = tile(
  (c, n) => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, n, n)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = rand() < 0.5 ? '#2c2c2c' : '#d2d2d2'
      c.fillRect(rand() * n, 0, 2 + rand() * 6, n)
    }
    noise(c, n, 0.14, 0.25)
  },
  128,
  true,
  false,
)
barkBump.repeat.set(1, 2)

// Ringed Kolkata Royal Palm trunk texture
export const palmBarkTex = tile((c, n) => {
  c.fillStyle = '#7b6a5b'
  c.fillRect(0, 0, n, n)
  for (let y = 0; y < n; y += 16) {
    c.fillStyle = 'rgba(54,43,35,0.55)'
    c.fillRect(0, y, n, 3.5)
    c.fillStyle = 'rgba(165,148,132,0.34)'
    c.fillRect(0, y + 4, n, 4)
  }
  noise(c, n, 0.07, 0.22)
}, 128)
palmBarkTex.repeat.set(1, 4)

// Realistic alpha-cutout botanical foliage cluster (overlapping pointed leaves + veins + twigs!)
function makeLeafCluster(gulmohar = false) {
  return tile(
    (c, n) => {
      c.clearRect(0, 0, n, n)
      // Fine branching twigs radiating from center
      c.strokeStyle = '#3d281a'
      c.lineCap = 'round'
      for (let t = 0; t < 7; t++) {
        const a = (t / 7) * Math.PI * 2 + rand() * 0.4
        c.lineWidth = 3.2
        c.beginPath()
        c.moveTo(n * 0.5, n * 0.55)
        c.lineTo(
          n * 0.5 + Math.cos(a) * n * 0.34,
          n * 0.5 + Math.sin(a) * n * 0.34,
        )
        c.stroke()
      }
      // 72 overlapping botanical pointed leaves (dark inner -> sunlit emerald tips)
      const greens = gulmohar
        ? ['#1b562e', '#266e38', '#338440', '#449a48', '#206334']
        : ['#144a2a', '#1d6236', '#2a7c42', '#3e994b', '#5bb656', '#72c75e']
      for (let i = 0; i < 76; i++) {
        const ring = Math.sqrt(rand()) * 0.41
        const ang = rand() * Math.PI * 2
        const lx = n * (0.5 + Math.cos(ang) * ring)
        const ly = n * (0.5 + Math.sin(ang) * ring)
        const leafAng = ang + (rand() - 0.5) * 1.1
        const len = n * (0.095 + rand() * 0.07)
        const wid = len * (0.36 + rand() * 0.14)
        const shadeIdx = Math.min(
          greens.length - 1,
          Math.floor((ring / 0.42) * greens.length + rand() * 1.2),
        )
        c.save()
        c.translate(lx, ly)
        c.rotate(leafAng)
        c.fillStyle = greens[shadeIdx]
        c.beginPath()
        c.moveTo(-len * 0.2, 0)
        c.quadraticCurveTo(len * 0.3, -wid, len, 0)
        c.quadraticCurveTo(len * 0.3, wid, -len * 0.2, 0)
        c.closePath()
        c.fill()
        // Crisp sunlit central vein
        c.strokeStyle = 'rgba(180,240,140,0.28)'
        c.lineWidth = 1.1
        c.beginPath()
        c.moveTo(-len * 0.12, 0)
        c.lineTo(len * 0.85, 0)
        c.stroke()
        c.restore()
      }
      if (gulmohar) {
        // Fiery crimson & vermilion Kolkata Gulmohar (Krishnachura) blossoms
        const blooms = ['#d6281c', '#ef4423', '#ff6d28', '#ff9d2e', '#ffcf48']
        for (let b = 0; b < 32; b++) {
          const ring = Math.sqrt(rand()) * 0.38
          const ang = rand() * Math.PI * 2
          const bx = n * (0.5 + Math.cos(ang) * ring)
          const by = n * (0.48 + Math.sin(ang) * ring)
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2 + rand() * 0.3
            c.fillStyle = blooms[(b + p) % blooms.length]
            c.beginPath()
            c.ellipse(
              bx + Math.cos(pa) * 7,
              by + Math.sin(pa) * 7,
              6.5,
              4.2,
              pa,
              0,
              Math.PI * 2,
            )
            c.fill()
          }
          c.fillStyle = '#ffe885'
          c.beginPath()
          c.arc(bx, by, 2.4, 0, Math.PI * 2)
          c.fill()
        }
      }
    },
    256,
    false,
  )
}

export const leafClusterTex = makeLeafCluster(false)
export const gulmoharClusterTex = makeLeafCluster(true)

// Feathery pinnate Royal Palm frond texture (alpha cutout individual leaflets along curved spine!)
export const palmFrondTex = (() => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const c = canvas.getContext('2d')
  c.clearRect(0, 0, 256, 512)
  // Central pale-green stem (rachis)
  const sg = c.createLinearGradient(0, 512, 0, 0)
  sg.addColorStop(0, '#5a8e43')
  sg.addColorStop(1, '#82be58')
  c.strokeStyle = sg
  c.lineWidth = 7
  c.beginPath()
  c.moveTo(128, 508)
  c.lineTo(128, 12)
  c.stroke()
  // 36 pairs of individual feathery tapered palm leaflets
  for (let i = 0; i < 36; i++) {
    const t = i / 35
    const y = 492 - t * 472
    const env = Math.sin(Math.pow(t, 0.72) * Math.PI)
    const span = 18 + env * 102
    for (const side of [-1, 1]) {
      const tipX = 128 + side * span
      const tipY = y - 16 - (1 - t) * 14
      c.fillStyle =
        i % 3 === 0 ? '#236e38' : i % 3 === 1 ? '#318944' : '#4aa34e'
      c.beginPath()
      c.moveTo(128, y + 3)
      c.quadraticCurveTo(128 + side * span * 0.55, y - 10, tipX, tipY)
      c.quadraticCurveTo(128 + side * span * 0.5, y + 2, 128, y - 3)
      c.closePath()
      c.fill()
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
})()

// Subtle woven fabric bump texture for tailored coats & outfits
export const fabricBump = tile(
  (c, n) => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, n, n)
    c.fillStyle = '#9a9a9a'
    for (let y = 0; y < n; y += 4) c.fillRect(0, y, n, 1.5)
    c.fillStyle = '#6c6c6c'
    for (let x = 0; x < n; x += 4) c.fillRect(x, 0, 1.5, n)
  },
  128,
  true,
  false,
)
fabricBump.repeat.set(4, 4)

// Stylized character head canvas texture (expressive face + hair/shades/visor)
const faceCache = new Map()
export function faceTexture(mode: 'spy' | 'partner' | 'npc', skinHex: string, hairHex: string) {
  const key = `${mode}|${skinHex}|${hairHex}`
  if (faceCache.has(key)) return faceCache.get(key)
  const tex = tile(
    (c, n) => {
      c.fillStyle = skinHex
      c.fillRect(0, 0, n, n)
      // Smooth warm sculptural skin lighting + cheek glow + jawline shadow
      const g = c.createLinearGradient(0, 0, 0, n)
      g.addColorStop(0, 'rgba(255,244,228,0.16)')
      g.addColorStop(0.58, 'rgba(0,0,0,0)')
      g.addColorStop(1, 'rgba(42,18,8,0.3)')
      c.fillStyle = g
      c.fillRect(0, 0, n, n)

      // Hairline wrap across back, sides & top with fine hair strands
      c.fillStyle = hairHex
      c.fillRect(0, 0, n, n * 0.29)
      c.fillRect(0, 0, n * 0.28, n * 0.74)
      c.fillRect(n * 0.72, 0, n * 0.28, n * 0.74)
      // Sideburns tapering down neatly near ears
      c.fillRect(n * 0.27, n * 0.27, n * 0.04, n * 0.26)
      c.fillRect(n * 0.69, n * 0.27, n * 0.04, n * 0.26)
      // Natural curved brow hairline on front center (u = 0.5)
      c.beginPath()
      c.moveTo(n * 0.28, n * 0.27)
      c.quadraticCurveTo(n * 0.5, n * 0.35, n * 0.72, n * 0.27)
      c.lineTo(n * 0.72, 0)
      c.lineTo(n * 0.28, 0)
      c.closePath()
      c.fill()

      const cx = n * 0.5
      // Soft natural cheek warmth
      for (const side of [-1, 1]) {
        const bg = c.createRadialGradient(
          cx + side * 24,
          n * 0.6,
          2,
          cx + side * 24,
          n * 0.6,
          16,
        )
        bg.addColorStop(0, 'rgba(218,100,88,0.22)')
        bg.addColorStop(1, 'rgba(218,100,88,0)')
        c.fillStyle = bg
        c.fillRect(cx + side * 24 - 16, n * 0.6 - 16, 32, 32)
      }

      // Contoured natural eyebrows
      c.strokeStyle = hairHex
      c.lineWidth = 4.2
      c.lineCap = 'round'
      for (const side of [-1, 1]) {
        c.beginPath()
        c.moveTo(cx + side * 9, n * 0.43)
        c.quadraticCurveTo(cx + side * 20, n * 0.4, cx + side * 30, n * 0.435)
        c.stroke()
      }

      // Detailed expressive eyes (for all characters — spy/partner wear 3D sculpted shades/visor on top!)
      for (const side of [-1, 1]) {
        const ex = cx + side * 18
        c.fillStyle = '#fafbff'
        c.beginPath()
        c.ellipse(ex, n * 0.51, 9.5, 6.2, 0, 0, Math.PI * 2)
        c.fill()
        // Colored iris
        c.fillStyle = mode === 'spy' ? '#1e3c4c' : mode === 'partner' ? '#184b5c' : '#332018'
        c.beginPath()
        c.arc(ex, n * 0.51, 5.1, 0, Math.PI * 2)
        c.fill()
        // Pupil
        c.fillStyle = '#0e0c12'
        c.beginPath()
        c.arc(ex, n * 0.51, 2.7, 0, Math.PI * 2)
        c.fill()
        // Specular catchlight
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.arc(ex - 1.8, n * 0.494, 1.7, 0, Math.PI * 2)
        c.fill()
        // Upper lash line
        c.strokeStyle = '#1b1418'
        c.lineWidth = 2.4
        c.beginPath()
        c.arc(ex, n * 0.52, 9.2, Math.PI * 1.12, Math.PI * 1.88)
        c.stroke()
      }

      // Subtle nose contour & confident natural smile
      c.fillStyle = 'rgba(65,28,16,0.22)'
      c.beginPath()
      c.ellipse(cx, n * 0.61, 4.5, 2.6, 0, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#6c2d23'
      c.lineWidth = 3.2
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(cx - 11, n * 0.695)
      c.quadraticCurveTo(cx, n * 0.745, cx + 11, n * 0.695)
      c.stroke()
      c.strokeStyle = 'rgba(255,210,190,0.35)'
      c.lineWidth = 1.6
      c.beginPath()
      c.moveTo(cx - 7, n * 0.728)
      c.quadraticCurveTo(cx, n * 0.748, cx + 7, n * 0.728)
      c.stroke()
    },
    256,
    false,
  )
  faceCache.set(key, tex)
  return tex
}

export const soft = tile(
  (c, n) => {
    let g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2)
    g.addColorStop(0, '#ffffffff')
    g.addColorStop(0.28, '#ffffff9e')
    g.addColorStop(0.68, '#ffffff28')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, n, n)
  },
  128,
  false,
)

export const cloudTex = tile(
  (c, n) => {
    c.clearRect(0, 0, n, n)
    const puffs = [
      [0.5, 0.52, 0.34],
      [0.32, 0.58, 0.25],
      [0.69, 0.57, 0.26],
      [0.42, 0.43, 0.22],
      [0.6, 0.44, 0.21],
    ]
    for (const [px, py, pr] of puffs) {
      const g = c.createRadialGradient(
        px * n,
        py * n,
        pr * n * 0.1,
        px * n,
        py * n,
        pr * n,
      )
      g.addColorStop(0, 'rgba(255,253,248,0.85)')
      g.addColorStop(0.55, 'rgba(240,246,255,0.45)')
      g.addColorStop(1, 'rgba(235,245,255,0)')
      c.fillStyle = g
      c.fillRect(0, 0, n, n)
    }
  },
  128,
  false,
)

const shadowMat = new T.MeshBasicMaterial({
  color: 0x050e1f,
  transparent: true,
  opacity: 0.42,
  map: soft,
  depthWrite: false,
})
const shadowGeo = new T.PlaneGeometry(1, 1)

export function shadow(p, x, y, z, w, h) {
  let a = new T.Mesh(shadowGeo, shadowMat)
  a.scale.set(w, h, 1)
  a.rotation.x = -Math.PI / 2
  a.position.set(x, y, z)
  p.add(a)
}

let glints = []
export function glow(p, x, y, z, size, color) {
  let sp = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map: soft,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  sp.position.set(x, y, z)
  sp.scale.setScalar(size)
  p.add(sp)
  glints.push(sp)
  return sp
}

const windows = new Map()
const emissiveWindows = new Map()
const facadeBumps = new Map()

function glass(i, style) {
  const key = style + '-' + (i % 5)
  if (windows.has(key)) return windows.get(key)

  const wallPalette = ['#d48350', '#e3b56c', '#bf5d42', '#d89558', '#c99062']
  const towerGlass = ['#1f4660', '#1d4d63', '#1d5b66', '#334666', '#1c4f6b']
  const industrialPalette = ['#384757', '#43505e', '#3c4554', '#4a525e', '#364652']

  const diffuse = tile((c, n) => {
    c.fillStyle =
      style === 'heritage'
        ? wallPalette[i % 5]
        : style === 'industrial'
          ? industrialPalette[i % 5]
          : '#162938'
    c.fillRect(0, 0, n, n)
    if (style !== 'glass') noise(c, n, 0.045, 0.2)

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        let w = n / 6,
          h = n / 8,
          x = w * col,
          y = h * row
        if (style === 'heritage') {
          c.fillStyle = '#f5dcaf'
          c.fillRect(x, y + h - 5, w, 5)
          c.fillStyle = '#fcecd0'
          c.fillRect(x + 12, y + 6, w - 24, 4)
          // Classical arched lintel + cream surround
          c.fillStyle = '#edd3a6'
          c.fillRect(x + 14, y + 9, w - 28, 46)
          // Kolkata emerald khorkhori louvered wooden shutters
          c.fillStyle = '#1b4f44'
          c.fillRect(x + 17, y + 12, w - 34, 40)
          if (rand() < 0.28) {
            c.fillStyle = '#ffd98e'
            c.fillRect(x + 28, y + 15, w - 56, 34)
          }
          c.fillStyle = '#3a7465'
          for (let j = 0; j < 7; j++) {
            c.fillRect(x + 19, y + 14 + 5 * j, 11, 2)
            c.fillRect(x + w - 30, y + 14 + 5 * j, 11, 2)
          }
          c.fillStyle = '#121b22'
          c.fillRect(x + 10, y + 39, w - 20, 2.5)
          c.fillRect(x + 10, y + 54, w - 20, 2.5)
          for (let j = 0; j < 9; j++) {
            c.fillRect(x + 12 + j * ((w - 26) / 8), y + 40, 1.8, 15)
          }
        } else if (style === 'industrial') {
          // Ribbed brutalist panels with amber-lit narrow laboratory slits
          c.fillStyle = '#25313d'
          c.fillRect(x + 6, y + 10, w - 12, h - 22)
          const lit = rand() < 0.3
          c.fillStyle = lit ? '#ffbe66' : '#557d8f'
          c.fillRect(x + 10, y + 14, w - 20, h - 30)
          c.fillStyle = '#7b8c9b'
          c.fillRect(x, y, 4, h)
          c.fillRect(x, y + h - 7, w, 7)
          c.fillStyle = '#f59d3d'
          if (row % 4 === 0) c.fillRect(x + 8, y + h - 5, w - 16, 2.5)
        } else {
          // High-contrast reflective curtain wall with interior blinds & sky sheen
          const g = c.createLinearGradient(x, y, x + w, y + h)
          const lit = rand() < 0.26
          const warm = rand() < 0.68
          if (lit) {
            g.addColorStop(0, warm ? '#f7ca7e' : '#8ef2ff')
            g.addColorStop(1, warm ? '#ffebb8' : '#d2fcff')
          } else {
            g.addColorStop(0, towerGlass[i % 5])
            g.addColorStop(0.5, '#4c8299')
            g.addColorStop(1, '#8cc2cf')
          }
          c.fillStyle = g
          c.fillRect(x + 3, y + 4, w - 6, h - 10)
          c.fillStyle = lit ? 'rgba(180,105,40,0.18)' : 'rgba(7,22,36,0.45)'
          c.fillRect(x + 3, y + 4, w - 6, 10)
          c.fillStyle = 'rgba(255,255,255,0.28)'
          c.beginPath()
          c.moveTo(x + 5, y + 5)
          c.lineTo(x + w * 0.48, y + 5)
          c.lineTo(x + w * 0.2, y + h - 8)
          c.lineTo(x + 5, y + h - 8)
          c.closePath()
          c.fill()
          c.fillStyle = '#b4ccd8'
          c.fillRect(x, y, 2.5, h)
          c.fillRect(x + w - 2, y, 2, h)
          c.fillStyle = '#142636'
          c.fillRect(x, y + h - 6, w, 6)
          c.fillStyle = '#cce2ed'
          c.fillRect(x, y + h - 7, w, 1.5)
        }
      }
    }
  })

  const emis = tile((c, n) => {
    c.fillStyle = '#000000'
    c.fillRect(0, 0, n, n)
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        if (rand() > 0.28) continue
        let w = n / 6,
          h = n / 8,
          x = w * col,
          y = h * row
        c.fillStyle =
          style === 'heritage'
            ? '#ffbc61'
            : style === 'industrial'
              ? '#ffa44a'
              : rand() < 0.68
                ? '#ffd485'
                : '#64f0ff'
        c.fillRect(x + 6, y + 8, w - 12, h - 18)
      }
    }
  }, 256)

  const bump = tile(
    (c, n) => {
      c.fillStyle = '#909090'
      c.fillRect(0, 0, n, n)
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 6; col++) {
          let w = n / 6,
            h = n / 8,
            x = w * col,
            y = h * row
          c.fillStyle = '#404040'
          c.fillRect(x + 4, y + 6, w - 8, h - 14)
          c.fillStyle = '#e0e0e0'
          c.fillRect(x, y + h - 6, w, 6)
        }
    },
    256,
    true,
    false,
  )

  windows.set(key, diffuse)
  emissiveWindows.set(key, emis)
  facadeBumps.set(key, bump)
  return diffuse
}

const facadeGeos = new Map()
const facadeMats = new Map()

export function facade(p, i, n, heritage, near, styleOverride = '') {
  const style = styleOverride || (heritage ? 'heritage' : 'glass')
  const cylTower = style === 'cylinder'
  const geoKey = (cylTower ? 'c-' : 'b-') + n
  let geo = facadeGeos.get(geoKey)
  if (!geo) {
    if (cylTower) {
      geo = new T.CylinderGeometry(7.7, 8.0, n * 3.4, 16, 1, false)
    } else {
      geo = new T.BoxGeometry(15.99, n * 3.4, 15.01)
    }
    const uv = geo.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setY(j, (uv.getY(j) * n) / 8)
    facadeGeos.set(geoKey, geo)
  }
  const texStyle = cylTower ? 'glass' : style
  const matKey = texStyle + '-' + (i % 5)
  let mat = facadeMats.get(matKey)
  if (!mat) {
    const tex = glass(i, texStyle)
    const emis = emissiveWindows.get(matKey)
    const bump = facadeBumps.get(matKey)
    mat = new T.MeshStandardMaterial({
      map: tex,
      bumpMap: bump,
      bumpScale: texStyle === 'heritage' ? 0.16 : 0.1,
      roughness: texStyle === 'heritage' ? 0.8 : texStyle === 'industrial' ? 0.55 : 0.22,
      metalness: texStyle === 'heritage' ? 0.05 : texStyle === 'industrial' ? 0.32 : 0.52,
      emissive: 0xffffff,
      emissiveMap: emis,
      emissiveIntensity: 0.45,
    })
    facadeMats.set(matKey, mat)
  }
  let m = new T.Mesh(geo, mat)
  m.position.y = n * 1.7 + 0.17
  m.castShadow = !!near
  m.receiveShadow = true
  p.add(m)
}

export function glowPhase(k) {
  const night = 1 - k
  for (let a of glints) a.material.opacity = 0.22 + 0.78 * night
  for (let mat of facadeMats.values()) {
    mat.emissiveIntensity = 0.18 + 0.95 * night
  }
}
