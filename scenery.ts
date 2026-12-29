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
  tex.anisotropy = 8
  return tex
}

// Fast Sobel height-to-tangent-space NormalMap synthesizer (true PBR micro-surface lighting!)
function normalFromCanvas(heightTex: T.CanvasTexture, strength = 2.2) {
  const src = heightTex.image as HTMLCanvasElement
  const n = src.width
  const sCtx = src.getContext('2d')!
  const sData = sCtx.getImageData(0, 0, n, n).data
  const out = document.createElement('canvas')
  out.width = out.height = n
  const oCtx = out.getContext('2d')!
  const oImg = oCtx.createImageData(n, n)
  const d = oImg.data
  const hAt = (x: number, y: number) =>
    sData[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const tl = hAt(x - 1, y - 1),
        t = hAt(x, y - 1),
        tr = hAt(x + 1, y - 1)
      const l = hAt(x - 1, y),
        r = hAt(x + 1, y)
      const bl = hAt(x - 1, y + 1),
        b = hAt(x, y + 1),
        br = hAt(x + 1, y + 1)
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength
      const inv = 1 / Math.hypot(dx, dy, 1)
      const idx = (y * n + x) * 4
      d[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255)
      d[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255)
      d[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255)
      d[idx + 3] = 255
    }
  }
  oCtx.putImageData(oImg, 0, 0)
  const tex = new T.CanvasTexture(out)
  tex.wrapS = heightTex.wrapS
  tex.wrapT = heightTex.wrapT
  tex.repeat.copy(heightTex.repeat)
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
export const roadNormal = normalFromCanvas(roadBump, 1.8)

// Wet-after-rain Kolkata asphalt PBR roughness map (damp wheel tracks & sheen patches vs matte dry stone!)
export const roadRoughness = tile(
  (c, n) => {
    c.fillStyle = '#cfcfcf'
    c.fillRect(0, 0, n, n)
    for (let y of [48, 88, 168, 208]) {
      const g = c.createLinearGradient(0, y - 20, 0, y + 20)
      g.addColorStop(0, 'rgba(205,205,205,0)')
      g.addColorStop(0.5, 'rgba(58,58,58,0.85)')
      g.addColorStop(1, 'rgba(205,205,205,0)')
      c.fillStyle = g
      c.fillRect(0, y - 20, n, 40)
    }
    for (let i = 0; i < 10; i++) {
      const px = rand() * n,
        py = rand() * n,
        pr = 18 + rand() * 34
      const g = c.createRadialGradient(px, py, 2, px, py, pr)
      g.addColorStop(0, 'rgba(32,32,32,0.88)')
      g.addColorStop(0.65, 'rgba(72,72,72,0.45)')
      g.addColorStop(1, 'rgba(205,205,205,0)')
      c.fillStyle = g
      c.fillRect(px - pr, py - pr, pr * 2, pr * 2)
    }
    noise(c, n, 0.08, 0.3)
  },
  256,
  true,
  false,
)
roadRoughness.repeat.set(82, 82)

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
export const pavingNormal = normalFromCanvas(pavingBump, 2.1)
export const pavingRoughness = tile(
  (c, n) => {
    c.fillStyle = '#e8e8e8'
    c.fillRect(0, 0, n, n)
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 5; x++) {
        c.fillStyle = (x + y) % 2 ? '#a6a6a6' : '#b8b8b8'
        c.fillRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58)
      }
    noise(c, n, 0.06, 0.2)
  },
  256,
  true,
  false,
)
pavingRoughness.repeat.set(3, 3)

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

