import { pair } from './pair'
import {
  human,
  scene,
  renderer,
  sign,
  normalizeAppearance,
  DEFAULT_APPEARANCE,
} from './world'
import { cases } from './cases'

const id = crypto.getRandomValues(new Uint32Array(1))[0]
let ghost = human(scene, false, 0x0f3b4a, true, true, DEFAULT_APPEARANCE)
ghost.visible = false
let tag = sign(ghost, 'AGENT', 0, 2.26, 0, 1.85, 0.38, '#071b2d', '#58ffdc', 256)
let lastPeerAppearanceKey = JSON.stringify(DEFAULT_APPEARANCE)

export const CHAT_PRESETS = [
  'Meet me outside the tower.',
  'Can you help me with this clue?',
  'On my way!',
  'Check Floor 1!',
  'Ready for Team Lab!',
  'Nice decode, Agent!',
  ...cases.map((r) => 'I decoded ' + r[1] + '! Try it too.'),
]
const ALLOWED_CHAT = new Set(CHAT_PRESETS)
const FRAME_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/
const TOWER_RE = /^$|^[A-Z][a-z]?$/
const SAMPLE_RE = /^[A-Za-z0-9()·⁺⁻₀-₉]{0,20}$/

const enc = new TextEncoder()
const dec = new TextDecoder()

function toB64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s)
}

function fromB64(str: string): Uint8Array {
  const bin = atob(str)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

const WORKLET_SRC = `
class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.acc = 0;
    this.buf = [];
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    const step = sampleRate / 12000;
    while (this.acc < ch.length) {
      const y = Math.min(1, Math.max(-1, ch[Math.floor(this.acc)]));
      this.buf.push(Math.round(127.5 * (y + 1)));
      this.acc += step;
    }
    this.acc -= ch.length;
    if (this.buf.length >= 512) {
      const chunk = new Uint8Array(this.buf.splice(0, 512));
      this.port.postMessage(chunk, [chunk.buffer]);
    }
    return true;
  }
}
registerProcessor('eh-pcm-capture', PcmCapture);
`

let socket,
  channel,
  pc,
  mic,
  video,
  remoteAudio,
  remoteVideo,
  inbox = [],
  pendingSignals = [],
  heartbeat,
  pingTimer,
  timeout,
  speakTimer,
  ready = false,
  otherId = null,
  seq = 0,
  msgCounter = 0,
  isRelay = false,
  isDirect = false,
  relaySalt = '',
  e2eePair = null as CryptoKeyPair | null,
  e2eePubB64 = '',
  e2eeKey = null as CryptoKey | null,
  pendingPeerPub = '',
  workletLoaded = false,
  workletNode = null as AudioWorkletNode | null,
  silentGain = null as GainNode | null,
  voiceWindowStart = 0,
  voiceWindowCount = 0,
  lastTagText = 'PARTNER',
  wasGhostVisible = false,
  stateProvider = null as null | (() => any),
  notify = () => {},
  onPeerSync = (_caseIndex: number) => {},
  onPeerSolved = (_caseIndex: number) => {}

export function setDuoListener(
  fn: () => void,
  hooks?: {
    onPeerSync?: (caseIndex: number) => void
    onPeerSolved?: (caseIndex: number) => void
  },
) {
  notify = fn
  if (hooks?.onPeerSync) onPeerSync = hooks.onPeerSync
  if (hooks?.onPeerSolved) onPeerSolved = hooks.onPeerSolved
}

export interface SquadChatMessage {
  id: number
  from: string
  mine: boolean
  text: string
  time: string
}

export const duo = {
  status: 'Offline',
  invites: [] as string[],
  peer: null,
  voice: false,
  hear: true,
  peerSpeaking: false,
  live: false,
  error: '',
  chat: '',
  messages: [] as SquadChatMessage[],
  unread: 0,
  room: '',
  squadCode: '',
  ping: 0,
  watch: false,
  media: '',
  e2ee: false,
  address:
    location.protocol === 'https:' && location.hostname !== 'game.invalid'
      ? 'wss://' + location.host
      : 'wss://element-heist.onrender.com',
}

function nowHHMM() {
  const d = new Date()
  return (
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  )
}

function pushChat(from: string, mine: boolean, text: string) {
  duo.messages.push({
    id: ++msgCounter,
    from,
    mine,
    text,
    time: nowHHMM(),
  })
  if (duo.messages.length > 30) duo.messages.splice(0, duo.messages.length - 30)
  if (!mine) {
    duo.chat = from + ': ' + text
    duo.unread++
  }
  notify()
}

export function clearUnread() {
  if (duo.unread) {
    duo.unread = 0
    notify()
  }
}

function send(type, data = {}) {
  let msg = { type, id, ...data }
  if (ready && socket?.readyState === 1) socket.send(JSON.stringify(msg))
  channel?.postMessage(msg)
}

async function initRelayE2ee(expectedSeq: number) {
  e2eeKey = null
  pendingPeerPub = ''
  duo.e2ee = false
  if (!isRelay || !crypto?.subtle) return
  try {
    const pairKey = await crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      ['deriveBits'],
    )
    const raw = new Uint8Array(
      await crypto.subtle.exportKey('raw', pairKey.publicKey),
    )
    if (expectedSeq !== seq) return
    e2eePair = pairKey
    e2eePubB64 = toB64(raw)
    announceKey()
    if (pendingPeerPub) {
      const pub = pendingPeerPub
      pendingPeerPub = ''
      handlePeerKey(pub)
    }
  } catch {
    e2eePair = null
    e2eePubB64 = ''
  }
}

