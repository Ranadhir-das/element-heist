import {
  acts,
  actFor,
  caseStory,
  characters,
  CONTRACTS,
  dispatches,
  district,
  help,
  onboarding,
  shopMenu,
  storyBeatForContact,
  UPGRADES,
} from './stories'
import { Radar } from './radar'
import {
  pursue,
  reinforcePatrol,
  chase,
  adapt,
  drawCity,
  calmPatrol,
  animateWater,
  officers,
  nearestOfficerDist,
  bustProgress,
} from './city'
import { profile } from './exhibits'
import {
  overhead,
  vessel,
  animateEnvironment,
  themeVault,
  sunDirection,
  activeVaultAccent,
  setRoadWetness,
  getSignalState,
  AGENT_PALETTES,
  AGENT_OUTFITS,
  AGENT_GLASSES,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  type AgentAppearance,
  type AgentGender,
  type SignalColor,
} from './world'
import {
  emitVfx,
  stepVfx,
  updateAmbientParticles,
  updateRain,
  popups,
  pushPopup,
  prunePopups,
} from './vfx'
import {
  renderWithStack,
  getGraphicsQuality,
  setGraphicsQuality,
} from './graphics'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { cases, shops } from './cases'
import {
  scene,
  cam,
  renderer,
  city,
  room,
  human,
  towers,
  parks,
  foodShops,
  init,
  allowed,
  people,
  traffic,
  facades,
  gates,
  posters,
  tag,
  jar,
  fluid,
  beacon,
  light,
  V,
} from './world'
import {
  auth,
  lobby,
  configureAuth,
  checkServerHealth,
  restoreSession,
  registerAgent,
  loginAgent,
  loginGuest,
  logoutAgent,
  syncCloudSave,
  pushLobbyStatus,
  createSquad,
  joinSquadCode,
  inviteAgent,
  acceptIncomingInvite,
  declineIncomingInvite,
} from './auth'
import { note, fanfare, audio, mute, music, driveSound, sirenPulse, sfx } from './audio'
import './style.css'
function logoMark(size = 76, animated = false) {
  return (
    <svg
      className={animated ? 'eh-logo eh-logo-anim' : 'eh-logo'}
      width={size}
      height={size}
      viewBox="0 0 108 108"
      aria-label="Element Heist logo"
    >
      <defs>
        <linearGradient id="ehHex" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f314c" />
          <stop offset="100%" stopColor="#061423" />
        </linearGradient>
        <linearGradient id="ehEdge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#63ffdf" />
          <stop offset="100%" stopColor="#ffc85c" />
        </linearGradient>
      </defs>
      <polygon
        points="54,6 94,29 94,79 54,102 14,79 14,29"
        fill="url(#ehHex)"
        stroke="url(#ehEdge)"
        strokeWidth="3"
      />
      <polygon
        points="54,16 85,34 85,74 54,92 23,74 23,34"
        fill="#071829"
        stroke="#ffc85c55"
        strokeWidth="1.2"
      />
      <g className="eh-orbit eh-orbit-a">
        <ellipse
          cx="54"
          cy="54"
          rx="36"
          ry="14"
          fill="none"
          stroke="#58ffdc88"
          strokeWidth="1.6"
          transform="rotate(-28 54 54)"
        />
        <circle cx="85" cy="37" r="3.8" fill="#ffc95e" />
      </g>
      <g className="eh-orbit eh-orbit-b">
        <ellipse
          cx="54"
          cy="54"
          rx="36"
          ry="14"
          fill="none"
          stroke="#4bc2ff66"
          strokeWidth="1.3"
          transform="rotate(28 54 54)"
        />
        <circle cx="23" cy="37" r="3.2" fill="#63ffdf" />
      </g>
      <text
        x="43"
        y="66"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontWeight="900"
        fontSize="36"
        fill="#63ffdf"
      >
        E
      </text>
      <text
        x="68"
        y="66"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontWeight="900"
        fontSize="32"
        fill="#ffc95e"
      >
        h
      </text>
      <text
        x="54"
        y="29"
        textAnchor="middle"
        fontFamily="monospace"
        fontWeight="700"
        fontSize="8.5"
        fill="#82b4cf"
        letterSpacing="1.5"
      >
        118
      </text>
    </svg>
  )
}

// Unified 15px crisp SVG line icon set (1.75px stroke, inherits text color role — zero emoji chrome clutter)
function uiIcon(
  name:
    | 'points'
    | 'bag'
    | 'energy'
    | 'sun'
    | 'rain'
    | 'wet'
    | 'agent'
    | 'map'
    | 'brief'
    | 'menu'
    | 'food'
    | 'mic'
    | 'chat'
    | 'star'
    | 'car'
    | 'pin'
    | 'alert'
    | 'check',
) {
  const p = {
    className: 'ui-ico',
    width: 15,
    height: 15,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  switch (name) {
    case 'points':
      return (
        <svg {...p}>
          <path d="M12 3l7 9-7 9-7-9 7-9z" />
        </svg>
      )
    case 'bag':
      return (
        <svg {...p}>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2" />
        </svg>
      )
    case 'energy':
      return (
        <svg {...p}>
          <path d="M12 20.5s-7.5-4.8-7.5-10.2A4.5 4.5 0 0112 6.8a4.5 4.5 0 017.5 3.5c0 5.4-7.5 10.2-7.5 10.2z" />
        </svg>
      )
    case 'sun':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
        </svg>
      )
    case 'rain':
      return (
        <svg {...p}>
          <path d="M6 15a4 4 0 01-.8-7.9A5.5 5.5 0 0116 6a4 4 0 011 7.9" />
          <path d="M8 18l-1 3m5-3l-1 3m5-3l-1 3" />
        </svg>
      )
    case 'wet':
      return (
        <svg {...p}>
          <path d="M12 3.5l5.5 7.4a6.5 6.5 0 11-11 0L12 3.5z" />
        </svg>
      )
    case 'agent':
      return (
        <svg {...p}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0114 0" />
        </svg>
      )
    case 'map':
      return (
        <svg {...p}>
          <path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z" />
          <path d="M9 3v15m6-12v15" />
        </svg>
      )
    case 'brief':
      return (
        <svg {...p}>
          <path d="M6 3h9l4 4v14H6V3z" />
          <path d="M14 3v5h5M9 12h6M9 16h4" />
        </svg>
      )
    case 'menu':
      return (
        <svg {...p}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      )
    case 'food':
      return (
        <svg {...p}>
          <path d="M4 10h13v3a5 5 0 01-5 5H9a5 5 0 01-5-5v-3z" />
          <path d="M17 11h2a2 2 0 010 4h-2M7 6v2m4-3v3" />
        </svg>
      )
    case 'mic':
      return (
        <svg {...p}>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0014 0M12 18v3" />
        </svg>
      )
    case 'chat':
      return (
        <svg {...p}>
          <path d="M4 5h16v11H8l-4 4V5z" />
        </svg>
      )
    case 'star':
      return (
        <svg {...p}>
          <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3z" />
        </svg>
      )
    case 'car':
      return (
        <svg {...p}>
          <path d="M5 14l1.5-5h11L19 14v4h-2v-1H7v1H5v-4z" />
          <circle cx="8" cy="14" r="1" />
          <circle cx="16" cy="14" r="1" />
        </svg>
      )
    case 'pin':
      return (
        <svg {...p}>
          <path d="M12 21s6-5.4 6-11a6 6 0 10-12 0c0 5.6 6 11 6 11z" />
          <circle cx="12" cy="10" r="2" />
        </svg>
      )
    case 'alert':
      return (
        <svg {...p}>
          <path d="M12 3l9 16H3l9-16z" />
          <path d="M12 9v4m0 3h.01" />
        </svg>
      )
    case 'check':
      return (
        <svg {...p}>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )
  }
}

const root = createRoot(document.querySelector('#ui'))
let splashPhase: 'loading' | 'ready' | 'fade' | 'done' = 'loading',
  splashMsg = 'Initializing Kolkata 3D Engine…',
  splashPct = 22
function renderSplash() {
  root.render(
    <div
      className={'splash-screen' + (splashPhase === 'fade' ? ' splash-fade' : '')}
      onClick={() => {
        if (splashPhase === 'ready') finishSplash()
      }}
    >
      <div className="splash-card">
        <div className="splash-glow" />
        {logoMark(116, true)}
        <div className="splash-kicker">KOLKATA · ATOMIC ARCHIVE</div>
        <h1 className="splash-title">
          ELEMENT <em>HEIST</em>
        </h1>
        <div className="splash-sub">OPERATION: VALENCE SHADOW</div>
        <div className="splash-bar">
          <div className="splash-bar-fill" style={{ width: splashPct + '%' }} />
        </div>
        <div className="splash-status">
          {splashPhase === 'ready' ? 'Tap anywhere to continue' : splashMsg}
        </div>
      </div>
    </div>,
  )
}
renderSplash()
let seated = human(scene, true, 0x239c91, false, false, DEFAULT_APPEARANCE)
seated.scale.setScalar(0.76)
seated.userData.sit()
seated.visible = false
let spy = human(scene, true, 0x239c91, false, true, DEFAULT_APPEARANCE)
let pos = spy.position
pos.set(0, 0.17, 11.6)
const ops = [0, 1, 4, 5, 6, 8, 11, 13]
const VALID_CONTRACTS = new Set(CONTRACTS.map((c) => c.id))
function freshSave() {
  return {
    language: 0,
    intel: [],
    team: [],
    archives: [],
    briefed: false,
    count: 0,
    badges: [],
    rescued: [],
    op: false,
    pts: 0,
    cap: 1,
    bag: [],
    done: [],
    index: 0,
    hp: 100,
    school: false,
    streak: 0,
    bestStreak: 0,
    xp: 0,
    cleanSolves: 0,
    fastSeals: 0,
    upgrades: { cryo: 0, boots: 0, scrambler: 0 },
    contracts: [],
    actsSeen: [],
    appearance: { ...DEFAULT_APPEARANCE },
  }
}
let save: any = freshSave()
function rebuildPlayerAvatar(patch?: Partial<AgentAppearance>, saveChanges = false) {
  const nextApp = normalizeAppearance(
    patch ? { ...(save.appearance || DEFAULT_APPEARANCE), ...patch } : save.appearance,
  )
  save.appearance = nextApp
  const prevPos = pos.clone()
  const prevRotY = spy.rotation.y
  const prevVis = spy.visible
  const seatParent = seated.parent || scene
  const seatPos = seated.position.clone()
  const seatVis = seated.visible

  scene.remove(spy)
  seatParent.remove(seated)

  spy = human(scene, true, 0x239c91, false, true, nextApp)
  spy.position.copy(prevPos)
  spy.rotation.y = prevRotY
  spy.visible = prevVis
  pos = spy.position

  seated = human(seatParent, true, 0x239c91, false, false, nextApp)
  seated.scale.setScalar(0.76)
  seated.position.copy(seatPos)
  seated.userData.sit()
  seated.visible = seatVis

  if (saveChanges) {
    persist()
    draw()
  }
}
function applyRawSave(raw) {
  if (!raw || typeof raw !== 'object') return
  const clampInt = (v, min, max, fallback) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(min, Math.min(max, Math.floor(v)))
      : fallback
  const uniqInts = (arr, max) =>
    Array.isArray(arr)
      ? [
          ...new Set(
            arr.filter((x) => Number.isInteger(x) && x >= 0 && x < max),
          ),
        ]
      : []
  const cleanStrs = (arr, maxLen) =>
    Array.isArray(arr)
      ? arr.filter(
          (x) => typeof x === 'string' && x.length > 0 && x.length <= maxLen,
        )
      : []
  save.language = clampInt(raw.language, 0, 2, 0)
  save.index = clampInt(raw.index, 0, cases.length - 1, 0)
  save.pts = clampInt(raw.pts, 0, 1_000_000, 0)
  save.cap = clampInt(raw.cap, 1, 5, 1)
  save.hp = clampInt(raw.hp, 0, 100, 100)
  save.streak = clampInt(raw.streak, 0, 1000, 0)
  save.bestStreak = Math.max(
    save.streak,
    clampInt(raw.bestStreak, 0, 1000, save.streak),
  )
  save.count = clampInt(raw.count, 0, 100000, 0)
  save.xp = clampInt(raw.xp, 0, 1_000_000, 0)
  save.cleanSolves = clampInt(raw.cleanSolves, 0, 10000, 0)
  save.fastSeals = clampInt(raw.fastSeals, 0, 10000, 0)
  save.briefed = Boolean(raw.briefed)
  save.op = Boolean(raw.op)
  save.school = Boolean(raw.school)
  save.bag = cleanStrs(raw.bag, 24).slice(0, save.cap)
  save.done = uniqInts(raw.done, cases.length)
  save.rescued = uniqInts(raw.rescued, cases.length)
  save.team = uniqInts(raw.team, cases.length)
  save.intel = uniqInts(raw.intel, 118)
  save.archives = [...new Set(cleanStrs(raw.archives, 24))].slice(0, 500)
  save.badges = cleanStrs(raw.badges, 48).slice(0, 16)
  const up = raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {}
  save.upgrades = {
    cryo: clampInt(up.cryo, 0, 3, 0),
    boots: clampInt(up.boots, 0, 2, 0),
    scrambler: clampInt(up.scrambler, 0, 1, 0),
  }
  save.contracts = [
    ...new Set(
      cleanStrs(raw.contracts, 32).filter((id) => VALID_CONTRACTS.has(id)),
    ),
  ]
  save.actsSeen = uniqInts(raw.actsSeen, 4).filter((x) => x >= 1)
  save.appearance = normalizeAppearance(raw.appearance)
  if (
    save.op &&
    (!save.briefed ||
      !ops.includes(save.index) ||
      save.rescued.includes(save.index))
  ) {
    save.op = false
  }
}
function loadSave() {
  try {
    applyRawSave(JSON.parse(localStorage.vice2 || '{}'))
  } catch {}
}
loadSave()
rebuildPlayerAvatar()
function claimableContracts() {
  return CONTRACTS.filter((c) => !save.contracts.includes(c.id) && c.check(save))
}
let notifiedContracts = new Set(claimableContracts().map((c) => c.id))
function checkContracts() {
  for (const c of claimableContracts()) {
    if (!notifiedContracts.has(c.id)) {
      notifiedContracts.add(c.id)
      fanfare('contract')
      inform('★ Contract ready: ' + c.title + ' (+' + c.reward + ' in Dossier)')
    }
  }
}
function claimContract(c) {
  if (save.contracts.includes(c.id) || !c.check(save)) return
  save.contracts.push(c.id)
  save.pts += c.reward
  save.xp += c.reward
  persist()
  fanfare('contract')
  emitVfx(pos, 'unlock', !!inside)
  pushPopup('★ +' + c.reward + ' ◆ CONTRACT', 'gold', now)
  inform('★ Claimed ' + c.title + ' • +' + c.reward + ' pts')
  draw()
}
function buyUpgrade(u) {
  const tier = save.upgrades[u.id] || 0
  const cost = u.costs[tier]
  if (cost === undefined || save.pts < cost) return
  save.pts -= cost
  save.upgrades[u.id] = tier + 1
  save.xp += 35
  persist()
  fanfare('upgrade')
  emitVfx(pos, 'unlock', !!inside)
  pushPopup('◈ ' + u.name.toUpperCase() + ' LV.' + (tier + 1), 'info', now)
  inform('◈ Installed ' + u.name + ' Lv.' + (tier + 1))
  draw()
}
function medkit() {
  if (save.hp >= 100 || save.pts < 40) return
  save.pts -= 40
  save.hp = 100
  persist()
  fanfare('upgrade')
  emitVfx(pos, 'medkit', !!inside)
  pushPopup('♥ 100 HP RESTORED', 'good', now)
  inform('♥ Field Medkit applied • 100 HP')
  draw()
}
function scannerDuration() {
  return 20 + (save.upgrades.cryo || 0) * 6
}
function agentLevel() {
  return 1 + Math.floor((save.xp || 0) / 250)
}
function saveSlotKey() {
  return auth.user && !auth.user.guest && auth.user.username
    ? 'eh_save_' + auth.user.username.toLowerCase()
    : 'vice2'
}
function loadAccountSave(cloudSave: any, isNewAccount = false) {
  let localObj: any = null
  try {
    const raw = localStorage.getItem(saveSlotKey())
    if (raw) localObj = JSON.parse(raw)
  } catch {}
  const scoreOf = (s: any) =>
    s && typeof s === 'object'
      ? (s.done?.length || 0) * 200 + (s.pts || 0) + (s.xp || 0)
      : -1
  if (isNewAccount && !cloudSave) {
    applyRawSave(freshSave())
  } else if (cloudSave && scoreOf(cloudSave) >= scoreOf(localObj)) {
    applyRawSave(cloudSave)
  } else if (localObj) {
    applyRawSave(localObj)
  } else {
    applyRawSave(freshSave())
  }
  notifiedContracts = new Set(claimableContracts().map((c) => c.id))
  rebuildPlayerAvatar()
  route()
  persist()
}
function signOutAndSwitch() {
  leave()
  logoutAgent().then(() => {
    applyRawSave(freshSave())
    rebuildPlayerAvatar()
    try {
      localStorage.removeItem('vice2')
    } catch {}
    exposed = ''
    route()
    loginForm.password = ''
    loginForm.confirm = ''
    loginTab = 'login'
    show('login')
  })
}
function persist() {
  save.rank = rank()
  save.bestStreak = Math.max(save.bestStreak || 0, save.streak || 0)
  save.badges = [
    save.team.length && 'Partner in science',
    save.done.length && 'First trace',
    save.rescued.length && 'Field operative',
    save.bestStreak >= 3 && 'Triple streak',
    save.cleanSolves >= 3 && 'Sharp analyst',
    save.done.length === 15 && 'Kolkata guardian',
    save.rescued.length === 8 && 'City secured',
  ].filter(Boolean)
  try {
    const serialized = JSON.stringify(save)
    localStorage.setItem(saveSlotKey(), serialized)
    localStorage.vice2 = serialized
  } catch {}
  syncCloudSave(save)
  pushLobbyStatus(!!duo.room)
}
let modal = 'intro',
  dossierTab = 'story',
  loginTab: 'login' | 'register' | 'guest' = 'login',
  loginForm = {
    username: '',
    callsign: '',
    password: '',
    confirm: '',
    guestName: 'Agent',
    serverUrl: auth.server || '',
    showPass: false,
    editServer: false,
  },
  multiTab: 'lobby' | 'lan' | 'direct' = 'lobby',
  agentColor = '#3ce0c0',
  wardrobeYaw = 0,
  wardrobeReturn = '',
  resetConfirm = false,
  activeShop: null | { i: number; name: string; x: number; z: number } = null,
  bagAnim: null | { start: number; len: number; item: string } = null,
  energyDrainAcc = 0,
  lowEnergyWarned = false,
  camMode: 'balanced' | 'wide' | 'first' = 'balanced',
  camDist = 5.4,
  camReady = false,
  camSmoothPos = new V(),
  camSmoothLook = new V(),
  stamina = 100,
  turbo = 100,
  lastPeerChat = '',
  lastInviteCode = '',
  target,
  inside,
  level = 0,
  exposed = '',
  timer = 20,
  phase = 0.36,
  weatherMode: 'auto' | 'clear' | 'rain' = 'auto',
  weatherClock = 0,
  rain = 0,
  wetness = 0,
  activeSignal: null | {
    ix: number
    iz: number
    axis: 'x' | 'z'
    color: SignalColor
    rem: number
    distToI: number
  } = null,
  prevSigTrack: null | { key: string; distToI: number; color: SignalColor } = null,
  waitedAtSignal = '',
  lastGoodDriverAt = -30,
  lastRedFineKey = '',
  lastRedFineAt = -30,
  redLightOffenses = 0,
  heat = 0,
  heatMax = 30,
  policeDelay = 0,
  policeDelayMax = 6.5,
  policeArrived = false,
  wantedStars = 0,
  chaseTimer = 0,
  hijackRide: any = null,
  lastVfxTick = 0,
  bikeSteer = 0,
  bikeLean = 0,
  bikePitch = 0,
  bikeBraking = false,
  bikeBoosting = false,
  camShake = 0,
  sprintBlend = 0,
  wasAirborne = false,
  ride,
  job,
  fx = '',
  message = '',
  until = 0,
  now = 0,
  yaw = 0.25,
  pitch = 0.26,
  drone = false,
  first = false,
  keys = {},
  stick = { x: 0, y: 0 },
  look,
  walk = 0,
  speed = 0,
  vy = 0,
  jump = 0,
  buff = 0,
  closeTower,
  pass = '',
  hint = 0,
  query = '',
  tab = false,
  zoom = 1,
  selected,
  chat,
  chatDraft = '',
  pendingSquadCode = (() => {
    try {
      const q = new URLSearchParams(location.search).get('sq') || ''
      const clean = q.trim().toUpperCase()
      if (/^SQ-[A-Z0-9]{4}$/.test(clean)) {
        history.replaceState(null, '', location.pathname)
        return clean
      }
    } catch {}
    return ''
  })(),
  autoSyncHostCase = false,
  action = [],
  result,
  wrong = false,
  book = '',
  hintText = ''
import {
  broadcastFrame,
  clearUnread,
  duo,
  animatePeer,
  hear,
  join,
  leave,
  notifySolved,
  playback,
  say,
  setDuoListener,
  syncCase,
  toggle,
  watch,
} from './duo'
function share() {
  return {
    score: save.pts,
    x: pos.x,
    y: pos.y,
    z: pos.z,
    a: spy.rotation.y,
    tower: inside?.symbol || '',
    floor: inside ? level : 0,
    sample: save.bag.at(-1) || '',
    samples: save.bag.slice(-5),
    callsign: auth.user?.callsign || 'Agent',
    level: agentLevel(),
    caseIndex: save.index,
    color: auth.user?.color || '#3ce0c0',
    appearance: normalizeAppearance(save.appearance),
  }
}
function locationText(p) {
  return p.tower
    ? p.tower + ' • F' + p.floor
    : 'Street ' + Math.round(p.x) + ', ' + Math.round(p.z)
}
function rendezvous() {
  let p = duo.peer
  if (
    !p ||
    p.tower !== (inside?.symbol || '') ||
    (inside && p.floor !== level) ||
    dist(p.x, p.z) > 5.5 ||
    ride ||
    exposed ||
    save.op
  )
    return null
  let ownBag = save.bag
  let peerBag =
    Array.isArray(p.samples) && p.samples.length
      ? p.samples
      : p.sample
        ? [p.sample]
        : []
  if (!ownBag.length || !peerBag.length) return null
  const matches = cases.filter((r) =>
    ownBag.some(
      (own) =>
        (own === r[4] && peerBag.includes(r[6])) ||
        (own === r[6] && peerBag.includes(r[4])),
    ),
  )
  return (
    matches.find((r) => !save.team.includes(cases.indexOf(r))) ||
    matches[0] ||
    null
  )
}
function paired(r) {
  if (rendezvous() !== r) {
    inform('Wait for your partner nearby.')
    show()
    return
  }
  let i = cases.indexOf(r),
    earned = save.team.includes(i) ? 0 : 100
  if (earned) save.team.push(i)
  if (!save.done.includes(i)) save.done.push(i)
  save.pts += earned
  save.count++
  drainEnergy(6)
  persist()
  result = { r, earned }
  fx = r[10]
  notifySolved(i)
  say('I decoded ' + r[1] + '! Try it too.', auth.user?.callsign || 'You')
  act(
    'Linked analysis',
    () => {
      fx = ''
      show(classified() ? 'contact' : 'result')
    },
    2.1,
  )
}
function meet() {
  let p = duo.peer
  if (!p) return
  target = p.tower
    ? find(p.tower)
    : { name: 'Partner', livePeer: true, x: p.x, z: p.z - 9 }
  show()
}
function peerSamples() {
  const p = duo.peer
  if (!p) return [] as string[]
  if (Array.isArray(p.samples) && p.samples.length) return p.samples as string[]
  return p.sample ? [p.sample as string] : []
}
function coopStatus(r = current()) {
  const p = duo.peer
  if (!p || p.caseIndex !== save.index) return null
  const own = held()
  const mate = peerSamples()
  const a = r[4],
    bSample = r[6]
  const ownA = own.includes(a),
    ownB = own.includes(bSample)
  const mateA = mate.includes(a),
    mateB = mate.includes(bSample)
  const readyForTeam = (ownA && mateB) || (ownB && mateA)
  return { a, b: bSample, ownA, ownB, mateA, mateB, readyForTeam }
}
const current = () => cases[save.index],
  find = (s) => towers.find((t) => t.symbol === s),
  held = () => [...save.bag, exposed],
  dist = (x, z) => Math.hypot(pos.x - x, pos.z - z)