// High-detail armored interior Element Vault wall diffuse + bump + telemetry + hazard stripes
export const vaultWallTex = tile((c, n) => {
  // Architectural brushed titanium-slate wall with recessed panel seams & subtle periodic hex pattern
  const bg = c.createLinearGradient(0, 0, 0, n)
  bg.addColorStop(0, '#132536')
  bg.addColorStop(0.18, '#1a3248')
  bg.addColorStop(0.72, '#1f3b52')
  bg.addColorStop(0.76, '#0f2030')
  bg.addColorStop(1, '#162838')
  c.fillStyle = bg
  c.fillRect(0, 0, n, n)

  // Subtle horizontal brushed-metal grain
  for (let y = 0; y < n; y += 3) {
    c.fillStyle = y % 6 === 0 ? 'rgba(170,235,255,0.03)' : 'rgba(6,15,25,0.05)'
    c.fillRect(0, y, n, 1.5)
  }

  // Subtle hexagonal periodic-vault relief lattice in mid-wall band
  c.strokeStyle = 'rgba(90,240,225,0.075)'
  c.lineWidth = 1.4
  const hr = 24
  for (let row = 1; row < 7; row++) {
    for (let col = 0; col < 12; col++) {
      const cx = col * hr * 1.8 + (row % 2 ? hr * 0.9 : 0)
      const cy = 96 + row * hr * 1.45
      c.beginPath()
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6
        const px = cx + Math.cos(a) * (hr * 0.68)
        const py = cy + Math.sin(a) * (hr * 0.68)
        if (k === 0) c.moveTo(px, py)
        else c.lineTo(px, py)
      }
      c.closePath()
      c.stroke()
    }
  }

  // Heavy armored modular wall panels with crisp beveled joints & rivets
  const panelW = n / 4
  for (let col = 0; col < 4; col++) {
    const x = col * panelW
    c.fillStyle = 'rgba(6,15,26,0.68)'
    c.fillRect(x, 0, 5, n)
    c.fillStyle = 'rgba(130,220,245,0.16)'
    c.fillRect(x + 5, 0, 2, n)
    // Armored upper bulkhead & lower wainscot steel ribs
    c.fillStyle = 'rgba(10,24,38,0.55)'
    c.fillRect(x + 12, 16, panelW - 22, 48)
    c.strokeStyle = 'rgba(92,235,220,0.22)'
    c.lineWidth = 1.5
    c.strokeRect(x + 12, 16, panelW - 22, 48)
    // Lower armored reinforcement plate + corner bolts
    c.fillStyle = '#142636'
    c.fillRect(x + 9, n * 0.76, panelW - 16, n * 0.2)
    c.strokeStyle = 'rgba(145,195,220,0.28)'
    c.strokeRect(x + 9, n * 0.76, panelW - 16, n * 0.2)
    for (const bx of [x + 16, x + panelW - 14]) {
      for (const by of [n * 0.79, n * 0.93, 24, 56]) {
        c.fillStyle = '#6b94ad'
        c.beginPath()
        c.arc(bx, by, 2.4, 0, Math.PI * 2)
        c.fill()
      }
    }
  }

  // Horizontal glowing cryo-conduit accent seam
  c.fillStyle = 'rgba(66,250,235,0.26)'
  c.fillRect(0, Math.floor(n * 0.735), n, 4)
  noise(c, n, 0.025, 0.16)
}, 512)
vaultWallTex.repeat.set(2, 1)