function announceKey() {
  if (isRelay && ready && e2eePubB64) send('key', { pub: e2eePubB64 })
}

async function handlePeerKey(pubB64: string) {
  if (!isRelay || !crypto?.subtle) return
  if (!e2eePair || !e2eePubB64) {
    pendingPeerPub = pubB64
    return
  }
  try {
    const peerRaw = fromB64(pubB64)
    if (peerRaw.length !== 65) return
    const peerPub = await crypto.subtle.importKey(
      'raw',
      peerRaw,
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      [],
    )
    const shared = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'ECDH', public: peerPub },
        e2eePair.privateKey,
        256,
      ),
    )
    const ordered = [e2eePubB64, pubB64].sort().join('|')
    const hkdfKey = await crypto.subtle.importKey('raw', shared, 'HKDF', false, [
      'deriveKey',
    ])
    e2eeKey = await crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: enc.encode(relaySalt + '|' + ordered),
        info: enc.encode('eh-relay-media-v1'),
      },
      hkdfKey,
      { name: 'AES-GCM', length: 128 },
      false,
      ['encrypt', 'decrypt'],
    )
    duo.e2ee = true
    notify()
  } catch {}
}

async function encryptPayload(plainBytes: Uint8Array) {
  if (!e2eeKey) return null
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, e2eeKey, plainBytes),
  )
  return { data: toB64(ct), iv: toB64(iv) }
}

async function decryptPayload(dataB64: string, ivB64: string) {
  if (!e2eeKey) return null
  const iv = fromB64(ivB64)
  if (iv.length !== 12) return null
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    e2eeKey,
    fromB64(dataB64),
  )
  return new Uint8Array(pt)
}

function kill() {
  mic?.getTracks().forEach((t) => t.stop())
  video?.getTracks().forEach((t) => t.stop())
  mic = video = null
  duo.live = duo.voice = false
}

function drop() {
  stopMic()
  screen?.remove()
  screen = null
  kill()
  pc?.close()
  pc = null
  inbox = []
  pendingSignals = []
  remoteVideo?.remove()
  remoteAudio?.remove()
  remoteAudio = remoteVideo = null
  duo.media = ''
  duo.peer = null
  duo.ping = 0
  duo.e2ee = false
  e2eeKey = null
  otherId = null
  ghost.visible = false
  wasGhostVisible = false
  duo.watch = false
  duo.hear = true
  duo.peerSpeaking = false
  clearTimeout(timeout)
  clearTimeout(speakTimer)
  clearInterval(pingTimer)
  notify()
}

