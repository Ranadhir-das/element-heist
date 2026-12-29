// Next-Gen WebGL 2 Rendering Stack:
// 1. Procedural Floating-Point HDRI Lighting (PMREM IBL for Day / Golden Hour / Night / Sci-Fi Vault)
// 2. Real-Time Planar Reflections (Wet Kolkata Streets + Glossy Element Vault Floor via Three.js Reflector)
// 3. Depth-Reconstructed World-Space Volumetric Height Fog + Henyey-Greenstein Mie Sun Scattering
// 4. Selective Half-Resolution HDR Bloom
// 5. 3-Way Lift/Gamma/Gain Filmic ACES Color Grading + Vignette + Anti-Banding Dither
import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

export type GraphicsQuality = 'ultra' | 'balanced' | 'fast'

export interface RenderState {
  time: number
  phase: number
  inside: boolean
  drone: boolean
  heat: number
  sunDir: T.Vector3
  playerPos: T.Vector3
  fx: string
  vaultAccentHex: number
  rain: number
  wetness: number
}

let quality: GraphicsQuality = 'ultra'
export function getGraphicsQuality(): GraphicsQuality {
  return quality
}
export function setGraphicsQuality(q: GraphicsQuality) {
  quality = q
  syncReflectorVisibility()
}

// =========================================================================
// 1. TRUE FLOATING-POINT PROCEDURAL HDRI IBL (PMREMGenerator)
// =========================================================================
interface HdriSet {
  day: T.Texture
  dusk: T.Texture
  night: T.Texture
  vault: T.Texture
}

let hdris: HdriSet | null = null
let activeHdriKey = ''

