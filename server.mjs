import { WebSocketServer } from 'ws'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const PORT = Number(process.env.PORT) || 8787
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1')
const TRUST_PROXY = process.env.TRUST_PROXY === '1'
const ALLOW_NO_ORIGIN = process.env.ALLOW_NO_ORIGIN === '1'
const MAX_CLIENTS = Number(process.env.MAX_CLIENTS) || 200
const MAX_ROOMS = Number(process.env.MAX_ROOMS) || 100
const MAX_PER_IP = Number(process.env.MAX_PER_IP) || 16
const JOIN_TIMEOUT_MS = 5000
const MAX_MSGS_PER_WINDOW = 600
const MAX_BYTES_PER_WINDOW = 2_500_000
const MAX_JOIN_FAILS_PER_MIN = 20
const MAX_AUTH_REQS_PER_MIN = 60
const SESSION_TTL_MS = 14 * 24 * 3600 * 1000

const WEAK_PINS = new Set(['123456', '654321', '012345', '543210'])
const EXTRA_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
)
EXTRA_ORIGINS.add('https://game.invalid')

// ---- Account & Session Persistence (scrypt hashed passwords + random 256-bit Bearer tokens) ----
// Supports optional permanent free cloud storage via Upstash Redis REST (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
// plus local .data/ files and zero-config self-healing device backup recovery for ephemeral hosts like Render Free Tier.
const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '')
const UPSTASH_TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim()
const HAS_CLOUD_DB = Boolean(UPSTASH_URL && UPSTASH_TOKEN)

const DATA_DIR = process.env.DATA_DIR
  ? pathToFileURL(resolve(process.env.DATA_DIR) + '/')
  : new URL('./.data/', import.meta.url)
const ACCOUNTS_FILE = new URL('accounts.json', DATA_DIR)
const SESSIONS_FILE = new URL('sessions.json', DATA_DIR)

const accounts = new Map() // lowerUsername -> { username, agentId, callsign, color, salt, hash, deviceKeyHash, save, updatedAt }
const sessions = new Map() // token -> { username, expiresAt }