export function leave() {
  seq++
  send('leave')
  ready = false
  isRelay = false
  isDirect = false
  relaySalt = ''
  e2eePair = null
  e2eePubB64 = ''
  e2eeKey = null
  pendingPeerPub = ''
  stateProvider = null
  clearInterval(heartbeat)
  clearInterval(pingTimer)
  channel?.close()
  channel = null
  if (socket) {
    socket.onclose = null
    socket.onmessage = null
    socket.close()
    socket = null
  }
  drop()
  duo.status = 'Offline'
  duo.room = ''
  duo.squadCode = ''
  duo.invites = []
  duo.chat = ''
  duo.messages = []
  duo.unread = 0
  duo.error = ''
  notify()
}

function player(kind, track) {
  let node = document.createElement(kind)
  node.autoplay = true
  node.playsInline = true
  node.srcObject = new MediaStream([track])
  node.className = 'feed'
  if (kind === 'video') {
    remoteVideo?.remove()
    remoteVideo = node
    node.muted = true
    node.hidden = true
  } else {
    remoteAudio?.remove()
    remoteAudio = node
    node.muted = !duo.hear
  }
  document.body.append(node)
  node
    .play()
    .catch(() => (duo.error = 'Tap Enable playback to hear your partner.'))
}

export function playback() {
  audioOutput()
  const clearErr = () => {
    if (duo.error.includes('Enable playback')) {
      duo.error = ''
      notify()
    }
  }
  remoteAudio?.play().then(clearErr).catch(() => {})
  remoteVideo?.play().then(clearErr).catch(() => {})
}

export function hear() {
  duo.hear = !duo.hear
  if (remoteAudio) remoteAudio.muted = !duo.hear
  if (duo.hear) playback()
  notify()
}

export function watch() {
  duo.watch = !duo.watch
  if (screen) screen.hidden = !duo.watch
  if (remoteVideo) remoteVideo.hidden = !duo.watch
  playback()
  notify()
}

async function chatLink() {
  if (!window.RTCPeerConnection) return
  // Local same-device tabs only need host ICE candidates; avoid external STUN.
  let c = (pc = new RTCPeerConnection({ iceServers: [] }))
  c.onicecandidate = (e) => {
    if (e.candidate && pc === c) send('signal', { ice: e.candidate.toJSON() })
  }
  c.onconnectionstatechange = () => {
    if (c === pc) {
      duo.media = c.connectionState
      notify()
    }
  }
  c.ontrack = (e) => player(e.track.kind, e.track)
  if (id > otherId) {
    for (let kind of ['audio', 'video'])
      c.addTransceiver(kind, { direction: 'sendrecv' })
    await c.setLocalDescription(await c.createOffer())
    send('signal', { sdp: c.localDescription.toJSON() })
  }
  for (let queued of pendingSignals.splice(0)) {
    await signal(queued)
  }
}

async function signal(m) {
  let c = pc
  if (!c) {
    if (pendingSignals.length < 32) pendingSignals.push(m)
    return
  }
  if (m.sdp) {
    await c.setRemoteDescription(m.sdp)
    if (m.sdp.type === 'offer') {
      for (let t of c.getTransceivers()) t.direction = 'sendrecv'
      await c.setLocalDescription(await c.createAnswer())
      send('signal', { sdp: c.localDescription.toJSON() })
    }
    for (let ice of inbox.splice(0)) await c.addIceCandidate(ice)
  }
  if (m.ice) {
    if (c.remoteDescription) await c.addIceCandidate(m.ice)
    else inbox.push(m.ice)
  }
}