function synthEquirectHDRI(
  mode: 'day' | 'dusk' | 'night' | 'vault',
  w = 128,
  h = 64,
): T.DataTexture {
  const data = new Float32Array(w * h * 4)
  // Sun direction in spherical coordinates (matches Kolkata sky orientation)
  const sunEl = mode === 'day' ? 0.56 : mode === 'dusk' ? 0.14 : -0.25
  const sunAz = mode === 'day' ? -0.9 : -1.25
  const sx = Math.cos(sunEl) * Math.cos(sunAz)
  const sy = Math.sin(sunEl)
  const sz = Math.cos(sunEl) * Math.sin(sunAz)

  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h
    const theta = (1 - v) * Math.PI // 0 = zenith (+Y), PI = nadir (-Y)
    const sinT = Math.sin(theta)
    const dy = Math.cos(theta)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w
      const phi = u * Math.PI * 2
      const dx = sinT * Math.cos(phi)
      const dz = sinT * Math.sin(phi)
      const idx = (y * w + x) * 4

      let r = 0,
        g = 0,
        b = 0

      if (mode === 'vault') {
        // High-contrast Sci-Fi Laboratory HDRI: bright overhead skylight softboxes + cyan/gold rim strips!
        if (dy > 0.42) {
          const panel =
            (Math.abs(Math.sin(dx * 5.2)) > 0.35 &&
              Math.abs(Math.sin(dz * 4.4)) > 0.35)
              ? 1
              : 0
          const k = Math.pow((dy - 0.42) / 0.58, 0.7)
          r = 0.28 + panel * 3.8 * k
          g = 0.62 + panel * 5.6 * k
          b = 0.78 + panel * 6.0 * k
        } else if (dy > -0.15) {
          // Wall bounce + glowing cyan LED perimeter band + warm gold specimen reflection
          const strip = Math.exp(-Math.pow((dy - 0.14) * 14, 2))
          const goldRim = Math.exp(-Math.pow((dy + 0.02) * 18, 2)) * 0.55
          r = 0.11 + strip * 0.65 + goldRim * 2.1
          g = 0.24 + strip * 2.8 + goldRim * 1.45
          b = 0.36 + strip * 3.1 + goldRim * 0.42
        } else {
          // Dark polished laboratory floor bounce
          r = 0.08
          g = 0.16
          b = 0.24
        }
      } else {
        const sunDot = Math.max(0, dx * sx + dy * sy + dz * sz)
        const up = Math.max(0, dy)
        const horizon = Math.pow(1 - Math.abs(dy), 3.6)

        if (mode === 'day') {
          // Bright Kolkata Azure Sky + Warm Golden Sun Radiance + Warm Sandstone Ground Bounce
          if (dy >= 0) {
            r = 0.26 * (1 - up) + 0.12 * up + horizon * 0.85
            g = 0.62 * (1 - up) + 0.42 * up + horizon * 0.88
            b = 1.05 * (1 - up) + 1.28 * up + horizon * 0.76
            // True HDR Sun Disc (radiance > 14.0!) + Mie Solar Corona
            const corona = Math.pow(sunDot, 12) * 1.9
            const disc = Math.pow(sunDot, 220) * 15.5
            r += corona * 1.15 + disc * 1.1
            g += corona * 0.98 + disc * 1.02
            b += corona * 0.72 + disc * 0.85
            // Soft sunlit cumulus clouds band
            const cl =
              Math.max(0, Math.sin(phi * 5 + dy * 8) * Math.cos(phi * 3 - dy * 5)) *
              Math.exp(-Math.pow((dy - 0.26) * 5.5, 2))
            r += cl * 0.95
            g += cl * 0.94
            b += cl * 0.92
          } else {
            const dn = Math.min(1, -dy)
            r = 0.38 * (1 - dn) + 0.14 * dn
            g = 0.35 * (1 - dn) + 0.15 * dn
            b = 0.32 * (1 - dn) + 0.18 * dn
          }
        } else if (mode === 'dusk') {
          if (dy >= 0) {
            r = 0.78 * (1 - up) + 0.12 * up + horizon * 1.65
            g = 0.36 * (1 - up) + 0.18 * up + horizon * 0.78
            b = 0.46 * (1 - up) + 0.54 * up + horizon * 0.32
            const corona = Math.pow(sunDot, 8) * 2.4
            const disc = Math.pow(sunDot, 160) * 13.0
            r += corona * 1.35 + disc * 1.25
            g += corona * 0.72 + disc * 0.78
            b += corona * 0.32 + disc * 0.38
          } else {
            r = 0.26
            g = 0.18
            b = 0.2
          }
        } else {
          // Cinematic Neon Kolkata Night HDRI (cool moonlight zenith + glowing amber/cyan city horizon!)
          if (dy >= 0) {
            const neonCity =
              horizon *
              (0.55 + 0.45 * Math.sin(phi * 6.0) * Math.sin(phi * 6.0))
            r = 0.04 + neonCity * 0.65
            g = 0.09 + neonCity * 0.92
            b = 0.22 + up * 0.18 + neonCity * 1.25
            const moonDot = Math.max(0, dx * -0.5 + dy * 0.7 + dz * 0.5)
            const moon = Math.pow(moonDot, 140) * 4.5
            r += moon * 0.78
            g += moon * 0.88
            b += moon * 1.15
          } else {
            r = 0.06
            g = 0.1
            b = 0.16
          }
        }
      }

      data[idx] = r
      data[idx + 1] = g
      data[idx + 2] = b
      data[idx + 3] = 1.0
    }
  }

  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.colorSpace = T.LinearSRGBColorSpace
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function initHDRI(renderer: T.WebGLRenderer, scene: T.Scene) {
  if (hdris) return
  try {
    const pmrem = new T.PMREMGenerator(renderer)
    pmrem.compileEquirectangularShader()
    const bake = (mode: 'day' | 'dusk' | 'night' | 'vault') => {
      const src = synthEquirectHDRI(mode)
      const rt = pmrem.fromEquirectangular(src)
      src.dispose()
      return rt.texture
    }
    hdris = {
      day: bake('day'),
      dusk: bake('dusk'),
      night: bake('night'),
      vault: bake('vault'),
    }
    pmrem.dispose()
    scene.environment = hdris.day
    ;(scene as any).environmentIntensity = 0.92
    activeHdriKey = 'day'
  } catch (e) {
    console.warn('HDRI bake skipped:', e)
  }
}

export function updateHDRI(scene: T.Scene, phase: number, inside: boolean) {
  if (!hdris) return
  const k = Math.max(0, Math.sin(phase * Math.PI * 2))
  const nextKey = inside ? 'vault' : k < 0.16 ? 'night' : k < 0.42 ? 'dusk' : 'day'
  if (nextKey !== activeHdriKey) {
    activeHdriKey = nextKey
    scene.environment = hdris[nextKey]
  }
  ;(scene as any).environmentIntensity = inside
    ? 1.15
    : nextKey === 'day'
      ? 0.92
      : nextKey === 'dusk'
        ? 0.86
        : 0.72
}