async function upstashCmd(cmd) {
  if (!HAS_CLOUD_DB) return null
  try {
    const res = await fetch(UPSTASH_URL, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + UPSTASH_TOKEN,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(cmd),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data?.result ?? null
  } catch {
    return null
  }
}

async function loadAuthStore() {
  let accList = null
  let sessList = null
  if (HAS_CLOUD_DB) {
    try {
      const rA = await upstashCmd(['GET', 'eh:accounts'])
      if (typeof rA === 'string') accList = JSON.parse(rA)
      const rS = await upstashCmd(['GET', 'eh:sessions'])
      if (typeof rS === 'string') sessList = JSON.parse(rS)
    } catch {}
  }
  if (!Array.isArray(accList)) {
    try {
      accList = JSON.parse(await readFile(ACCOUNTS_FILE, 'utf8'))
    } catch {}
  }
  if (Array.isArray(accList)) {
    for (const a of accList) {
      if (a && typeof a.username === 'string' && typeof a.hash === 'string') {
        accounts.set(a.username.toLowerCase(), a)
      }
    }
  }
  if (!Array.isArray(sessList)) {
    try {
      sessList = JSON.parse(await readFile(SESSIONS_FILE, 'utf8'))
    } catch {}
  }
  const now = Date.now()
  if (Array.isArray(sessList)) {
    for (const s of sessList) {
      if (s && s.token && s.username && s.expiresAt > now) {
        sessions.set(s.token, { username: s.username, expiresAt: s.expiresAt })
      }
    }
  }
}

let savePending = null
async function flushAuthStoreNow() {
  clearTimeout(savePending)
  savePending = null
  const accJson = JSON.stringify([...accounts.values()])
  const now = Date.now()
  const active = []
  for (const [token, s] of sessions) {
    if (s.expiresAt > now) active.push({ token, ...s })
    else sessions.delete(token)
  }
  const sessJson = JSON.stringify(active)
  try {
    await mkdir(DATA_DIR, { recursive: true, mode: 0o700 })
    await writeFile(ACCOUNTS_FILE, accJson, { mode: 0o600 })
    await writeFile(SESSIONS_FILE, sessJson, { mode: 0o600 })
  } catch {}
  if (HAS_CLOUD_DB) {
    await Promise.all([
      upstashCmd(['SET', 'eh:accounts', accJson]),
      upstashCmd(['SET', 'eh:sessions', sessJson]),
    ])
  }
}

function persistAuthStore(immediate = false) {
  if (immediate) {
    flushAuthStoreNow()
    return
  }
  if (savePending) return
  savePending = setTimeout(flushAuthStoreNow, 150)
}

process.on('SIGINT', async () => {
  await flushAuthStoreNow()
  process.exit(0)
})
process.on('SIGTERM', async () => {
  await flushAuthStoreNow()
  process.exit(0)
})

await loadAuthStore()

function hashPassword(password, saltHex) {
  return scryptSync(password, saltHex, 64).toString('hex')
}

function verifyPassword(password, saltHex, expectedHex) {
  if (typeof saltHex !== 'string' || typeof expectedHex !== 'string') return false
  if (!/^[a-f0-9]{16,64}$/i.test(saltHex) || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false
  const actual = Buffer.from(hashPassword(password, saltHex), 'hex')
  const expected = Buffer.from(expectedHex, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

function sha256Hex(str) {
  return createHash('sha256').update(String(str), 'utf8').digest('hex')
}

function timingSafeHexEqual(aHex, bHex) {
  if (typeof aHex !== 'string' || typeof bHex !== 'string' || aHex.length !== bHex.length) {
    return false
  }
  if (!/^[a-f0-9]+$/i.test(aHex) || !/^[a-f0-9]+$/i.test(bHex)) return false
  return timingSafeEqual(Buffer.from(aHex, 'hex'), Buffer.from(bHex, 'hex'))
}

function findAccountByIdentifier(raw) {
  const id = String(raw || '').trim().toLowerCase()
  if (!id) return null
  const byUser = accounts.get(id)
  if (byUser) return byUser
  // Fallback: allow signing in with Callsign if uniquely matched
  let match = null
  for (const acc of accounts.values()) {
    if (acc.callsign && acc.callsign.toLowerCase() === id) {
      if (match) return null // ambiguous callsign
      match = acc
    }
  }
  return match
}

function publicUser(acc) {
  return {
    username: acc.username,
    agentId: acc.agentId,
    callsign: acc.callsign,
    color: acc.color,
  }
}

function portableBackup(acc) {
  return {
    username: acc.username,
    agentId: acc.agentId,
    callsign: acc.callsign,
    color: acc.color,
    salt: acc.salt,
    hash: acc.hash,
    deviceKeyHash: acc.deviceKeyHash || '',
  }
}

function validateBackupPayload(b) {
  if (!b || typeof b !== 'object') return null
  const username = String(b.username || '').trim()
  const callsign = String(b.callsign || username)
    .trim()
    .replace(/[^\w .-]/g, '')
    .slice(0, 16)
  const agentId = String(b.agentId || '').trim()
  const color = /^#[0-9a-fA-F]{6}$/.test(b.color) ? b.color : '#58ffdc'
  const salt = String(b.salt || '')
  const hash = String(b.hash || '')
  const deviceKeyHash = String(b.deviceKeyHash || '')
  if (!/^[a-zA-Z0-9_-]{3,20}$/.test(username)) return null
  if (callsign.length < 2) return null
  if (!/^AGT-[A-Z0-9]{4,8}$/.test(agentId)) return null
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(hash)) return null
  if (deviceKeyHash && !/^[a-f0-9]{64}$/i.test(deviceKeyHash)) return null
  return { username, agentId, callsign, color, salt, hash, deviceKeyHash }
}

function issueDeviceKey(acc) {
  const deviceKey = randomBytes(32).toString('base64url')
  acc.deviceKeyHash = sha256Hex(deviceKey)
  return deviceKey
}

function createSession(username) {
  const token = randomBytes(32).toString('base64url')
  sessions.set(token, {
    username: username.toLowerCase(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  })
  persistAuthStore(true)
  return token
}

function authenticateToken(token) {
  if (typeof token !== 'string' || token.length < 20) return null
  const sess = sessions.get(token)
  if (!sess) return null
  if (Date.now() > sess.expiresAt) {
    sessions.delete(token)
    return null
  }
  return accounts.get(sess.username) || null
}

function getBearer(req) {
  const h = req.headers.authorization
  if (typeof h !== 'string' || !h.startsWith('Bearer ')) return null
  return h.slice(7).trim()
}

function makeAgentId() {
  for (let i = 0; i < 20; i++) {
    const id = 'AGT-' + (1000 + (randomBytes(2).readUInt16BE(0) % 9000))
    if (![...accounts.values()].some((a) => a.agentId === id)) return id
  }
  return 'AGT-' + randomBytes(3).toString('hex').toUpperCase()
}

function makeSquadRoom() {
  const room = String(1000 + (randomBytes(2).readUInt16BE(0) % 9000))
  let pin = ''
  do {
    pin = String(100000 + (randomBytes(4).readUInt32BE(0) % 900000))
  } while (/^(\d)\1{5}$/.test(pin) || WEAK_PINS.has(pin))
  const alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = 'SQ-'
  const b = randomBytes(4)
  for (let i = 0; i < 4; i++) code += alpha[b[i] % alpha.length]
  return { room, pin, squadCode: code }
}

// ---- Preloaded & Gzipped Game Bundle + Hash-Based CSP ----
let rawHtml = null
let gzipHtml = null
let htmlEtag = ''
let cspHeader =
  "default-src 'none'; script-src 'self' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src blob:; connect-src 'self' ws: wss: https://0.peerjs.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"

try {
  rawHtml = await readFile(new URL('./ElementHeist.html', import.meta.url))
  gzipHtml = gzipSync(rawHtml, { level: 6 })
  htmlEtag =
    '"' + createHash('sha256').update(rawHtml).digest('base64url').slice(0, 22) + '"'
  const text = rawHtml.toString('utf8')
  const startTag = '<script type="module">'
  const s = text.indexOf(startTag)
  const e = text.lastIndexOf('</script>')
  if (s >= 0 && e > s + startTag.length) {
    const scriptHash = createHash('sha256')
      .update(text.slice(s + startTag.length, e), 'utf8')
      .digest('base64')
    cspHeader = [
      "default-src 'none'",
      `script-src 'sha256-${scriptHash}' 'wasm-unsafe-eval' blob:`,
      "style-src 'unsafe-inline'",
      'img-src data: blob:',
      'media-src blob:',
      "connect-src 'self' https: ws: wss:",
      "object-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
    ].join('; ')
  }
} catch {
  console.warn('ElementHeist.html missing; HTTP / will return 404')
}

function isLoopback(addr) {
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1'
}

function isPrivateOrLoopback(addr) {
  const ip = String(addr || '').replace(/^::ffff:/i, '')
  if (ip === '127.0.0.1' || ip === '::1') return true
  if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) return true
  if (/^(fc|fd|fe[89ab])/i.test(ip)) return true
  return false
}

function clientIp(req) {
  const remote = req.socket.remoteAddress || ''
  if (TRUST_PROXY && isPrivateOrLoopback(remote)) {
    const fwd = req.headers['x-forwarded-for']
    if (typeof fwd === 'string' && fwd.trim()) {
      return fwd.split(',')[0].trim()
    }
  }
  return remote || 'unknown'
}

function isOriginAllowed(req) {
  const origin = req.headers.origin
  if (!origin) {
    return ALLOW_NO_ORIGIN || isLoopback(req.socket.remoteAddress || '')
  }
  if (EXTRA_ORIGINS.has(origin)) return true
  const host = req.headers.host
  if (host && (origin === `https://${host}` || origin === `http://${host}`)) {
    return true
  }
  return false
}

const ipConnections = new Map()
const ipFailures = new Map()
const ipAuthReqs = new Map()

function isLockedOut(ip) {
  const rec = ipFailures.get(ip)
  if (!rec) return false
  if (Date.now() > rec.resetAt) {
    ipFailures.delete(ip)
    return false
  }
  return rec.count >= MAX_JOIN_FAILS_PER_MIN
}

function recordFailure(ip) {
  const now = Date.now()
  let rec = ipFailures.get(ip)
  if (!rec || now > rec.resetAt) {
    rec = { count: 0, resetAt: now + 60_000 }
    ipFailures.set(ip, rec)
  }
  rec.count++
}

function checkAuthRate(ip) {
  const now = Date.now()
  let rec = ipAuthReqs.get(ip)
  if (!rec || now > rec.resetAt) {
    rec = { count: 0, resetAt: now + 60_000 }
    ipAuthReqs.set(ip, rec)
  }
  return ++rec.count <= MAX_AUTH_REQS_PER_MIN
}

const failurePruner = setInterval(() => {
  const now = Date.now()
  for (const [ip, rec] of ipFailures) if (now > rec.resetAt) ipFailures.delete(ip)
  for (const [ip, rec] of ipAuthReqs) if (now > rec.resetAt) ipAuthReqs.delete(ip)
  for (const [code, sq] of squads) if (now > sq.expiresAt) squads.delete(code)
}, 60_000)
failurePruner.unref()

function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    let total = 0
    const chunks = []
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > maxBytes) {
        reject(new Error('Body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, req, status, obj) {
  const body = JSON.stringify(obj)
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Content-Length': String(Buffer.byteLength(body)),
  }
  const origin = req.headers.origin
  if (origin && isOriginAllowed(req)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Vary'] = 'Origin'
    headers['Cross-Origin-Resource-Policy'] = 'cross-origin'
  }
  res.writeHead(status, headers)
  res.end(body)
}

function sanitizeForward(msg, senderId) {
  if (!msg || typeof msg !== 'object') return null
  switch (msg.type) {
    case 'state': {
      const nums = [msg.x, msg.y, msg.z, msg.a, msg.score, msg.floor]
      if (
        !nums.every((v) => v === undefined || Number.isFinite(v)) ||
        typeof msg.tower !== 'string' ||
        msg.tower.length > 4
      ) {
        return null
      }
      const out = {
        type: 'state',
        id: senderId,
        ready: false,
        x: Number.isFinite(msg.x) ? msg.x : 0,
        y: Number.isFinite(msg.y) ? msg.y : 0,
        z: Number.isFinite(msg.z) ? msg.z : 0,
        a: Number.isFinite(msg.a) ? msg.a : 0,
        score: Number.isFinite(msg.score) ? msg.score : 0,
        floor: Number.isFinite(msg.floor) ? msg.floor : 0,
        tower: msg.tower,
        live: Boolean(msg.live),
      }
      if (typeof msg.sample === 'string' && msg.sample.length <= 24) {
        out.sample = msg.sample
      }
      if (Array.isArray(msg.samples)) {
        out.samples = msg.samples
          .filter((s) => typeof s === 'string' && s.length > 0 && s.length <= 24)
          .slice(0, 5)
      }
      if (typeof msg.callsign === 'string' && msg.callsign.length <= 18) {
        out.callsign = msg.callsign.replace(/[^\w .-]/g, '').slice(0, 16)
      }
      if (Number.isInteger(msg.level) && msg.level >= 1 && msg.level <= 999) {
        out.level = msg.level
      }
      if (Number.isInteger(msg.caseIndex) && msg.caseIndex >= 0 && msg.caseIndex < 15) {
        out.caseIndex = msg.caseIndex
      }
      if (typeof msg.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(msg.color)) {
        out.color = msg.color
      }
      return out
    }
    case 'ping':
    case 'pong': {
      if (!Number.isFinite(msg.ts)) return null
      return { type: msg.type, id: senderId, ready: false, ts: msg.ts }
    }
    case 'chat': {
      const out = { type: 'chat', id: senderId, ready: false }
      if (typeof msg.enc === 'string' && typeof msg.iv === 'string') {
        if (msg.enc.length > 768 || msg.iv.length > 32) return null
        out.enc = msg.enc
        out.iv = msg.iv
        return out
      }
      if (Number.isSafeInteger(msg.code) && msg.code >= 0 && msg.code < 64) {
        out.code = msg.code
        return out
      }
      if (typeof msg.text === 'string' && msg.text.length > 0 && msg.text.length <= 140) {
        const clean = msg.text.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 120)
        if (!clean) return null
        out.text = clean
        return out
      }
      return null
    }
    case 'sync':
    case 'solved': {
      if (!Number.isInteger(msg.caseIndex) || msg.caseIndex < 0 || msg.caseIndex >= 15) {
        return null
      }
      return { type: msg.type, id: senderId, ready: false, caseIndex: msg.caseIndex }
    }
    case 'voice': {
      if (typeof msg.pcm !== 'string' || msg.pcm.length === 0 || msg.pcm.length > 12000) {
        return null
      }
      const out = { type: 'voice', id: senderId, ready: false, pcm: msg.pcm }
      if (typeof msg.iv === 'string' && msg.iv.length <= 32) out.iv = msg.iv
      return out
    }
    case 'frame': {
      if (typeof msg.frame !== 'string' || msg.frame.length === 0 || msg.frame.length > 64000) {
        return null
      }
      const out = { type: 'frame', id: senderId, ready: false, frame: msg.frame }
      if (typeof msg.iv === 'string' && msg.iv.length <= 32) out.iv = msg.iv
      return out
    }
    case 'key': {
      if (typeof msg.pub !== 'string' || msg.pub.length < 32 || msg.pub.length > 256) {
        return null
      }
      return { type: 'key', id: senderId, ready: false, pub: msg.pub }
    }
    case 'leave':
      return { type: 'leave', id: senderId, ready: false }
    default:
      return null
  }
}

// ---- HTTP Server (Game + Auth/Cloud-Save REST API) ----
const server = createServer(async (req, res) => {
  res.setHeader('Vary', 'Accept-Encoding, Origin, Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site')

  // CORS preflight for Android WebView (https://game.invalid) -> hosted relay API
  if (req.method === 'OPTIONS' && req.url?.startsWith('/api/')) {
    if (!isOriginAllowed(req)) {
      res.writeHead(403)
      return res.end()
    }
    res.writeHead(204, {
      'Access-Control-Allow-Origin': req.headers.origin || '',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '600',
    })
    return res.end()
  }

  // Account & Cloud-Save API
  if (req.url?.startsWith('/api/')) {
    if (req.url === '/api/health' && req.method === 'GET') {
      return sendJson(res, req, 200, {
        ok: true,
        accounts: accounts.size,
        online: lobbyAgents.size,
        squads: squads.size,
        persistentDb: HAS_CLOUD_DB,
      })
    }
    if (!isOriginAllowed(req)) return sendJson(res, req, 403, { error: 'Origin not allowed' })
    const ip = clientIp(req)
    if (req.url === '/api/register' && req.method === 'POST') {
      if (!checkAuthRate(ip)) return sendJson(res, req, 429, { error: 'Too many requests. Wait a minute.' })
      try {
        const body = await readJsonBody(req, 4096)
        const username = String(body.username || '').trim()
        const password = String(body.password || '')
        const callsign = String(body.callsign || username)
          .trim()
          .replace(/[^\w .-]/g, '')
          .slice(0, 16)
        const color = /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : '#58ffdc'
        if (!/^[a-zA-Z0-9_-]{3,20}$/.test(username)) {
          return sendJson(res, req, 400, { error: 'Username must be 3–20 letters, numbers, _ or -.' })
        }
        if (password.length < 6 || password.length > 72) {
          return sendJson(res, req, 400, { error: 'Password must be 6–72 characters.' })
        }
        if (callsign.length < 2) {
          return sendJson(res, req, 400, { error: 'Callsign must be at least 2 characters.' })
        }
        const key = username.toLowerCase()
        if (accounts.has(key)) {
          return sendJson(res, req, 409, { error: 'Username already taken. Sign in instead.' })
        }
        if (accounts.size >= 10000) {
          return sendJson(res, req, 503, { error: 'Account registry is full.' })
        }
        const salt = randomBytes(16).toString('hex')
        const acc = {
          username,
          agentId: makeAgentId(),
          callsign,
          color,
          salt,
          hash: hashPassword(password, salt),
          deviceKeyHash: '',
          save: null,
          updatedAt: Date.now(),
        }
        const deviceKey = issueDeviceKey(acc)
        accounts.set(key, acc)
        const token = createSession(username)
        return sendJson(res, req, 201, {
          token,
          deviceKey,
          backup: portableBackup(acc),
          user: publicUser(acc),
          save: null,
        })
      } catch {
        return sendJson(res, req, 400, { error: 'Invalid registration payload.' })
      }
    }

    if (req.url === '/api/login' && req.method === 'POST') {
      if (!checkAuthRate(ip)) return sendJson(res, req, 429, { error: 'Too many login attempts. Wait a minute.' })
      try {
        const body = await readJsonBody(req, 4096)
        const username = String(body.username || '').trim()
        const password = String(body.password || '')
        const acc = findAccountByIdentifier(username)
        if (!acc) {
          return sendJson(res, req, 404, {
            code: 'account_not_found',
            ephemeral: !HAS_CLOUD_DB,
            error: HAS_CLOUD_DB
              ? 'Account not found. Check your username or tap Create Agent.'
              : 'Account not found on server (free server resets memory after sleep/update). Tap Create Agent to re-register, or sign in on your original device to auto-restore.',
          })
        }
        if (!verifyPassword(password, acc.salt, acc.hash)) {
          return sendJson(res, req, 401, {
            code: 'wrong_password',
            error: 'Incorrect password. Please check your password and try again.',
          })
        }
        const deviceKey = issueDeviceKey(acc)
        const token = createSession(acc.username)
        return sendJson(res, req, 200, {
          token,
          deviceKey,
          backup: portableBackup(acc),
          user: publicUser(acc),
          save: acc.save,
        })
      } catch {
        return sendJson(res, req, 400, { error: 'Invalid login payload.' })
      }
    }

    // Self-healing password-verified restore when an ephemeral free-tier server restarted & lost .data/
    if (req.url === '/api/restore-login' && req.method === 'POST') {
      if (!checkAuthRate(ip)) return sendJson(res, req, 429, { error: 'Too many login attempts. Wait a minute.' })
      try {
        const body = await readJsonBody(req, 20480)
        const password = String(body.password || '')
        const clean = validateBackupPayload(body.backup)
        if (!clean || !password) {
          return sendJson(res, req, 400, { error: 'Invalid account backup.' })
        }
        const key = clean.username.toLowerCase()
        // Never overwrite an already-live account on the server!
        if (accounts.has(key)) {
          const existing = accounts.get(key)
          if (!verifyPassword(password, existing.salt, existing.hash)) {
            return sendJson(res, req, 401, {
              code: 'wrong_password',
              error: 'Incorrect password. Please try again.',
            })
          }
          const deviceKey = issueDeviceKey(existing)
          const token = createSession(existing.username)
          return sendJson(res, req, 200, {
            token,
            deviceKey,
            backup: portableBackup(existing),
            user: publicUser(existing),
            save: existing.save,
          })
        }
        // Verify password against the salted scrypt hash stored on the user's device!
        if (!verifyPassword(password, clean.salt, clean.hash)) {
          return sendJson(res, req, 401, {
            code: 'wrong_password',
            error: 'Incorrect password. Please try again.',
          })
        }
        if (accounts.size >= 10000) {
          return sendJson(res, req, 503, { error: 'Account registry is full.' })
        }
        const restoredSave =
          body.save && typeof body.save === 'object' && !Array.isArray(body.save)
            ? body.save
            : null
        const acc = {
          ...clean,
          save: restoredSave,
          updatedAt: Date.now(),
        }
        const deviceKey = issueDeviceKey(acc)
        accounts.set(key, acc)
        const token = createSession(acc.username)
        return sendJson(res, req, 200, {
          token,
          deviceKey,
          backup: portableBackup(acc),
          user: publicUser(acc),
          save: acc.save,
          restored: true,
        })
      } catch {
        return sendJson(res, req, 400, { error: 'Could not restore account.' })
      }
    }

    // Seamless session rehydration after an ephemeral server sleep/redeploy (verified via deviceKey -> deviceKeyHash)
    if (req.url === '/api/rehydrate' && req.method === 'POST') {
      if (!checkAuthRate(ip)) return sendJson(res, req, 429, { error: 'Too many requests.' })
      try {
        const body = await readJsonBody(req, 20480)
        const deviceKey = String(body.deviceKey || '')
        const clean = validateBackupPayload(body.backup)
        if (!clean || !clean.deviceKeyHash || deviceKey.length < 24) {
          return sendJson(res, req, 401, { error: 'Invalid session recovery token.' })
        }
        if (!timingSafeHexEqual(sha256Hex(deviceKey), clean.deviceKeyHash)) {
          return sendJson(res, req, 401, { error: 'Session verification failed.' })
        }
        const key = clean.username.toLowerCase()
        let acc = accounts.get(key)
        if (acc) {
          // Only rehydrate an existing server account if it matches the exact same deviceKeyHash
          if (!acc.deviceKeyHash || !timingSafeHexEqual(acc.deviceKeyHash, clean.deviceKeyHash)) {
            return sendJson(res, req, 401, { error: 'Session expired. Please sign in.' })
          }
        } else {
          if (accounts.size >= 10000) {
            return sendJson(res, req, 503, { error: 'Account registry is full.' })
          }
          const restoredSave =
            body.save && typeof body.save === 'object' && !Array.isArray(body.save)
              ? body.save
              : null
          acc = {
            ...clean,
            save: restoredSave,
            updatedAt: Date.now(),
          }
          accounts.set(key, acc)
        }
        const newDeviceKey = issueDeviceKey(acc)
        const token = createSession(acc.username)
        return sendJson(res, req, 200, {
          token,
          deviceKey: newDeviceKey,
          backup: portableBackup(acc),
          user: publicUser(acc),
          save: acc.save,
          restored: true,
        })
      } catch {
        return sendJson(res, req, 400, { error: 'Could not restore session.' })
      }
    }

    if (req.url === '/api/me' && req.method === 'GET') {
      const acc = authenticateToken(getBearer(req))
      if (!acc) {
        return sendJson(res, req, 401, {
          code: 'session_missing',
          ephemeral: !HAS_CLOUD_DB,
          error: 'Session expired.',
        })
      }
      return sendJson(res, req, 200, {
        user: publicUser(acc),
        backup: portableBackup(acc),
        save: acc.save,
      })
    }

    if (req.url === '/api/save' && req.method === 'POST') {
      const acc = authenticateToken(getBearer(req))
      if (!acc) return sendJson(res, req, 401, { error: 'Session expired.' })
      try {
        const body = await readJsonBody(req, 16384)
        if (!body || typeof body.save !== 'object' || body.save === null) {
          return sendJson(res, req, 400, { error: 'Invalid save payload.' })
        }
        acc.save = body.save
        acc.updatedAt = Date.now()
        persistAuthStore()
        return sendJson(res, req, 200, { ok: true })
      } catch {
        return sendJson(res, req, 400, { error: 'Could not save progress.' })
      }
    }

    if (req.url === '/api/logout' && req.method === 'POST') {
      const token = getBearer(req)
      if (token) {
        sessions.delete(token)
        persistAuthStore(true)
      }
      return sendJson(res, req, 200, { ok: true })
    }

    return sendJson(res, req, 404, { error: 'Not found' })
  }

  // Static Game HTML
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' })
    return res.end()
  }
  const pathname = (req.url || '/').split('?')[0]
  if (pathname !== '/' && pathname !== '/index.html') {
    res.writeHead(404)
    return res.end()
  }
  const fetchSite = req.headers['sec-fetch-site']
  const fetchMode = req.headers['sec-fetch-mode']
  const fetchDest = req.headers['sec-fetch-dest']
  if (
    fetchSite === 'cross-site' &&
    (fetchMode !== 'navigate' || fetchDest === 'object' || fetchDest === 'embed')
  ) {
    res.writeHead(403)
    return res.end()
  }
  if (!rawHtml) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    return res.end('Game file missing')
  }
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': cspHeader,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
    'Cache-Control': 'no-cache',
    ETag: htmlEtag,
  }
  if (req.headers['if-none-match'] === htmlEtag) {
    res.writeHead(304, headers)
    return res.end()
  }
  const acceptEnc = String(req.headers['accept-encoding'] || '')
  const body = acceptEnc.includes('gzip') && gzipHtml ? gzipHtml : rawHtml
  if (body === gzipHtml) headers['Content-Encoding'] = 'gzip'
  headers['Content-Length'] = String(body.length)
  res.writeHead(200, headers)
  res.end(req.method === 'HEAD' ? undefined : body)
})