export async function toggle(kind) {
  if (socket) return relayMedia(kind)
  let audio = kind === 'audio',
    old = audio ? mic : video,
    c = pc
  try {
    let tx = c?.getTransceivers().find((t) => t.receiver.track.kind === kind)
    if (!tx) throw Error()
    let stream = old
      ? null
      : audio
        ? await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false,
          })
        : renderer.domElement.captureStream(15)
    if (c !== pc) {
      stream?.getTracks().forEach((t) => t.stop())
      return
    }
    old?.getTracks().forEach((t) => t.stop())
    await tx.sender.replaceTrack(stream?.getTracks()[0] || null)
    if (audio) {
      mic = stream
      duo.voice = !!stream
      if (duo.voice) {
        duo.hear = true
        if (remoteAudio) remoteAudio.muted = false
      }
    } else {
      video = stream
      duo.live = !!stream
    }
    duo.error = ''
    notify()
  } catch {
    duo.error =
      'Media unavailable. Check connection, permissions and secure origin.'
    notify()
  }
}

export function say(rawText: string, senderCallsign = 'You') {
  audioOutput()
  const clean = String(rawText || '')
    .replace(/[\x00-\x1f\x7f]/g, '')
    .trim()
    .slice(0, 120)
  if (!clean) return
  pushChat(senderCallsign || 'You', true, clean)
  const code = CHAT_PRESETS.indexOf(clean)
  if (isRelay && e2eeKey) {
    const wire = code >= 0 ? 'C:' + code : 'T:' + clean
    encryptPayload(enc.encode(wire))
      .then((box) => {
        if (box) send('chat', { enc: box.data, iv: box.iv })
      })
      .catch(() => {})
    return
  }
  if (code >= 0) send('chat', { code })
  else send('chat', { text: clean })
}

export function syncCase(caseIndex: number) {
  if (Number.isInteger(caseIndex) && caseIndex >= 0 && caseIndex < cases.length) {
    send('sync', { caseIndex })
  }
}

export function notifySolved(caseIndex: number) {
  if (Number.isInteger(caseIndex) && caseIndex >= 0 && caseIndex < cases.length) {
    send('solved', { caseIndex })
  }
}

function isLanHost(h: string): boolean {
  const host = h.toLowerCase()
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)
  )
}

function parseRelayUrl(address: string): string {
  const u = new URL(address)
  if (u.username || u.password) throw Error('Credentials not allowed')
  if (u.protocol !== 'wss:' && !(u.protocol === 'ws:' && isLanHost(u.hostname))) {
    throw Error('Insecure relay URL')
  }
  return u.href
}