export const vaultWallBump = tile(
  (c, n) => {
    c.fillStyle = '#868686'
    c.fillRect(0, 0, n, n)
    const panelW = n / 4
    for (let col = 0; col < 4; col++) {
      const x = col * panelW
      c.fillStyle = '#282828'
      c.fillRect(x, 0, 4, n)
      c.fillStyle = '#c4c4c4'
      c.fillRect(x + 6, n * 0.76, panelW - 12, n * 0.2)
      c.fillStyle = '#525252'
      c.fillRect(x + 8, 12, panelW - 16, 36)
    }
    noise(c, n, 0.04, 0.15)
  },
  256,
  true,
  false,
)
vaultWallBump.repeat.set(2, 1)
export const vaultWallNormal = normalFromCanvas(vaultWallBump, 2.4)
export const vaultWallRoughness = tile(
  (c, n) => {
    c.fillStyle = '#4c4c4c'
    c.fillRect(0, 0, n, n)
    const panelW = n / 4
    for (let col = 0; col < 4; col++) {
      const x = col * panelW
      c.fillStyle = '#d4d4d4'
      c.fillRect(x, 0, 5, n)
      c.fillStyle = '#363636'
      c.fillRect(x + 7, n * 0.76, panelW - 14, n * 0.2)
      c.fillStyle = '#626262'
      c.fillRect(x + 9, 12, panelW - 18, 36)
    }
    noise(c, n, 0.05, 0.18)
  },
  256,
  true,
  false,
)
vaultWallRoughness.repeat.set(2, 1)
export const vaultWallMetalness = tile(
  (c, n) => {
    c.fillStyle = '#a8a8a8'
    c.fillRect(0, 0, n, n)
    const panelW = n / 4
    for (let col = 0; col < 4; col++) {
      const x = col * panelW
      c.fillStyle = '#242424'
      c.fillRect(x, 0, 5, n)
      c.fillStyle = '#d8d8d8'
      c.fillRect(x + 7, n * 0.76, panelW - 14, n * 0.2)
    }
  },
  256,
  true,
  false,
)
vaultWallMetalness.repeat.set(2, 1)

// Industrial hazard warning stripes around the Element Storage Bay floor & alcove
export const hazardTex = tile((c, n) => {
  c.fillStyle = '#16202b'
  c.fillRect(0, 0, n, n)
  c.fillStyle = '#f5b82e'
  for (let i = -n; i < n * 2; i += 44) {
    c.beginPath()
    c.moveTo(i, 0)
    c.lineTo(i + 22, 0)
    c.lineTo(i + 22 - n, n)
    c.lineTo(i - n, n)
    c.closePath()
    c.fill()
  }
  c.fillStyle = 'rgba(0,0,0,0.18)'
  c.fillRect(0, 0, n, 8)
  c.fillRect(0, n - 8, n, 8)
}, 128)
hazardTex.repeat.set(4, 1)

// Glowing wall-mounted Element Spectroscopy & Containment Telemetry monitor
export const telemetryTex = tile(
  (c, n) => {
    c.fillStyle = '#071726'
    c.fillRect(0, 0, n, n)
    c.strokeStyle = '#3ef5e0'
    c.lineWidth = 4
    c.strokeRect(6, 6, n - 12, n - 12)
    // Header bar
    c.fillStyle = '#11364f'
    c.fillRect(10, 10, n - 20, 34)
    c.fillStyle = '#68ffe4'
    c.font = 'bold 16px monospace'
    c.fillText('VAULT CONTAINMENT · ONLINE', 20, 32)
    // Spectral waveform
    c.strokeStyle = '#4effdf'
    c.lineWidth = 2.6
    c.beginPath()
    for (let x = 18; x < n - 18; x += 6) {
      const y = 104 + Math.sin(x * 0.09) * 24 + Math.cos(x * 0.23) * 11
      if (x === 18) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.stroke()
    // Bar spectrum & atomic containment bars
    for (let i = 0; i < 9; i++) {
      const h = 24 + ((i * 29) % 58)
      c.fillStyle = i % 3 === 0 ? '#ffc954' : '#3ee8ff'
      c.fillRect(20 + i * 24, 224 - h, 14, h)
    }
    c.fillStyle = '#8cc7db'
    c.font = 'bold 13px monospace'
    c.fillText('CRYO: -196 C   PRESS: 1.01 ATM', 18, 244)
  },
  256,
  false,
)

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
export const labFloorRoughness = tile(
  (c, n) => {
    c.fillStyle = '#c8c8c8'
    c.fillRect(0, 0, n, n)
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        c.fillStyle = (x + y) % 2 ? '#262626' : '#323232'
        c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60)
      }
    noise(c, n, 0.03, 0.15)
  },
  256,
  true,
  false,
)
labFloorRoughness.repeat.set(4, 4)
export const labFloorNormal = normalFromCanvas(labFloorRoughness, 1.6)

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
export const barkNormal = normalFromCanvas(barkBump, 2.6)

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