// ---- WebSocket Server (Game Relay Rooms + Authenticated Agent Lobby & Matchmaking) ----
const wss = new WebSocketServer({ noServer: true, maxPayload: 65536 })
const rooms = new Map() // "room-pin" -> Set<ws>
const lobbyAgents = new Map() // agentId -> ws
const squads = new Map() // squadCode -> { code, room, pin, hostId, hostCallsign, hostLevel, caseIndex, open, expiresAt }

function broadcastPresence() {
  const agents = []
  for (const ws of lobbyAgents.values()) {
    if (ws.readyState === 1 && ws._agent) {
      agents.push({
        agentId: ws._agent.agentId,
        callsign: ws._agent.callsign,
        color: ws._agent.color,
        level: ws._agent.level,
        rank: ws._agent.rank,
        inSquad: Boolean(ws._agent.inSquad),
      })
    }
  }
  const openSquads = []
  const now = Date.now()
  for (const [code, sq] of squads) {
    const pair = rooms.get(sq.room + '-' + sq.pin)
    if (now > sq.expiresAt || (pair && pair.size >= 2)) {
      if (now > sq.expiresAt) squads.delete(code)
      continue
    }
    if (sq.open && lobbyAgents.has(sq.hostId)) {
      openSquads.push({
        code: sq.code,
        hostId: sq.hostId,
        hostCallsign: sq.hostCallsign,
        hostLevel: sq.hostLevel,
        caseIndex: sq.caseIndex,
      })
    }
  }
  const wire = JSON.stringify({ type: 'presence', agents, squads: openSquads })
  for (const ws of lobbyAgents.values()) {
    if (ws.readyState === 1) ws.send(wire)
  }
}