export function join(room, pin, address, getState, direct = '') {
  leave()
  audioOutput()
  duo.room = room
  duo.address = address
  duo.status = 'Connecting…'
  stateProvider = getState
  const mySeq = seq
  const tick = () => send('state', { ...getState(), live: duo.live })

  const receive = (m) => {
    if (
      !m ||
      !Number.isSafeInteger(m.id) ||
      id === m.id ||
      (otherId !== null && m.id !== otherId)
    )
      return
    if (m.type === 'leave') {
      if (isDirect) {
        leave()
        duo.error = 'Partner left the room.'
        notify()
      } else {
        drop()
        duo.status = isRelay ? 'Relay connected' : 'Local tabs'
        notify()
      }
      return
    }
    if (m.type === 'ping' && Number.isFinite(m.ts)) {
      send('pong', { ts: m.ts })
      return
    }
    if (m.type === 'pong' && Number.isFinite(m.ts)) {
      const rtt = Math.round(performance.now() - m.ts)
      if (rtt >= 0 && rtt < 10000) {
        duo.ping = rtt
        notify()
      }
      return
    }
    if (m.type === 'key' && typeof m.pub === 'string') {
      if (otherId === null || otherId === m.id) {
        if (!e2eeKey) announceKey()
        handlePeerKey(m.pub)
      }
      return
    }
    if (
      m.type === 'state' &&
      [m.x, m.z, m.y, m.a, m.score, m.floor].every(Number.isFinite) &&
      typeof m.tower === 'string' &&
      TOWER_RE.test(m.tower) &&
      Number.isInteger(m.floor) &&
      m.floor >= 0 &&
      m.floor < 120 &&
      m.score >= 0
    ) {
      const sample =
        typeof m.sample === 'string' && SAMPLE_RE.test(m.sample) ? m.sample : ''
      const samples = Array.isArray(m.samples)
        ? m.samples
            .filter((s) => typeof s === 'string' && s.length > 0 && SAMPLE_RE.test(s))
            .slice(0, 5)
        : sample
          ? [sample]
          : []
      const prev = duo.peer
      const firstContact = otherId === null
      if (firstContact) {
        otherId = m.id
        tick()
        if (isRelay) announceKey()
        if (socket) duo.media = 'connected'
        else chatLink().catch(() => (duo.error = 'Media unavailable'))
        clearInterval(pingTimer)
        pingTimer = setInterval(() => {
          if (otherId !== null) send('ping', { ts: performance.now() })
        }, 2500)
        send('ping', { ts: performance.now() })
      }
      const callsign =
        typeof m.callsign === 'string' && m.callsign.trim()
          ? m.callsign.replace(/[^\w .-]/g, '').slice(0, 16)
          : 'Partner'
      duo.peer = {
        id: m.id,
        x: m.x,
        y: m.y,
        z: m.z,
        a: m.a,
        score: Math.floor(m.score),
        tower: m.tower,
        floor: m.floor,
        sample: sample || samples.at(-1) || '',
        samples,
        callsign,
        level: Number.isInteger(m.level) ? m.level : 1,
        caseIndex: Number.isInteger(m.caseIndex) ? m.caseIndex : 0,
        color:
          typeof m.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(m.color)
            ? m.color
            : '#58ffdc',
        appearance: normalizeAppearance(m.appearance),
        live: Boolean(m.live),
      }
      const uiChanged =
        firstContact ||
        !prev ||
        prev.live !== duo.peer.live ||
        prev.sample !== duo.peer.sample ||
        prev.tower !== duo.peer.tower ||
        prev.floor !== duo.peer.floor ||
        prev.score !== duo.peer.score ||
        prev.callsign !== duo.peer.callsign ||
        prev.caseIndex !== duo.peer.caseIndex
      if (!m.live && screen) {
        screen.hidden = true
        duo.watch = false
      }
      if (!m.live && remoteVideo) {
        remoteVideo.hidden = true
        duo.watch = false
      }
      clearTimeout(timeout)
      timeout = setTimeout(() => {
        if (mySeq !== seq) return
        if (isDirect) {
          leave()
          duo.error = 'Partner disconnected. Host or join again.'
          notify()
        } else {
          drop()
          duo.status = 'Waiting for partner'
          notify()
        }
      }, 7000)
      if (uiChanged) notify()
    } else if (m.type === 'voice' || m.type === 'frame') {
      receiveMedia(m)
    } else if (m.type === 'signal' && !socket) {
      signal(m).catch(() => {
        duo.error = 'Media handshake failed. Leave and rejoin.'
        notify()
      })
    } else if (m.type === 'sync' && Number.isInteger(m.caseIndex) && m.caseIndex >= 0 && m.caseIndex < cases.length) {
      onPeerSync(m.caseIndex)
    } else if (m.type === 'solved' && Number.isInteger(m.caseIndex) && m.caseIndex >= 0 && m.caseIndex < cases.length) {
      onPeerSolved(m.caseIndex)
    } else if (m.type === 'chat') {
      const from = duo.peer?.callsign || 'Partner'
      if (typeof m.enc === 'string' && typeof m.iv === 'string' && e2eeKey) {
        decryptPayload(m.enc, m.iv)
          .then((pt) => {
            if (!pt || mySeq !== seq) return
            const decoded = dec.decode(pt)
            if (decoded.startsWith('T:')) {
              const txt = decoded.slice(2).replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 120)
              if (txt) pushChat(from, false, txt)
            } else if (decoded.startsWith('C:')) {
              const idx = Number(decoded.slice(2))
              if (Number.isInteger(idx) && CHAT_PRESETS[idx]) pushChat(from, false, CHAT_PRESETS[idx])
            } else {
              const idx = Number(decoded)
              if (Number.isInteger(idx) && CHAT_PRESETS[idx]) pushChat(from, false, CHAT_PRESETS[idx])
            }
          })
          .catch(() => {})
      } else if (Number.isInteger(m.code) && CHAT_PRESETS[m.code]) {
        pushChat(from, false, CHAT_PRESETS[m.code])
      } else if (typeof m.text === 'string') {
        const clean = m.text.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 120)
        if (clean) pushChat(from, false, clean)
      }
    }
  }

  try {
    if (direct) {
      isDirect = true
      socket = pair(
        direct,
        pin,
        receive,
        () => {
          ready = true
          duo.status = 'Linked'
          tick()
          notify()
        },
        (code) => {
          duo.invites.push(code)
          duo.status = 'Waiting for partner'
          notify()
        },
        (err) => {
          leave()
          duo.error = err
          notify()
        },
      )
    } else if (address) {
      const safeUrl = parseRelayUrl(address)
      isRelay = true
      relaySalt = room + '-' + pin
      initRelayE2ee(mySeq)
      socket = new WebSocket(safeUrl)
      socket.onopen = () => socket?.send(JSON.stringify({ room, pin, id }))
      socket.onmessage = (e) => {
        try {
          let m = JSON.parse(e.data)
          if (m.ready) {
            ready = true
            duo.status = 'Relay connected'
            announceKey()
            tick()
            notify()
          } else receive(m)
        } catch {}
      }
      socket.onclose = (e) => {
        leave()
        duo.error =
          e.code === 1008
            ? 'Room full, weak PIN, or invalid code'
            : 'Relay disconnected. Verify the address.'
        notify()
      }
    } else {
      channel = new BroadcastChannel('spy-' + room + '-' + pin)
      channel.onmessage = (e) => receive(e.data)
      duo.status = 'Local tabs'
    }
    heartbeat = setInterval(tick, 150)
    tick()
    notify()
  } catch {
    leave()
    duo.error = direct
      ? 'Paste the full invitation. Wi-Fi codes need the Duo Android app; online rooms need HTTPS.'
      : 'Use a secure wss:// address or leave blank for local tabs.'
    notify()
  }
}