function next(r = current()) {
  // Smart Co-op Split: when playing the same case as your partner, route to the sample your partner doesn't hold yet!
  const cs = r === current() ? coopStatus(r) : null
  if (cs && !cs.readyForTeam) {
    if (cs.mateA && !cs.ownB) {
      let t = find(r[5])
      return { t, l: t.items.indexOf(r[6]), sample: r[6] }
    }
    if (cs.mateB && !cs.ownA) {
      let t = find(r[3])
      return { t, l: t.items.indexOf(r[4]), sample: r[4] }
    }
  }
  for (let i of [3, 5])
    if (!held().includes(r[i + 1])) {
      let t = find(r[i])
      return { t, l: t.items.indexOf(r[i + 1]), sample: r[i + 1] }
    }
}
function rescue() {
  let r = current(),
    from = find(r[3]),
    to = find(r[5]),
    item = r[6],
    at = 1,
    end = to.items.indexOf(item)
  return { from, to, item, at, end, picked: held().includes(item) }
}
function classified() {
  return !save.briefed && (save.pts >= 200 || save.count >= 5)
}
function route() {
  let d = rescue()
  target = save.op ? (d.picked ? d.to : d.from) : next()?.t
  beacon.children[0].material.color.set(save.op ? 0xff5433 : 0x47fff0)
}
function startOp() {
  if (
    !save.briefed ||
    !ops.includes(save.index) ||
    save.rescued.includes(save.index)
  )
    return show('brief')
  save.op = true
  route()
  persist()
  show()
}
function finishOp() {
  let d = rescue()
  act('Restoring record', () => {
    if (exposed === d.item) exposed = ''
    else save.bag = save.bag.filter((a) => a !== d.item)
    if (!save.rescued.includes(save.index)) {
      save.rescued.push(save.index)
      save.pts += 150
    }
    save.op = false
    route()
    persist()
    sfx('escape')
    emitVfx({ x: 0, y: 1.1, z: -2 }, 'escape', true)
    pushPopup('★ +150 ◆ RECORD RESTORED!', 'gold', now)
    show('safe')
  })
}

function inform(m) {
  message = m
  until = now + 3
}
function clear() {
  braking = false
  keys = {}
  stick = { x: 0, y: 0 }
  look = null
  speed = 0
}
function show(s = '') {
  if (modal === 'failed' && !save.hp) {
    save.hp = 100
    persist()
  }
  if (modal === 'intro') spy.rotation.y = Math.PI
  clear()
  modal = s
  wrong = false
  query = ''
  hintText = ''
  ;(window as any).FieldLan?.setBackHandled?.(!!modal && modal !== 'intro')
  draw()
}
function act(style, fn, len = 1.1) {
  show()
  job = { style, fn, len, start: now }
  note(310)
  draw()
}
function select(i) {
  save.op = false
  save.index = i
  route()
  persist()
  show('brief')
}
function drainEnergy(amount: number) {
  if (amount <= 0) return
  const prev = save.hp
  save.hp = Math.max(0, Math.round(save.hp - amount))
  if (save.hp !== prev) persist()
  if (save.hp <= 25 && prev > 25 && !lowEnergyWarned) {
    lowEnergyWarned = true
    inform('Low energy (♥ ' + save.hp + ') — eat at a Kolkata restaurant to recharge!')
  } else if (save.hp > 35) {
    lowEnergyWarned = false
  }
}
function nearestFoodShop() {
  if (!foodShops.length) return null
  return [...foodShops].sort(
    (a, b) => dist(a.x, a.z) - dist(b.x, b.z),
  )[0]
}
function routeToNearestFood() {
  const s = nearestFoodShop()
  if (!s) return
  target = { x: s.x, z: s.z - 9, name: s.name, isFood: true }
  drone = false
  show()
  inform('GPS set to ' + s.name + ' (' + Math.round(dist(s.x, s.z)) + 'm)')
}
function orderDish(shopName: string, dish: { name: string; price: number; energy: number; buffSec?: number }) {
  if (save.pts < dish.price) return inform('Need ' + dish.price + ' points to order ' + dish.name)
  if (save.hp >= 100 && !dish.buffSec) return inform('Energy is already full (100 ♥)!')
  act(
    'Eating ' + dish.name,
    () => {
      save.pts = Math.max(0, save.pts - dish.price)
      const before = save.hp
      save.hp = Math.min(100, save.hp + dish.energy)
      lowEnergyWarned = false
      if (dish.buffSec) buff = Math.max(buff, now + dish.buffSec)
      persist()
      fanfare('upgrade')
      sfx('eat')
      emitVfx(pos, 'eat', false)
      const gained = save.hp - before
      pushPopup(
        '+' + (gained || dish.energy) + ' ♥ ENERGY' + (dish.buffSec ? ' ⚡' : ''),
        'good',
        now,
      )
      inform(
        'Enjoyed ' +
          dish.name +
          ' at ' +
          shopName +
          ' • +' +
          (gained || dish.energy) +
          ' ♥ Energy' +
          (dish.buffSec ? ' + Speed Boost!' : '!'),
      )
    },
    2.2,
  )
}
function place(t) {
  inside = null
  jump = vy = 0
  pos.set(t.x, 0.17, t.z + 11.4)
  yaw = 0.25
  pitch = 0.26
  camReady = false
  drone = false
  first = camMode === 'first'
  clear()
}
function floor(l) {
  if (inside && level !== l) drainEnergy(2)
  level = l
  pos.set(0, 0, 0)
  jump = vy = 0
  yaw = 0
  spy.rotation.y = Math.PI
  pitch = 0.2
  camReady = false
  first = camMode === 'first'
  let a = inside.items[l],
    r = cases.find((r) => r[4] === a || r[6] === a)
  tag.userData.write(a || 'ARCHIVE')
  fluid.material.color.set([0x25bfc7, 0xe79530, 0x9164ed][l % 3])
  const gType = String(inside.groupBlock || '').toLowerCase()
  const vaultAccent = inside.gas
    ? 0x29ecff
    : gType.includes('alkali') || gType.includes('halogen')
      ? 0xff8a3d
      : gType.includes('metal')
        ? 0x5be8c8
        : 0x45fff0
  const dOp = rescue()
  const isOpAlert = !!(save.op && !dOp.picked && inside === dOp.from && l === dOp.at)
  themeVault(vaultAccent, isOpAlert)
  let info = profile(inside, l)
  vessel(info[1], a)
  function wrap(text) {
    let lines = ['']
    for (let word of text.split(' ')) {
      if (lines.at(-1).length + word.length > 34) lines.push('')
      lines[lines.length - 1] += ' ' + word
    }
    return lines.join('|')
  }
  let labels = [
    inside.name + '  /  F' + l + '|' + (a || 'Atomic archive') + '|' + info[0],
    (a || 'ARCHIVE') + '  /  ' + info[1] + '|' + wrap(info[2]),
    (a || 'ARCHIVE') + '|' + wrap(info[3]) + '|Never taste or sniff samples',
    r
      ? a + ' • ' + r[2] + '|' + wrap(r[9])
      : (a || 'ARCHIVE') + ' • FIELD NOTE|' + wrap(info[2]),
  ]
  posters.forEach((p, i) => p.userData.write(labels[i]))
}
const valencies = { Na: 1, C: 4, H: 1, O: 2, Mg: 2, Ca: 2, Ag: 1, Zn: 2 }
function gateValue() {
  return (
    (save.pts >= 500 && valencies[closeTower.symbol]) || closeTower.atomicNumber
  )
}
function entry() {
  if (Number(pass) !== gateValue()) {
    hintText =
      gateValue() === closeTower.atomicNumber
        ? 'Try again. Count the protons.'
        : 'Try again. Think about combining capacity.'
    note(126)
    return
  }
  let t = closeTower
  fanfare('unlock')
  emitVfx(pos, 'unlock', false)
  pushPopup('◈ ' + t.symbol + ' VAULT UNLOCKED', 'info', now)
  if (heat > 0) {
    heat = 0
    policeDelay = 0
    policeArrived = false
    wantedStars = 0
    chaseTimer = 0
    hijackRide = null
    calmPatrol()
    pushPopup('★ LOST POLICE INSIDE TOWER', 'gold', now)
  }
  act('Gate clearance', () => {
    inside = t
    floor(0)
    show('lift')
  })
}
function collect(a = inside.items[level]) {
  if (
    save.op &&
    a === rescue().item &&
    (inside !== rescue().from || level !== rescue().at)
  )
    return inform('Recover the marked copy first')
  if (exposed) return show('bag')
  if (held().includes(a)) return inform('Already in your case')
  if (save.hp <= 0) {
    show('tired')
    return
  }
  const cost = save.op && a === rescue().item ? 10 : 7
  drainEnergy(cost)
  sfx('scan')
  emitVfx({ x: 0, y: 1.15, z: -2 }, 'scan', true)
  act(
    'Scanning sample',
    () => {
      exposed = a
      timer = scannerDuration()
      emitVfx({ x: 0, y: 1.2, z: -2 }, 'scan', true, 1.3)
      pushPopup('⚛ ' + a + ' CAPTURED', 'info', now)
      route()
      show('scan')
    },
    1.65,
  )
}
function seal() {
  if (!exposed) return
  if (save.bag.includes(exposed)) {
    exposed = ''
    route()
    return show()
  }
  if (save.bag.length >= save.cap) return inform('No empty boxes')
  if (timer >= 12) save.fastSeals = (save.fastSeals || 0) + 1
  const sealedItem = exposed
  save.bag.push(exposed)
  exposed = ''
  save.xp = (save.xp || 0) + 15
  persist()
  fanfare('unlock')
  sfx('seal')
  emitVfx(pos, 'seal', !!inside)
  pushPopup('▣ ' + sealedItem + ' SEALED +15 XP', 'good', now)
  checkContracts()
  route()
  bagAnim = { start: now, len: 1.65, item: sealedItem }
  inform('▣ Sealed ' + sealedItem + ' into containment bag')
  show()
}
function buy() {
  if (save.cap < 5 && save.pts >= 200) {
    save.cap++
    save.pts -= 200
    save.xp = (save.xp || 0) + 25
    persist()
    fanfare('upgrade')
  }
}
function solve(r) {
  if (!held().includes(r[4]) || !held().includes(r[6])) {
    inform('Both samples are required.')
    return show('bag')
  }
  for (let a of [r[4], r[6]]) {
    if (exposed === a) exposed = ''
    else {
      const idx = save.bag.indexOf(a)
      if (idx !== -1) save.bag.splice(idx, 1)
    }
  }
  let i = cases.indexOf(r),
    bonus = !save.done.includes(i),
    clean = !wrong
  if (bonus) save.done.push(i)
  if (clean) save.cleanSolves = (save.cleanSolves || 0) + 1
  let cleanBonus = clean ? 25 : 0
  let earned = 50 * Math.min(4, ++save.streak) + (bonus ? 150 : 0) + cleanBonus
  save.count++
  save.pts += earned
  save.xp = (save.xp || 0) + earned
  drainEnergy(6)
  const chapter = actFor(i)
  const actComplete =
    [0, 1, 2, 3, 4].every((k) => save.done.includes(k)) && chapter.id === 1
      ? 1
      : [5, 6, 7, 8, 9].every((k) => save.done.includes(k)) && chapter.id === 2
        ? 2
        : save.done.length === 15
          ? 3
          : 0
  let climax = null
  if (actComplete && !save.actsSeen.includes(actComplete)) {
    save.actsSeen.push(actComplete)
    climax = acts.find((a) => a.id === actComplete)
  } else if (i === 4 || i === 9 || i === 14) {
    climax = chapter
  }
  result = { r, earned, clean: cleanBonus, idx: i, climax }
  persist()
  checkContracts()
  route()
  fx = r[10]
  emitVfx(pos, (r[10] as any) || 'solve', !!inside, 1.3)
  pushPopup('★ +' + earned + ' ◆ CASE SOLVED!', 'gold', now)
  act(
    'Analysing evidence',
    () => {
      fx = ''
      if (climax) fanfare('act')
      show(classified() ? 'contact' : 'result')
    },
    2.4,
  )
  ;[392, 494, 587, 784].forEach((f, idx) =>
    setTimeout(() => note(f, 0.52), 220 * idx),
  )
}
function blast() {
  fx = 'blast'
  camShake = 0.42
  save.pts = Math.max(0, save.pts - 25)
  save.streak = 0
  save.hp = Math.max(0, save.hp - 25)
  exposed = ''
  route()
  persist()
  for (let i = 0; i < 20; i++)
    note(35 + Math.random() * 100, 0.95, 'sawtooth', 0.032)
  act(
    'Signal lost',
    () => {
      fx = ''
      show('failed')
    },
    1.6,
  )
}
function travel(t) {
  if (!book) {
    target = t
    drone = false
    show()
    return
  }
  let fare = Math.ceil(dist(t.x, t.z) / 20) + 3
  if (save.pts < fare) return
  save.pts -= fare
  persist()
  let vehicle = book
  book = ''
  target = t
  let cab = traffic.find(
    (m) =>
      (m.userData.brand === vehicle || m.userData.type === vehicle) &&
      dist(m.position.x, m.position.z) < 7.5,
  )
  if (cab) {
    let x0 = cab.position.x,
      z0 = cab.position.z,
      snapZ = Math.round((z0 - 18) / 36) * 36 + 18,
      roadX = t.x + (x0 < t.x ? -18 : 18),
      zend = t.z + 16
    ride = cab
    hijackRide = null
    drone = false
    first = false
    emitVfx(pos, 'unlock', false)
    pushPopup('🚕 BOOKED ' + vehicle.toUpperCase() + ' (−' + fare + ' ◆)', 'info', now)
    act(
      vehicle + ' • ' + t.name,
      () => {
        ride = null
        place(t)
        inform('Arrived at ' + t.name + ' via ' + vehicle)
      },
      7,
    )
    job.path = [
      [x0, z0],
      [roadX, snapZ],
      [roadX, zend],
      [t.x, zend],
    ]
    return
  }
  act(
    vehicle + ' • Kolkata',
    () => {
      place(t)
      inform('Arrived at ' + t.name + ' via ' + vehicle)
    },
    3,
  )
}
function hijackShout(brand: string) {
  if (brand === 'Rapido') return 'Rapido Captain • Hey! My bike! Calling Kolkata Police!'
  if (brand === 'Yellow Taxi') return 'Yellow Taxi Dada • Police! Someone hijacked my taxi!'
  if (brand === 'Uber' || brand === 'Uber Moto') return brand + ' Driver • SOS sent! Kolkata Police alerted!'
  if (brand === 'Ola') return 'Ola Driver • Stop! Calling Kolkata Police!'
  if (brand === 'Yatri Sathi') return 'Yatri Sathi Driver • Emergency alert to Kolkata Police!'
  return 'Driver • Hey! Stop! Kolkata Police are on the way!'
}
function dismountFineAmount() {
  if (save.school || heat <= 0) return 0
  if (policeDelay > 0) return save.upgrades?.scrambler ? 6 : 10
  const pd = nearestOfficerDist(pos)
  if (pd < 24) return wantedStars >= 2 ? 30 : 20
  return save.upgrades?.scrambler ? 8 : 12
}
function safePlaceOnFoot() {
  let placed = false
  for (let rad of [2.6, 3.8, 4.8]) {
    for (let i = 0; i < 8; i++) {
      let x = pos.x + rad * Math.sin(i * 0.785),
        z = pos.z + rad * Math.cos(i * 0.785)
      if (allowed(x, z, 0.44)) {
        pos.set(x, 0, z)
        placed = true
        break
      }
    }
    if (placed) break
  }
}
function mount(m) {
  let hijack = !save.school
  const brand = m.userData.brand || m.userData.type
  drainEnergy(4)
  if (hijack) {
    sfx('hijack')
    emitVfx(m.position, 'hijack', false)
  }
  act(hijack ? 'Hijack' : 'Borrow', () => {
    ride = m
    carHeading = yaw = -m.rotation.y + Math.PI
    pos.copy(m.position)
    first = false
    pitch = 0.25
    camReady = false
    if (hijack) {
      const alreadyWanted = heat > 0 && policeArrived
      wantedStars = alreadyWanted ? 2 : 1
      heatMax = save.upgrades?.scrambler ? 20 : wantedStars >= 2 ? 34 : 28
      heat = heatMax
      chaseTimer = 0
      hijackRide = m
      if (alreadyWanted) {
        // Already being chased -> reinforce with 2nd unit from a fair distance!
        policeDelay = 0
        policeArrived = true
        reinforcePatrol(pos)
        pushPopup('🚨 WANTED ★★ · BACKUP DISPATCHED!', 'bad', now)
      } else {
        // Give player a thrilling 6.5s (9s with Scrambler) head-start to drive away before Kolkata Police arrive!
        policeDelayMax = save.upgrades?.scrambler ? 9.0 : 6.5
        policeDelay = policeDelayMax
        policeArrived = false
        calmPatrol()
        pushPopup(
          '⚡ HIJACKED · ' + Math.ceil(policeDelay) + 's HEAD START — DRIVE!',
          'warn',
          now,
        )
      }
      emitVfx(pos, 'hijack', false)
      inform(
        save.upgrades?.scrambler
          ? 'Scrambler active • 9s head start before Kolkata Police arrive!'
          : hijackShout(brand) + ' (' + Math.ceil(policeDelay || 6) + 's head start!)',
      )
    } else {
      hijackRide = null
      pushPopup('✓ BORROWED ' + brand.toUpperCase(), 'info', now)
    }
    m.userData.driver.visible = false
    m.userData.agent = true
    m.userData.stand = false
  })
  job.vehicle = m
  job.startX = m.userData.driver.position.x
}
function exit(fromPoliceBust = false) {
  if (!ride) return
  const leavingRide = ride
  const brand = leavingRide.userData.brand || leavingRide.userData.type
  const wasHijacked = !save.school && (leavingRide === hijackRide || heat > 0)
  if (fromPoliceBust) {
    leavingRide.userData.park = false
    leavingRide.userData.agent = false
    leavingRide.userData.b.rotation.set(0, 0, 0)
    leavingRide.userData.b.position.y = 0
    if (leavingRide.userData.steerPivot)
      leavingRide.userData.steerPivot.rotation.y = 0
    if (leavingRide.userData.tailGlow)
      leavingRide.userData.tailGlow.scale.setScalar(0.58)
    safePlaceOnFoot()
    leavingRide.userData.driver.visible = true
    ride = null
    hijackRide = null
    bikeSteer = bikeLean = bikePitch = 0
    camReady = false
    draw()
    return
  }
  act('Dismount', () => {
    if (!ride) return
    ride.userData.park = true
    ride.userData.agent = false
    ride.userData.b.rotation.set(0, 0, 0)
    ride.userData.b.position.y = 0
    if (ride.userData.steerPivot) ride.userData.steerPivot.rotation.y = 0
    if (ride.userData.tailGlow) ride.userData.tailGlow.scale.setScalar(0.58)
    safePlaceOnFoot()
    ride.userData.driver.visible = true
    ride = null
    hijackRide = null
    bikeSteer = bikeLean = bikePitch = 0
    camReady = false
    if (wasHijacked && heat > 0) {
      const pd = nearestOfficerDist(pos)
      if (policeDelay > 0) {
        // Abandoned stolen ride before police even arrived -> small fine & police stand down
        const pen = Math.min(save.pts, save.upgrades?.scrambler ? 6 : 10)
        if (pen > 0) {
          save.pts -= pen
          persist()
        }
        heat = 0
        policeDelay = 0
        policeArrived = false
        wantedStars = 0
        chaseTimer = 0
        calmPatrol()
        sfx('fine')
        emitVfx(pos, 'hijack', false)
        pushPopup(
          pen > 0 ? '⚠ −' + pen + ' ◆ DISMOUNT PENALTY' : '⚠ RIDE RETURNED',
          'warn',
          now,
        )
        inform(
          pen > 0
            ? '⚠ Returned ' + brand + ' early • −' + pen + ' pts fine — police dispatch cancelled.'
            : '⚠ Returned ' + brand + ' — police dispatch cancelled.',
        )
      } else if (pd < 24) {
        // Police were right behind when dismounting -> full traffic challan & impound!
        const fine = Math.min(save.pts, wantedStars >= 2 ? 30 : 20)
        if (fine > 0) {
          save.pts -= fine
          persist()
        }
        drainEnergy(8)
        heat = 0
        policeDelay = 0
        policeArrived = false
        wantedStars = 0
        chaseTimer = 0
        calmPatrol()
        sfx('fine')
        emitVfx(pos, 'fine', false)
        pushPopup(
          fine > 0 ? '🚨 −' + fine + ' ◆ SURRENDER FINE' : '🚨 VEHICLE IMPOUNDED',
          'bad',
          now,
        )
        inform(
          fine > 0
            ? '🚨 Kolkata Police Challan • −' + fine + ' pts (Caught abandoning ' + brand + ')'
            : '🚨 Kolkata Police recovered ' + brand + '!',
        )
      } else {
        // Dismounted mid-chase while far from police -> penalty deducted & short foot escape!
        const pen = Math.min(save.pts, save.upgrades?.scrambler ? 8 : 12)
        if (pen > 0) {
          save.pts -= pen
          persist()
        }
        heat = Math.min(heat, 8)
        sfx('fine')
        emitVfx(pos, 'hijack', false)
        pushPopup(
          pen > 0 ? '⚠ −' + pen + ' ◆ DISMOUNT FINE' : '⚠ CHASE ACTIVE — RUN!',
          'warn',
          now,
        )
        inform(
          pen > 0
            ? '⚠ Abandoned ' + brand + ' during chase • −' + pen + ' pts fine — lose the patrol!'
            : '⚠ Abandoned ' + brand + ' — lose the Kolkata Police patrol!',
        )
      }
    } else {
      emitVfx(pos, 'dust', false)
    }
  })
}
function nearby() {
  action = []
  let add = (s, f) => action.push([s, f])
  if (drone) {
    add('Return', () => (drone = false))
    return
  }
  let pair = rendezvous()
  if (pair)
    add('Team lab', () => {
      result = { r: pair, team: true }
      show('quiz')
    })
  if (ride) {
    const fine = dismountFineAmount()
    const pd = nearestOfficerDist(pos)
    const label =
      fine > 0
        ? policeDelay <= 0 && pd < 24
          ? 'Surrender (−' + fine + ' pts)'
          : 'Dismount (−' + fine + ' pts)'
        : 'Get out'
    add(label, () => exit(false))
    return
  }
  if (inside) {
    let d = rescue()
    if (save.op && !d.picked && inside === d.from && level === d.at)
      add('Recover ' + d.item, () => collect(d.item))
    if (save.op && d.picked && inside === d.to && level === d.end)
      add('Restore ' + d.item, finishOp)
    if (
      inside.items[level] &&
      !(save.op && inside === d.from && level === d.at && !d.picked)
    )
      add('Collect ' + inside.items[level], () => collect())
    add('Lift', () => show('lift'))
    add('Exhibit', () => show('exhibit'))
    add('Exit', () => act('Exit tower', () => place(inside)))
    return
  }
  closeTower = towers.find((t) => dist(t.x, t.z + 9) < 5.1)
  let stall = foodShops.find((s) => dist(s.x, s.z) < 4.9)
  if (stall && save.hp < 50)
    add('Menu · ' + stall.name.slice(0, 18), () => {
      activeShop = stall
      show('menu')
    })
  if (closeTower)
    add('Enter ' + closeTower.symbol, () => {
      pass = ''
      hint = 0
      show('gate')
    })
  if (stall && save.hp >= 50)
    add('Menu · ' + stall.name.slice(0, 18), () => {
      activeShop = stall
      show('menu')
    })
  let who = people.find((p) => pos.distanceTo(p.npc.position) < 4.8)
  if (who)
    add('Talk', () => {
      chat = who
      who.npc.rotation.y = Math.atan2(
        pos.x - who.npc.position.x,
        pos.z - who.npc.position.z,
      )
      show('talk')
    })
  let m = traffic
    .filter((m) => m.position.distanceTo(pos) < 5.9)
    .sort((a, b) => a.position.distanceTo(pos) - b.position.distanceTo(pos))[0]
  if (m) {
    let label = m.userData.brand || m.userData.type
    add((save.school ? 'Borrow ' : 'Hijack ') + label, () => mount(m))
    if (m.userData.canBook && !m.userData.park)
      add('Book ' + label, () => map(label))
  }
}
function map(type = '') {
  book = type
  selected = target?.symbol ? target : undefined
  tab = false
  zoom = 1
  show('map')
}
function periodic(t) {
  let z = t.atomicNumber
  if (z >= 58 && z <= 71) return [z - 54, 8]
  if (z >= 90 && z <= 103) return [z - 86, 9]
  let r = [2, 10, 18, 36, 54, 86, 118].findIndex((v) => z <= v) + 1
  let col = z - [0, 2, 10, 18, 36, 54, 86][r - 1]
  if (r === 1 && z === 2) col = 18
  if ((r === 2 || r === 3) && col > 2) col += 10
  if (r > 5 && col > 17) col -= 14
  return [col, r]
}
const b = (s, fn, disabled = false, cls = '') => (
  <button key={s} className={cls} disabled={disabled} onClick={fn}>
    {s}
  </button>
)
function recipes(a) {
  return cases
    .filter((r) => [r[4], r[6]].includes(a))
    .map((r) => (
      <section key={r[1]}>
        <strong>
          {r[4]} + {r[6]}
        </strong>{' '}
        · {r[2]}
        <p>{r[9]}</p>
        {next(r)
          ? b('GPS • ' + next(r).t.name + ' F' + next(r).l, () => {
              save.op = false
              save.index = cases.indexOf(r)
              route()
              persist()
              show()
            })
          : b('Analyse', () => {
              result = { r }
              show('quiz')
            })}
      </section>
    ))
}
function marker(t) {
  return [
    dist(t.x, t.z + 9) < 6 ? 'here' : '',
    save.briefed &&
    ops.some((i) => cases[i][3] === t.symbol && !save.rescued.includes(i))
      ? 'red'
      : '',
    t === target ? 'partner' : '',
    t.gas ? 'gas' : '',
  ].join(' ')
}
let pinch = 0,
  baseZoom = 1