// =========================================================================
// 2. REAL-TIME PLANAR REFLECTIONS (Wet Kolkata Streets + Glossy Lab Vault)
// =========================================================================
const WetStreetReflectorShader = {
  name: 'WetStreetReflectorShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uCamPos: { value: new T.Vector3() },
    uCenter: { value: new T.Vector2() },
    uOpacity: { value: 0.48 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uCamPos;
    uniform vec2 uCenter;
    uniform float uOpacity;
    varying vec4 vUv;
    varying vec3 vWorldPos;

    // Smooth deterministic world-space Kolkata monsoon puddle mask (never slides with player!)
    float puddleNoise(vec2 p) {
      float n = sin(p.x * 0.19 + sin(p.y * 0.13) * 1.6) * cos(p.y * 0.17 - cos(p.x * 0.11) * 1.4);
      n += 0.5 * sin(p.x * 0.43 - p.y * 0.37) * cos(p.x * 0.29 + p.y * 0.41);
      return n * 0.33 + 0.5;
    }

    void main() {
      // Mask reflections strictly onto Kolkata asphalt roadways using smooth rounded-corner sidewalk SDF (r = 3.2m)!
      vec2 blockCell = abs(vWorldPos.xz - floor((vWorldPos.xz + 18.0) / 36.0) * 36.0);
      vec2 q = blockCell - vec2(9.35, 9.35);
      float sidewalkDist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 3.2;
      float onRoad = smoothstep(-0.05, 0.55, sidewalkDist);
      if (onRoad < 0.02) discard;

      float dist = length(vWorldPos.xz - uCenter);
      float edgeFade = 1.0 - smoothstep(13.0, 26.5, dist);
      if (edgeFade < 0.01) discard;

      // Localized rain puddles (realistic after-rain patches, NOT an entire flooded street!)
      float pNoise = puddleNoise(vWorldPos.xz);
      float pMask = smoothstep(0.42, 0.72, pNoise);
      if (pMask < 0.02) discard;

      // Subtle animated water micro-ripple on planar reflection UVs
      vec2 rip = vec2(
        sin(vWorldPos.x * 2.6 + uTime * 2.4) * 0.0018,
        cos(vWorldPos.z * 2.9 - uTime * 2.1) * 0.0018
      );
      vec4 projUv = vUv;
      projUv.xy += rip * projUv.w;
      vec3 refl = texture2DProj(tDiffuse, projUv).rgb * color;

      // Grazing Schlick Fresnel + localized rain puddle mask
      vec3 V = normalize(uCamPos - vWorldPos);
      float fresnel = 0.25 + 0.75 * pow(1.0 - max(V.y, 0.0), 2.8);
      float alpha = onRoad * edgeFade * fresnel * pMask * uOpacity;

      gl_FragColor = vec4(refl, clamp(alpha, 0.0, 0.62));
    }
  `,
}

const VaultFloorReflectorShader = {
  name: 'VaultFloorReflectorShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uCamPos: { value: new T.Vector3() },
    uOpacity: { value: 0.44 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform vec3 uCamPos;
    uniform float uOpacity;
    varying vec4 vUv;
    varying vec3 vWorldPos;

    void main() {
      vec3 refl = texture2DProj(tDiffuse, vUv).rgb * color;
      vec3 V = normalize(uCamPos - vWorldPos);
      float fresnel = 0.34 + 0.66 * pow(1.0 - max(V.y, 0.0), 2.6);
      // Matte lab-tile grout joints break up reflection like authentic polished laboratory granite tiles!
      vec2 tileUv = fract(vWorldPos.xz * 0.55);
      float grout = smoothstep(0.0, 0.04, tileUv.x) * smoothstep(0.0, 0.04, tileUv.y)
                  * smoothstep(0.0, 0.04, 1.0 - tileUv.x) * smoothstep(0.0, 0.04, 1.0 - tileUv.y);
      float alpha = fresnel * mix(0.2, 1.0, grout) * uOpacity;
      gl_FragColor = vec4(refl, clamp(alpha, 0.0, 0.58));
    }
  `,
}

let streetReflector: Reflector | null = null
let vaultReflector: Reflector | null = null
let lastInsideFlag = false
let lastDroneFlag = false
let lastWetness = 0

function syncReflectorVisibility() {
  if (streetReflector) {
    // Only show rain-puddle street planar reflections during/after rain (dry roads stay dry!)
    streetReflector.visible =
      !lastInsideFlag &&
      !lastDroneFlag &&
      quality === 'ultra' &&
      lastWetness > 0.04
  }
  if (vaultReflector) {
    vaultReflector.visible = lastInsideFlag && quality !== 'fast'
  }
}

export function initPlanarReflections(city: T.Group, room: T.Group) {
  if (!streetReflector) {
    streetReflector = new Reflector(new T.PlaneGeometry(54, 54), {
      clipBias: 0.004,
      textureWidth: 512,
      textureHeight: 512,
      color: 0xa2bccf,
      multisample: 0,
      shader: WetStreetReflectorShader as any,
    })
    streetReflector.rotation.x = -Math.PI / 2
    streetReflector.position.set(0, 0.022, 14)
    streetReflector.renderOrder = 2
    const mat = streetReflector.material as T.ShaderMaterial
    mat.transparent = true
    mat.depthWrite = false
    city.add(streetReflector)
  }
  if (!vaultReflector) {
    vaultReflector = new Reflector(new T.PlaneGeometry(13.6, 13.6), {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x9cd2e6,
      multisample: 0,
      shader: VaultFloorReflectorShader as any,
    })
    vaultReflector.rotation.x = -Math.PI / 2
    vaultReflector.position.set(0, 0.014, 0)
    vaultReflector.renderOrder = 2
    const mat = vaultReflector.material as T.ShaderMaterial
    mat.transparent = true
    mat.depthWrite = false
    room.add(vaultReflector)
  }
  syncReflectorVisibility()
}

export function updatePlanarReflections(
  cam: T.Camera,
  playerPos: T.Vector3,
  time: number,
  inside: boolean,
  drone: boolean,
  phase: number,
  wetness: number,
) {
  lastInsideFlag = inside
  lastDroneFlag = drone
  lastWetness = wetness
  syncReflectorVisibility()
  if (streetReflector && streetReflector.visible) {
    streetReflector.position.x = playerPos.x
    streetReflector.position.z = playerPos.z
    const u = (streetReflector.material as T.ShaderMaterial).uniforms
    u.uTime.value = time
    u.uCamPos.value.copy(cam.position)
    u.uCenter.value.set(playerPos.x, playerPos.z)
    const k = Math.max(0, Math.sin(phase * Math.PI * 2))
    // Smoothly ramps in ONLY during/after rain and dries cleanly back to 0!
    u.uOpacity.value = wetness * (0.38 + (1 - k) * 0.2)
  }
  if (vaultReflector && vaultReflector.visible) {
    const u = (vaultReflector.material as T.ShaderMaterial).uniforms
    u.uCamPos.value.copy(cam.position)
  }
}

// =========================================================================
// 3, 4 & 5. VOLUMETRIC FOG + SELECTIVE HDR BLOOM + 3-WAY ACES COLOR GRADING
// =========================================================================
let postReady = false
let sceneTarget: T.WebGLRenderTarget | null = null
let fogTarget: T.WebGLRenderTarget | null = null
let bloomA: T.WebGLRenderTarget | null = null
let bloomB: T.WebGLRenderTarget | null = null

const postScene = new T.Scene()
const postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const quadGeo = new T.PlaneGeometry(2, 2)
const quadMesh = new T.Mesh(quadGeo)
quadMesh.frustumCulled = false
postScene.add(quadMesh)

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

// Pass 1: World-Space Volumetric Height Fog + Henyey-Greenstein Mie Sun-Scattering + Vault Cryo Light Haze
const volumetricFogMat = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tColor: { value: null },
    tDepth: { value: null },
    uInvProj: { value: new T.Matrix4() },
    uCamWorld: { value: new T.Matrix4() },
    uCamPos: { value: new T.Vector3() },
    uSunDir: { value: new T.Vector3(-0.6, 0.65, 0.45) },
    uFogColor: { value: new T.Color(0x9bcce8) },
    uSunFogColor: { value: new T.Color(0xffdfa8) },
    uVaultFogColor: { value: new T.Color(0x165a6e) },
    uTime: { value: 0 },
    uDensity: { value: 0.0055 },
    uHeightFalloff: { value: 0.068 },
    uMieStrength: { value: 0.55 },
    uInside: { value: 0 },
    uDrone: { value: 0 },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tColor;
    uniform sampler2D tDepth;
    uniform mat4 uInvProj;
    uniform mat4 uCamWorld;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uFogColor;
    uniform vec3 uSunFogColor;
    uniform vec3 uVaultFogColor;
    uniform float uTime;
    uniform float uDensity;
    uniform float uHeightFalloff;
    uniform float uMieStrength;
    uniform float uInside;
    uniform float uDrone;
    varying vec2 vUv;

    // Fast animated 3D volumetric mist density modulation
    float mistNoise(vec3 p) {
      vec3 q = p * 0.042 + vec3(uTime * 0.09, 0.0, uTime * 0.05);
      float a = sin(q.x + sin(q.z * 1.3)) * cos(q.z + cos(q.x * 1.1));
      float b = sin(q.x * 2.1 - q.z * 1.7 + uTime * 0.14) * 0.5;
      return clamp(0.68 + 0.32 * (a * 0.65 + b * 0.35), 0.35, 1.25);
    }

    // Henyey-Greenstein forward Mie scattering phase function
    float hgPhase(float cosTheta, float g) {
      float g2 = g * g;
      return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(0.001, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
    }

    void main() {
      vec3 col = texture2D(tColor, vUv).rgb;
      if (uDrone > 0.5) {
        gl_FragColor = vec4(col, 1.0);
        return;
      }

      float rawDepth = texture2D(tDepth, vUv).r;
      // Reconstruct exact world-space pixel position from hardware depth
      vec4 ndc = vec4(vUv * 2.0 - 1.0, rawDepth * 2.0 - 1.0, 1.0);
      vec4 viewPos = uInvProj * ndc;
      viewPos /= max(abs(viewPos.w), 0.00001) * sign(viewPos.w);
      vec3 worldPos = (uCamWorld * viewPos).xyz;

      vec3 ray = worldPos - uCamPos;
      float dist = length(ray);
      vec3 rayDir = ray / max(dist, 0.0001);
      float isSky = step(0.9997, rawDepth);

      if (uInside > 0.5) {
        // Moody Cryo-Laboratory Volumetric Haze + Overhead Containment Shaft Scatter
        float dVault = min(dist, 22.0);
        float beamDist = length(worldPos.xz - vec2(0.0, -2.0));
        float shaft = exp(-beamDist * beamDist * 0.14) * smoothstep(0.0, 4.8, worldPos.y);
        float fogAmt = (1.0 - exp(-dVault * 0.022)) * (1.0 - isSky);
        vec3 haze = uVaultFogColor * (0.45 + 0.75 * shaft);
        col = mix(col, haze, clamp(fogAmt * 0.34, 0.0, 0.32));
        col += uVaultFogColor * shaft * 0.085 * (1.0 - isSky);
        gl_FragColor = vec4(col, 1.0);
        return;
      }

      // Outdoor World-Space Volumetric Height Fog + Mie Sun God-Ray Inscattering!
      float effDist = mix(min(dist, 420.0), 310.0, isSky);
      // 3-step analytical + noise-modulated volumetric ray integral along view ray
      float accum = 0.0;
      for (int i = 0; i < 3; i++) {
        float t = (float(i) + 0.5) / 3.0;
        vec3 sp = uCamPos + rayDir * (effDist * t);
        float hFactor = exp(-max(sp.y - 1.5, 0.0) * uHeightFalloff);
        accum += hFactor * mistNoise(sp);
      }
      float opticalDepth = (accum / 3.0) * effDist * uDensity;
      float fogFactor = clamp(1.0 - exp(-opticalDepth), 0.0, 0.82);
      // Keep distant sky clear except for horizon haze & warm Mie sun-scatter!
      float skyHorizon = exp(-max(rayDir.y, 0.0) * 7.5);
      fogFactor *= mix(1.0, skyHorizon * 0.52, isSky);

      float sunDot = max(dot(rayDir, normalize(uSunDir)), 0.0);
      float mie = clamp(hgPhase(sunDot, 0.72) * 1.45, 0.0, 2.2) * uMieStrength;
      vec3 scatteredFog = uFogColor + uSunFogColor * mie * (0.48 + 0.52 * fogFactor);

      col = mix(col, scatteredFog, fogFactor);
      // Subtle volumetric sun-shaft aerial glow toward the solar disc
      col += uSunFogColor * pow(sunDot, 7.0) * 0.14 * uMieStrength * smoothstep(14.0, 95.0, effDist);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
})

// Pass 2: Soft-Knee HDR Bloom Threshold Extract
const bloomExtractMat = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tDiffuse: { value: null },
    uThreshold: { value: 0.9 },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uThreshold;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float soft = clamp((lum - uThreshold + 0.25) / 0.5, 0.0, 1.0);
      soft = soft * soft * (3.0 - 2.0 * soft);
      float contrib = max(lum - uThreshold, 0.0) + soft * 0.12;
      vec3 outCol = c * (contrib / max(lum, 0.0001));
      gl_FragColor = vec4(min(outCol, vec3(4.0)), 1.0);
    }
  `,
})

// Pass 3: Separable 9-Tap Gaussian Blur for Smooth Cinema Bloom
const blurMat = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tDiffuse: { value: null },
    uTexel: { value: new T.Vector2(1 / 512, 1 / 512) },
    uDir: { value: new T.Vector2(1, 0) },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexel;
    uniform vec2 uDir;
    varying vec2 vUv;
    void main() {
      vec2 stepUv = uTexel * uDir * 1.75;
      vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
      sum += texture2D(tDiffuse, vUv + stepUv * 1.0).rgb * 0.1945946;
      sum += texture2D(tDiffuse, vUv - stepUv * 1.0).rgb * 0.1945946;
      sum += texture2D(tDiffuse, vUv + stepUv * 2.0).rgb * 0.1216216;
      sum += texture2D(tDiffuse, vUv - stepUv * 2.0).rgb * 0.1216216;
      sum += texture2D(tDiffuse, vUv + stepUv * 3.0).rgb * 0.054054;
      sum += texture2D(tDiffuse, vUv - stepUv * 3.0).rgb * 0.054054;
      sum += texture2D(tDiffuse, vUv + stepUv * 4.0).rgb * 0.016216;
      sum += texture2D(tDiffuse, vUv - stepUv * 4.0).rgb * 0.016216;
      gl_FragColor = vec4(sum, 1.0);
    }
  `,
})