export function animatePeer(tower, floor, time, cam) {
  let p = duo.peer
  if (p && p.appearance) {
    const appKey = JSON.stringify(p.appearance)
    if (appKey !== lastPeerAppearanceKey) {
      lastPeerAppearanceKey = appKey
      const prevPos = ghost.position.clone()
      const prevRotY = ghost.rotation.y
      scene.remove(ghost)
      ghost = human(scene, false, 0x0f3b4a, true, true, p.appearance)
      ghost.position.copy(prevPos)
      ghost.rotation.y = prevRotY
      tag = sign(ghost, lastTagText || 'AGENT', 0, 2.26, 0, 1.85, 0.38, '#071b2d', '#58ffdc', 256)
    }
  }
  ghost.visible = !!p && tower === p.tower && (!tower || floor === p.floor)
  if (!ghost.visible) {
    wasGhostVisible = false
    return
  }
  const jumpDist = Math.hypot(ghost.position.x - p.x, ghost.position.z - p.z)
  if (!wasGhostVisible || jumpDist > 15) {
    ghost.position.set(p.x, p.y, p.z)
    ghost.rotation.y = p.a
  } else {
    ghost.position.lerp({ x: p.x, y: p.y, z: p.z }, 0.38)
    let da = p.a - ghost.rotation.y
    ghost.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * 0.35
  }
  wasGhostVisible = true
  let walking = jumpDist > 0.08 && jumpDist <= 15
  ghost.userData.walk(walking ? Math.sin(time * 11) * 0.6 : 0)
  const name = (p.callsign || 'PARTNER').toUpperCase()
  const label = p.sample ? name + ' · ' + p.sample : name
  if (label !== lastTagText) {
    lastTagText = label
    tag.userData.write(label)
  }
  tag.lookAt(cam.position)
}