// Photorealistic organically shaded tropical Kolkata botanical leaf cluster (soft dappled natural greens + ambient occlusion core — no cartoon outline look!)
function makeLeafCluster(gulmohar = false) {
  return tile(
    (c, n) => {
      c.clearRect(0, 0, n, n)
      // Soft dark inner foliage shadow core so canopy looks lush & volumetric instead of paper-thin cutouts
      const coreG = c.createRadialGradient(n * 0.5, n * 0.52, n * 0.05, n * 0.5, n * 0.52, n * 0.36)
      coreG.addColorStop(0, gulmohar ? 'rgba(26,56,28,0.88)' : 'rgba(20,52,27,0.88)')
      coreG.addColorStop(0.7, gulmohar ? 'rgba(32,74,34,0.45)' : 'rgba(28,68,34,0.42)')
      coreG.addColorStop(1, 'rgba(24,58,28,0)')
      c.fillStyle = coreG
      c.beginPath()
      c.arc(n * 0.5, n * 0.52, n * 0.36, 0, Math.PI * 2)
      c.fill()

      // 145 richly layered, naturally colored tropical banyan/neem leaves (deep olive shadows -> warm sunlit sage tips)
      const greens = gulmohar
        ? ['#1d4323', '#27572c', '#326b34', '#3f7f3c', '#4d9244']
        : ['#183c20', '#214e29', '#2b6131', '#38753b', '#498b44', '#5ca04d']
      for (let i = 0; i < 145; i++) {
        const ring = Math.pow(rand(), 0.62) * 0.42
        const ang = rand() * Math.PI * 2
        const lx = n * (0.5 + Math.cos(ang) * ring)
        const ly = n * (0.5 + Math.sin(ang) * ring)
        const leafAng = ang + (rand() - 0.5) * 1.4
        const len = n * (0.068 + rand() * 0.055)
        const wid = len * (0.42 + rand() * 0.16)
        // Sunlit top/outer leaves brighter, lower/inner leaves darker for real 3D foliage depth!
        const sunBias = (1 - ly / n) * 1.4 + ring * 3.2 + (rand() - 0.5) * 1.2
        const shadeIdx = Math.max(
          0,
          Math.min(greens.length - 1, Math.floor(sunBias)),
        )
        c.save()
        c.translate(lx, ly)
        c.rotate(leafAng)
        c.fillStyle = greens[shadeIdx]
        c.beginPath()
        c.moveTo(-len * 0.25, 0)
        c.quadraticCurveTo(len * 0.3, -wid, len, 0)
        c.quadraticCurveTo(len * 0.3, wid, -len * 0.25, 0)
        c.closePath()
        c.fill()
        // Soft natural highlight along sunlit upper lobe
        if (shadeIdx >= greens.length - 2) {
          c.fillStyle = 'rgba(175,215,120,0.18)'
          c.beginPath()
          c.ellipse(len * 0.35, -wid * 0.22, len * 0.34, wid * 0.22, 0, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
      if (gulmohar) {
        // Natural rich crimson/scarlet Kolkata Krishnachura (Gulmohar) blossom clusters
        const blooms = ['#b82418', '#d43a20', '#e65826', '#f2822e', '#f5b242']
        for (let b = 0; b < 42; b++) {
          const ring = Math.sqrt(rand()) * 0.39
          const ang = rand() * Math.PI * 2
          const bx = n * (0.5 + Math.cos(ang) * ring)
          const by = n * (0.46 + Math.sin(ang) * ring)
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2 + rand() * 0.4
            c.fillStyle = blooms[(b + p) % blooms.length]
            c.beginPath()
            c.ellipse(
              bx + Math.cos(pa) * 5.2,
              by + Math.sin(pa) * 5.2,
              4.8,
              3.2,
              pa,
              0,
              Math.PI * 2,
            )
            c.fill()
          }
          c.fillStyle = '#ffe294'
          c.beginPath()
          c.arc(bx, by, 1.8, 0, Math.PI * 2)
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

// Executive-grade character head canvas texture (distinct Male & Female features, natural eyes, lashes & shading!)
const faceCache = new Map()
export function faceTexture(
  mode: 'spy' | 'partner' | 'npc',
  skinHex: string,
  hairHex: string,
  gender: 'male' | 'female' = 'male',
) {
  const key = `${mode}|${skinHex}|${hairHex}|${gender}`
  if (faceCache.has(key)) return faceCache.get(key)
  const isFemale = gender === 'female'
  const tex = tile(
    (c, n) => {
      c.fillStyle = skinHex
      c.fillRect(0, 0, n, n)
      // Smooth warm sculptural facial lighting + cheek contour + soft jawline shadow
      const g = c.createLinearGradient(0, 0, 0, n)
      g.addColorStop(0, 'rgba(255,248,236,0.18)')
      g.addColorStop(0.56, 'rgba(0,0,0,0)')
      g.addColorStop(1, isFemale ? 'rgba(54,24,16,0.22)' : 'rgba(38,18,10,0.32)')
      c.fillStyle = g
      c.fillRect(0, 0, n, n)

      // Hairline wrap across back, sides & top
      c.fillStyle = hairHex
      c.fillRect(0, 0, n, n * (isFemale ? 0.30 : 0.28))
      c.fillRect(0, 0, n * (isFemale ? 0.30 : 0.275), n * (isFemale ? 0.86 : 0.72))
      c.fillRect(n * (isFemale ? 0.70 : 0.725), 0, n * (isFemale ? 0.30 : 0.275), n * (isFemale ? 0.86 : 0.72))
      if (!isFemale) {
        // Tapered executive sideburns near ears
        c.fillRect(n * 0.27, n * 0.27, n * 0.038, n * 0.24)
        c.fillRect(n * 0.692, n * 0.27, n * 0.038, n * 0.24)
        // Crisp groomed forehead hairline
        c.beginPath()
        c.moveTo(n * 0.28, n * 0.26)
        c.quadraticCurveTo(n * 0.5, n * 0.34, n * 0.72, n * 0.26)
        c.lineTo(n * 0.72, 0)
        c.lineTo(n * 0.28, 0)
        c.closePath()
        c.fill()
      } else {
        // Soft curved side-parted framing hairline for female agents
        c.beginPath()
        c.moveTo(n * 0.28, n * 0.34)
        c.quadraticCurveTo(n * 0.43, n * 0.36, n * 0.56, n * 0.28)
        c.quadraticCurveTo(n * 0.66, n * 0.33, n * 0.72, n * 0.34)
        c.lineTo(n * 0.72, 0)
        c.lineTo(n * 0.28, 0)
        c.closePath()
        c.fill()
      }

      const cx = n * 0.5
      // Subtle cheekbone blush warmth
      for (const side of [-1, 1]) {
        const bg = c.createRadialGradient(
          cx + side * 24,
          n * 0.6,
          2,
          cx + side * 24,
          n * 0.6,
          17,
        )
        bg.addColorStop(0, isFemale ? 'rgba(222,98,94,0.28)' : 'rgba(205,105,88,0.16)')
        bg.addColorStop(1, 'rgba(218,100,88,0)')
        c.fillStyle = bg
        c.fillRect(cx + side * 24 - 17, n * 0.6 - 17, 34, 34)
      }

      // Contoured natural eyebrows (sculpted arch for female, fuller executive brow for male)
      c.strokeStyle = hairHex
      c.lineWidth = isFemale ? 3.0 : 4.4
      c.lineCap = 'round'
      for (const side of [-1, 1]) {
        c.beginPath()
        if (isFemale) {
          c.moveTo(cx + side * 9, n * 0.432)
          c.quadraticCurveTo(cx + side * 20, n * 0.392, cx + side * 30, n * 0.428)
        } else {
          c.moveTo(cx + side * 8.5, n * 0.43)
          c.quadraticCurveTo(cx + side * 19, n * 0.408, cx + side * 30, n * 0.432)
        }
        c.stroke()
      }

      // Expressive realistic eyes with iris depth, catchlight & refined lashes
      for (const side of [-1, 1]) {
        const ex = cx + side * 18
        c.fillStyle = '#fafcff'
        c.beginPath()
        c.ellipse(ex, n * 0.51, isFemale ? 10.2 : 9.2, isFemale ? 6.8 : 5.8, 0, 0, Math.PI * 2)
        c.fill()
        // Natural rich iris
        c.fillStyle = mode === 'spy' ? '#1c3e4f' : mode === 'partner' ? '#184b5c' : '#2d1c15'
        c.beginPath()
        c.arc(ex, n * 0.51, isFemale ? 5.4 : 4.9, 0, Math.PI * 2)
        c.fill()
        // Pupil
        c.fillStyle = '#0c0b10'
        c.beginPath()
        c.arc(ex, n * 0.51, 2.7, 0, Math.PI * 2)
        c.fill()
        // Crisp specular catchlight
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.arc(ex - 1.8, n * 0.493, 1.7, 0, Math.PI * 2)
        c.fill()
        // Upper lash line (subtle winged liner accent for female agents)
        c.strokeStyle = '#181216'
        c.lineWidth = isFemale ? 3.1 : 2.3
        c.beginPath()
        c.arc(ex, n * 0.52, isFemale ? 10.0 : 9.0, Math.PI * 1.1, Math.PI * 1.9)
        c.stroke()
        if (isFemale) {
          c.beginPath()
          c.moveTo(ex + side * 9.2, n * 0.502)
          c.lineTo(ex + side * 13.0, n * 0.486)
          c.stroke()
        }
      }

      // Subtle nose bridge shadow & refined natural lips
      c.fillStyle = 'rgba(65,28,16,0.18)'
      c.beginPath()
      c.ellipse(cx, n * 0.61, isFemale ? 3.6 : 4.5, 2.3, 0, 0, Math.PI * 2)
      c.fill()
      if (isFemale) {
        // Refined sculpted rose-terracotta lips
        c.fillStyle = '#a8474b'
        c.beginPath()
        c.moveTo(cx - 11.5, n * 0.695)
        c.quadraticCurveTo(cx - 4.5, n * 0.675, cx, n * 0.688)
        c.quadraticCurveTo(cx + 4.5, n * 0.675, cx + 11.5, n * 0.695)
        c.quadraticCurveTo(cx, n * 0.742, cx - 11.5, n * 0.695)
        c.closePath()
        c.fill()
        c.strokeStyle = 'rgba(255,215,210,0.45)'
        c.lineWidth = 1.4
        c.beginPath()
        c.moveTo(cx - 5, n * 0.715)
        c.quadraticCurveTo(cx, n * 0.728, cx + 5, n * 0.715)
        c.stroke()
      } else {
        // Clean executive jaw shadow + confident smile
        c.fillStyle = 'rgba(28,18,16,0.08)'
        c.beginPath()
        c.ellipse(cx, n * 0.74, 24, 15, 0, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = '#682c22'
        c.lineWidth = 3.1
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(cx - 11, n * 0.695)
        c.quadraticCurveTo(cx, n * 0.738, cx + 11, n * 0.695)
        c.stroke()
      }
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
const facadeNormals = new Map()
const facadeRoughnesses = new Map()
const facadeMetalnesses = new Map()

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
          : '#162838'
    c.fillRect(0, 0, n, n)
    if (style !== 'glass') noise(c, n, 0.055, 0.24)

    // Heritage horizontal plaster coursing & subtle masonry joints
    if (style === 'heritage') {
      for (let y = 0; y < n; y += 16) {
        c.fillStyle = y % 32 === 0 ? 'rgba(255,244,225,0.08)' : 'rgba(65,30,15,0.08)'
        c.fillRect(0, y, n, 2)
      }
    } else if (style === 'industrial') {
      // Heavy precast reinforced concrete slab seams & bolt channels
      for (let y = 0; y < n; y += 64) {
        c.fillStyle = 'rgba(12,18,24,0.45)'
        c.fillRect(0, y, n, 4)
        c.fillStyle = 'rgba(210,228,240,0.12)'
        c.fillRect(0, y + 4, n, 2)
      }
    }

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        let w = n / 6,
          h = n / 8,
          x = w * col,
          y = h * row
        if (style === 'heritage') {
          // Carved limestone floor cornice + subtle shadow under ledge
          c.fillStyle = 'rgba(42,20,12,0.28)'
          c.fillRect(x, y + h - 8, w, 3)
          c.fillStyle = '#f5dcaf'
          c.fillRect(x, y + h - 5, w, 5)
          c.fillStyle = '#fcecd0'
          c.fillRect(x + 10, y + 5, w - 20, 4.5)
          // Arched Kolkata heritage stucco surround + recessed sill
          c.fillStyle = '#edd3a6'
          c.fillRect(x + 13, y + 9, w - 26, 46)
          c.fillStyle = 'rgba(30,16,10,0.34)'
          c.fillRect(x + 15, y + 11, w - 30, 42)
          // Kolkata emerald khorkhori louvered wooden shutters
          c.fillStyle = '#184b40'
          c.fillRect(x + 17, y + 12, w - 34, 40)
          if (rand() < 0.3) {
            c.fillStyle = '#ffd98e'
            c.fillRect(x + 28, y + 15, w - 56, 34)
          }
          c.fillStyle = '#3c7b6a'
          for (let j = 0; j < 7; j++) {
            c.fillRect(x + 19, y + 14 + 5 * j, 11, 2.2)
            c.fillRect(x + w - 30, y + 14 + 5 * j, 11, 2.2)
          }
          // Cast-iron Kolkata verandah balcony grill
          c.fillStyle = '#121b22'
          c.fillRect(x + 10, y + 39, w - 20, 2.5)
          c.fillRect(x + 10, y + 54, w - 20, 2.5)
          for (let j = 0; j < 9; j++) {
            c.fillRect(x + 12 + j * ((w - 26) / 8), y + 40, 1.8, 15)
          }
        } else if (style === 'industrial') {
          // Ribbed armored laboratory concrete wall with deep-set reinforced window bay
          c.fillStyle = '#1b2630'
          c.fillRect(x + 5, y + 9, w - 10, h - 20)
          const lit = rand() < 0.32
          c.fillStyle = lit ? '#ffbe66' : '#4a7589'
          c.fillRect(x + 9, y + 13, w - 18, h - 28)
          c.fillStyle = 'rgba(255,255,255,0.18)'
          c.fillRect(x + 10, y + 14, w - 20, 4)
          c.fillStyle = '#7e91a1'
          c.fillRect(x, y, 5, h)
          c.fillRect(x, y + h - 8, w, 8)
          c.fillStyle = '#f59d3d'
          if (row % 4 === 0) c.fillRect(x + 7, y + h - 5.5, w - 14, 3)
        } else {
          // Architectural concrete-and-steel framed curtain wall with deep mullion shadow + sky sheen
          c.fillStyle = '#243a4d'
          c.fillRect(x, y, w, h)
          const g = c.createLinearGradient(x, y, x + w, y + h)
          const lit = rand() < 0.28
          const warm = rand() < 0.65
          if (lit) {
            g.addColorStop(0, warm ? '#f7ca7e' : '#8ef2ff')
            g.addColorStop(1, warm ? '#ffebb8' : '#d2fcff')
          } else {
            g.addColorStop(0, towerGlass[i % 5])
            g.addColorStop(0.5, '#467c94')
            g.addColorStop(1, '#84bcc9')
          }
          c.fillStyle = g
          c.fillRect(x + 4, y + 5, w - 8, h - 13)
          // Deep recessed lintel shadow
          c.fillStyle = lit ? 'rgba(180,105,40,0.2)' : 'rgba(5,16,28,0.52)'
          c.fillRect(x + 4, y + 5, w - 8, 10)
          // Diagonal reflective glass sheen
          c.fillStyle = 'rgba(255,255,255,0.28)'
          c.beginPath()
          c.moveTo(x + 6, y + 6)
          c.lineTo(x + w * 0.48, y + 6)
          c.lineTo(x + w * 0.2, y + h - 10)
          c.lineTo(x + 6, y + h - 10)
          c.closePath()
          c.fill()
          // Solid anodized aluminum vertical mullions + structural concrete floor spandrel
          c.fillStyle = '#b4ccd8'
          c.fillRect(x, y, 3.5, h)
          c.fillRect(x + w - 2.5, y, 2.5, h)
          c.fillStyle = '#122232'
          c.fillRect(x, y + h - 8, w, 8)
          c.fillStyle = '#cfe4ef'
          c.fillRect(x, y + h - 9, w, 2)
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

  const roughMap = tile(
    (c, n) => {
      c.fillStyle = style === 'heritage' ? '#dcdcdc' : style === 'industrial' ? '#c8c8c8' : '#a8a8a8'
      c.fillRect(0, 0, n, n)
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 6; col++) {
          let w = n / 6,
            h = n / 8,
            x = w * col,
            y = h * row
          // Glossy glass panes catch HDRI sky reflections while stone/concrete stays matte!
          c.fillStyle = style === 'glass' ? '#161616' : style === 'industrial' ? '#2c2c2c' : '#4a4a4a'
          c.fillRect(x + 4, y + 6, w - 8, h - 14)
        }
    },
    256,
    true,
    false,
  )
  const metalMap = tile(
    (c, n) => {
      c.fillStyle = style === 'heritage' ? '#141414' : style === 'industrial' ? '#6a6a6a' : '#787878'
      c.fillRect(0, 0, n, n)
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 6; col++) {
          let w = n / 6,
            h = n / 8,
            x = w * col,
            y = h * row
          c.fillStyle = style === 'glass' ? '#c4c4c4' : style === 'industrial' ? '#8c8c8c' : '#262626'
          c.fillRect(x + 4, y + 6, w - 8, h - 14)
        }
    },
    256,
    true,
    false,
  )

  windows.set(key, diffuse)
  emissiveWindows.set(key, emis)
  facadeBumps.set(key, bump)
  facadeNormals.set(key, normalFromCanvas(bump, style === 'heritage' ? 2.4 : 1.7))
  facadeRoughnesses.set(key, roughMap)
  facadeMetalnesses.set(key, metalMap)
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
    const norm = facadeNormals.get(matKey)
    const rough = facadeRoughnesses.get(matKey)
    const metal = facadeMetalnesses.get(matKey)
    mat = new T.MeshStandardMaterial({
      map: tex,
      normalMap: norm,
      normalScale: new T.Vector2(
        texStyle === 'heritage' ? 0.95 : 0.72,
        texStyle === 'heritage' ? 0.95 : 0.72,
      ),
      roughnessMap: rough,
      roughness: 1.0,
      metalnessMap: metal,
      metalness: texStyle === 'heritage' ? 0.25 : 0.88,
      envMapIntensity: texStyle === 'glass' ? 1.45 : texStyle === 'industrial' ? 0.95 : 0.65,
      emissive: 0xffffff,
      emissiveMap: emis,
      emissiveIntensity: 0.55,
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