// Pass 4: FXAA 3.11 Sub-Pixel Anti-Aliasing + 3-Way Filmic ACES Color Grading + Bloom + Vignette + Dither
const colorGradeMat = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tScene: { value: null },
    tBloom: { value: null },
    uTexel: { value: new T.Vector2(1 / 1280, 1 / 720) },
    uBloomStrength: { value: 0.3 },
    uExposure: { value: 1.08 },
    uLift: { value: new T.Vector3(-0.012, 0.004, 0.018) },
    uGamma: { value: new T.Vector3(1.01, 1.0, 0.99) },
    uGain: { value: new T.Vector3(1.05, 1.01, 0.96) },
    uContrast: { value: 1.06 },
    uSaturation: { value: 1.12 },
    uVignette: { value: 0.24 },
    uTime: { value: 0 },
  },
  vertexShader: FULLSCREEN_VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tScene;
    uniform sampler2D tBloom;
    uniform vec2 uTexel;
    uniform float uBloomStrength;
    uniform float uExposure;
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform float uTime;
    varying vec2 vUv;

    // ACES Filmic Tone Mapping Curve (Narkowicz fit — crisp highlights, rich midtones)
    vec3 acesFilm(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    float lumaOf(vec3 rgb) {
      return dot(rgb, vec3(0.299, 0.587, 0.114));
    }

    // Tone-mapped sample helper for perceptual FXAA edge smoothing (eliminates jagged/broken lines!)
    vec3 sampleTM(vec2 uv) {
      vec3 c = texture2D(tScene, uv).rgb * uExposure;
      return acesFilm(c);
    }

    void main() {
      // FXAA 3.11 edge detection & smooth sub-pixel blend on tone-mapped scene!
      vec3 rgbM = sampleTM(vUv);
      vec3 rgbNW = sampleTM(vUv + vec2(-1.0, -1.0) * uTexel);
      vec3 rgbNE = sampleTM(vUv + vec2( 1.0, -1.0) * uTexel);
      vec3 rgbSW = sampleTM(vUv + vec2(-1.0,  1.0) * uTexel);
      vec3 rgbSE = sampleTM(vUv + vec2( 1.0,  1.0) * uTexel);

      float lumaM  = lumaOf(rgbM);
      float lumaNW = lumaOf(rgbNW);
      float lumaNE = lumaOf(rgbNE);
      float lumaSW = lumaOf(rgbSW);
      float lumaSE = lumaOf(rgbSE);

      float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
      float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));
      float lumaRange = lumaMax - lumaMin;

      vec3 col = rgbM;
      if (lumaRange > max(0.024, lumaMax * 0.065)) {
        vec2 dir;
        dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
        dir.y =  ((lumaNW + lumaSW) - (lumaNE + lumaSE));
        float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
        float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
        dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * uTexel;

        vec3 rgbA = 0.5 * (
          sampleTM(vUv + dir * (1.0 / 3.0 - 0.5)) +
          sampleTM(vUv + dir * (2.0 / 3.0 - 0.5))
        );
        vec3 rgbB = rgbA * 0.5 + 0.25 * (
          sampleTM(vUv + dir * -0.5) +
          sampleTM(vUv + dir *  0.5)
        );
        float lumaB = lumaOf(rgbB);
        col = (lumaB < lumaMin || lumaB > lumaMax) ? rgbA : rgbB;
      }

      // Soft-screen selective HDR Bloom onto already ACES-tonemapped FXAA image (zero double-tonemapping!)
      vec3 bloom = acesFilm(texture2D(tBloom, vUv).rgb * uBloomStrength * uExposure);
      col = clamp(col + bloom * (1.0 - col * 0.32), 0.0, 1.0);

      // 3-Way Cinema Lift / Gamma / Gain Color Grading
      col = max(vec3(0.0), col * uGain + uLift * (1.0 - col));
      col = pow(max(col, vec3(0.0001)), 1.0 / uGamma);

      // Filmic S-Curve Contrast & Vibrance/Saturation Grade
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float satBoost = mix(uSaturation, 1.0 + (uSaturation - 1.0) * 0.45, maxC - minC);
      col = mix(vec3(luma), col, satBoost);
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

      // Subtle Anamorphic Edge Vignette
      vec2 vc = vUv * 2.0 - 1.0;
      float vig = 1.0 - dot(vc * vec2(0.88, 0.78), vc * vec2(0.88, 0.78)) * uVignette;
      col *= clamp(vig, 0.68, 1.0);

      // Anti-banding sub-LSB triangular dither
      float dither = (fract(sin(dot(gl_FragCoord.xy + fract(uTime), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      col = clamp(col + dither, 0.0, 1.0);

      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }
  `,
})

function createTargets(w: number, h: number) {
  sceneTarget?.dispose()
  fogTarget?.dispose()
  bloomA?.dispose()
  bloomB?.dispose()

  const safeW = Math.max(2, Math.floor(w))
  const safeH = Math.max(2, Math.floor(h))
  const bw = Math.max(2, Math.floor(safeW * 0.5))
  const bh = Math.max(2, Math.floor(safeH * 0.5))

  const depthTex = new T.DepthTexture(safeW, safeH)
  depthTex.type = T.UnsignedIntType
  depthTex.format = T.DepthFormat

  sceneTarget = new T.WebGLRenderTarget(safeW, safeH, {
    type: T.HalfFloatType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
    depthTexture: depthTex,
  })
  fogTarget = new T.WebGLRenderTarget(safeW, safeH, {
    type: T.HalfFloatType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: false,
  })
  bloomA = new T.WebGLRenderTarget(bw, bh, {
    type: T.HalfFloatType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: false,
  })
  bloomB = new T.WebGLRenderTarget(bw, bh, {
    type: T.HalfFloatType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: false,
  })
  blurMat.uniforms.uTexel.value.set(1 / bw, 1 / bh)
  colorGradeMat.uniforms.uTexel.value.set(1 / safeW, 1 / safeH)
}

export function initPostPipeline(renderer: T.WebGLRenderer) {
  if (postReady) return
  try {
    const size = new T.Vector2()
    renderer.getDrawingBufferSize(size)
    createTargets(size.x || innerWidth, size.y || innerHeight)
    postReady = true
  } catch (e) {
    console.warn('Post-processing fallback to direct render:', e)
    postReady = false
  }
}

export function resizePostPipeline(renderer: T.WebGLRenderer) {
  if (!postReady) return
  const size = new T.Vector2()
  renderer.getDrawingBufferSize(size)
  createTargets(size.x || innerWidth, size.y || innerHeight)
}

const tmpInvProj = new T.Matrix4()
const tmpColorA = new T.Color()
const tmpColorB = new T.Color()

export function renderWithStack(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  state: RenderState,
) {
  updateHDRI(scene, state.phase, state.inside)
  updatePlanarReflections(
    camera,
    state.playerPos,
    state.time,
    state.inside,
    state.drone,
    state.phase,
    state.wetness,
  )

  if (!postReady || !sceneTarget || !fogTarget || !bloomA || !bloomB || quality === 'fast') {
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.setRenderTarget(null)
    renderer.render(scene, camera)
    return
  }

  // Pass 0: Render scene into Linear HDR HalfFloat RenderTarget + Hardware DepthTexture!
  renderer.toneMapping = T.NoToneMapping
  renderer.setRenderTarget(sceneTarget)
  renderer.clear()
  renderer.render(scene, camera)

  // Compute time-of-day & location atmospheric palette
  const k = Math.max(0, Math.sin(state.phase * Math.PI * 2))
  const dusk = Math.sin(Math.min(1, k * 2.2) * Math.PI)
  const night = 1 - Math.min(1, k * 2.4)

  // Pass 1: Depth-Reconstructed World-Space Volumetric Height Fog + Mie Sun Scattering
  camera.updateMatrixWorld()
  tmpInvProj.copy(camera.projectionMatrix).invert()
  const fu = volumetricFogMat.uniforms
  fu.tColor.value = sceneTarget.texture
  fu.tDepth.value = sceneTarget.depthTexture
  fu.uInvProj.value.copy(tmpInvProj)
  fu.uCamWorld.value.copy(camera.matrixWorld)
  fu.uCamPos.value.copy(camera.position)
  fu.uSunDir.value.copy(state.sunDir).normalize()
  fu.uTime.value = state.time
  fu.uInside.value = state.inside ? 1 : 0
  fu.uDrone.value = state.drone ? 1 : 0

  tmpColorA.setHex(0x162b46).lerp(tmpColorB.setHex(0xd99a74), dusk * 0.72).lerp(tmpColorB.setHex(0x9bcde6), k)
  if (state.rain > 0.02) {
    tmpColorA.lerp(tmpColorB.setHex(0x6c8296), state.rain * 0.62)
  }
  fu.uFogColor.value.copy(tmpColorA)
  fu.uSunFogColor.value.setHex(dusk > 0.35 ? 0xffae5c : k < 0.2 ? 0x6ea8ff : 0xffe4ae)
  fu.uVaultFogColor.value.setHex(state.vaultAccentHex || 0x26b8c4).multiplyScalar(0.55)
  fu.uDensity.value = 0.0044 + dusk * 0.0018 + night * 0.0012 + state.rain * 0.0042
  fu.uHeightFalloff.value = 0.068
  fu.uMieStrength.value = (0.35 + k * 0.35 + dusk * 0.5) * (1 - state.rain * 0.65)

  quadMesh.material = volumetricFogMat
  renderer.setRenderTarget(fogTarget)
  renderer.render(postScene, postCam)

  // Pass 2: Selective Half-Res HDR Bloom Extract
  bloomExtractMat.uniforms.tDiffuse.value = fogTarget.texture
  bloomExtractMat.uniforms.uThreshold.value = state.inside ? 0.82 : 0.92
  quadMesh.material = bloomExtractMat
  renderer.setRenderTarget(bloomA)
  renderer.render(postScene, postCam)

  // Pass 3: Separable Gaussian Bloom Blur (Horizontal -> Vertical)
  blurMat.uniforms.tDiffuse.value = bloomA.texture
  blurMat.uniforms.uDir.value.set(1, 0)
  quadMesh.material = blurMat
  renderer.setRenderTarget(bloomB)
  renderer.render(postScene, postCam)

  blurMat.uniforms.tDiffuse.value = bloomB.texture
  blurMat.uniforms.uDir.value.set(0, 1)
  renderer.setRenderTarget(bloomA)
  renderer.render(postScene, postCam)

  // Pass 4: Dynamic 3-Way Filmic ACES Color Grading + Bloom Composite -> Screen
  const gu = colorGradeMat.uniforms
  gu.tScene.value = fogTarget.texture
  gu.tBloom.value = bloomA.texture
  gu.uTime.value = state.time
  gu.uBloomStrength.value = state.inside ? 0.38 : 0.28 + night * 0.22 + (state.fx ? 0.14 : 0)
  gu.uExposure.value = state.inside ? 1.06 : 1.04 + k * 0.08

  if (state.inside) {
    // High-contrast Scientific Cyan-Gold Element Vault Grade
    gu.uLift.value.set(-0.016, 0.008, 0.024)
    gu.uGamma.value.set(0.99, 1.02, 1.03)
    gu.uGain.value.set(1.03, 1.03, 1.04)
    gu.uContrast.value = 1.09
    gu.uSaturation.value = 1.12
    gu.uVignette.value = 0.28
  } else if (night > 0.45) {
    // Cinematic Neon Kolkata Noir Night Grade
    gu.uLift.value.set(-0.018, 0.005, 0.032)
    gu.uGamma.value.set(0.98, 1.0, 1.04)
    gu.uGain.value.set(1.06, 1.02, 1.06)
    gu.uContrast.value = 1.12
    gu.uSaturation.value = 1.18
    gu.uVignette.value = 0.32
  } else if (dusk > 0.38) {
    // Golden-Hour Amber-Indigo Kolkata Cinema Grade
    gu.uLift.value.set(0.006, -0.004, 0.022)
    gu.uGamma.value.set(1.03, 1.0, 0.96)
    gu.uGain.value.set(1.1, 1.01, 0.91)
    gu.uContrast.value = 1.1
    gu.uSaturation.value = 1.18
    gu.uVignette.value = 0.26
  } else {
    // Crisp Sunlit Kolkata Teal-Amber Filmic Grade
    gu.uLift.value.set(-0.012, 0.004, 0.016)
    gu.uGamma.value.set(1.01, 1.01, 0.99)
    gu.uGain.value.set(1.05, 1.02, 0.97)
    gu.uContrast.value = 1.07
    gu.uSaturation.value = 1.14
    gu.uVignette.value = 0.22
  }

  if (state.rain > 0.05 && !state.inside) {
    // Moody cool monsoon rain color grade
    gu.uSaturation.value -= state.rain * 0.12
    gu.uExposure.value -= state.rain * 0.06
    gu.uGain.value.x -= state.rain * 0.04
    gu.uGain.value.z += state.rain * 0.05
  }
  if (state.heat > 0) {
    // Subtle high-tension cinema contrast boost during Kolkata Police chase
    gu.uContrast.value += 0.05
    gu.uVignette.value += 0.08
  }

  quadMesh.material = colorGradeMat
  renderer.setRenderTarget(null)
  renderer.render(postScene, postCam)
}