function pauseMedia() {
  const wasLive = duo.live
  stopMic()
  kill()
  if (wasLive && stateProvider) {
    send('state', { ...stateProvider(), live: false })
  }
}

window.addEventListener('fieldpause', pauseMedia)
window.addEventListener('pagehide', leave)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseMedia()
})

// Low-bandwidth media for peers behind restrictive NATs.
// Only the game canvas is sampled. Camera and display capture are never requested.
let sound,
  processor,
  source,
  ahead = 0,
  screen,
  lastFrame = 0,
  preview = document.createElement('canvas')
preview.width = 384
preview.height = 216
const paint = preview.getContext('2d')

function audioOutput() {
  if (!sound || sound.state === 'closed') {
    sound = new AudioContext()
    workletLoaded = false
  }
  if (sound.state === 'suspended') sound.resume()
}

function stopMic() {
  workletNode?.disconnect()
  processor?.disconnect()
  silentGain?.disconnect()
  source?.disconnect()
  workletNode = null
  source = processor = silentGain = null
  mic?.getTracks().forEach((t) => t.stop())
  mic = null
  duo.voice = false
  notify()
}

function transmitPcm(bytes: Uint8Array) {
  if (!duo.voice || !ready || socket?.bufferedAmount > 50000) return
  if (isRelay && crypto?.subtle) {
    if (!e2eeKey) return
    encryptPayload(bytes)
      .then((box) => {
        if (box && duo.voice && ready) send('voice', { pcm: box.data, iv: box.iv })
      })
      .catch(() => {})
    return
  }
  send('voice', { pcm: toB64(bytes) })
}

async function relayMedia(kind) {
  if (kind === 'video') {
    duo.live = !duo.live
    if (stateProvider) send('state', { ...stateProvider(), live: duo.live })
    notify()
    return
  }
  if (mic) {
    stopMic()
    return
  }
  let n = seq,
    peer = otherId
  try {
    audioOutput()
    let track = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    })
    if (n !== seq || peer !== otherId || !ready) {
      track.getTracks().forEach((t) => t.stop())
      return
    }
    mic = track
    source = sound.createMediaStreamSource(mic)
    silentGain = sound.createGain()
    silentGain.gain.value = 0

    let attachedWorklet = false
    if (sound.audioWorklet) {
      try {
        if (!workletLoaded) {
          const url = URL.createObjectURL(
            new Blob([WORKLET_SRC], { type: 'application/javascript' }),
          )
          try {
            await sound.audioWorklet.addModule(url)
            workletLoaded = true
          } finally {
            URL.revokeObjectURL(url)
          }
        }
        if (n !== seq || peer !== otherId || !ready) {
          stopMic()
          return
        }
        workletNode = new AudioWorkletNode(sound, 'eh-pcm-capture')
        workletNode.port.onmessage = (e) => {
          if (e.data instanceof Uint8Array) transmitPcm(e.data)
        }
        source.connect(workletNode)
        workletNode.connect(silentGain)
        silentGain.connect(sound.destination)
        attachedWorklet = true
      } catch {
        workletNode = null
      }
    }

    if (!attachedWorklet) {
      processor = sound.createScriptProcessor(2048, 1, 1)
      processor.onaudioprocess = (e) => {
        if (!duo.voice || socket?.bufferedAmount > 50000) return
        let x = e.inputBuffer.getChannelData(0),
          step = sound.sampleRate / 12000,
          out = new Uint8Array(Math.ceil(x.length / step)),
          k = 0
        for (let i = 0; i < x.length && k < out.length; i += step) {
          let y = Math.min(1, Math.max(-1, x[Math.floor(i)]))
          out[k++] = Math.round(127.5 * (y + 1))
        }
        transmitPcm(out.subarray(0, k))
      }
      source.connect(processor)
      processor.connect(silentGain)
      silentGain.connect(sound.destination)
    }

    duo.voice = true
    duo.hear = true
    duo.error = ''
    notify()
  } catch {
    stopMic()
    duo.error = 'Check mic access and browser permissions.'
    notify()
  }
}