function span(e) {
  let [a, b] = e.touches
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
function language() {
  return (
    <div className="language">
      {['English', 'বাংলা', 'हिन्दी'].map((v, i) =>
        b(
          v,
          () => {
            save.language = i
            persist()
          },
          false,
          save.language === i ? 'active' : '',
        ),
      )}
    </div>
  )
}
function commsCard(speakerId, tagLine, text, extra = null) {
  const ch = characters[speakerId] || characters.mira
  return (
    <div className="comms" style={{ borderLeftColor: ch.accent }}>
      <div className="comms-head">
        <span
          className="avatar"
          style={{ borderColor: ch.accent, color: ch.accent }}
        >
          {ch.badge}
        </span>
        <div>
          <strong style={{ color: ch.accent }}>{ch.name}</strong>
          <div className="comms-role">{tagLine || ch.role}</div>
        </div>
      </div>
      <p>{text}</p>
      {extra}
    </div>
  )
}
function intel(answer) {
  let t = towers[chat.i]
  if (answer !== t.symbol) {
    hintText = 'Look at the lit sign above the gate. Try again.'
    note(135)
    return
  }
  if (save.intel.includes(chat.i)) return
  save.intel.push(chat.i)
  save.pts += 20
  save.xp = (save.xp || 0) + 25
  persist()
  note(798)
  checkContracts()
  hintText = 'Contact verified. +20 points for a meal or fare.'
}
function panel() {
  let r = current(),
    n = next(),
    t = selected,
    a = inside?.items[level],
    q = result?.r,
    curAct = actFor(save.index),
    curStory = caseStory[save.index] || caseStory[0],
    mission = curAct.code + ' · Class ' + r[0] + ' / ' + r[2]
  switch (modal) {
    case 'contact':
      return (
        <>
          <small>ENCRYPTED PRIORITY CALL · OPERATION VALENCE SHADOW</small>
          <h2>Periodic Impossible</h2>
          {result?.earned && (
            <section>
              +{result.earned} points • {result.r[9]}
            </section>
          )}
          {commsCard(
            'mira',
            'Mira Sen · Field Intelligence Director',
            'Agent, the archive mix-ups were deliberate! A rogue insider—codename Agent Alchemist—sent decoy couriers to plant false chemical records in eight towers. Follow the red markers, recover each flagged copy, and restore it to its receiving lab. Your sealed boxes survive scanner failure.',
          )}
          {b(
            'Accept briefing',
            () => {
              save.briefed = true
              persist()
              show('ops')
            },
            false,
            'primary',
          )}
        </>
      )
    case 'ops':
      return (
        <>
          <small>FIELD DESK　 /　 {save.rescued.length} OF 8</small>
          <h2>Recovery files</h2>
          <p>
            Select a red site. Return a matching record from the bag first if
            the site is locked.
          </p>
          {ops.map((i) =>
            b(
              (save.rescued.includes(i) ? '✓ ' : '') +
                find(cases[i][3]).name +
                ' • F1',
              () => {
                save.index = i
                save.op = false
                route()
                show('op')
              },
              save.rescued.includes(i) || held().includes(cases[i][6]),
            ),
          )}
          {b('Back to cases', () => show('cases'))}
        </>
      )
    case 'safe':
      return (
        <>
          <small>ARCHIVE SECURED　 /　 +150</small>
          <h2>Evidence delivered</h2>
          <p>
            You restored {rescue().item} to the {rescue().to.name} receiving
            lab. That formula contains {rescue().to.symbol}. A substance can
            belong to multiple element collections.
          </p>
          {b('Resume case', () => show('brief'))}
        </>
      )
    case 'op': {
      let d = rescue()
      return (
        <>
          <small>INTERCEPT　 /　 RECOVERY {save.index + 1}</small>
          <h2>Wrong manifest</h2>
          <p>
            A rogue courier hid a digital copy of {d.item} inside the{' '}
            {d.from.name} archive. Go to {d.from.name} F{d.at}, choose Recover
            and seal the record. Restore it at {d.to.name} F{d.end} for 150
            points.
          </p>
          <p>
            Only the recovery action counts as evidence. Returning a data record
            is a game puzzle, not a real storage procedure.
          </p>
          {b('Track recovery', startOp, false, 'primary')}
          {b('Normal case', () => {
            save.op = false
            route()
            persist()
            show('brief')
          })}
        </>
      )
    }
    case 'wardrobe': {
      const app = normalizeAppearance(save.appearance)
      return (
        <>
          <small>Operative Profile · Live 3D Preview</small>
          <h2 style={{ marginBottom: 4 }}>Agent Wardrobe</h2>
          <p className="subtle" style={{ margin: '0 0 6px' }}>
            Choose operative identity, attire, color, and eyewear live in 3D.
          </p>

          <section className="wardrobe-sec">
            <span className="field-label">Operative Identity</span>
            <div className="seg-row">
              {(['male', 'female'] as AgentGender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  className={app.gender === g ? 'primary' : ''}
                  onClick={() => {
                    rebuildPlayerAvatar({ gender: g }, true)
                    note(g === 'female' ? 540 : 440, 0.08)
                  }}
                >
                  {g === 'male' ? 'Male Agent' : 'Female Agent'}
                </button>
              ))}
            </div>
          </section>

          <section className="wardrobe-sec">
            <span className="field-label">Attire &amp; Dress</span>
            <div className="option-grid">
              {AGENT_OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={'option-card' + (app.outfit === o.id ? ' option-active' : '')}
                  onClick={() => {
                    rebuildPlayerAvatar({ outfit: o.id }, true)
                    note(480, 0.08)
                  }}
                >
                  <strong>{o.name}</strong>
                  <span>{o.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="wardrobe-sec">
            <div className="color-row">
              <span className="field-label">Fabric Palette</span>
              <span className="subtle-inline">
                {AGENT_PALETTES[app.palette]?.name || 'Midnight Navy'}
              </span>
            </div>
            <div className="swatch-row">
              {AGENT_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  title={pal.name}
                  className={'swatch' + (app.palette === pal.id ? ' swatch-active' : '')}
                  style={{ background: pal.swatch }}
                  onClick={() => {
                    rebuildPlayerAvatar({ palette: pal.id }, true)
                    note(510, 0.07)
                  }}
                  aria-label={pal.name}
                />
              ))}
            </div>
          </section>

          <section className="wardrobe-sec">
            <span className="field-label">Sunglasses &amp; Eyewear</span>
            <div className="option-grid">
              {AGENT_GLASSES.map((gl) => (
                <button
                  key={gl.id}
                  type="button"
                  className={'option-card' + (app.glasses === gl.id ? ' option-active' : '')}
                  onClick={() => {
                    rebuildPlayerAvatar({ glasses: gl.id }, true)
                    note(560, 0.07)
                  }}
                >
                  <strong>{gl.name}</strong>
                  <span>{gl.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="wardrobe-sec">
            <span className="field-label">3D Inspection Angle</span>
            <div className="seg-row seg-4">
              {[
                ['Front', 0],
                ['Left', -Math.PI / 2],
                ['Back', Math.PI],
                ['Right', Math.PI / 2],
              ].map(([lbl, ang]) => (
                <button
                  key={String(lbl)}
                  type="button"
                  className={Math.abs(wardrobeYaw - Number(ang)) < 0.15 ? 'primary' : ''}
                  onClick={() => {
                    wardrobeYaw = Number(ang)
                    draw()
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </section>

          <div className="btn-row" style={{ marginTop: 14 }}>
            {b(
              'Save & Return',
              () => {
                const back = wardrobeReturn
                wardrobeReturn = ''
                show(back)
                inform(
                  'Operative updated: ' +
                    (app.gender === 'female' ? 'Female' : 'Male') +
                    ' · ' +
                    (AGENT_OUTFITS.find((x) => x.id === app.outfit)?.name || 'Tactical Trench'),
                )
              },
              false,
              'primary',
            )}
          </div>
        </>
      )
    }
    case 'login': {
      const colors = ['#58ffdc', '#ffc45e', '#64b8ff', '#ff7a90', '#96ff7a', '#c99bff']
      const serverHost = (loginForm.serverUrl || auth.server || '').replace(/^https?:\/\//, '')
      const showServerInput = loginForm.editServer || !auth.server
      return (
        <>
          <div className="login-brand">
            {logoMark(56, false)}
            <div>
              <small>ELEMENT HEIST · AGENT ACCESS</small>
              <h2>
                {loginTab === 'login'
                  ? 'Agent Sign In'
                  : loginTab === 'register'
                    ? 'Create Agent Profile'
                    : 'Offline / Guest Mode'}
              </h2>
            </div>
          </div>
          <div className="server-pill">
            <span>
              <span
                className="dot"
                style={{
                  background:
                    auth.serverState === 'online'
                      ? '#4dff9b'
                      : auth.serverState === 'checking'
                        ? '#ffc857'
                        : '#ff6b72',
                }}
              />
              {auth.serverState === 'online'
                ? 'Server Online · ' + (serverHost || 'connected')
                : auth.serverState === 'checking'
                  ? 'Waking game server…'
                  : 'Server Offline · Connect URL or play Guest'}
            </span>
            <button
              type="button"
              onClick={() => {
                loginForm.editServer = !loginForm.editServer
                if (!loginForm.serverUrl && auth.server) loginForm.serverUrl = auth.server
              }}
            >
              {loginForm.editServer ? 'Done' : 'Server'}
            </button>
          </div>
          {showServerInput && loginTab !== 'guest' && (
            <div className="inline-form" style={{ marginBottom: 10 }}>
              <input
                value={loginForm.serverUrl}
                onChange={(e) => {
                  loginForm.serverUrl = e.target.value
                  auth.error = ''
                  draw()
                }}
                placeholder="https://your-server or http://192.168.x.x:8787"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => checkServerHealth(loginForm.serverUrl)}
              >
                Test
              </button>
            </div>
          )}
          <div className="tabs">
            {b(
              'Sign In',
              () => {
                loginTab = 'login'
                auth.error = ''
                loginForm.password = ''
                loginForm.confirm = ''
              },
              false,
              loginTab === 'login' ? 'primary' : '',
            )}
            {b(
              'Create Agent',
              () => {
                loginTab = 'register'
                auth.error = ''
                loginForm.password = ''
                loginForm.confirm = ''
              },
              false,
              loginTab === 'register' ? 'primary' : '',
            )}
            {b(
              'Guest / Offline',
              () => {
                loginTab = 'guest'
                auth.error = ''
              },
              false,
              loginTab === 'guest' ? 'primary' : '',
            )}
          </div>
          {loginTab === 'login' && (
            <form
              key="form-login"
              className="auth-form"
              onSubmit={async (e) => {
                e.preventDefault()
                const f = e.currentTarget.elements as any
                const uname = (f.username?.value ?? loginForm.username).trim()
                const pwd = f.password?.value ?? loginForm.password
                loginForm.username = uname
                loginForm.password = pwd
                const targetServer = (loginForm.serverUrl || auth.server).trim()
                const res = await loginAgent(uname, pwd, targetServer)
                if (res.ok) {
                  loginForm.password = ''
                  loginForm.serverUrl = auth.server
                  loginForm.editServer = false
                  loadAccountSave(res.cloudSave, false)
                  fanfare('unlock')
                  show('intro')
                }
              }}
            >
              <input
                name="username"
                required
                value={loginForm.username}
                onChange={(e) => {
                  loginForm.username = e.target.value
                  auth.error = ''
                  draw()
                }}
                placeholder="Username or Callsign"
                autoComplete="username"
                autoCapitalize="off"
                autoCorrect="off"
              />
              <div className="pass-wrap">
                <input
                  name="password"
                  type={loginForm.showPass ? 'text' : 'password'}
                  required
                  value={loginForm.password}
                  onChange={(e) => {
                    loginForm.password = e.target.value
                    auth.error = ''
                    draw()
                  }}
                  placeholder="Password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="pass-toggle"
                  onClick={() => {
                    loginForm.showPass = !loginForm.showPass
                    draw()
                  }}
                >
                  {loginForm.showPass ? 'Hide' : 'Show'}
                </button>
              </div>
              <button type="submit" className="primary" disabled={auth.busy}>
                {auth.busy ? 'Signing in…' : 'Sign In →'}
              </button>
              <div className="auth-hint">
                New here? Switch to <b>Create Agent</b> above to register your
                callsign.
              </div>
            </form>
          )}
          {loginTab === 'register' && (
            <form
              key="form-register"
              className="auth-form"
              onSubmit={async (e) => {
                e.preventDefault()
                const f = e.currentTarget.elements as any
                const uname = (f.username?.value ?? loginForm.username).trim()
                const cname = (f.callsign?.value ?? loginForm.callsign).trim()
                const pwd = f.password?.value ?? loginForm.password
                const conf = f.confirm?.value ?? loginForm.confirm
                loginForm.username = uname
                loginForm.callsign = cname
                loginForm.password = pwd
                loginForm.confirm = conf
                if (conf && pwd !== conf) {
                  auth.error = 'Passwords do not match.'
                  draw()
                  return
                }
                const targetServer = (loginForm.serverUrl || auth.server).trim()
                const res = await registerAgent(
                  uname,
                  pwd,
                  cname || uname,
                  agentColor,
                  targetServer,
                )
                if (res.ok) {
                  loginForm.password = ''
                  loginForm.confirm = ''
                  loginForm.serverUrl = auth.server
                  loginForm.editServer = false
                  loadAccountSave(null, true)
                  fanfare('unlock')
                  show('intro')
                }
              }}
            >
              <input
                name="username"
                required
                value={loginForm.username}
                onChange={(e) => {
                  loginForm.username = e.target.value
                  auth.error = ''
                  draw()
                }}
                placeholder="Username (3–20 chars)"
                autoComplete="username"
                autoCapitalize="off"
                autoCorrect="off"
              />
              <input
                name="callsign"
                required
                value={loginForm.callsign}
                onChange={(e) => {
                  loginForm.callsign = e.target.value
                  auth.error = ''
                  draw()
                }}
                placeholder="Agent Callsign (e.g. ShadowFox)"
              />
              <div className="pass-wrap">
                <input
                  name="password"
                  type={loginForm.showPass ? 'text' : 'password'}
                  required
                  value={loginForm.password}
                  onChange={(e) => {
                    loginForm.password = e.target.value
                    auth.error = ''
                    draw()
                  }}
                  placeholder="Password (min 6 chars)"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="pass-toggle"
                  onClick={() => {
                    loginForm.showPass = !loginForm.showPass
                    draw()
                  }}
                >
                  {loginForm.showPass ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                name="confirm"
                type={loginForm.showPass ? 'text' : 'password'}
                value={loginForm.confirm}
                onChange={(e) => {
                  loginForm.confirm = e.target.value
                  auth.error = ''
                  draw()
                }}
                placeholder="Confirm password (optional)"
                autoComplete="new-password"
              />
              <div className="color-row">
                <span className="field-label">Operative</span>
                <div className="seg-mini">
                  {(['male', 'female'] as AgentGender[]).map((g) => (
                    <button
                      type="button"
                      key={g}
                      className={
                        normalizeAppearance(save.appearance).gender === g ? 'primary' : ''
                      }
                      onClick={() => rebuildPlayerAvatar({ gender: g }, true)}
                    >
                      {g === 'male' ? 'Male' : 'Female'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="color-row">
                <span className="field-label">Badge Color</span>
                <div>
                  {colors.map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={
                        'swatch' + (agentColor === c ? ' swatch-active' : '')
                      }
                      style={{ background: c }}
                      onClick={() => {
                        agentColor = c
                        draw()
                      }}
                      aria-label={'Color ' + c}
                    />
                  ))}
                </div>
              </div>
              <button type="submit" className="primary" disabled={auth.busy}>
                {auth.busy ? 'Creating profile…' : 'Create Agent & Play'}
              </button>
            </form>
          )}
          {loginTab === 'guest' && (
            <form
              key="form-guest"
              className="auth-form"
              onSubmit={(e) => {
                e.preventDefault()
                loginGuest(loginForm.guestName || 'Agent', agentColor)
                loadAccountSave(null, false)
                show('intro')
              }}
            >
              <input
                name="callsign"
                value={loginForm.guestName}
                onChange={(e) => {
                  loginForm.guestName = e.target.value
                  draw()
                }}
                placeholder="Choose local callsign"
              />
              <div className="color-row">
                <span className="field-label">Operative</span>
                <div className="seg-mini">
                  {(['male', 'female'] as AgentGender[]).map((g) => (
                    <button
                      type="button"
                      key={g}
                      className={
                        normalizeAppearance(save.appearance).gender === g ? 'primary' : ''
                      }
                      onClick={() => rebuildPlayerAvatar({ gender: g }, true)}
                    >
                      {g === 'male' ? 'Male' : 'Female'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="color-row">
                <span className="field-label">Badge Color</span>
                <div>
                  {colors.map((c) => (
                    <button
                      type="button"
                      key={c}
                      className={
                        'swatch' + (agentColor === c ? ' swatch-active' : '')
                      }
                      style={{ background: c }}
                      onClick={() => {
                        agentColor = c
                        draw()
                      }}
                      aria-label={'Color ' + c}
                    />
                  ))}
                </div>
              </div>
              <button type="submit" className="primary">
                Continue as Guest
              </button>
            </form>
          )}
          {auth.error && <p className="err-text">{auth.error}</p>}
        </>
      )
    }
    case 'intro': {
      const app = normalizeAppearance(save.appearance)
      const outfitName = AGENT_OUTFITS.find((o) => o.id === app.outfit)?.name || 'Tactical Trench'
      return (
        <>
          <div className="intro-brand">
            {logoMark(52, false)}
            <div>
              <small>Kolkata Division · Operation Valence Shadow</small>
              {auth.user && (
                <div className="agent-chip">
                  <span
                    className="dot"
                    style={{
                      background: lobby.connected ? '#4de39a' : auth.user.color,
                    }}
                  />
                  <b>{auth.user.callsign}</b>
                  {!auth.user.guest ? ' (@' + auth.user.username + ')' : ''} ·{' '}
                  {auth.user.agentId} · Level {agentLevel()}
                  {auth.user.guest ? ' · Offline' : lobby.connected ? ' · Online' : ''}
                </div>
              )}
            </div>
          </div>
          <h1>
            ELEMENT
            <br />
            <em>HEIST</em>
          </h1>
          <h3>Periodic Vice · 3 Acts · Files 01–15</h3>
          {language()}
          <p>{onboarding[save.language]}</p>
          <div className="btn-row">
            {b(
              save.done.length ? 'Resume Operation' : 'Start Mission',
              () => {
                audio(() =>
                  exposed && !paused() && timer < 5
                    ? 'alert'
                    : inside
                      ? 'lab'
                      : ride?.userData.type,
                )
                show(classified() ? 'contact' : save.op ? 'op' : 'brief')
              },
              false,
              'primary',
            )}
            {b('Customize Agent', () => {
              wardrobeYaw = 0
              wardrobeReturn = 'intro'
              show('wardrobe')
            })}
          </div>
          <div className="btn-row">
            {b('Select Chapter', () => {
              audio(() =>
                exposed && !paused() && timer < 5
                  ? 'alert'
                  : inside
                    ? 'lab'
                    : ride?.userData.type,
              )
              show('cases')
            })}
            {b('Multiplayer Lobby', () => {
              audio(() =>
                exposed && !paused() && timer < 5
                  ? 'alert'
                  : inside
                    ? 'lab'
                    : ride?.userData.type,
              )
              multiTab = 'lobby'
              show('multi')
            })}
            {save.done.length > 0 &&
              b('Field Dossier', () => {
                dossierTab = 'story'
                show('dossier')
              })}
            {b(auth.user?.guest ? 'Sign In' : 'Sign Out', () => {
              if (auth.user?.guest) {
                loginTab = 'login'
                auth.error = ''
                show('login')
              } else {
                signOutAndSwitch()
              }
            })}
          </div>
          <div className="note-meta-bar">
            Active operative: {app.gender === 'female' ? 'Female' : 'Male'} · {outfitName}
          </div>
          <p className="controls-note">
            Touch: Left stick to move, swipe right to look.
            <br />
            Keyboard: WASD to move, Shift to sprint or boost, E to interact, B for lab, J for dossier.
          </p>
        </>
      )
    }
    case 'cases':
      return (
        <>
          <small>OPERATION: VALENCE SHADOW · {save.done.length}/15 CLEARED</small>
          <h2>Case files</h2>
          <p>
            Play through Acts I–III in story order or jump to any class chapter.
          </p>
          {acts.map((act) => (
            <section key={act.id}>
              <small>
                {act.code} · {act.title.toUpperCase()}
              </small>
              <p className="subtle">{act.summary}</p>
              <div>
                {cases.map(
                  (r, i) =>
                    i >= act.range[0] &&
                    i <= act.range[1] &&
                    b(
                      (save.done.includes(i) ? '✓ ' : '') +
                        r[1] +
                        ' · ' +
                        r[2],
                      () => select(i),
                    ),
                )}
              </div>
            </section>
          ))}
          {b('Field Dossier', () => {
            dossierTab = 'story'
            show('dossier')
          })}
        </>
      )
    case 'brief':
      return (
        <>
          <small>
            {curAct.code} · {curAct.title.toUpperCase()} / CLASS {r[0]}
          </small>
          <h2>{r[1]}</h2>
          {commsCard(
            curStory.speaker,
            curStory.codename,
            dispatches[save.index][save.language],
          )}
          {[3, 5].map((i) => {
            let t = find(r[i])
            return (
              <section key={i}>
                {held().includes(r[i + 1]) ? '✓ ' : ''}
                {t.name} · Floor {t.items.indexOf(r[i + 1])}　<b>{r[i + 1]}</b>
              </section>
            )
          })}
          <p>{help[save.language]}</p>
          {b(
            n ? 'Track ' + n.t.name : 'Open lab',
            () => {
              route()
              show(n ? '' : 'bag')
            },
            false,
            'primary',
          )}
          {b('Cases', () => show('cases'))}
          {b('Field Dossier', () => {
            dossierTab = 'story'
            show('dossier')
          })}
          {b(
            save.briefed ? 'Spy recovery +150' : 'Unlock at 200 pts',
            () => show(save.briefed ? 'ops' : 'contact'),
            !save.briefed && !classified(),
          )}
        </>
      )
    case 'talk': {
      const contactKey = ['mira', 'ravi', 'anu'][chat.i % 3]
      return (
        <>
          <small>FIELD CONTACT · {district(pos.x, pos.z).toUpperCase()}</small>
          <h2>
            {
              [
                'Encrypted tip incoming.',
                'Street word is moving fast.',
                'Archive telemetry check.',
              ][chat.i % 3]
            }
          </h2>
          {commsCard(
            contactKey,
            characters[contactKey].role,
            storyBeatForContact(chat.i, save.done.length, save.rescued.length),
          )}
          <p>
            {n
              ? 'Current target: Look for [' +
                n.t.symbol +
                '] ' +
                n.t.name +
                ' on the skyline. You need ' +
                n.sample +
                ' on floor F' +
                n.l +
                '.'
              : 'Both samples are in your kit. Open Bag & Lab to analyse!'}
          </p>
          {!save.intel.includes(chat.i) && (
            <section>
              <small>CONTACT CHECK • +20</small>
              <p>Which symbol identifies {towers[chat.i].name}?</p>
              {[chat.i, (chat.i + 17) % 118, (chat.i + 6) % 118]
                .sort((a, b) =>
                  towers[a].symbol.localeCompare(towers[b].symbol),
                )
                .map((i) => b(towers[i].symbol, () => intel(towers[i].symbol)))}
            </section>
          )}
          {b('What does it mean?', () => (hintText = r[9]))}
          {b('Mark route', () => {
            route()
            show()
          })}
          {b(
            'Classified',
            () => show(save.briefed ? 'ops' : 'contact'),
            !save.briefed && !classified(),
          )}
          {b('New assignment', () => show('cases'))}
          <p>{hintText}</p>
        </>
      )
    }
    case 'gate':
      return (
        <>
          <small>SECURITY　 /　 {closeTower.name}</small>
          <h2>
            [{closeTower.symbol}]{' '}
            {save.pts >= 500 && valencies[closeTower.symbol]
              ? 'Common valency'
              : 'Atomic number'}
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              entry()
            }}
          >
            <input
              autoFocus
              inputMode="numeric"
              placeholder="Enter code"
              value={pass}
              onChange={(e) =>
                (pass = e.target.value.replace(/\D/g, '').slice(0, 3))
              }
            />
          </form>
          {b('Unlock', entry, false, 'primary')}
          {b(
            hint === 2
              ? 'Show code'
              : hint
                ? save.upgrades?.scrambler
                  ? 'Reveal • FREE'
                  : 'Reveal • −10'
                : 'Hint',
            () => {
              if (!hint) {
                hint = 1
                hintText =
                  closeTower.groupBlock +
                  ' · ' +
                  closeTower.electronicConfiguration
              } else {
                pass = '' + gateValue()
                if (hint === 1 && !save.upgrades?.scrambler) {
                  save.pts = Math.max(0, save.pts - 10)
                  persist()
                }
                hint = 2
                hintText = save.upgrades?.scrambler
                  ? 'Code decrypted via Signal Scrambler'
                  : 'Code filled'
              }
            },
          )}
          <p>{hintText}</p>
        </>
      )
    case 'lift':
      return (
        <>
          <small>
            {inside.name}　 /　 LIFT 0–{inside.n - 1}
          </small>
          <h2>Select floor</h2>
          {inside.items.map((v, i) =>
            b(
              'F' + i + ' · ' + v,
              () => act('Lift • F' + i, () => floor(i)),
              false,
              (
                save.op
                  ? i === (rescue().picked ? rescue().end : 1)
                  : n?.sample === v
              )
                ? 'primary'
                : '',
            ),
          )}
          <p>
            Upper floors host atomic archives. Select a labelled floor to
            collect a sample.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              let l = Number(e.currentTarget.elements[0].value)
              if (!Number.isInteger(l) || l < 0 || l >= inside.n) return
              act('Lift • F' + l, () => floor(l))
            }}
          >
            <input
              type="number"
              required
              min="0"
              max={inside.n - 1}
              placeholder="Floor number"
            />
            <button>Go</button>
          </form>
        </>
      )
    case 'exhibit': {
      let v = profile(inside, level),
        key = inside.symbol + '-' + level
      return (
        <>
          <small>
            {inside.name} / F{level}
          </small>
          <h2>
            {a || 'Atomic archive'} · {v[0]}
          </h2>
          <p>
            {v[1]} · {v[2]}
          </p>
          <section>{v[3]}</section>
          <p>
            Virtual exhibit only. Never taste or sniff unknown samples. Tint is
            illustrative.
          </p>
          {!a && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (save.archives.includes(key)) return
                if (
                  Number(e.currentTarget.elements[0].value) ===
                  level * inside.atomicNumber
                ) {
                  save.archives.push(key)
                  save.pts += 10
                  save.xp = (save.xp || 0) + 15
                  persist()
                  note(788)
                  checkContracts()
                  hintText = 'Decoded • +10 pts'
                } else
                  hintText =
                    'Multiply the number of atoms by the atomic number.'
              }}
            >
              <input type="number" placeholder="Total protons" required />
              <button disabled={save.archives.includes(key)}>
                Decode • 10
              </button>
              <p>{hintText}</p>
            </form>
          )}
          {recipes(a)}
          {a && !recipes(a).length && (
            <p>
              No partner simulation recorded. Leave this record on display to
              save a box.
            </p>
          )}
        </>
      )
    }
    case 'scan':
    case 'bag':
      return (
        <>
          <small>
            FIELD KIT　 /　 {save.bag.length} OF {save.cap} SEALED
          </small>
          <h2>{modal === 'scan' ? 'Sample acquired' : 'Bag & Lab'}</h2>
          {exposed && (
            <section>
              {save.bag.length === save.cap && (
                <p>
                  Box full. Analyse a pair now, buy a box or return a sealed
                  record.
                </p>
              )}
              ◉ {exposed} · {timer.toFixed(1)}s{' '}
              {modal === 'scan' ? 'paused' : 'live'}
              <div>
                {b('Seal in box', seal, save.bag.length >= save.cap, 'primary')}
                {b('Discard', () => {
                  exposed = ''
                  route()
                  show()
                })}
              </div>
            </section>
          )}
          {!next() &&
            b(
              'Solve ' + r[1],
              () => {
                result = { r }
                show('quiz')
              },
              false,
              'primary',
            )}
          {save.bag.map((a) => (
            <div key={a}>
              ▣ {a} · timer stopped{' '}
              {b('Return ' + a, () => {
                save.bag = save.bag.filter((x) => x !== a)
                route()
                persist()
              })}
            </div>
          ))}
          {b('Buy box • 200', buy, save.cap >= 5 || save.pts < 200)}
          {save.hp < 100 &&
            b('Field Medkit • 40', medkit, save.pts < 40)}
          {b('Cases', () => show('cases'))}
          {modal === 'bag' && (
            <section>
              <small>TACTICAL UPGRADES</small>
              {UPGRADES.map((u) => {
                const tier = save.upgrades?.[u.id] || 0
                const cost = u.costs[tier]
                const maxed = cost === undefined
                return (
                  <div key={u.id} className="upgrade-row">
                    <div>
                      <strong>
                        {u.name} Lv.{tier}/{u.costs.length}
                      </strong>
                      <div className="subtle">{u.desc}</div>
                    </div>
                    {b(
                      maxed ? 'MAX' : 'Upgrade • ' + cost,
                      () => buyUpgrade(u),
                      maxed || save.pts < cost,
                    )}
                  </div>
                )
              })}
            </section>
          )}
          {held()
            .filter(Boolean)
            .map((a) => (
              <React.Fragment key={a}>
                {recipes(a).length ? recipes(a) : <p>{a} · archive only</p>}
              </React.Fragment>
            ))}
        </>
      )
    case 'quiz': {
      const opts =
        result.opts ||
        (result.opts = Math.random() < 0.5 ? [q[7], q[8]] : [q[8], q[7]])
      return (
        <>
          <small>VIRTUAL LAB　 /　 {q[2]}</small>
          <h2>
            {q[4]} + {q[6]}
          </h2>
          <p>Predict the result of this model.</p>
          {opts.map((v) =>
            b(v, () =>
              v === q[7]
                ? result.team
                  ? paired(q)
                  : solve(q)
                : ((wrong = true), note(110)),
            ),
          )}
          {wrong && <p>Try again. {q[9]}</p>}
        </>
      )
    }
    case 'result': {
      const curIdx = cases.indexOf(q)
      const story = caseStory[curIdx] || caseStory[0]
      let nextIdx = (curIdx + 1) % cases.length
      for (let step = 1; step <= cases.length; step++) {
        const cand = (curIdx + step) % cases.length
        if (!save.done.includes(cand)) {
          nextIdx = cand
          break
        }
      }
      return (
        <>
          <small>
            CASE CLOSED · +{result.earned} PTS
            {result.clean ? ' · CLEAN ANALYSIS +' + result.clean : ''}
          </small>
          <h2>{q[7]}</h2>
          <p>{q[9]}</p>
          {story &&
            commsCard(
              story.speaker,
              'STORY DEBRIEF · ' + story.codename,
              story.debrief,
              <div className="clue-pill">◈ CLUE LOGGED: {story.clue}</div>,
            )}
          {result.climax && (
            <div className="act-banner">
              <small>{result.climax.climaxTitle}</small>
              <p>{result.climax.climaxText}</p>
            </div>
          )}
          <p>
            {save.done.length}/15 files decoded · LVL {agentLevel()}
            {save.streak > 0 ? ' · streak ×' + Math.min(4, save.streak) : ''}
            {save.done.length === 15 ? ' · Operation: Valence Shadow complete!' : ''}
          </p>
          {b(
            duo.peer ? 'Next shared mission' : 'Next mission',
            () => {
              select(nextIdx)
              if (duo.peer) syncCase(nextIdx)
            },
            false,
            'primary',
          )}
          {b('Field Dossier', () => {
            dossierTab = 'story'
            show('dossier')
          })}
          {b('Choose chapter', () => show('cases'))}
        </>
      )
    }
    case 'failed':
      return (
        <>
          <h2>Scanner offline</h2>
          <p>
            The unsealed record was lost. Your sealed records survived. This
            fictional timer models equipment failure, not a chemical reaction
            time.
            {!save.hp ? ' Field kit exhausted — health will restore to 100.' : ''}
          </p>
          {b('Retry', () => {
            if (!save.hp) {
              save.hp = 100
              persist()
            }
            show(save.op ? 'op' : 'brief')
          })}
        </>
      )
    case 'menu': {
      if (!activeShop) return null
      const menu = shopMenu(activeShop.i)
      return (
        <>
          <small>{menu.category}</small>
          <h2>{activeShop.name}</h2>
          <p className="subtle">{menu.tagline}</p>
          <div className="energy-strip">
            <div>
              <strong>
                {uiIcon('energy')} Energy {save.hp} / 100
              </strong>
              <span className="pts-tag">{save.pts} pts</span>
            </div>
            <div className="energy-track">
              <div
                className={
                  'energy-fill' +
                  (save.hp < 25 ? ' low' : save.hp < 55 ? ' mid' : '')
                }
                style={{ width: save.hp + '%' }}
              />
            </div>
          </div>
          <div className="menu-list">
            {menu.dishes.map((dish) => {
              const cantAfford = save.pts < dish.price
              const alreadyFull = save.hp >= 100 && !dish.buffSec
              return (
                <div key={dish.id} className="menu-row">
                  <div className="menu-info">
                    <strong>{dish.name}</strong>
                    <div className="subtle">{dish.desc}</div>
                    <div className="menu-badges">
                      <span className="price-badge">
                        {dish.price === 0 ? 'Complimentary' : dish.price + ' pts'}
                      </span>
                      <span className="energy-badge">
                        +{dish.energy} Energy
                      </span>
                      {dish.buffSec && (
                        <span className="buff-badge">
                          +{dish.buffSec}s Sprint Boost
                        </span>
                      )}
                    </div>
                  </div>
                  {b(
                    dish.price === 0 ? 'Drink' : 'Order & Eat',
                    () => orderDish(activeShop.name, dish),
                    cantAfford || alreadyFull,
                    !cantAfford && !alreadyFull ? 'primary' : '',
                  )}
                </div>
              )
            })}
          </div>
        </>
      )
    }
    case 'tired': {
      const nearFood = nearestFoodShop()
      return (
        <>
          <small>AGENT ENERGY DEPLETED · 0 / 100 ♥</small>
          <h2>Recharge Before Working</h2>
          <p>
            Your agent is out of energy from fieldwork! Visit any Kolkata
            roadside food shop or restaurant to open the menu card, eat a dish,
            and restore energy—or use an instant field recharge below.
          </p>
          {nearFood &&
            b(
              'GPS • ' +
                nearFood.name +
                ' (' +
                Math.round(dist(nearFood.x, nearFood.z)) +
                'm)',
              routeToNearestFood,
              !!inside,
              'primary',
            )}
          {save.pts >= 40 &&
            b('Field Medkit • 40 pts (+100 ♥)', () => {
              medkit()
              show()
            })}
          {b('Quick Rest & Water • Free (+25 ♥)', () => {
            save.hp = Math.min(100, save.hp + 25)
            lowEnergyWarned = false
            persist()
            fanfare('upgrade')
            inform('Quick rest complete • +25 ♥ Energy!')
            show()
          })}
        </>
      )
    }
    case 'map':
      return (
        <>
          <div className="mapdetails">
            <small>
              {book ? 'BOOK ' + book.toUpperCase() : 'CITY INTELLIGENCE'} / 118
              TOWERS
            </small>
            <h2>Kolkata</h2>
            {b(tab ? 'Elements' : 'Street map', () => (tab = !tab))}
            {!book && b('🍽 Nearest Food', routeToNearestFood)}
            {t && (
              <section>
                {t.name} [{t.symbol}] · #{t.atomicNumber} · {t.n} floors ·{' '}
                {Math.round(dist(t.x, t.z))} m{' '}
                {b(
                  book
                    ? 'Ride • ' + (Math.ceil(dist(t.x, t.z) / 20) + 3)
                    : 'Set GPS',
                  () => travel(t),
                  !!book && save.pts < Math.ceil(dist(t.x, t.z) / 20) + 3,
                  'primary',
                )}
                {!book &&
                  b(
                    'Fast travel',
                    () => act('Transit', () => place(t)),
                    !!ride || !!exposed,
                  )}
              </section>
            )}
            <p className="legend">
              Green • GPS　 Cyan • noble gas　 Red • recovery　 Yellow • nearby
            </p>
          </div>
          <div className="mapfield">
            {tab ? (
              <>
                {b('−', () => (zoom = Math.max(1, zoom - 0.5)))}
                {b('+', () => (zoom = Math.min(4, zoom + 0.5)))}
                <div
                  className="scroll"
                  onTouchStart={(e) => {
                    if (e.touches.length === 2) {
                      pinch = span(e)
                      baseZoom = zoom
                    }
                  }}
                  onTouchMove={(e) => {
                    if (e.touches.length === 2 && pinch)
                      zoom = Math.max(
                        1,
                        Math.min(4, (baseZoom * span(e)) / pinch),
                      )
                  }}
                >
                  <div className="disc" style={{ width: zoom * 100 + '%' }}>
                    <svg
                      style={{
                        position: 'absolute',
                        inset: 0,
                        pointerEvents: 'none',
                      }}
                      viewBox="-275 -275 550 550"
                    >
                      <defs>
                        <radialGradient id="mapWater" cx="50%" cy="50%" r="54%">
                          <stop offset="0%" stopColor="#133a54" />
                          <stop offset="82%" stopColor="#0f344d" />
                          <stop offset="100%" stopColor="#071e30" />
                        </radialGradient>
                      </defs>
                      {/* Surrounding Hooghly River */}
                      <rect x="-275" y="-275" width="550" height="550" fill="url(#mapWater)" />
                      {/* Howrah Bridge icon on the west river crossing */}
                      <g opacity="0.72">
                        <line x1="-275" y1="-22" x2="-244" y2="-22" stroke="#9ec5db" strokeWidth="6" />
                        <line x1="-266" y1="-34" x2="-266" y2="-10" stroke="#ff7266" strokeWidth="2.5" />
                        <text x="-270" y="-42" fontSize="8.5" fill="#9ec5db" textAnchor="start" fontFamily="monospace">
                          HOWRAH
                        </text>
                      </g>
                      {/* Island landmass & seawall */}
                      <circle cx="0" cy="0" r="249" fill="#132538" stroke="#c7a284" strokeWidth="3.5" />
                      {/* Subtle tinted district zones */}
                      <circle cx="0" cy="0" r="54" fill="#1b4358" opacity="0.48" />
                      {/* Street avenue grid */}
                      {[-198, -162, -126, -90, -54, -18, 18, 54, 90, 126, 162, 198].map((v) => (
                        <React.Fragment key={'rd' + v}>
                          <line x1="-245" y1={v} x2="245" y2={v} stroke="#2a455e" strokeWidth="2.2" />
                          <line x1={v} y1="-245" x2={v} y2="245" stroke="#2a455e" strokeWidth="2.2" />
                        </React.Fragment>
                      ))}
                      {/* Highlighted College Street Tram Avenue */}
                      <line x1="-244" y1="18" x2="244" y2="18" stroke="#ffbe4477" strokeWidth="3.2" strokeDasharray="7,4" />
                      {/* Maidan green park blocks */}
                      {parks.map((pk, idx) => (
                        <rect
                          key={'mpk' + idx}
                          x={pk.x - 11}
                          y={pk.z - 11}
                          width="22"
                          height="22"
                          rx="4"
                          fill="#1c6642"
                          stroke="#5be39d77"
                          strokeWidth="1.2"
                        />
                      ))}
                      {/* District Labels */}
                      <g fontFamily="monospace" fontWeight="700" fontSize="11" fill="#82adc899" textAnchor="middle">
                        <text x="0" y="-145">SHYAMBAZAR</text>
                        <text x="0" y="-56">SALT LAKE</text>
                        <text x="150" y="6">NEW TOWN</text>
                        <text x="-152" y="6">HOOGHLY</text>
                        <text x="0" y="66">PARK ST</text>
                        <text x="0" y="158">GARIAHAT</text>
                        <text x="0" y="4" fill="#63ffdfcc" fontSize="10">COLLEGE ST</text>
                      </g>
                      {target && (
                        <path
                          d={
                            'M ' +
                            pos.x +
                            ' ' +
                            pos.z +
                            ' L ' +
                            target.x +
                            ' ' +
                            (target.z + 9)
                          }
                          stroke="#61ffe0"
                          strokeWidth="3"
                          strokeDasharray="6,4"
                        />
                      )}
                      {foodShops.map((fs) => (
                        <circle
                          key={'mfs' + fs.i}
                          cx={fs.x}
                          cy={fs.z}
                          r="3.2"
                          fill="#ff9838"
                          stroke="#061726"
                          strokeWidth="1"
                        />
                      ))}
                      {traffic.map((m, i) => (
                        <circle
                          key={i}
                          cx={m.position.x}
                          cy={m.position.z}
                          r="2.4"
                          fill={m.userData.type === 'Taxi' ? '#ffbe2e' : '#e4eef6'}
                        />
                      ))}
                      {people.map(({ npc }, i) => (
                        <circle
                          key={i}
                          cx={npc.position.x}
                          cy={npc.position.z}
                          r="1.6"
                          fill="#c9a8ff"
                        />
                      ))}
                      {duo.peer && !duo.peer.tower && (
                        <g>
                          <circle cx={duo.peer.x} cy={duo.peer.z} r="6.5" fill="#35e6ff" stroke="#061726" strokeWidth="2" />
                          <text x={duo.peer.x} y={duo.peer.z - 10} fontSize="10" fontWeight="700" fill="#63ffdf" textAnchor="middle">
                            {duo.peer.callsign}
                          </text>
                        </g>
                      )}
                      {/* Player position marker */}
                      <circle cx={pos.x} cy={pos.z} r="7" fill="#ffd23f" stroke="#061726" strokeWidth="2.2" />
                    </svg>
                    {towers.map((t) => (
                      <button
                        key={t.i}
                        className={marker(t)}
                        style={{
                          left: ((t.x + 275) / 550) * 100 + '%',
                          top: ((t.z + 275) / 550) * 100 + '%',
                        }}
                        onClick={() => (selected = t)}
                      >
                        {t.symbol}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <input
                  placeholder="Search name or symbol"
                  value={query}
                  onChange={(e) => (query = e.target.value)}
                />
                <div className={query ? 'grid' : 'grid periodic'}>
                  {[...towers]
                    .sort((a, b) => a.atomicNumber - b.atomicNumber)
                    .filter((t) =>
                      (t.name + ' ' + t.symbol)
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    )
                    .map((t) => {
                      let [col, row] = periodic(t)
                      return (
                        <button
                          key={t.symbol}
                          style={query ? {} : { gridColumn: col, gridRow: row }}
                          className={marker(t)}
                          onClick={() => (selected = t)}
                        >
                          {t.symbol}
                        </button>
                      )
                    })}
                </div>
              </>
            )}
          </div>
        </>
      )
    case 'multi': {
      const otherAgents = lobby.agents.filter(
        (a) => a.agentId !== auth.user?.agentId,
      )
      const otherSquads = lobby.squads.filter(
        (sq) => sq.hostId !== auth.user?.agentId,
      )
      const pingQuality =
        !duo.ping ? '—' : duo.ping < 80 ? 'Excellent' : duo.ping < 180 ? 'Good' : 'High'
      return (
        <>
          <small>
            MULTIPLAYER OPS · {duo.room ? duo.status.toUpperCase() : lobby.connected ? 'LOBBY ONLINE' : 'OFFLINE'}
          </small>
          <h2>
            {duo.room
              ? 'Squad ' + (duo.squadCode || duo.room)
              : 'Multiplayer Hub'}
          </h2>
          {auth.user && (
            <div className="agent-bar">
              <div>
                <span
                  className="dot"
                  style={{ background: lobby.connected ? '#4dff9b' : auth.user.color }}
                />
                <strong>{auth.user.callsign}</strong> · {auth.user.agentId} · LVL{' '}
                {agentLevel()}
              </div>
              {b(auth.user.guest ? 'Sign In' : 'Sign Out', () => {
                if (auth.user.guest) {
                  loginTab = 'login'
                  auth.error = ''
                  show('login')
                } else {
                  signOutAndSwitch()
                }
              })}
            </div>
          )}
          {!duo.room ? (
            <>
              <div className="tabs">
                {b(
                  'Squad Lobby',
                  () => (multiTab = 'lobby'),
                  false,
                  multiTab === 'lobby' ? 'primary' : '',
                )}
                {b(
                  'Wi-Fi / LAN',
                  () => (multiTab = 'lan'),
                  false,
                  multiTab === 'lan' ? 'primary' : '',
                )}
                {b(
                  'Direct / Relay',
                  () => (multiTab = 'direct'),
                  false,
                  multiTab === 'direct' ? 'primary' : '',
                )}
              </div>
              {multiTab === 'lobby' && (
                <>
                  {!auth.user || auth.user.guest || !lobby.connected ? (
                    <section>
                      <small>ONLINE AGENT LOBBY</small>
                      <p>
                        Sign in with an Agent account to see online friends, send
                        one-tap Squad Invites, and auto-connect over encrypted
                        E2EE channels.
                      </p>
                      {b(
                        'Sign In / Create Agent',
                        () => {
                          loginTab = 'login'
                          show('login')
                        },
                        false,
                        'primary',
                      )}
                    </section>
                  ) : (
                    <>
                      <section>
                        <small>QUICK SQUAD (E2EE ENCRYPTED)</small>
                        <div>
                          {b(
                            'Create Open Squad',
                            () => createSquad(true),
                            false,
                            'primary',
                          )}
                          {b('Create Private Squad', () => createSquad(false))}
                        </div>
                        <form
                          className="inline-form"
                          onSubmit={(e) => {
                            e.preventDefault()
                            const code = (e.currentTarget.elements[0] as HTMLInputElement).value.trim()
                            if (code) {
                              autoSyncHostCase = true
                              joinSquadCode(code)
                            }
                          }}
                        >
                          <input
                            required
                            placeholder="Squad code (e.g. SQ-7K9P)"
                            autoCapitalize="characters"
                            autoComplete="off"
                            spellCheck={false}
                          />
                          <button className="primary">Join Squad</button>
                        </form>
                      </section>
                      <section>
                        <small>OPEN SQUADS ({otherSquads.length})</small>
                        {otherSquads.length ? (
                          otherSquads.map((sq) => (
                            <div key={sq.code} className="upgrade-row">
                              <div>
                                <strong>
                                  {sq.hostCallsign} · {sq.code}
                                </strong>
                                <div className="subtle">
                                  LVL {sq.hostLevel} · Case #{sq.caseIndex + 1} (
                                  {cases[sq.caseIndex]?.[1]})
                                </div>
                              </div>
                              {b(
                                'Join',
                                () => {
                                  autoSyncHostCase = true
                                  joinSquadCode(sq.code)
                                },
                                false,
                                'primary',
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="subtle">
                            No open squads waiting. Create one or invite an online
                            agent below.
                          </p>
                        )}
                      </section>
                      <section>
                        <small>ONLINE AGENTS ({otherAgents.length})</small>
                        {otherAgents.length ? (
                          otherAgents.map((ag) => (
                            <div key={ag.agentId} className="upgrade-row">
                              <div>
                                <span
                                  className="dot"
                                  style={{ background: ag.inSquad ? '#ffc45e' : '#4dff9b' }}
                                />
                                <strong>{ag.callsign}</strong> · {ag.agentId}
                                <div className="subtle">
                                  LVL {ag.level} · {ag.rank}{' '}
                                  {ag.inSquad ? '· In Squad' : '· Available'}
                                </div>
                              </div>
                              {b(
                                'Invite',
                                () => inviteAgent(ag.agentId),
                                ag.inSquad,
                                'primary',
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="subtle">
                            No other agents online yet. Open a second browser tab
                            and sign in with another Agent to test 1-tap invites!
                          </p>
                        )}
                      </section>
                    </>
                  )}
                  {lobby.notice && <p className="clue-pill">{lobby.notice}</p>}
                  {lobby.error && <p className="err-text">{lobby.error}</p>}
                </>
              )}
              {multiTab === 'lan' && (
                <section>
                  <small>LOCAL WI-FI / HOTSPOT (ECDHE + AES-GCM)</small>
                  <p>
                    Pair two Android phones directly over private Wi-Fi or a
                    hotspot with zero internet required.
                  </p>
                  {(window as any).FieldLan ? (
                    <>
                      <button
                        className="primary"
                        onClick={() => join('Wi-Fi', '', '', share, 'lanHost')}
                      >
                        Host Wi-Fi / hotspot
                      </button>
                      <form
                        className="inline-form"
                        onSubmit={(e) => {
                          e.preventDefault()
                          let code = (
                            e.currentTarget.elements[0] as HTMLInputElement
                          ).value.trim()
                          join('Wi-Fi', code, '', share, 'lanJoin')
                        }}
                      >
                        <input
                          required
                          placeholder="Paste LAN- invitation"
                          autoCapitalize="off"
                          autoComplete="off"
                          spellCheck={false}
                        />
                        <button className="primary">Join Wi-Fi</button>
                      </form>
                    </>
                  ) : (
                    <p className="subtle">
                      Direct Wi-Fi / hotspot pairing runs inside the Element Heist
                      Android app. On desktop/mobile browsers, use Squad Lobby or
                      Direct / Relay.
                    </p>
                  )}
                </section>
              )}
              {multiTab === 'direct' && (
                <>
                  <section>
                    <small>PEER-TO-PEER INVITE (E2EE)</small>
                    <p className="subtle">
                      Encrypted online P2P room with an out-of-band auth secret.
                    </p>
                    <button
                      onClick={() => join('Online', '', '', share, 'netHost')}
                    >
                      Host online
                    </button>
                    <form
                      className="inline-form"
                      onSubmit={(e) => {
                        e.preventDefault()
                        let code = (
                          e.currentTarget.elements[0] as HTMLInputElement
                        ).value.trim()
                        let lan = code.startsWith('LAN-')
                        join(
                          lan ? 'Wi-Fi' : 'Online',
                          code,
                          '',
                          share,
                          lan ? 'lanJoin' : 'netJoin',
                        )
                      }}
                    >
                      <input
                        required
                        placeholder="Paste invitation"
                        autoCapitalize="off"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <button className="primary">Join friend</button>
                    </form>
                  </section>
                  <section>
                    <small>MANUAL ROOM / LOCAL TABS / CUSTOM RELAY</small>
                    <p className="subtle">
                      Enter matching 4-digit room and 6-digit PIN. Leave server
                      blank for same-browser Local Tabs (WebRTC P2P).
                    </p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        let a = e.currentTarget.elements as any
                        join(a[0].value, a[1].value, a[2].value.trim(), share)
                      }}
                    >
                      <input
                        required
                        pattern="[0-9]{4}"
                        placeholder="Room code"
                        inputMode="numeric"
                      />
                      <input
                        required
                        pattern="[0-9]{6}"
                        type="password"
                        inputMode="numeric"
                        placeholder="Private PIN"
                      />
                      <input
                        defaultValue={duo.address}
                        placeholder="wss://your-relay"
                      />
                      <button className="primary">Join / Create</button>
                    </form>
                  </section>
                </>
              )}
            </>
          ) : (
            <>
              {duo.squadCode && !duo.peer && (
                <div className="clue-pill">
                  <div>
                    ◈ SQUAD CODE: <strong>{duo.squadCode}</strong>
                  </div>
                  <div style={{ marginTop: 6 }}>
                    {b('Copy code', async () => {
                      if ((window as any).FieldLan?.copyInvite?.(duo.squadCode)) {
                        duo.error = 'Short squad code copied: ' + duo.squadCode
                        draw()
                        return
                      }
                      try {
                        await navigator.clipboard.writeText(duo.squadCode)
                        duo.error = 'Short squad code copied: ' + duo.squadCode
                        draw()
                      } catch {}
                    }, false, 'primary')}
                    {auth.server &&
                      b('Copy short link', async () => {
                        const shortUrl = auth.server + '/?sq=' + duo.squadCode
                        if ((window as any).FieldLan?.copyInvite?.(shortUrl)) {
                          duo.error = 'Short link copied: ' + shortUrl
                          draw()
                          return
                        }
                        try {
                          await navigator.clipboard.writeText(shortUrl)
                          duo.error = 'Short link copied: ' + shortUrl
                          draw()
                        } catch {
                          duo.error = 'Share: ' + shortUrl
                          draw()
                        }
                      })}
                  </div>
                </div>
              )}
              {!duo.peer && duo.invites.length > 0 && (
                <section>
                  Share this short invite code privately. Keep the game open.
                  {duo.invites.map((code) => (
                    <div key={code} className="inline-form">
                      <input
                        readOnly
                        value={code}
                        onFocus={(e) => e.target.select()}
                      />
                      <button
                        className="primary"
                        onClick={async () => {
                          if ((window as any).FieldLan?.copyInvite?.(code)) {
                            duo.error = 'Invitation copied'
                            draw()
                            return
                          }
                          try {
                            await navigator.clipboard.writeText(code)
                            duo.error = 'Invitation copied: ' + code
                          } catch {
                            duo.error = 'Long press the code to copy it.'
                          }
                          draw()
                        }}
                      >
                        Copy code
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {duo.peer ? (() => {
                const cs = coopStatus()
                return (
                <>
                  <section className="comms" style={{ borderLeftColor: duo.peer.color || '#58ffdc' }}>
                    <div className="comms-head">
                      <span
                        className="avatar"
                        style={{
                          borderColor: duo.peer.color || '#58ffdc',
                          color: duo.peer.color || '#58ffdc',
                        }}
                      >
                        {(duo.peer.callsign || 'AG').slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <strong style={{ color: duo.peer.color || '#58ffdc' }}>
                          {duo.peer.callsign} · LVL {duo.peer.level || 1}
                          {duo.peerSpeaking ? ' 🎙 Speaking…' : ''}
                        </strong>
                        <div className="comms-role">
                          {locationText(duo.peer)} · {duo.peer.score} pts ·{' '}
                          {duo.ping ? duo.ping + 'ms (' + pingQuality + ')' : 'Linked'}
                        </div>
                      </div>
                    </div>
                    <div className="coop-box">
                      <small>
                        SHARED CO-OP MISSION · CASE #{save.index + 1} ({current()[1]})
                      </small>
                      {duo.peer.caseIndex === save.index && cs ? (
                        <div>
                          <div>
                            <b>{cs.a}:</b> {cs.ownA ? 'You ✓' : cs.mateA ? duo.peer.callsign + ' ✓' : 'Needed'}　|　
                            <b>{cs.b}:</b> {cs.ownB ? 'You ✓' : cs.mateB ? duo.peer.callsign + ' ✓' : 'Needed'}
                          </div>
                          <div className="subtle">
                            {cs.readyForTeam
                              ? '★ Both samples ready! Meet within 5m and tap Team Lab!'
                              : 'Each agent can collect one half, then meet up for Team Lab.'}
                          </div>
                        </div>
                      ) : (
                        <div className="subtle">
                          {duo.peer.callsign} is on Case #{(duo.peer.caseIndex || 0) + 1} (
                          {cases[duo.peer.caseIndex || 0]?.[1]})
                        </div>
                      )}
                      <div style={{ marginTop: 6 }}>
                        {b('Rendezvous GPS', meet, !!inside, 'primary')}
                        {duo.peer.caseIndex !== save.index &&
                          b('Join Partner’s Case', () => {
                            select(duo.peer.caseIndex)
                            inform('Synced to ' + duo.peer.callsign + '’s case!')
                          })}
                        {b('Sync Both to My Case', () => {
                          syncCase(save.index)
                          inform('Synced squad to Case #' + (save.index + 1) + '!')
                        })}
                      </div>
                    </div>
                    <div className="chat-section">
                      <small>SQUAD CHAT {duo.e2ee ? '· E2EE ENCRYPTED' : ''}</small>
                      <div className="chat-feed">
                        {duo.messages.length ? (
                          duo.messages.slice(-12).map((msg) => (
                            <div
                              key={msg.id}
                              className={
                                'chat-msg ' + (msg.mine ? 'chat-mine' : 'chat-peer')
                              }
                            >
                              <span className="chat-meta">
                                {msg.mine ? 'You' : msg.from} · {msg.time}
                              </span>
                              <div>{msg.text}</div>
                            </div>
                          ))
                        ) : (
                          <div className="subtle">
                            Send a message or tap a quick callout below to chat live!
                          </div>
                        )}
                      </div>
                      <form
                        className="inline-form"
                        onSubmit={(e) => {
                          e.preventDefault()
                          if (!chatDraft.trim()) return
                          say(chatDraft, auth.user?.callsign || 'You')
                          chatDraft = ''
                          draw()
                        }}
                      >
                        <input
                          value={chatDraft}
                          onChange={(e) => {
                            chatDraft = e.target.value
                            draw()
                          }}
                          maxLength={120}
                          placeholder={'Message ' + duo.peer.callsign + '…'}
                          autoComplete="off"
                        />
                        <button type="submit" className="primary">
                          Send
                        </button>
                      </form>
                      <div className="quick-chips">
                        {b('On my way', () => say('On my way!', auth.user?.callsign || 'You'))}
                        {b('Meet outside', () => say('Meet me outside the tower.', auth.user?.callsign || 'You'))}
                        {b('Check F1', () => say('Check Floor 1!', auth.user?.callsign || 'You'))}
                        {b('Team Lab ready', () => say('Ready for Team Lab!', auth.user?.callsign || 'You'))}
                      </div>
                    </div>
                  </section>
                  <small>
                    VOICE & STREAM / {duo.media || 'NEGOTIATING'}
                    {duo.e2ee ? ' · E2EE' : ''}
                    {duo.ping ? ' · ' + duo.ping + 'ms' : ''}
                  </small>
                  <div>
                    {b(
                      duo.voice ? '🎙 Mic LIVE (Tap to Mute)' : '🎙 Start Voice Call',
                      () => toggle('audio'),
                      duo.media !== 'connected',
                      duo.voice ? 'mic-live' : 'primary',
                    )}
                    {b(
                      duo.hear ? '🔊 Hearing Partner' : '🔇 Partner Muted',
                      hear,
                      duo.media !== 'connected',
                    )}
                    {b(
                      duo.live ? 'Stop stream' : 'Stream game',
                      () => toggle('video'),
                      duo.media !== 'connected',
                    )}
                    {duo.peer.live &&
                      b(duo.watch ? 'Hide stream' : 'Watch stream', watch)}
                  </div>
                  {b('Enable audio playback', playback)}
                </>
              )})() : (
                <p>Waiting for squad partner to join…</p>
              )}
              {b('Leave room', () => {
                leave()
                lobby.squadCode = ''
                pushLobbyStatus(false)
              })}
            </>
          )}
          {duo.error && <p className="err-text">{duo.error}</p>}
        </>
      )
    }
    case 'dossier': {
      const ready = claimableContracts()
      const vikramUnlocked =
        save.done.includes(4) || save.done.length >= 5 || save.briefed
      const lvl = agentLevel()
      const xpInLvl = (save.xp || 0) % 250
      return (
        <>
          <small>
            OPERATION: VALENCE SHADOW · LVL {lvl} {rank().toUpperCase()}
          </small>
          <h2>Field Dossier</h2>
          <div className="tabs">
            {b(
              'Story',
              () => (dossierTab = 'story'),
              false,
              dossierTab === 'story' ? 'primary' : '',
            )}
            {b(
              ready.length ? 'Contracts (' + ready.length + ')' : 'Contracts',
              () => (dossierTab = 'contracts'),
              false,
              dossierTab === 'contracts' ? 'primary' : '',
            )}
            {b(
              'Agent',
              () => {
                dossierTab = 'agent'
                resetConfirm = false
              },
              false,
              dossierTab === 'agent' ? 'primary' : '',
            )}
          </div>
          {dossierTab === 'story' && (
            <>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: (save.done.length / 15) * 100 + '%' }}
                />
              </div>
              <p className="subtle">
                {save.done.length}/15 story files · {save.rescued.length}/8
                intercepts · {save.intel.length} street contacts
              </p>
              {acts.map((act) => {
                const cleared = cases.filter(
                  (_c, i) =>
                    i >= act.range[0] &&
                    i <= act.range[1] &&
                    save.done.includes(i),
                ).length
                const showClimax = cleared === 5 || save.actsSeen.includes(act.id)
                return (
                  <section key={act.id}>
                    <small>
                      {act.code} · {act.title.toUpperCase()} ({cleared}/5)
                    </small>
                    <p>{act.summary}</p>
                    {showClimax && (
                      <div className="act-banner">
                        <small>{act.climaxTitle}</small>
                        <p>{act.climaxText}</p>
                      </div>
                    )}
                  </section>
                )
              })}
              <section>
                <small>COLLECTED CLUES ({save.done.length}/15)</small>
                {save.done.length ? (
                  [...save.done]
                    .sort((a, b) => a - b)
                    .map((idx) => (
                      <div key={idx} className="clue-pill">
                        ◈ #{String(idx + 1).padStart(2, '0')} ·{' '}
                        {caseStory[idx]?.clue}
                      </div>
                    ))
                ) : (
                  <p className="subtle">
                    Clear Case 01 (Carbon + Hydrogen) to unlock your first
                    archive clue.
                  </p>
                )}
              </section>
              <section>
                <small>KEY PERSONNEL</small>
                {['mira', 'ravi', 'anu', 'vikram'].map((k) => {
                  const locked = k === 'vikram' && !vikramUnlocked
                  return commsCard(
                    k,
                    locked ? 'Encrypted Suspect Profile' : characters[k].role,
                    locked
                      ? 'Clear Act I (Cases 01–05) or unlock Classified Recovery to decrypt this suspect profile.'
                      : characters[k].bio,
                  )
                })}
              </section>
            </>
          )}
          {dossierTab === 'contracts' && (
            <section>
              <small>FIELD CONTRACTS · BONUS BOUNTIES</small>
              {CONTRACTS.map((c) => {
                const claimed = save.contracts.includes(c.id)
                const done = c.check(save)
                return (
                  <div key={c.id} className="upgrade-row">
                    <div>
                      <strong>
                        {claimed ? '✓ ' : done ? '★ ' : ''}
                        {c.title}
                      </strong>
                      <div className="subtle">{c.desc}</div>
                    </div>
                    {claimed ? (
                      <button disabled>Claimed</button>
                    ) : done ? (
                      b(
                        'Claim +' + c.reward,
                        () => claimContract(c),
                        false,
                        'primary',
                      )
                    ) : (
                      <button disabled>+{c.reward} pts</button>
                    )}
                  </div>
                )
              })}
            </section>
          )}
          {dossierTab === 'agent' && (
            <>
              <section>
                <small>
                  AGENT LEVEL {lvl} · {xpInLvl}/250 XP
                </small>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: (xpInLvl / 250) * 100 + '%' }}
                  />
                </div>
                <p>
                  Points: {save.pts} · Clean analyses: {save.cleanSolves || 0}{' '}
                  · Best streak: ×{save.bestStreak || 0} · Upper archives:{' '}
                  {save.archives.length}
                </p>
                <p>
                  Upgrades: Cryo Lv.{save.upgrades?.cryo || 0} · Boots Lv.
                  {save.upgrades?.boots || 0} · Scrambler{' '}
                  {save.upgrades?.scrambler ? 'Active' : 'Off'} · Boxes {save.cap}/5
                </p>
                <p>Commendations: {save.badges.join(' · ') || 'None yet'}</p>
                <div className="btn-row" style={{ marginTop: 10 }}>
                  {b(
                    'Customize Agent Appearance',
                    () => {
                      wardrobeYaw = 0
                      wardrobeReturn = 'dossier'
                      show('wardrobe')
                    },
                    false,
                    'primary',
                  )}
                </div>
              </section>
              <section>
                <small>SAVE DATA</small>
                {!resetConfirm ? (
                  b('Reset progress', () => (resetConfirm = true))
                ) : (
                  <div>
                    <p>Erase all local progress and restart from Case 01?</p>
                    {b(
                      'Confirm reset',
                      () => {
                        save = freshSave()
                        notifiedContracts = new Set()
                        exposed = ''
                        heat = 0
                        policeDelay = 0
                        policeArrived = false
                        wantedStars = 0
                        chaseTimer = 0
                        hijackRide = null
                        calmPatrol()
                        resetConfirm = false
                        persist()
                        route()
                        show('intro')
                      },
                      false,
                      'danger',
                    )}
                    {b('Cancel', () => (resetConfirm = false))}
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )
    }
    case 'more': {
      const app = normalizeAppearance(save.appearance)
      const outfitName = AGENT_OUTFITS.find((o) => o.id === app.outfit)?.name || 'Tactical Trench'
      return (
        <>
          <small>
            Level {agentLevel()} · {save.done.length} of 15 Story Files
          </small>
          <h2>{rank()}</h2>
          <span className="field-label">Briefing Language</span>
          {language()}
          <p className="subtle" style={{ marginTop: 10 }}>
            {save.done.length}/15 cases cleared · {save.rescued.length}/8 recoveries ·{' '}
            {save.badges.join(' · ') || 'No commendations logged yet'}
          </p>
          <section className="menu-grid-section">
            <span className="field-label">Operations &amp; Agent</span>
            <div className="btn-grid">
              {b(
                claimableContracts().length
                  ? 'Field Dossier (' + claimableContracts().length + ' Ready)'
                  : 'Field Dossier',
                () => {
                  dossierTab = claimableContracts().length ? 'contracts' : 'story'
                  show('dossier')
                },
                false,
                'primary',
              )}
              {b('Agent Wardrobe (' + (app.gender === 'female' ? 'Female' : 'Male') + ')', () => {
                wardrobeYaw = 0
                wardrobeReturn = ''
                show('wardrobe')
              })}
              {b('Case Files', () => show('cases'))}
              {b('Multiplayer Hub', () => show('multi'))}
              {b('Nearest Restaurant', routeToNearestFood, !!inside)}
              {b('Aerial Drone View', () => {
                drone = !drone
                show()
              }, !!inside)}
            </div>
            <div className="note-meta-bar" style={{ marginTop: 8 }}>
              Attire: {outfitName} · Eyewear: {AGENT_GLASSES.find((g) => g.id === app.glasses)?.name}
            </div>
          </section>
          <section className="menu-grid-section">
            <span className="field-label">Environment &amp; Preferences</span>
            <div className="btn-grid">
              {b(
                'Weather: ' +
                  (weatherMode === 'auto'
                    ? 'Auto Monsoon'
                    : weatherMode === 'clear'
                      ? 'Clear & Dry'
                      : 'Monsoon Rain'),
                () => {
                  weatherMode =
                    weatherMode === 'auto'
                      ? 'rain'
                      : weatherMode === 'rain'
                        ? 'clear'
                        : 'auto'
                  if (weatherMode === 'clear') {
                    rain = 0
                    wetness = 0
                    setRoadWetness(0)
                  } else if (weatherMode === 'rain') {
                    rain = 0.85
                    wetness = Math.max(wetness, 0.55)
                    setRoadWetness(wetness)
                  }
                  inform(
                    'Weather: ' +
                      (weatherMode === 'auto'
                        ? 'Auto Kolkata Monsoon Cycle'
                        : weatherMode === 'clear'
                          ? 'Clear & Dry Streets'
                          : 'Monsoon Rain Shower'),
                  )
                  draw()
                },
              )}
              {b(
                'Graphics: ' +
                  (getGraphicsQuality() === 'ultra'
                    ? 'Ultra'
                    : getGraphicsQuality() === 'balanced'
                      ? 'Balanced'
                      : 'Fast'),
                () => {
                  const cur = getGraphicsQuality()
                  const next = cur === 'ultra' ? 'balanced' : cur === 'balanced' ? 'fast' : 'ultra'
                  setGraphicsQuality(next)
                  renderer.shadowMap.enabled = next !== 'fast'
                  inform('Graphics quality: ' + next.charAt(0).toUpperCase() + next.slice(1))
                  draw()
                },
              )}
              {b(
                'Camera: ' +
                  (camMode === 'balanced'
                    ? 'Standard'
                    : camMode === 'wide'
                      ? 'Wide'
                      : 'First-Person'),
                () => {
                  camMode =
                    camMode === 'balanced'
                      ? 'wide'
                      : camMode === 'wide'
                        ? 'first'
                        : 'balanced'
                  first = camMode === 'first'
                  camReady = false
                  show()
                },
              )}
              {b('Advance Time of Day', () => (phase = (phase + 0.2) % 1))}
              {b('School Mode: ' + (save.school ? 'On' : 'Off'), () => {
                save.school = !save.school
                persist()
              })}
              {b('Audio: ' + (music ? 'On' : 'Off'), mute)}
            </div>
          </section>
          <p className="controls-note">
            WASD / Arrows move · Shift sprint / turbo · Drag camera · V view · Space jump / brake · E interact · M map · B lab · J dossier · Esc close
          </p>
        </>
      )
    }
  }
}
function rank() {
  return save.pts >= 1000
    ? 'Periodic Master'
    : save.pts >= 500
      ? 'Element Spy'
      : save.pts >= 200
        ? 'Street Chemist'
        : 'Lab Intern'
}
function draw() {
  let n = next(),
    goal = n
      ? inside === n.t
        ? 'F' + n.l + ' · ' + n.sample
        : n.t.name + ' • F' + n.l + ' / ' + n.sample
      : 'Bag & Lab • Analyse'
  if (save.op) {
    let d = rescue()
    goal =
      (d.picked ? 'Restore ' : 'Recover ') +
      d.item +
      ' • ' +
      (d.picked ? d.to.name + ' F' + d.end : d.from.name + ' F' + d.at)
  }
  if (drone) goal = 'Drone • city survey'
  let heading = target
    ? Math.atan2(target.x - pos.x, pos.z - target.z - 9) - yaw
    : 0
  if (splashPhase !== 'done') {
    renderSplash()
    return
  }
  root.render(
    <>
      {modal !== 'intro' && modal !== 'login' && modal !== 'wardrobe' && (
        <header>
          <div className="hud-stats" aria-label="Agent status">
            <span className="stat-item stat-pts" title="Field points">
              {uiIcon('points')}
              <strong>{save.pts}</strong>
              <span className="stat-unit">pts</span>
            </span>
            <span className="stat-sep" aria-hidden="true" />
            <span className="stat-item" title="Sealed samples">
              {uiIcon('bag')}
              <span>
                {save.bag.length}/{save.cap}
              </span>
            </span>
            <span className="stat-sep" aria-hidden="true" />
            <span
              className={
                'stat-item hp-chip' +
                (save.hp < 25 ? ' hp-low' : save.hp < 55 ? ' hp-mid' : '')
              }
              title="Operative energy"
            >
              {uiIcon('energy')}
              <span>{save.hp}</span>
            </span>
            {heat > 0 && (
              <>
                <span className="stat-sep" aria-hidden="true" />
                <span className="stat-item wanted-stars" title="Police alert level">
                  {'★'.repeat(Math.max(1, wantedStars))}
                </span>
              </>
            )}
          </div>
          <nav aria-label="Primary actions">
            <button type="button" disabled={!!inside} onClick={() => map()}>
              {uiIcon('map')}
              <span>Map</span>
            </button>
            <button type="button" onClick={() => show(save.op ? 'op' : 'brief')}>
              {uiIcon('brief')}
              <span>Briefing</span>
            </button>
            <button type="button" onClick={() => show('bag')}>
              {uiIcon('bag')}
              <span>Bag &amp; Lab</span>
            </button>
            <button
              type="button"
              onClick={() => {
                wardrobeYaw = 0
                wardrobeReturn = ''
                show('wardrobe')
              }}
            >
              {uiIcon('agent')}
              <span>Agent</span>
            </button>
            <button type="button" onClick={() => show('more')}>
              {uiIcon('menu')}
              <span>Menu</span>
            </button>
          </nav>
        </header>
      )}
      {lobby.incomingInvite && (
        <div className="invite-toast">
          <small>Squad Invite · End-to-End Encrypted</small>
          <div>
            <strong>{lobby.incomingInvite.from.callsign}</strong> (Level{' '}
            {lobby.incomingInvite.from.level}) invited you to squad{' '}
            <b>{lobby.incomingInvite.squadCode}</b>
          </div>
          <div className="btn-row" style={{ marginTop: 8 }}>
            {b('Accept', () => {
              autoSyncHostCase = true
              acceptIncomingInvite()
              show('multi')
            }, false, 'primary')}
            {b('Decline', declineIncomingInvite)}
          </div>
        </div>
      )}
      {!modal && !job && heat > 0 && !inside && !drone && (() => {
        const dispatching = policeDelay > 0
        const pd = nearestOfficerDist(pos)
        const bp = bustProgress()
        const escaping = !dispatching && pd > 50
        const pct = dispatching
          ? Math.max(0, Math.min(100, (policeDelay / Math.max(1, policeDelayMax)) * 100))
          : Math.max(0, Math.min(100, (heat / Math.max(1, heatMax)) * 100))
        return (
          <>
            {!dispatching && <div className="chase-vignette" aria-hidden="true" />}
            <div
              className={
                'wanted-banner' +
                (dispatching ? ' dispatching' : escaping ? ' escaping' : '')
              }
            >
              <div className="wanted-head">
                <span className="wanted-badge">
                  {dispatching
                    ? 'Police Dispatch · Level 1'
                    : bp > 0.08
                      ? 'Police Closing In — Accelerate'
                      : 'Kolkata Police · ' + '★'.repeat(Math.max(1, wantedStars))}
                </span>
                <span className="wanted-meta">
                  {dispatching
                    ? 'Head start ' + Math.ceil(policeDelay) + 's'
                    : escaping
                      ? 'Evading · ' + Math.ceil(heat) + 's'
                      : Number.isFinite(pd)
                        ? 'Pursuit ' + Math.round(pd) + ' m · ' + Math.ceil(heat) + 's'
                        : 'Searching · ' + Math.ceil(heat) + 's'}
                </span>
              </div>
              <div className="wanted-track">
                <div className="wanted-fill" style={{ width: pct + '%' }} />
              </div>
            </div>
          </>
        )
      })()}
      {!modal && !job && activeSignal && !inside && !drone && (
        <div
          className={
            'signal-hud sig-' +
            activeSignal.color +
            (heat > 0 ? ' sig-below-wanted' : '')
          }
          aria-live="polite"
        >
          <span className="sig-lights" aria-hidden="true">
            <i className={'sig-bulb red' + (activeSignal.color === 'red' ? ' on' : '')} />
            <i className={'sig-bulb amber' + (activeSignal.color === 'amber' ? ' on' : '')} />
            <i className={'sig-bulb green' + (activeSignal.color === 'green' ? ' on' : '')} />
          </span>
          <span className="sig-label">
            {activeSignal.color === 'red'
              ? ride
                ? 'Red · Stop'
                : 'Red Signal'
              : activeSignal.color === 'amber'
                ? 'Amber · Slow'
                : 'Green · Go'}
          </span>
          <span className="sig-meta">
            {Math.ceil(activeSignal.rem)}s · {Math.max(1, Math.round(activeSignal.distToI - 5.5))} m
          </span>
        </div>
      )}
      {popups.length > 0 && (
        <div className="vfx-popups" aria-live="polite">
          {popups.map((p) => (
            <div key={p.id} className={'vfx-pop vfx-' + p.tone}>
              {p.text}
            </div>
          ))}
        </div>
      )}
      {!modal && !job && (
        <>
          <aside>
            <div className="aside-kicker">
              {actFor(save.index).code} · File{' '}
              {String(save.index + 1).padStart(2, '0')} · Class {current()[0]}
            </div>
            <div className="aside-goal">
              <span>{goal}</span>
              {target && !inside && (
                <span className="aside-dist">
                  <i
                    style={{
                      display: 'inline-block',
                      transform: 'rotate(' + heading + 'rad)',
                    }}
                  >
                    ↑
                  </i>{' '}
                  {Math.round(dist(target.x, target.z + 9))} m
                </span>
              )}
            </div>
            <div className="district">
              <span>{inside ? inside.name + ' · Floor ' + level : district(pos.x, pos.z)}</span>
              <span className="dot-sep">·</span>
              <span className="tab-num">
                {('0' + Math.floor((phase * 24 + 6) % 24)).slice(-2)}:
                {('0' + Math.floor((phase * 1440) % 60)).slice(-2)}
              </span>
              {!inside && (
                <>
                  <span className="dot-sep">·</span>
                  <span className="weather-chip">
                    {rain > 0.15
                      ? uiIcon('rain')
                      : wetness > 0.1
                        ? uiIcon('wet')
                        : uiIcon('sun')}
                    {rain > 0.15 ? 'Rain' : wetness > 0.1 ? 'Wet' : 'Dry'}
                  </span>
                </>
              )}
            </div>
            {(ride ? turbo < 99 : stamina < 99) && (
              <div className="stamina-bar">
                <div
                  style={{ width: (ride ? turbo : stamina) + '%' }}
                  className={ride ? 'turbo-fill' : 'stamina-fill'}
                />
              </div>
            )}
            {save.hp < 40 && !inside && !drone && (
              <div>
                <button
                  type="button"
                  className="mini-pill food-pill"
                  onClick={routeToNearestFood}
                >
                  {uiIcon('food')}
                  <span>Low Energy · Nearest Restaurant</span>
                </button>
              </div>
            )}
            {claimableContracts().length > 0 && (
              <div>
                <button
                  type="button"
                  className="mini-pill"
                  onClick={() => {
                    dossierTab = 'contracts'
                    show('dossier')
                  }}
                >
                  {uiIcon('star')}
                  <span>
                    {claimableContracts().length}{' '}
                    {claimableContracts().length === 1 ? 'Contract Ready' : 'Contracts Ready'}
                  </span>
                </button>
              </div>
            )}
            {duo.room && (() => {
              const cs = coopStatus()
              return (
                <div className="hud-squad-box">
                  {cs && (
                    <div className="coop-hud-tag">
                      {cs.readyForTeam
                        ? '★ CO-OP READY · Meet ' + duo.peer.callsign + ' for Team Lab!'
                        : cs.mateA && !cs.ownB
                          ? 'CO-OP · ' + duo.peer.callsign + ' has ' + cs.a + ' → Grab ' + cs.b
                          : cs.mateB && !cs.ownA
                            ? 'CO-OP · ' + duo.peer.callsign + ' has ' + cs.b + ' → Grab ' + cs.a
                            : 'CO-OP · Case #' + (save.index + 1) + ' together'}
                    </div>
                  )}
                  <div className="hud-squad-row">
                    {b(
                      (duo.peerSpeaking ? '🔊 ' : '') +
                        (duo.live ? 'LIVE ' : '') +
                        (duo.peer
                          ? duo.peer.callsign + ' · ' + locationText(duo.peer)
                          : 'Squad ' + (duo.squadCode || duo.room)),
                      () => {
                        clearUnread()
                        show('multi')
                      },
                    )}
                    {duo.peer &&
                      b(
                        duo.voice ? '🎙 LIVE' : '🎙 Mic',
                        () => toggle('audio'),
                        duo.media !== 'connected',
                        duo.voice ? 'mic-live' : '',
                      )}
                    {duo.peer &&
                      b(
                        duo.unread ? '💬 ' + duo.unread : '💬 Chat',
                        () => {
                          clearUnread()
                          show('multi')
                        },
                        false,
                        duo.unread ? 'primary' : '',
                      )}
                    {duo.peer &&
                      !inside &&
                      b('📍', meet)}
                  </div>
                  {duo.chat && <div className="hud-chat-line">💬 {duo.chat}</div>}
                </div>
              )
            })()}
          </aside>
          {!inside && !drone && (
            <Radar
              pos={pos}
              heading={yaw}
              target={target}
              peer={duo.peer}
              ride={ride}
              heat={heat}
              open={() => {
                map()
                tab = true
              }}
            />
          )}
          <div
            id="stick"
            style={
              stick.id
                ? {
                    left: Math.max(
                      0,
                      Math.min(
                        innerWidth * 0.42,
                        stick.a - (innerWidth <= 760 ? 47 : 59),
                      ),
                    ),
                    top: Math.max(
                      0,
                      Math.min(
                        innerHeight - 98,
                        stick.b - (innerWidth <= 760 ? 47 : 59),
                      ),
                    ),
                  }
                : {}
            }
          >
            <div
              style={{
                transform:
                  'translate(' + stick.x * 37 + 'px,' + stick.y * 37 + 'px)',
              }}
            />
          </div>
          <footer>
            {action.map(([s, f], i) => b(s, f, false, i ? '' : 'primary'))}
            {!ride && !drone && b('Jump', leap)}
            {drone ? null : ride ? (
              <>
                <button
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    braking = true
                  }}
                  onPointerUp={() => (braking = false)}
                  onPointerCancel={() => (braking = false)}
                >
                  Brake
                </button>
                <small className="mph">
                  <span className="ride-brand">
                    {uiIcon('car')}
                    {ride.userData.brand || ride.userData.type}
                  </span>
                  <span className="dot-sep">·</span>
                  <span className="tab-num">{Math.floor(Math.abs(speed) * 3.6)} km/h</span>
                </small>
              </>
            ) : null}
          </footer>
          {until > now && <output>{message}</output>}
        </>
      )}
      {modal && (
        <main
          className={
            modal === 'intro'
              ? 'start'
              : modal === 'wardrobe'
                ? 'start wardrobe-dock'
                : ''
          }
        >
          <article
            className={modal}
            onInput={() => queueMicrotask(draw)}
            onClick={() => queueMicrotask(draw)}
          >
            {modal !== 'intro' &&
              !(modal === 'login' && !auth.user) &&
              b(
                '×',
                () => {
                  if (modal === 'failed' && !save.hp) save.hp = 100
                  if (modal === 'wardrobe') {
                    const back = wardrobeReturn
                    wardrobeReturn = ''
                    show(back)
                    return
                  }
                  show()
                },
                false,
                'close',
              )}
            {panel()}
          </article>
        </main>
      )}
      {exposed && !job && !paused() && (
        <div id="clock">
          {timer.toFixed(1)}s{' '}
          {b(
            '+5s • 25',
            () => {
              if (save.pts >= 25) {
                save.pts -= 25
                timer += 5
                persist()
              }
            },
            save.pts < 25,
          )}
        </div>
      )}
      {job && (
        <div
          id="effect"
          className={
            fx ||
            (job.path
              ? 'fare'
              : job.style.startsWith('Eating ') ||
                  job.style.startsWith('Scanning') ||
                  job.style === 'Gate clearance' ||
                  job.style === 'Hijack' ||
                  job.style === 'Borrow' ||
                  job.style === 'Restoring record'
                ? 'task-live'
                : 'transition')
          }
        >
          {fx &&
            Array.from({ length: 65 }, (_, i) => (
              <i
                key={i}
                style={
                  {
                    '--x': Math.sin(i * 31) * (40 + (i % 30)) + 'vw',
                    '--y':
                      (fx === 'bubble' ? -1 : Math.cos(i * 31)) *
                        (30 + (i % 32)) +
                      'vh',
                    animationDelay: i * 0.009 + 's',
                  } as any
                }
              />
            ))}
          <h2
            style={
              job.path
                ? { position: 'absolute', bottom: 8, fontSize: 16 }
                : undefined
            }
          >
            {job.style}
          </h2>
        </div>
      )}
    </>,
  )
}
function leap() {
  if (!jump && !ride && !drone) {
    vy = 5 + (save.upgrades?.boots || 0) * 0.45
    drainEnergy(1)
    sfx('jump')
    emitVfx(pos, 'dust', !!inside)
  }
}
onkeydown = (e) => {
  if (modal) {
    if (e.code === 'Escape' && modal !== 'intro' && !(modal === 'login' && !auth.user)) {
      if (modal === 'wardrobe') {
        const back = wardrobeReturn
        wardrobeReturn = ''
        show(back)
      } else {
        show()
      }
    }
    return
  }
  if (job || e.repeat) return
  keys[e.code] = true
  if (e.code === 'KeyE') action[0]?.[1]()
  if (e.code === 'KeyM' && !inside) map()
  if (e.code === 'KeyB') show('bag')
  if (e.code === 'KeyJ') {
    dossierTab = 'story'
    show('dossier')
  }
  if (e.code === 'KeyV') {
    camMode =
      camMode === 'balanced'
        ? 'wide'
        : camMode === 'wide'
          ? 'first'
          : 'balanced'
    first = camMode === 'first'
    camReady = false
    inform('Camera: ' + (camMode === 'balanced' ? 'Standard' : camMode === 'wide' ? 'Wide' : 'First-Person'))
    draw()
  }
  if (e.code === 'Space') leap()
}
onkeyup = (e) => (keys[e.code] = false)
let carHeading = 0,
  coast = 0,
  braking = false
onblur = () => {
  braking = false
  clear()
}
onpointerdown = (e) => {
  if (
    modal ||
    job ||
    e.target.closest('button,header,aside,footer,.radar,.invite-toast,main')
  )
    return
  if (
    e.clientX < innerWidth * 0.43 &&
    (e.pointerType !== 'mouse' || e.target.closest('#stick')) &&
    !stick.id
  ) {
    stick = { x: 0, y: 0, id: e.pointerId, a: e.clientX, b: e.clientY }
  } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }
}
onpointermove = (e) => {
  if (stick.id === e.pointerId) {
    let dx = e.clientX - stick.a,
      dy = e.clientY - stick.b,
      k = Math.max(42, Math.hypot(dx, dy))
    stick.x = dx / k
    stick.y = dy / k
  }
  if (look?.id === e.pointerId) {
    const mdx = Math.max(-55, Math.min(55, e.clientX - look.x))
    const mdy = Math.max(-55, Math.min(55, e.clientY - look.y))
    yaw += mdx * 0.0055
    pitch = Math.max(-0.14, Math.min(0.72, pitch + mdy * 0.0038))
    look.x = e.clientX
    look.y = e.clientY
  }
}
onpointerup = onpointercancel = (e) => {
  if (stick.id === e.pointerId) stick = { x: 0, y: 0 }
  if (look?.id === e.pointerId) look = null
}
// Oriented bounding-box collision check against every vehicle (cars, taxis, bikes & patrol)
function hitsVehicle(x: number, z: number, pad: number, ignore: any = null) {
  for (let m of traffic) {
    if (m === ignore) continue
    const dx = x - m.position.x
    const dz = z - m.position.z
    if (dx * dx + dz * dz > 22) continue
    const c = Math.cos(-m.rotation.y)
    const s = Math.sin(-m.rotation.y)
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    const hw = (m.userData.type === 'Bike' ? 0.54 : 1.08) + pad
    const hl = (m.userData.type === 'Bike' ? 1.16 : 2.26) + pad
    if (Math.abs(lx) < hw && Math.abs(lz) < hl) return m
  }
  const guards = officers()
  if (heat > 0 && !ride) {
    for (const guard of guards) {
      if (Math.hypot(x - guard.x, z - guard.z) < 1.25 + pad)
        return { position: guard, rotation: { y: 0 }, userData: { type: 'Bike' } }
    }
  }
  return null
}
// Circle collision check against all visible NPCs & co-op online Partner
function hitsCharacter(x: number, z: number, pad: number) {
  if (!inside) {
    for (let p of people) {
      if (!p.npc.visible) continue
      const dx = x - p.npc.position.x
      const dz = z - p.npc.position.z
      if (dx * dx + dz * dz < (0.48 + pad) * (0.48 + pad)) return p.npc.position
    }
  }
  if (duo.peer) {
    const sameZone = inside
      ? duo.peer.tower === inside.symbol && duo.peer.floor === level
      : !duo.peer.tower
    if (sameZone) {
      const dx = x - duo.peer.x
      const dz = z - duo.peer.z
      if (dx * dx + dz * dz < (0.52 + pad) * (0.52 + pad)) return duo.peer
    }
  }
  return null
}
function move(dt) {
  let x =
      stick.x +
      Number(!!(keys.KeyD || keys.ArrowRight)) -
      Number(!!(keys.KeyA || keys.ArrowLeft)),
    z =
      -stick.y +
      Number(!!(keys.KeyW || keys.ArrowUp)) -
      Number(!!(keys.KeyS || keys.ArrowDown))
  let k = Math.max(1, Math.hypot(x, z))
  x /= k
  z /= k
  let steerInput = 0
  if (ride) {
    steerInput = x
    let steer =
      x *
      dt *
      (ride.userData.type === 'Bike' ? 2.3 : 1.85) *
      Math.min(1, Math.abs(speed) / 2) *
      (speed < 0 ? -1 : 1)
    carHeading += steer
    yaw += steer
    if (!look)
      yaw +=
        Math.atan2(Math.sin(carHeading - yaw), Math.cos(carHeading - yaw)) *
        Math.min(1, dt * 3.5)
    ride.rotation.y = Math.PI - carHeading
    x = 0
    bikeBraking = !!(keys.Space || braking)
    if (bikeBraking) {
      z = 0
      speed *= Math.max(0, 1 - dt * 12)
    }
  } else {
    bikeBraking = false
  }
  const shiftHeld = !!(keys.ShiftLeft || keys.ShiftRight)
  const bootsMult = 1 + (save.upgrades?.boots || 0) * 0.14
  const fatigueMult = save.hp <= 0 ? 0.72 : save.hp < 20 ? 0.86 : 1
  let moving = ride ? z : Math.hypot(x, z)
  let sprinting = false
  let boosting = false
  if (ride) {
    if (shiftHeld && z > 0.2 && turbo > 4) {
      boosting = true
      turbo = Math.max(0, turbo - dt * 36)
      if (now - lastVfxTick > 0.06) {
        lastVfxTick = now
        emitVfx(
          {
            x: pos.x - Math.sin(carHeading) * 1.4,
            y: pos.y,
            z: pos.z + Math.cos(carHeading) * 1.4,
          },
          'turbo',
          false,
        )
      }
    } else {
      turbo = Math.min(100, turbo + dt * 18)
    }
    bikeBoosting = boosting
    stamina = Math.min(100, stamina + dt * 24)
  } else {
    bikeBoosting = false
    if (shiftHeld && !inside && moving > 0.2 && stamina > 4 && save.hp > 5) {
      sprinting = true
      stamina = Math.max(0, stamina - dt * 28)
      energyDrainAcc += dt * 1.8
      if (energyDrainAcc >= 1) {
        const drop = Math.floor(energyDrainAcc)
        energyDrainAcc -= drop
        drainEnergy(drop)
      }
    } else {
      stamina = Math.min(100, stamina + dt * (20 + (save.upgrades?.boots || 0) * 6))
    }
    turbo = Math.min(100, turbo + dt * 20)
  }
  let baseWalk = (now < buff ? 9 : 6.7) * bootsMult * fatigueMult
  let top = ride
    ? boosting
      ? 27
      : 20
    : inside
      ? 3.3 * bootsMult
      : sprinting
        ? baseWalk * 1.38
        : baseWalk
  const targetFov = boosting || sprinting ? 64 : 59
  if (Math.abs(cam.fov - targetFov) > 0.05) {
    cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 8)
    cam.updateProjectionMatrix()
  }
  speed += (moving * top - speed) * Math.min(1, dt * (ride ? 3.2 : 12))
  if (moving) coast = ride ? carHeading : yaw + Math.atan2(x, z)
  let a = ride ? carHeading : coast,
    dx = Math.sin(a) * dt * speed,
    dz = -Math.cos(a) * dt * speed,
    r = ride ? (ride.userData.type === 'Bike' ? 1.12 : 2.18) : 0.44
  let ok = (nx, nz) => {
    if (inside) {
      // 100% Solid armored Element Vault inner walls, side cabinets, corner pillars & pedestal!
      if (Math.max(Math.abs(nx), Math.abs(nz)) >= 5.55 || Math.hypot(nx, nz + 2) <= 1.54)
        return false
      return !hitsCharacter(nx, nz, 0.34)
    }
    if (!allowed(nx, nz, r)) return false
    if (ride) {
      return !hitsVehicle(nx, nz, ride.userData.type === 'Bike' ? 0.56 : 1.05, ride)
    }
    if (hitsVehicle(nx, nz, 0.38)) return false
    if (hitsCharacter(nx, nz, 0.34)) return false
    return true
  }
  let beforeX = pos.x,
    beforeZ = pos.z
  const movedX = ok(pos.x + dx, pos.z)
  if (movedX) pos.x += dx
  const movedZ = ok(pos.x, pos.z + dz)
  if (movedZ) pos.z += dz
  // Gentle depenetration safeguard so player is NEVER stuck inside a moving car or NPC!
  if (!inside && !ride) {
    const ovCar = hitsVehicle(pos.x, pos.z, 0.34)
    if (ovCar) {
      const vx = pos.x - ovCar.position.x,
        vz = pos.z - ovCar.position.z
      const len = Math.max(0.01, Math.hypot(vx, vz))
      const px = pos.x + (vx / len) * 0.25,
        pz = pos.z + (vz / len) * 0.25
      if (allowed(px, pz, 0.44)) {
        pos.x = px
        pos.z = pz
      }
    }
    const ovChar = hitsCharacter(pos.x, pos.z, 0.3)
    if (ovChar) {
      const vx = pos.x - ovChar.x,
        vz = pos.z - ovChar.z
      const len = Math.max(0.01, Math.hypot(vx, vz))
      const px = pos.x + (vx / len) * 0.14,
        pz = pos.z + (vz / len) * 0.14
      if (allowed(px, pz, 0.44) && !hitsVehicle(px, pz, 0.34)) {
        pos.x = px
        pos.z = pz
      }
    }
  }
  let groundSpeed =
    Math.hypot(pos.x - beforeX, pos.z - beforeZ) / Math.max(0.001, dt)
  if (ride && !movedX && !movedZ && Math.abs(speed) > 4) {
    speed *= -0.22
    camShake = Math.max(camShake, 0.24)
    sfx('spark')
    emitVfx(
      {
        x: pos.x + Math.sin(carHeading) * 1.4,
        y: pos.y + 0.35,
        z: pos.z - Math.cos(carHeading) * 1.4,
      },
      'spark',
      false,
    )
  } else if (Math.abs(speed) > 0.6 && groundSpeed < 0.05) {
    speed = 0
  }
  if (moving) {
    let delta = Math.PI - a - spy.rotation.y
    spy.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 15)
  }
  vy -= dt * 13
  jump = Math.max(0, jump + vy * dt)
  if (!jump) {
    if (wasAirborne) {
      wasAirborne = false
      emitVfx(pos, 'dust', !!inside)
    }
    vy = 0
  } else {
    wasAirborne = true
  }
  const sx = Math.abs(pos.x - Math.round(pos.x / 36) * 36)
  const sz = Math.abs(pos.z - Math.round(pos.z / 36) * 36)
  const onSidewalk =
    !inside &&
    sx < 12.5 &&
    sz < 12.5 &&
    Math.hypot(Math.max(0, sx - 9.28), Math.max(0, sz - 9.28)) < 3.22
  pos.y = jump + (onSidewalk ? 0.17 : 0)
  sprintBlend += ((sprinting ? 1 : 0) - sprintBlend) * Math.min(1, dt * 10)
  if (jump > 0.08 && !ride) {
    spy.userData.jumpPose?.(vy)
  } else if (groundSpeed > 0.15) {
    walk += dt * groundSpeed * (1.85 + sprintBlend * 0.25)
    spy.userData.walk(
      Math.sin(walk) * Math.min(0.84, groundSpeed * 0.21),
      sprintBlend,
    )
    if (sprinting && !inside && now - lastVfxTick > 0.22) {
      lastVfxTick = now
      emitVfx(pos, 'dust', false)
    }
  } else {
    spy.userData.walk(0, 0)
    spy.userData.idle?.(now)
  }
  if (ride) {
    ride.position.copy(pos)
    ride.userData.wheels.forEach((w) => (w.rotation.x += (speed * dt) / 0.39))
    const spNorm = Math.min(1.2, Math.abs(speed) / 20)
    if (ride.userData.type === 'Bike') {
      const smooth = Math.min(1, dt * 8.5)
      // Smooth handlebar steering + speed-scaled corner lean + realistic acceleration squat / brake nose-dive!
      bikeSteer += (steerInput - bikeSteer) * smooth
      const targetLean = bikeSteer * 0.34 * Math.min(1, Math.abs(speed) / 4.5)
      bikeLean += (targetLean - bikeLean) * Math.min(1, dt * 7.5)
      const targetPitch = bikeBraking && Math.abs(speed) > 1.5
        ? 0.075
        : z > 0.2
          ? -(bikeBoosting ? 0.085 : 0.042) * Math.min(1, 0.3 + spNorm)
          : 0
      bikePitch += (targetPitch - bikePitch) * Math.min(1, dt * 7)
      ride.userData.b.rotation.z = bikeLean
      ride.userData.b.rotation.x = bikePitch
      // Subtle motorcycle suspension bounce & engine thrum
      ride.userData.b.position.y =
        Math.sin(now * (14 + spNorm * 24)) * (0.005 + spNorm * 0.012)
      if (ride.userData.steerPivot) {
        // Steering turns handlebars & front wheel visibly left/right (reduced at high speed for realistic counter-feel)
        ride.userData.steerPivot.rotation.y =
          -bikeSteer * (0.44 - Math.min(0.24, spNorm * 0.22))
      }
      if (ride.userData.tailGlow) {
        ride.userData.tailGlow.scale.setScalar(bikeBraking ? 1.15 : 0.58)
      }
    } else {
      // Subtle car/taxi suspension pitch on launch & braking + body roll in turns!
      bikeSteer += (steerInput - bikeSteer) * Math.min(1, dt * 7)
      const carRoll = -bikeSteer * 0.045 * Math.min(1, spNorm * 1.4)
      const carPitch = bikeBraking && Math.abs(speed) > 2
        ? 0.036
        : z > 0.2
          ? -0.024 * Math.min(1, 0.3 + spNorm)
          : 0
      ride.userData.b.rotation.z += (carRoll - ride.userData.b.rotation.z) * Math.min(1, dt * 7)
      ride.userData.b.rotation.x += (carPitch - ride.userData.b.rotation.x) * Math.min(1, dt * 7)
    }
  }
}
function paused() {
  return [
    'scan',
    'op',
    'brief',
    'contact',
    'exhibit',
    'cases',
    'talk',
    'dossier',
    'menu',
    'tired',
    'wardrobe',
  ].includes(modal)
}
document.addEventListener('visibilitychange', () => {
  now = performance.now() / 1000
  clear()
})
window.addEventListener('fieldpause', () => {
  now = performance.now() / 1000
  clear()
})
window.addEventListener('focus', () => {
  now = performance.now() / 1000
})
window.addEventListener('fieldback', () => {
  if (modal && modal !== 'intro') show()
})
window.addEventListener('fieldcontextlost', () => {
  inform('Graphics context paused — reopen app if display freezes.')
  draw()
})
setDuoListener(
  () => {
    if (duo.peer && autoSyncHostCase) {
      autoSyncHostCase = false
      if (
        Number.isInteger(duo.peer.caseIndex) &&
        duo.peer.caseIndex >= 0 &&
        duo.peer.caseIndex < cases.length &&
        duo.peer.caseIndex !== save.index
      ) {
        save.op = false
        save.index = duo.peer.caseIndex
        route()
        persist()
        inform(
          'Synced to ' +
            duo.peer.callsign +
            '’s Case #' +
            (save.index + 1) +
            ' · ' +
            current()[1],
        )
      }
    }
    if (modal === 'multi' && duo.unread) clearUnread()
    if (duo.chat && duo.chat !== lastPeerChat) {
      lastPeerChat = duo.chat
      fanfare('chat')
    }
    draw()
  },
  {
    onPeerSync: (idx) => {
      if (idx !== save.index) {
        save.op = false
        save.index = idx
        route()
        persist()
        fanfare('unlock')
        inform(
          '◈ Squad synced to Case #' + (idx + 1) + ' · ' + cases[idx]?.[1],
        )
        draw()
      }
    },
    onPeerSolved: (idx) => {
      fanfare('contract')
      inform(
        '★ ' +
          (duo.peer?.callsign || 'Partner') +
          ' solved Case #' +
          (idx + 1) +
          ' (' +
          cases[idx]?.[1] +
          ')!',
      )
      draw()
    },
  },
)
function updateAgentTrafficSignal(nowTime: number) {
  if (inside || drone || modal || job) {
    activeSignal = null
    prevSigTrack = null
    return
  }
  let headingAngle = ride ? carHeading : yaw
  if (ride && speed < -0.5) headingAngle += Math.PI
  const fx = Math.sin(headingAngle)
  const fz = -Math.cos(headingAngle)
  let axis: 'x' | 'z' = Math.abs(fx) >= Math.abs(fz) ? 'x' : 'z'

  const nearRoadZ = Math.round((pos.z - 18) / 36) * 36 + 18
  const nearRoadX = Math.round((pos.x - 18) / 36) * 36 + 18
  const distToXRoad = Math.abs(pos.z - nearRoadZ)
  const distToZRoad = Math.abs(pos.x - nearRoadX)
  // If physically on a road corridor while looking sideways toward shops/buildings, keep tracking the road corridor!
  if ((axis === 'x' && distToXRoad > 7.6 && distToZRoad <= 7.6) || (axis === 'z' && distToZRoad > 7.6 && distToXRoad <= 7.6)) {
    axis = distToXRoad <= distToZRoad ? 'x' : 'z'
  }
  const dir =
    axis === 'x'
      ? Math.abs(fx) > 0.12
        ? fx >= 0
          ? 1
          : -1
        : pos.x <= nearRoadX
          ? 1
          : -1
      : Math.abs(fz) > 0.12
        ? fz >= 0
          ? 1
          : -1
        : pos.z <= nearRoadZ
          ? 1
          : -1

  const crossCoord = axis === 'x' ? pos.z : pos.x
  const crossI = Math.round((crossCoord - 18) / 36) * 36 + 18
  if (Math.abs(crossCoord - crossI) > 7.8) {
    activeSignal = null
    prevSigTrack = null
    return
  }

  const coord = axis === 'x' ? pos.x : pos.z
  const nextI =
    dir > 0
      ? Math.floor((coord - 18) / 36 + 1) * 36 + 18
      : Math.ceil((coord - 18) / 36 - 1) * 36 + 18
  const distToI = (nextI - coord) * dir
  const ix = axis === 'x' ? nextI : crossI
  const iz = axis === 'x' ? crossI : nextI

  // Match all central & arterial signalized Kolkata intersections
  if (
    Math.abs(ix - 18) > 108 ||
    Math.abs(iz - 18) > 108 ||
    distToI <= 0.5 ||
    distToI >= (ride ? 26 : 19)
  ) {
    activeSignal = null
    prevSigTrack = null
    return
  }

  const st = getSignalState(nowTime, ix, iz)
  const color: SignalColor = axis === 'x' ? st.ew : st.ns
  const rem = axis === 'x' ? st.ewRem : st.nsRem
  const sigKey = ix + ',' + iz + ':' + axis + ':' + dir

  // Good Driver Bonus: stop cleanly before a Red line and wait for Green!
  if (ride && ride.userData.agent && Math.abs(speed) < 1.8 && distToI >= 5.2 && distToI <= 14.8) {
    if (color === 'red') {
      waitedAtSignal = sigKey
    } else if (
      color === 'green' &&
      waitedAtSignal === sigKey &&
      nowTime - lastGoodDriverAt > 14
    ) {
      waitedAtSignal = ''
      lastGoodDriverAt = nowTime
      save.pts += 5
      save.xp = (save.xp || 0) + 10
      persist()
      fanfare('chat')
      emitVfx(pos, 'seal', false, 0.45)
      pushPopup('Good Driver · +5 pts', 'good', nowTime)
      inform('Traffic signal observed · +5 pts Good Driver bonus.')
    }
  }

  // Detect crossing past the white stop line (5.8m from intersection center) into the junction!
  if (prevSigTrack && prevSigTrack.key === sigKey && prevSigTrack.distToI >= 5.8 && distToI < 5.8) {
    if (ride && ride.userData.agent && Math.abs(speed) > 3.2) {
      if (color === 'red' && (lastRedFineKey !== sigKey || nowTime - lastRedFineAt > 6)) {
        lastRedFineKey = sigKey
        lastRedFineAt = nowTime
        waitedAtSignal = ''
        if (save.school) {
          pushPopup('Red Light · Stop at Signal', 'warn', nowTime)
          inform('Red light crossed. Stop behind the white line until the signal turns green.')
        } else {
          const fine = Math.min(save.pts, 15)
          if (fine > 0) {
            save.pts -= fine
            persist()
          }
          redLightOffenses++
          camShake = Math.max(camShake, 0.24)
          sfx('fine')
          emitVfx(pos, 'fine', false)
          pushPopup(
            fine > 0 ? 'Red Light Challan · −' + fine + ' pts' : 'Red Light Violation',
            'bad',
            nowTime,
          )
          if (redLightOffenses >= 2 || heat > 0) {
            heat = Math.max(heat, 22)
            heatMax = Math.max(heatMax, 22)
            wantedStars = Math.max(1, wantedStars)
            if (policeDelay <= 0 && !policeArrived) {
              policeDelay = 5.5
              policeDelayMax = 5.5
            }
            inform(
              'Repeat red-light violation. Kolkata Traffic Police alerted' +
                (fine > 0 ? ' (−' + fine + ' pts).' : '.'),
            )
          } else {
            inform(
              'Red-light challan issued' +
                (fine > 0 ? ' (−' + fine + ' pts).' : '.') +
                ' Wait cleanly for green to earn +5 pts.',
            )
          }
        }
      } else if (
        color === 'amber' &&
        (lastRedFineKey !== sigKey || nowTime - lastRedFineAt > 6)
      ) {
        lastRedFineKey = sigKey
        lastRedFineAt = nowTime
        pushPopup('Amber Signal · Slow Down', 'warn', nowTime)
      }
    } else if (
      !ride &&
      color === 'red' &&
      (lastRedFineKey !== sigKey || nowTime - lastRedFineAt > 8)
    ) {
      lastRedFineKey = sigKey
      lastRedFineAt = nowTime
      pushPopup('Red Signal · Watch Traffic', 'warn', nowTime)
    }
  }

  prevSigTrack = { key: sigKey, distToI, color }
  activeSignal = { ix, iz, axis, color, rem, distToI }
}

function frame(ms) {
  let elapsed = ms / 1000 - now,
    dt = Math.min(0.085, elapsed || 0.016)
  now = ms / 1000
  let intro = modal === 'intro' || modal === 'login' || splashPhase !== 'done'
  if (job) {
    let a = Math.min(1, (now - job.start) / job.len)
    const wave = Math.sin(a * Math.PI)
    const ud = spy.userData
    const pr = ud.props
    // Keep feet planted cleanly on the ground (never tilt entire character off the sidewalk!)
    spy.rotation.x = 0
    spy.rotation.z = 0
    ud.resetPose?.()

    if (job.path) {
      let j = Math.min(2, Math.floor(a * 3)),
        v = job.path[j],
        w = job.path[j + 1],
        u = a * 3 - j
      pos.set(v[0] + (w[0] - v[0]) * u, 0, v[1] + (w[1] - v[1]) * u)
      ride.position.copy(pos)
      ride.rotation.y = Math.atan2(w[0] - v[0], w[1] - v[1])
      yaw = Math.PI - ride.rotation.y
      pitch = 0.29
      ride.userData.wheels.forEach((w) => (w.rotation.x += dt * 22))
    }

    const isEating = job.style.startsWith('Eating ') || shops.includes(job.style)
    const isScanning = job.style.startsWith('Scanning') || job.style === 'Restoring record'
    const isAnalysing = job.style.startsWith('Analysing') || job.style.startsWith('Linked')

    if (isEating) {
      // Natural 3-sip / 3-bite articulated eating pose holding 3D Clay Cup or Kolkata Food Plate + rising Energy Aura!
      const isDrink = /chai|tea|cha|coffee|sherbet|lassi|water/i.test(job.style)
      const bite = Math.pow(Math.sin(a * Math.PI * 3), 2)
      const env = Math.min(1, a * 5, (1 - a) * 5)
      // Face a crisp 3/4 view toward the camera so the player clearly sees the agent eating & recharging!
      const faceYaw = -yaw + 0.48
      const dYaw = Math.atan2(Math.sin(faceYaw - spy.rotation.y), Math.cos(faceYaw - spy.rotation.y))
      spy.rotation.y += dYaw * Math.min(1, dt * 10)
      if (pr) {
        pr.cup.visible = isDrink
        pr.plate.visible = !isDrink
        pr.aura.visible = true
        pr.auraRing1.material.color.setHex(0x63ffdf)
        pr.auraRing2.material.color.setHex(0xffd25a)
        pr.auraRing1.position.y = ((a * 1.9) % 1) * 1.55
        pr.auraRing2.position.y = (((a * 1.9) + 0.5) % 1) * 1.55
        pr.auraRing1.scale.setScalar(0.85 + Math.sin(a * Math.PI) * 0.25)
        pr.auraRing2.scale.setScalar(0.7 + Math.sin(a * Math.PI) * 0.3)
        pr.aura.rotation.y = now * 3.2
      }
      // Subtle happy torso posture + right shoulder/elbow lifting food smoothly to mouth
      ud.body.rotation.x = 0.05 * env
      ud.body.position.y = Math.sin(a * Math.PI * 3) * 0.025
      ud.head.rotation.x = (0.08 - 0.18 * bite) * env
      ud.head.rotation.y = Math.sin(a * Math.PI * 2) * 0.08
      ud.arms[0].rotation.x = 0.08 * env
      ud.arms[1].rotation.x = (-0.72 - 0.34 * bite) * env
      ud.arms[1].rotation.z = -0.22 * env
      ud.elbows[1].rotation.x = (-0.76 - 0.58 * bite) * env
      // Keep Biryani plate dynamically level and tilt Chai cup naturally on each sip!
      if (pr) {
        const armSum = ud.arms[1].rotation.x + ud.elbows[1].rotation.x
        pr.plate.rotation.x = -armSum
        pr.cup.rotation.x = -armSum - 0.36 * bite
      }
      if (now - lastVfxTick > 0.14) {
        lastVfxTick = now
        emitVfx(pos, 'eat', false, 0.35)
      }
    } else if (isScanning) {
      if (now - lastVfxTick > 0.13) {
        lastVfxTick = now
        emitVfx({ x: 0, y: 1.15, z: -2 }, 'scan', !!inside, 0.35)
      }
      // Aiming 3D Handheld Holo-Scanner with sweeping cyan volumetric laser cone at levitating specimen!
      const sweep = Math.sin(a * Math.PI * 2.5)
      const env = Math.min(1, a * 5, (1 - a) * 5)
      if (inside) spy.rotation.y = Math.PI
      if (pr) {
        pr.scanner.visible = true
        pr.scanBeam.rotation.y = sweep * 0.3
        pr.scanBeam.material.opacity = 0.16 + 0.14 * Math.abs(sweep)
        pr.orb.visible = a > 0.3
        if (pr.orb.visible) {
          const oa = (a - 0.3) / 0.7
          pr.orb.position.set(0.12 * (1 - oa), 1.48 - 0.18 * oa, 0.75 - 0.35 * oa)
          pr.orb.scale.setScalar(0.45 + 0.65 * Math.sin(oa * Math.PI))
          pr.orbRingA.rotation.z = now * 5
          pr.orbRingB.rotation.y = -now * 6
        }
        pr.aura.visible = true
        pr.auraRing1.material.color.setHex(0x45fff0)
        pr.auraRing2.material.color.setHex(0x58c8ff)
        pr.auraRing1.position.y = 0.4 + Math.sin(a * Math.PI * 2) * 0.45
        pr.auraRing2.position.y = 1.0 - Math.sin(a * Math.PI * 2) * 0.45
      }
      ud.body.rotation.x = 0.06 * env
      ud.arms[1].rotation.x = (-1.18 + sweep * 0.18) * env
      ud.elbows[1].rotation.x = -0.34 * env
      ud.arms[0].rotation.x = -0.22 * env
      ud.elbows[0].rotation.x = -0.25 * env
      jar.position.y = 1.25 + 0.38 * wave
      jar.rotation.y = now * 2.4
      jar.scale.setScalar(1 - wave * 0.28)
    } else if (job.style === 'Gate clearance') {
      // Crisp 4-tap keypad code entry while tinted glass archive doors glide open
      gates[closeTower.i].forEach(
        (g, i) =>
          (g.position.x = (i ? 1 : -1) * (0.89 + Math.sin(a * Math.PI) * 1.62)),
      )
      const tap = Math.sin(a * Math.PI * 4)
      const env = Math.min(1, a * 5, (1 - a) * 5)
      ud.arms[1].rotation.x = (-1.12 - 0.18 * tap) * env
      ud.elbows[1].rotation.x = (-0.52 - 0.25 * tap) * env
      ud.head.rotation.x = 0.1 * env
    } else if (isAnalysing) {
      // Two-handed holographic chemical synthesis reaction vortex
      const env = Math.min(1, a * 4, (1 - a) * 4)
      if (pr) {
        pr.orb.visible = true
        pr.orb.position.set(0, 1.28 + Math.sin(now * 6) * 0.06, 0.42)
        pr.orb.scale.setScalar(0.85 + 0.35 * wave)
        pr.orbRingA.rotation.x = now * 6
        pr.orbRingB.rotation.z = -now * 7
        pr.aura.visible = true
        pr.auraRing1.material.color.setHex(0xffd25a)
        pr.auraRing2.material.color.setHex(0x63ffdf)
        pr.auraRing1.position.y = ((a * 2.5) % 1) * 1.6
        pr.auraRing2.position.y = (((a * 2.5) + 0.5) % 1) * 1.6
        pr.aura.rotation.y = now * 5
      }
      ud.arms[0].rotation.x = -0.82 * env
      ud.arms[1].rotation.x = -0.82 * env
      ud.elbows[0].rotation.x = -0.68 * env
      ud.elbows[1].rotation.x = -0.68 * env
    } else if (job.style === 'Hijack' || job.style === 'Borrow') {
      ud.body.rotation.y = wave * 0.38
      ud.arms[1].rotation.x = -wave * 1.15
      ud.elbows[1].rotation.x = -wave * 0.45
      if (job.vehicle) {
        let driver = job.vehicle.userData.driver
        driver.position.x = job.startX + wave * 1.73
        driver.rotation.z = wave * 0.52
      }
    } else if (job.style.startsWith('Lift')) {
      ud.arms[1].rotation.x = -wave * 0.95
      ud.elbows[1].rotation.x = -wave * 0.45
      cam.fov = 59 + wave * 5.5
    } else {
      // Smooth general field gesture
      ud.arms[1].rotation.x = -wave * 0.72
      ud.elbows[1].rotation.x = -wave * 0.48
    }

    if (a >= 1) {
      cam.fov = 59
      jar.position.y = 1.25
      jar.scale.setScalar(1)
      ud.resetPose?.()
      if (job.vehicle) {
        let driver = job.vehicle.userData.driver
        driver.position.x = job.startX
        driver.rotation.z = 0
      }
    }
    cam.updateProjectionMatrix()
    if (a >= 1) {
      let f = job.fn
      job = null
      f()
    }
  }
  if (!modal && !job) {
    if (!drone) move(dt)
    nearby()
    if (heat > 0) {
      const timerDt = Math.min(0.5, Math.max(0.008, elapsed || 0.016))
      if (policeDelay > 0) {
        // Head-start window: give player time to accelerate and escape before police spawn!
        policeDelay = Math.max(0, policeDelay - timerDt)
        if (policeDelay <= 0) {
          policeArrived = true
          pursue(pos, wantedStars)
          sirenPulse(false)
          pushPopup('🚨 KOLKATA POLICE ON YOUR TAIL!', 'bad', now)
          inform('🚨 Kolkata Police cruiser dispatched! Drive fast (Shift = Turbo) to escape!')
        }
      } else {
        const pd = nearestOfficerDist(pos)
        if (!inside && !drone && pd < 72) sirenPulse(pd < 22)
        // Driving > 50m away cools wanted heat 2.6x faster so clean getaways feel rewarding!
        const coolMult = pd > 50 ? 2.6 : pd > 34 ? 1.35 : 0.85
        heat = Math.max(0, heat - timerDt * coolMult)
        if (ride && ride === hijackRide && pd < 40 && !save.upgrades?.scrambler) {
          chaseTimer += timerDt
          if (chaseTimer > 16 && wantedStars < 2) {
            wantedStars = 2
            heatMax = Math.max(heatMax, 34)
            heat = Math.max(heat, 18)
            reinforcePatrol(pos)
            sfx('hijack')
            pushPopup('🚨 WANTED ★★ · INTERCEPTOR DISPATCHED!', 'bad', now)
            inform('🚨 Kolkata Police escalated to ★★ — 2nd patrol bike inbound!')
          }
        }
        if (heat <= 0) {
          policeDelay = 0
          policeArrived = false
          wantedStars = 0
          chaseTimer = 0
          hijackRide = null
          calmPatrol()
          save.xp = (save.xp || 0) + 20
          persist()
          sfx('escape')
          emitVfx(pos, 'escape', false)
          pushPopup('★ ESCAPED KOLKATA POLICE +20 XP', 'gold', now)
          inform('★ Clean getaway! Kolkata Police lost your trail (+20 XP) — safe to dismount!')
        }
      }
    }
  }
  if (bagAnim && !job && !modal && !ride) {
    if (now - lastVfxTick > 0.11) {
      lastVfxTick = now
      emitVfx(pos, 'seal', !!inside, 0.25)
    }
    // Dedicated 3D "Sealing Element into Containment Bag" animation (runs after move() so upper-body & props stay crisp!):
    const ba = Math.min(1, (now - bagAnim.start) / bagAnim.len)
    const env = Math.sin(ba * Math.PI)
    const ud = spy.userData
    const pr = ud.props
    if (ba < 1 && pr) {
      if (Math.abs(speed) < 0.2) {
        const faceYaw = -yaw + 0.52
        const dYaw = Math.atan2(
          Math.sin(faceYaw - spy.rotation.y),
          Math.cos(faceYaw - spy.rotation.y),
        )
        spy.rotation.y += dYaw * Math.min(1, dt * 9)
      }
      ud.arms[0].rotation.x = -0.58 * env
      ud.arms[0].rotation.z = 0.16 * env
      ud.elbows[0].rotation.x = -0.36 * env
      const sweep = Math.min(1, ba * 1.25)
      ud.arms[1].rotation.x = (-1.15 + sweep * 0.45) * env
      ud.arms[1].rotation.z = (-0.12 - sweep * 0.52) * env
      ud.elbows[1].rotation.x = (-0.52 - sweep * 0.45) * env
      ud.head.rotation.x = 0.22 * env
      ud.head.rotation.y = (0.28 - sweep * 0.56) * env

      pr.orb.visible = sweep < 0.92
      const t = sweep,
        mt = 1 - t
      pr.orb.position.set(
        mt * mt * 0.34 + 2 * mt * t * 0.02 + t * t * -0.32,
        mt * mt * 1.32 + 2 * mt * t * 1.58 + t * t * 0.76,
        mt * mt * 0.36 + 2 * mt * t * 0.52 + t * t * 0.3,
      )
      pr.orb.scale.setScalar(Math.max(0.15, 1.0 - t * 0.72))
      pr.orbRingA.rotation.z = now * 7
      pr.orbRingB.rotation.x = -now * 8

      pr.briefcasePulse.visible = true
      pr.briefcasePulse.rotation.x = now * 5
      pr.briefcasePulse.scale.setScalar(0.65 + Math.sin(ba * Math.PI) * 0.65)
      pr.briefcasePulse.material.color.setHex(ba > 0.68 ? 0xffd25a : 0x58ffdc)
    } else {
      ud.resetPose?.()
      bagAnim = null
    }
  }
  if (exposed && !paused() && !job && !document.hidden) {
    timer -= dt
    if (timer <= 0) blast()
  }
  phase = (phase + elapsed / 3600) % 1
  // Dynamic Kolkata Monsoon Weather System (DRY by default! Wet roads & puddles occur ONLY during/after rain!)
  if (!modal && !job) weatherClock += dt
  let targetRain = 0
  if (weatherMode === 'rain') {
    targetRain = 1
  } else if (weatherMode === 'auto') {
    // 200s cycle: 0..105s Clear dry sunshine -> 105..142s Monsoon shower -> 142..200s Post-rain wet drying back to dry
    const wc = weatherClock % 200
    if (wc >= 105 && wc < 112) targetRain = (wc - 105) / 7
    else if (wc >= 112 && wc < 135) targetRain = 1
    else if (wc >= 135 && wc < 142) targetRain = 1 - (wc - 135) / 7
  }
  rain += (targetRain - rain) * Math.min(1, dt * 1.45)
  if (rain < 0.002) rain = 0
  if (weatherMode === 'clear') {
    wetness = Math.max(0, wetness - dt * 0.5)
  } else if (rain > 0.08) {
    wetness = Math.min(1, wetness + dt * (0.12 + rain * 0.15))
  } else {
    wetness = Math.max(0, wetness - dt * 0.022)
  }
  setRoadWetness(wetness)
  updateRain(now, pos, rain, !!inside || drone)
  updateAgentTrafficSignal(now)
  light(phase, drone, inside, pos)
  animateEnvironment(now, !!inside)
  updateAmbientParticles(now, pos, phase, !!inside, activeVaultAccent)
  stepVfx(dt, !!inside)
  if (camShake > 0) camShake = Math.max(0, camShake - dt * 1.65)
  if (prunePopups(now) && !modal) draw()
  if (!inside) animateWater(now, phase)
  driveSound(ride ? speed : 0)
  room.visible = !!inside
  city.visible = !inside
  spy.visible = modal === 'wardrobe' ? true : !ride && !first
  if (ride && ride.userData.agent) {
    const isBike = ride.userData.type === 'Bike'
    const riderParent = isBike ? ride.userData.b : ride
    if (seated.parent !== riderParent) riderParent.add(seated)
    seated.visible = true
    if (isBike) {
      seated.position.set(0, 0.34, -0.2)
      seated.userData.rideBike(
        bikeSteer,
        Math.min(1.2, Math.abs(speed) / 20),
        bikeBraking,
        bikeBoosting,
        now,
      )
    } else {
      seated.position.set(0.38, 0.17, 0.43)
      seated.userData.sit()
    }
  } else seated.visible = false
  if (inside) {
    let d = rescue()
    if (save.op && !d.picked && inside === d.from && level === d.at) {
      fluid.material.color.set(0xff5025)
      if (tag.name !== d.item) {
        vessel(profile(d.to, d.end)[1], d.item)
        tag.userData.write('! ' + d.item)
        tag.name = d.item
      }
    } else if (tag.name) {
      tag.name = ''
      vessel(profile(inside, level)[1], inside.items[level])
      tag.userData.write(inside.items[level] || 'ARCHIVE')
      fluid.material.color.set(0x25bfc7)
    }
  }
  if (inside) jar.rotation.y = Math.sin(now) * 0.21
  if (!inside) {
    drawCity(pos, drone)
    adapt(elapsed, !modal && !job)
    chase(
      pos,
      dt,
      now,
      policeDelay > 0 ? 0 : heat,
      wantedStars,
      !modal && !job && !drone,
      speed,
      () => {
        const fine = Math.min(save.pts, wantedStars >= 2 ? 35 : 25)
        const brand = ride?.userData?.brand || ride?.userData?.type || 'vehicle'
        heat = 0
        policeDelay = 0
        policeArrived = false
        wantedStars = 0
        chaseTimer = 0
        calmPatrol()
        if (fine > 0) {
          save.pts -= fine
          persist()
        }
        drainEnergy(10)
        camShake = Math.max(camShake, 0.34)
        sfx('fine')
        emitVfx(pos, 'fine', false)
        pushPopup(
          fine > 0 ? '🚨 BUSTED · −' + fine + ' ◆ CHALLAN' : '🚨 BUSTED BY POLICE!',
          'bad',
          now,
        )
        if (ride && ride.userData.agent) {
          inform(
            fine > 0
              ? '🚨 Kolkata Police Busted! −' + fine + ' pts challan • ' + brand + ' impounded.'
              : '🚨 Kolkata Police recovered the hijacked ' + brand + '!',
          )
          exit(true)
        } else {
          inform(
            fine > 0
              ? '🚨 Kolkata Police Challan • −' + fine + ' pts fine!'
              : '🚨 Kolkata Police issued a warning!',
          )
        }
      },
    )
    for (let entry of people) {
      const { npc, x, z, i } = entry
      npc.visible = dist(x, z) < 58
      if (npc.visible && !modal) {
        if (entry.phase === undefined) entry.phase = i * 0.7
        const nextPhase = entry.phase + dt * 0.42
        const nx = x - 3 + 3.6 * Math.sin(nextPhase)
        const nz = z + 11.2
        // NPCs pause politely instead of walking into the player, online partner, or any vehicle!
        const nearPlayer = Math.hypot(nx - pos.x, nz - pos.z) < 1.28
        const nearCar = !!hitsVehicle(nx, nz, 0.5)
        if (!nearPlayer && !nearCar) {
          entry.phase = nextPhase
          npc.position.set(nx, 0.17, nz)
          npc.rotation.y = Math.cos(nextPhase) > 0 ? 1.57 : -1.57
          npc.userData.walk(0.52 * Math.sin(entry.phase * 11 + i))
        } else {
          npc.userData.walk(0)
          npc.userData.idle?.(now + i)
        }
      }
    }
    for (let j = 0; j < traffic.length; j++) {
      let m = traffic[j]
      let tag = m.getObjectByName('BOOK')
      if (tag) {
        tag.visible = m !== ride && !m.userData.park
        if (m.visible)
          tag.quaternion.copy(m.quaternion).invert().multiply(cam.quaternion)
      }
      if (m === ride) {
        m.visible = true
        continue
      }
      let p = m.position
      m.visible = dist(p.x, p.z) < 84
      // Auto-rejoin traffic once player walks/drives away from an abandoned vehicle!
      if (m.userData.park && !m.userData.stand && dist(p.x, p.z) > 28) {
        m.userData.park = false
        m.userData.vel = 0
        const ax = m.userData.axis || 'x'
        const dr = m.userData.dir || 1
        if (ax === 'x') {
          const roadZ = Math.round((p.z - 18) / 36) * 36 + 18
          p.z = roadZ + (dr > 0 ? 2.2 : -2.2)
        } else {
          const roadX = Math.round((p.x - 18) / 36) * 36 + 18
          p.x = roadX + (dr > 0 ? -2.2 : 2.2)
        }
      }
      const axis = m.userData.axis || 'x'
      const dir = m.userData.dir || (j % 2 ? 1 : -1)
      const cruiseSpeed = (m.userData.type === 'Bike' ? 7.6 : 6.2) + (j % 4) * 0.85
      if (m.userData.vel === undefined) m.userData.vel = cruiseSpeed * 0.7
      if (!m.userData.park && !m.userData.stand && !modal && !job) {
        let targetSpeed = cruiseSpeed
        let stoppingAtSignal = false

        // 1. Obey synchronized 4-way Kolkata Traffic Signals (Red = stop behind white line, Amber = slow/stop if before line, Green = go!)
        const coord = axis === 'x' ? p.x : p.z
        const crossCoord = axis === 'x' ? p.z : p.x
        const crossI = Math.round((crossCoord - 18) / 36) * 36 + 18
        const nextI =
          dir > 0
            ? Math.floor((coord - 18) / 36 + 1) * 36 + 18
            : Math.ceil((coord - 18) / 36 - 1) * 36 + 18
        const distToI = (nextI - coord) * dir
        const ix = axis === 'x' ? nextI : crossI
        const iz = axis === 'x' ? crossI : nextI
        if (Math.abs(ix - 18) <= 108 && Math.abs(iz - 18) <= 108) {
          const sig = getSignalState(now, ix, iz)
          const myLight = axis === 'x' ? sig.ew : sig.ns
          if (myLight === 'red' && distToI >= 6.4 && distToI <= 14.6) {
            stoppingAtSignal = true
            targetSpeed = distToI <= 8.2 ? 0 : cruiseSpeed * ((distToI - 8.2) / 6.4) * 0.65
          } else if (myLight === 'amber' && distToI >= 8.4 && distToI <= 15.2) {
            stoppingAtSignal = true
            targetSpeed = distToI <= 9.6 ? 0 : cruiseSpeed * ((distToI - 9.6) / 5.6) * 0.55
          }
        }

        // 2. Yield smoothly if the player (on foot or driving) is directly ahead in this lane!
        const relAhead = axis === 'x' ? (pos.x - p.x) * dir : (pos.z - p.z) * dir
        const relLat = axis === 'x' ? Math.abs(pos.z - p.z) : Math.abs(pos.x - p.x)
        const blockedByPlayer = relAhead > 0.2 && relAhead < 8.4 && relLat < 2.0
        if (blockedByPlayer) {
          targetSpeed = relAhead < 4.6 ? 0 : Math.min(targetSpeed, cruiseSpeed * ((relAhead - 4.6) / 3.8))
        }

        // 3. Directional lane-aware car-following + cross-traffic yield (NEVER deadlocks opposite lanes or parked curb stands!)
        for (let k = 0; k < traffic.length; k++) {
          if (k === j) continue
          const o = traffic[k]
          const op = o.position
          const ahead = axis === 'x' ? (op.x - p.x) * dir : (op.z - p.z) * dir
          if (ahead <= 0.3 || ahead >= 10.5) continue
          const lat = axis === 'x' ? Math.abs(op.z - p.z) : Math.abs(op.x - p.x)
          const oAxis = o.userData.axis || 'x'
          if (oAxis === axis) {
            // Same-lane vehicle ahead (opposite lane is 4.4m away; curb stand is 2.3m away — both ignored!)
            if (lat < 1.85) {
              const gap = m.userData.type === 'Bike' ? 4.4 : 5.4
              if (ahead <= gap) {
                targetSpeed = 0
                break
              }
              const followSpeed = Math.max(0, ((ahead - gap) / (10.5 - gap)) * cruiseSpeed)
              if (followSpeed < targetSpeed) targetSpeed = followSpeed
            }
          } else if (lat < 2.9 && ahead < 6.8 && !o.userData.stand) {
            // Cross-street vehicle currently inside the intersection box ahead — yield cleanly!
            targetSpeed = 0
            break
          }
        }

        // Deadlock safety watchdog (only when NOT intentionally stopped at a red/amber light or for the player)
        if (!stoppingAtSignal && !blockedByPlayer && targetSpeed < 0.2) {
          m.userData.stuck = (m.userData.stuck || 0) + dt
          if (m.userData.stuck > 4.2) {
            targetSpeed = cruiseSpeed * 0.55
            m.userData.stuck = 0
          }
        } else {
          m.userData.stuck = 0
        }

        const accel = targetSpeed < m.userData.vel ? 10.5 : 4.2
        m.userData.vel += (targetSpeed - m.userData.vel) * Math.min(1, dt * accel)
        if (m.userData.vel < 0.04) m.userData.vel = 0

        const step = dir * dt * m.userData.vel
        if (step !== 0) {
          const nx = axis === 'x' ? p.x + step : p.x
          const nz = axis === 'z' ? p.z + step : p.z
          if (axis === 'x') {
            if (Math.abs(nx) <= 204 && allowed(nx, p.z, 1.95)) p.x = nx
            else p.x = -dir * 198
          } else {
            if (Math.abs(nz) <= 204 && allowed(p.x, nz, 1.95)) p.z = nz
            else p.z = -dir * 198
          }
          m.userData.wheels.forEach((w) => (w.rotation.x += (m.userData.vel * dt) / 0.36))
        }
        if (m.userData.type === 'Bike' && m.visible) {
          m.userData.driver.userData.rideBike(
            0,
            Math.min(1, m.userData.vel / 12),
            targetSpeed < m.userData.vel - 0.8,
            false,
            now + j,
          )
        }
        if (m.userData.tailGlow) {
          m.userData.tailGlow.scale.setScalar(
            m.userData.vel < 0.6 || targetSpeed < m.userData.vel - 0.8 ? 1.05 : 0.52,
          )
        }
      } else if (m.userData.type === 'Bike' && m.visible) {
        m.userData.driver.userData.rideBike(0, 0, false, false, now + j)
      }
      if (!m.userData.park && !m.userData.stand) {
        m.rotation.y = axis === 'x' ? (dir * Math.PI) / 2 : dir > 0 ? 0 : Math.PI
      }
    }
    if (target?.livePeer && duo.peer) {
      if (duo.peer.tower) {
        target = find(duo.peer.tower) || target
      } else {
        target.x = duo.peer.x
        target.z = duo.peer.z - 9
      }
    }
    beacon.visible = !!target && !intro
    if (target)
      beacon.position.set(
        target.x,
        0.3 + Math.sin(now * 3) * 0.15,
        target.z + 9,
      )
  }
  if (modal === 'wardrobe') {
    // Live Studio 3D Agent Preview Camera: frames the operative cleanly in the open right 55% of viewport beside the Wardrobe panel!
    spy.userData.resetPose?.()
    spy.userData.idle?.(now)
    const targetRot = 0.24 + wardrobeYaw
    const dRot = Math.atan2(
      Math.sin(targetRot - spy.rotation.y),
      Math.cos(targetRot - spy.rotation.y),
    )
    spy.rotation.y += dRot * Math.min(1, dt * 10)
    camReady = false
    if (cam.far !== 1200) {
      cam.far = 1200
      cam.updateProjectionMatrix()
    }
    const camZ = inside ? Math.min(4.6, pos.z + 2.65) : pos.z + 2.85
    const camX = inside ? Math.max(-4.4, Math.min(4.4, pos.x - 0.58)) : pos.x - 0.62
    cam.position.set(camX, pos.y + 1.32, camZ)
    cam.lookAt(pos.x - 0.62, pos.y + 1.06, pos.z)
  } else if (intro) {
    spy.userData.idle?.(now)
    spy.rotation.y = 0.28 + Math.sin(now * 0.45) * 0.08
    camReady = false
    if (cam.far !== 1200) {
      cam.far = 1200
      cam.updateProjectionMatrix()
    }
    cam.position.set(pos.x - 0.85 + Math.sin(now * 0.15) * 0.08, pos.y + 1.4, pos.z + 3.15)
    cam.lookAt(pos.x - 0.72, pos.y + 1.15, pos.z)
  } else if (drone) {
    camReady = false
    cam.position.set(0, Math.max(665, 665 / cam.aspect), 0.1)
    if (cam.far !== 3500) {
      cam.far = 3500
      cam.updateProjectionMatrix()
    }
    cam.lookAt(0, 0, 0)
  } else {
    if (cam.far !== 1200) {
      cam.far = 1200
      cam.updateProjectionMatrix()
    }
    // Rock-solid smooth spring-arm camera (never clips into walls/shops or goes blank!)
    const safeYaw = Number.isFinite(yaw) ? yaw : 0.25
    const safePitch = Number.isFinite(pitch) ? Math.max(-0.14, Math.min(0.72, pitch)) : 0.26
    const d = new V(
      Math.sin(safeYaw) * Math.cos(safePitch),
      -Math.sin(safePitch),
      -Math.cos(safeYaw) * Math.cos(safePitch),
    )
    const pivot = pos.clone()
    pivot.y += ride ? 2.15 : first ? 1.66 : 1.74
    if (!first && !ride) {
      // Subtle right-shoulder offset for an open, clear third-person view of the street ahead
      const shoulder = inside ? Math.min(0.85, cam.aspect * 0.62) : 0.36
      const sx = pos.x + Math.cos(safeYaw) * shoulder
      const sz = pos.z + Math.sin(safeYaw) * shoulder
      if (inside) {
        pivot.x = Math.max(-5.5, Math.min(5.5, sx))
        pivot.z = Math.max(-5.5, Math.min(5.5, sz))
      } else if (allowed(sx, sz, 0.45)) {
        pivot.x = sx
        pivot.z = sz
      }
    }
    const actionClose =
      !first &&
      !ride &&
      ((job && (job.style.startsWith('Eating ') || job.style.startsWith('Scanning'))) ||
        !!bagAnim)
    const desiredLen = first
      ? 0.08
      : ride
        ? camMode === 'wide'
          ? 9.2
          : 7.9
        : actionClose
          ? 3.1
          : inside
            ? 3.7
            : camMode === 'wide'
              ? 6.6
              : 5.3
    let clearLen = desiredLen
    if (!first) {
      for (let k = 0.4; k <= desiredLen; k += 0.16) {
        const qx = pivot.x - d.x * k
        const qy = pivot.y - d.y * k
        const qz = pivot.z - d.z * k
        const blocked = inside
          ? Math.max(Math.abs(qx), Math.abs(qz)) > 5.45 || qy < 0.68 || qy > 4.42
          : qy < 0.72 || !allowed(qx, qz, 0.58)
        if (blocked) {
          clearLen = Math.max(1.05, k - 0.32)
          break
        }
      }
    }
    // Fast pull-in on obstruction (never enters walls!), smooth ease-out when clear (zero snapping!)
    if (!camReady) {
      camDist = clearLen
    } else if (clearLen < camDist) {
      camDist += (clearLen - camDist) * Math.min(1, dt * 20)
    } else {
      camDist += (clearLen - camDist) * Math.min(1, dt * 4.8)
    }
    const goalPos = new V(
      pivot.x - d.x * camDist,
      Math.max(inside ? 0.65 : 0.7, pivot.y - d.y * camDist),
      pivot.z - d.z * camDist,
    )
    const goalLook = new V(
      pivot.x + d.x * 4.5,
      pivot.y + d.y * 4.5,
      pivot.z + d.z * 4.5,
    )
    if (!camReady || !Number.isFinite(camSmoothPos.x)) {
      camSmoothPos.copy(goalPos)
      camSmoothLook.copy(goalLook)
      camReady = true
    } else {
      const followRate = Math.min(1, dt * 15)
      camSmoothPos.lerp(goalPos, followRate)
      camSmoothLook.lerp(goalLook, followRate)
    }
    cam.position.copy(camSmoothPos)
    if (!ride && sprintBlend > 0.05) {
      cam.position.y += Math.sin(walk * 2) * 0.028 * sprintBlend
    }
    if (camDist < 0.85) spy.visible = false
    const totalShake = fx === 'blast' ? 0.29 : camShake
    if (totalShake > 0.005) {
      cam.position.x += Math.sin(now * 87) * totalShake * 0.6
      cam.position.y += Math.cos(now * 103) * totalShake * 0.35
    }
    cam.lookAt(camSmoothLook)
    if (ride && ride.userData.type === 'Bike' && Math.abs(bikeLean) > 0.01) {
      // Subtle dynamic motorcycle corner banking roll in the camera!
      cam.rotation.z -= bikeLean * 0.14
    }
  }
  animatePeer(inside?.symbol || '', level, now, cam)
  if (
    !modal ||
    modal === 'wardrobe' ||
    modal === 'intro' ||
    modal !== previous ||
    ms - rendered > 1500
  ) {
    renderWithStack(renderer, scene, drone ? overhead() : cam, {
      time: now,
      phase,
      inside: !!inside,
      drone,
      heat: policeDelay > 0 ? 0 : heat,
      sunDir: sunDirection,
      playerPos: pos,
      fx,
      vaultAccentHex: activeVaultAccent,
      rain,
      wetness,
    })
    broadcastFrame(ms)
    rendered = ms
  }
  previous = modal
  const liveModal = (modal === 'bag' && !!exposed) || (modal === 'map' && tab)
  if ((!modal || liveModal) && ms - last > 85) {
    draw()
    last = ms
  }
  requestAnimationFrame(frame)
}
function finishSplash() {
  if (splashPhase === 'fade' || splashPhase === 'done') return
  splashPhase = 'fade'
  renderSplash()
  setTimeout(() => {
    splashPhase = 'done'
    modal = auth.user ? 'intro' : 'login'
    draw()
  }, 380)
}

configureAuth({
  onUpdate: () => {
    if (lobby.connected && pendingSquadCode && !duo.room) {
      const code = pendingSquadCode
      pendingSquadCode = ''
      autoSyncHostCase = true
      joinSquadCode(code)
      inform('Joining Squad ' + code + '…')
    }
    if (
      lobby.incomingInvite &&
      lobby.incomingInvite.squadCode !== lastInviteCode
    ) {
      lastInviteCode = lobby.incomingInvite.squadCode
      fanfare('chat')
    }
    if (splashPhase === 'done') draw()
  },
  onSquadJoin: (room, pin, wsUrl, squadCode) => {
    duo.squadCode = squadCode
    join(room, pin, wsUrl, share)
    duo.squadCode = squadCode
    if (splashPhase === 'done') draw()
  },
  getStatus: () => ({
    level: agentLevel(),
    rank: rank(),
    caseIndex: save.index,
    inSquad: !!duo.room,
  }),
})

let last = 0,
  previous = '',
  rendered = 0
const bootStart = performance.now()
init()
  .then(async () => {
    splashPct = 76
    splashMsg = 'Restoring Agent Profile…'
    renderSplash()
    const restored = await restoreSession()
    if (restored.user) {
      loginForm.serverUrl = auth.server || ''
      loadAccountSave(restored.cloudSave, false)
    } else {
      loginForm.serverUrl = auth.server || ''
    }
    route()
    requestAnimationFrame(frame)
    splashPct = 100
    splashPhase = 'ready'
    renderSplash()
    const elapsedBoot = performance.now() - bootStart
    const holdMs = Math.max(1200, 2200 - elapsedBoot)
    setTimeout(finishSplash, holdMs)
  })
  .catch((e) => {
    root.render('Start failed: ' + e.message)
    console.error(e)
  })