function rejectUpgrade(socket, statusLine) {
  socket.end(`HTTP/1.1 ${statusLine}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
}

server.on('upgrade', (req, socket, head) => {
  socket.on('error', () => {})
  if (!isOriginAllowed(req)) {
    return rejectUpgrade(socket, '403 Forbidden')
  }
  const ip = clientIp(req)
  if (isLockedOut(ip)) {
    return rejectUpgrade(socket, '429 Too Many Requests')
  }
  const currentForIp = ipConnections.get(ip) || 0
  if (wss.clients.size >= MAX_CLIENTS || currentForIp >= MAX_PER_IP) {
    return rejectUpgrade(socket, '503 Service Unavailable')
  }
  ipConnections.set(ip, currentForIp + 1)
  wss.handleUpgrade(req, socket, head, (ws) => {
    ws._ip = ip
    wss.emit('connection', ws, req)
  })
})

wss.on('connection', (ws) => {
  let count = 0
  let bytes = 0
  let cleaned = false

  const joinTimer = setTimeout(() => {
    if (!ws.room && !ws._agent) {
      recordFailure(ws._ip)
      ws.terminate()
    }
  }, JOIN_TIMEOUT_MS)

  const pulse = setInterval(() => {
    count = 0
    bytes = 0
    if ((!ws.room && !ws._agent) || ws.dead) return ws.terminate()
    ws.dead = true
    ws.ping()
  }, 20000)

  ws.on('pong', () => (ws.dead = false))
  ws.on('error', () => ws.terminate())

  ws.on('message', (raw) => {
    try {
      const size = typeof raw === 'string' ? Buffer.byteLength(raw) : raw.length
      if (++count > MAX_MSGS_PER_WINDOW || (bytes += size) > MAX_BYTES_PER_WINDOW) {
        return ws.close(1008)
      }
      const msg = JSON.parse(raw.toString())
      if (!msg || typeof msg !== 'object') return ws.close(1008)

      // ---- Path A: Authenticated Presence & Matchmaking Lobby Socket ----
      if (!ws.room && !ws._agent && msg.type === 'lobby_auth') {
        const acc = authenticateToken(msg.token)
        if (!acc) {
          recordFailure(ws._ip)
          return ws.close(1008)
        }
        const prev = lobbyAgents.get(acc.agentId)
        if (prev && prev !== ws) prev.close(1000)
        ws._agent = {
          agentId: acc.agentId,
          callsign: acc.callsign,
          color: acc.color,
          level: Number.isInteger(msg.level) ? Math.max(1, Math.min(999, msg.level)) : 1,
          rank: typeof msg.rank === 'string' ? msg.rank.slice(0, 24) : 'Lab Intern',
          caseIndex: Number.isInteger(msg.caseIndex) ? Math.max(0, Math.min(14, msg.caseIndex)) : 0,
          inSquad: false,
        }
        lobbyAgents.set(acc.agentId, ws)
        clearTimeout(joinTimer)
        ws.send(JSON.stringify({ type: 'lobby_ready', agentId: acc.agentId }))
        broadcastPresence()
        return
      }

      if (ws._agent) {
        if (msg.type === 'lobby_status') {
          if (Number.isInteger(msg.level)) ws._agent.level = Math.max(1, Math.min(999, msg.level))
          if (typeof msg.rank === 'string') ws._agent.rank = msg.rank.slice(0, 24)
          if (typeof msg.inSquad === 'boolean') ws._agent.inSquad = msg.inSquad
          if (Number.isInteger(msg.caseIndex)) ws._agent.caseIndex = Math.max(0, Math.min(14, msg.caseIndex))
          if (!ws._agent.inSquad) {
            for (const [code, sq] of squads) {
              if (sq.hostId === ws._agent.agentId) squads.delete(code)
            }
          }
          broadcastPresence()
          return
        }
        if (msg.type === 'create_squad') {
          for (const [code, sq] of squads) {
            if (sq.hostId === ws._agent.agentId) squads.delete(code)
          }
          const created = makeSquadRoom()
          const sq = {
            code: created.squadCode,
            room: created.room,
            pin: created.pin,
            hostId: ws._agent.agentId,
            hostCallsign: ws._agent.callsign,
            hostLevel: ws._agent.level,
            caseIndex: ws._agent.caseIndex,
            open: Boolean(msg.open),
            expiresAt: Date.now() + 30 * 60_000,
          }
          squads.set(sq.code, sq)
          ws._agent.inSquad = true
          ws.send(
            JSON.stringify({
              type: 'squad_ready',
              room: sq.room,
              pin: sq.pin,
              squadCode: sq.code,
            }),
          )
          broadcastPresence()
          return
        }
        if (msg.type === 'join_squad') {
          const code = String(msg.squadCode || '').trim().toUpperCase()
          const sq = squads.get(code)
          if (!sq || Date.now() > sq.expiresAt) {
            ws.send(JSON.stringify({ type: 'lobby_error', error: 'Squad code not found or expired.' }))
            return
          }
          const pair = rooms.get(sq.room + '-' + sq.pin)
          if (pair && pair.size >= 2) {
            ws.send(JSON.stringify({ type: 'lobby_error', error: 'That squad is already full.' }))
            return
          }
          ws._agent.inSquad = true
          ws.send(
            JSON.stringify({
              type: 'squad_ready',
              room: sq.room,
              pin: sq.pin,
              squadCode: sq.code,
            }),
          )
          broadcastPresence()
          return
        }
        if (msg.type === 'invite_agent') {
          const target = lobbyAgents.get(String(msg.targetId || ''))
          if (!target || target === ws || target.readyState !== 1) {
            ws.send(JSON.stringify({ type: 'lobby_error', error: 'Agent is currently offline.' }))
            return
          }
          const created = makeSquadRoom()
          const sq = {
            code: created.squadCode,
            room: created.room,
            pin: created.pin,
            hostId: ws._agent.agentId,
            hostCallsign: ws._agent.callsign,
            hostLevel: ws._agent.level,
            caseIndex: ws._agent.caseIndex,
            open: false,
            expiresAt: Date.now() + 10 * 60_000,
          }
          squads.set(sq.code, sq)
          ws._agent.inSquad = true
          ws.send(
            JSON.stringify({
              type: 'squad_ready',
              room: sq.room,
              pin: sq.pin,
              squadCode: sq.code,
              invited: target._agent.callsign,
            }),
          )
          target.send(
            JSON.stringify({
              type: 'squad_invite',
              from: {
                agentId: ws._agent.agentId,
                callsign: ws._agent.callsign,
                level: ws._agent.level,
                rank: ws._agent.rank,
                color: ws._agent.color,
              },
              room: sq.room,
              pin: sq.pin,
              squadCode: sq.code,
            }),
          )
          broadcastPresence()
          return
        }
        return
      }

      // ---- Path B: Direct Relay Room Socket (used by Duo E2EE & soak.mjs) ----
      if (!ws.room) {
        if (
          typeof msg.room !== 'string' ||
          !/^\d{4}$/.test(msg.room) ||
          !Number.isSafeInteger(msg.id) ||
          typeof msg.pin !== 'string' ||
          !/^\d{6}$/.test(msg.pin) ||
          /^(\d)\1{5}$/.test(msg.pin) ||
          WEAK_PINS.has(msg.pin)
        ) {
          recordFailure(ws._ip)
          return ws.close(1008)
        }
        const key = msg.room + '-' + msg.pin
        let pair = rooms.get(key)
        if (!pair) {
          if (rooms.size >= MAX_ROOMS) {
            recordFailure(ws._ip)
            return ws.close(1008)
          }
          pair = new Set()
        }
        if (pair.size >= 2 || [...pair].some((p) => p.id === msg.id)) {
          recordFailure(ws._ip)
          return ws.close(1008)
        }
        rooms.set(key, pair)
        ws.id = msg.id
        ws.room = key
        pair.add(ws)
        clearTimeout(joinTimer)
        ws.send(JSON.stringify({ ready: true }))
        broadcastPresence()
        return
      }

      const safe = sanitizeForward(msg, ws.id)
      if (!safe) return
      const pair = rooms.get(ws.room)
      if (!pair) return
      const wire = JSON.stringify(safe)
      for (const peer of pair) {
        if (peer !== ws && peer.readyState === 1 && peer.bufferedAmount < 150000) {
          peer.send(wire)
        }
      }
    } catch {
      recordFailure(ws._ip)
      ws.close(1008)
    }
  })

  ws.on('close', () => {
    if (cleaned) return
    cleaned = true
    clearTimeout(joinTimer)
    clearInterval(pulse)
    const remaining = (ipConnections.get(ws._ip) || 1) - 1
    if (remaining <= 0) ipConnections.delete(ws._ip)
    else ipConnections.set(ws._ip, remaining)

    if (ws._agent) {
      if (lobbyAgents.get(ws._agent.agentId) === ws) {
        lobbyAgents.delete(ws._agent.agentId)
        for (const [code, sq] of squads) {
          if (sq.hostId === ws._agent.agentId) squads.delete(code)
        }
        broadcastPresence()
      }
      return
    }

    const pair = rooms.get(ws.room)
    if (!pair) return
    pair.delete(ws)
    if (!pair.size) rooms.delete(ws.room)
    else {
      for (const peer of pair) {
        if (peer.readyState === 1) {
          peer.send(JSON.stringify({ type: 'leave', id: ws.id }))
        }
      }
    }
    broadcastPresence()
  })
})

function shutdown() {
  clearInterval(failurePruner)
  for (const ws of wss.clients) ws.close(1001)
  wss.close(() => server.close(() => process.exit(0)))
  setTimeout(() => process.exit(0), 3000).unref()
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

server.listen(PORT, HOST, () =>
  console.log('Field relay listening', server.address().port),
)