function playPcmBytes(bytes: Uint8Array) {
  if (!sound || sound.state !== 'running' || bytes.length === 0 || bytes.length > 4096)
    return
  if (ahead > sound.currentTime + 0.32) return
  let buf = sound.createBuffer(1, bytes.length, 12000),
    data = buf.getChannelData(0),
    peak = 0
  for (let j = 0; j < bytes.length; j++) {
    const v = (bytes[j] - 127.5) / 127.5
    data[j] = v
    if (Math.abs(v) > peak) peak = Math.abs(v)
  }
  if (peak > 0.04) {
    if (!duo.peerSpeaking) {
      duo.peerSpeaking = true
      notify()
    }
    clearTimeout(speakTimer)
    speakTimer = setTimeout(() => {
      duo.peerSpeaking = false
      notify()
    }, 650)
  }
  let node = sound.createBufferSource()
  node.buffer = buf
  node.connect(sound.destination)
  ahead = Math.max(sound.currentTime + 0.035, ahead)
  node.start(ahead)
  ahead += buf.duration
}

function renderFrameDataUrl(url: string) {
  if (!duo.watch || url.length >= 60000 || !FRAME_RE.test(url)) return
  if (!screen) {
    screen = document.createElement('img')
    screen.className = 'feed'
    document.body.append(screen)
  }
  screen.src = url
  screen.hidden = false
}

function receiveMedia(m) {
  if (!socket || !duo.peer) return
  const mySeq = seq
  if (m.type === 'frame' && duo.watch && typeof m.frame === 'string') {
    if (typeof m.iv === 'string' && e2eeKey && m.frame.length < 64000) {
      decryptPayload(m.frame, m.iv)
        .then((pt) => {
          if (pt && mySeq === seq) renderFrameDataUrl(dec.decode(pt))
        })
        .catch(() => {})
    } else if (!isRelay && m.frame.length < 60000) {
      renderFrameDataUrl(m.frame)
    }
  }
  if (
    m.type === 'voice' &&
    duo.hear &&
    sound?.state === 'running' &&
    typeof m.pcm === 'string' &&
    m.pcm.length > 0 &&
    m.pcm.length < 12000
  ) {
    // Throttle before decoding/allocating AudioBuffers to resist audio floods.
    if (ahead > sound.currentTime + 0.32) return
    const t = performance.now()
    if (t - voiceWindowStart > 1000) {
      voiceWindowStart = t
      voiceWindowCount = 0
    }
    if (++voiceWindowCount > 35) return

    if (typeof m.iv === 'string' && e2eeKey) {
      decryptPayload(m.pcm, m.iv)
        .then((pt) => {
          if (pt && mySeq === seq && duo.hear) playPcmBytes(pt)
        })
        .catch(() => {})
    } else if (!isRelay && m.pcm.length < 5000) {
      try {
        playPcmBytes(fromB64(m.pcm))
      } catch {}
    }
  }
}

export function broadcastFrame(ms) {
  if (
    !socket ||
    !duo.live ||
    ms - lastFrame < 175 ||
    socket.bufferedAmount > 48000 ||
    !duo.peer
  )
    return
  lastFrame = ms
  let c = renderer.domElement,
    scale = Math.min(384 / c.width, 216 / c.height),
    w = c.width * scale,
    h = c.height * scale
  paint.fillStyle = '#000'
  paint.fillRect(0, 0, 384, 216)
  paint.drawImage(c, (384 - w) / 2, (216 - h) / 2, w, h)
  const frame = preview.toDataURL('image/jpeg', 0.54)
  if (frame.length >= 46000) return
  if (isRelay && crypto?.subtle) {
    if (!e2eeKey) return
    encryptPayload(enc.encode(frame))
      .then((box) => {
        if (box && duo.live && ready && box.data.length < 64000) {
          send('frame', { frame: box.data, iv: box.iv })
        }
      })
      .catch(() => {})
    return
  }
  send('frame', { frame })
}
