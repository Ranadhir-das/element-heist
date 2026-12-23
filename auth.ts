// Agent Account Authentication, Self-Healing Render Recovery, Cloud Save Sync & Live Lobby Presence

export interface AgentUser {
  username: string
  agentId: string
  callsign: string
  color: string
  guest?: boolean
}

export interface PortableBackup {
  username: string
  agentId: string
  callsign: string
  color: string
  salt: string
  hash: string
  deviceKeyHash: string
}

const DEFAULT_CLOUD_SERVER = 'https://element-heist.onrender.com'
const pageOrigin =
  (location.protocol === 'http:' || location.protocol === 'https:') &&
  location.hostname !== 'game.invalid'
    ? location.origin
    : DEFAULT_CLOUD_SERVER

export const auth = {
  user: null as AgentUser | null,
  token: '',
  deviceKey: '',
  backup: null as PortableBackup | null,
  server: pageOrigin,
  serverState: (pageOrigin ? 'checking' : 'offline') as
    | 'checking'
    | 'online'
    | 'offline',
  error: '',
  busy: false,
}

export const lobby = {
  connected: false,
  agents: [] as Array<{
    agentId: string
    callsign: string
    color: string
    level: number
    rank: string
    inSquad: boolean
  }>,
  squads: [] as Array<{
    code: string
    hostId: string
    hostCallsign: string
    hostLevel: number
    caseIndex: number
  }>,
  incomingInvite: null as null | {
    from: {
      agentId: string
      callsign: string
      level: number
      rank: string
      color: string
    }
    room: string
    pin: string
    squadCode: string
  },
  squadCode: '',
  notice: '',
  error: '',
}

let lobbyWs: WebSocket | null = null
let reconnectTimer: any = null
let saveTimer: any = null
let rehydrating = false
let onUpdate = () => {}
let onSquadJoin = (
  _room: string,
  _pin: string,
  _wsUrl: string,
  _squadCode: string,
) => {}
let getStatus = () => ({
  level: 1,
  rank: 'Lab Intern',
  caseIndex: 0,
  inSquad: false,
})

export function configureAuth(handlers: {
  onUpdate: () => void
  onSquadJoin: (
    room: string,
    pin: string,
    wsUrl: string,
    squadCode: string,
  ) => void
  getStatus: () => {
    level: number
    rank: string
    caseIndex: number
    inSquad: boolean
  }
}) {
  onUpdate = handlers.onUpdate
  onSquadJoin = handlers.onSquadJoin
  getStatus = handlers.getStatus
}

function isLocalOrLanHost(host: string): boolean {
  const h = host.toLowerCase()
  if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return true
  if (h.endsWith('.local')) return true
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(h)) return true
  return false
}

export function normalizeServer(raw: string): string {
  let s = (raw || '').trim().replace(/\/+$/, '')
  if (!s) return ''
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) {
    const bareHost = s.split('/')[0].split(':')[0]
    s = (isLocalOrLanHost(bareHost) ? 'http://' : 'https://') + s
  }
  try {
    const u = new URL(s)
    if (u.username || u.password) return ''
    const samePage = pageOrigin && u.origin === pageOrigin
    if (
      u.protocol !== 'https:' &&
      !(u.protocol === 'http:' && (isLocalOrLanHost(u.hostname) || samePage))
    ) {
      return ''
    }
    return u.origin
  } catch {
    return ''
  }
}

export function serverToWs(httpOrigin: string): string {
  if (!httpOrigin) return ''
  return httpOrigin.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:')
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 20000,
): Promise<Response> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: ctl.signal })
  } finally {
    clearTimeout(timer)
  }
}

// Local encrypted-verifier account vault (stores ONLY salted scrypt verifier + profile, NEVER plaintext password!)
// Enables automatic self-healing recovery if an ephemeral cloud server (like Render free tier) restarts or sleeps.
function readVault(): Record<string, PortableBackup> {
  try {
    const v = JSON.parse(localStorage.getItem('eh_vault') || '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

function saveToVault(backup: PortableBackup | null | undefined) {
  if (!backup || !backup.username || !backup.hash) return
  try {
    const v = readVault()
    v[backup.username.toLowerCase()] = backup
    localStorage.setItem('eh_vault', JSON.stringify(v))
  } catch {}
}

function findInVault(identifier: string): PortableBackup | null {
  const id = (identifier || '').trim().toLowerCase()
  if (!id) return null
  const v = readVault()
  if (v[id]) return v[id]
  for (const b of Object.values(v)) {
    if (b?.callsign && b.callsign.toLowerCase() === id) return b
  }
  return null
}

function readLocalSlotSave(username: string): any {
  try {
    const raw = localStorage.getItem('eh_save_' + username.toLowerCase())
    if (raw) return JSON.parse(raw)
  } catch {}
  return null
}

function persistLocalAuth() {
  try {
    localStorage.eh_auth = JSON.stringify({
      user: auth.user,
      token: auth.token,
      deviceKey: auth.deviceKey,
      backup: auth.backup,
      server: auth.server,
    })
  } catch {}
  if (auth.backup) saveToVault(auth.backup)
}

export async function checkServerHealth(serverInput?: string): Promise<boolean> {
  const base = normalizeServer(serverInput ?? auth.server)
  if (!base) {
    auth.serverState = 'offline'
    onUpdate()
    return false
  }
  auth.serverState = 'checking'
  onUpdate()
  try {
    const res = await fetchWithTimeout(base + '/api/health', { method: 'GET' }, 20000)
    if (res.ok) {
      auth.server = base
      auth.serverState = 'online'
      onUpdate()
      return true
    }
  } catch {}
  auth.serverState = 'offline'
  onUpdate()
  return false
}

async function tryRehydrateSession(
  base: string,
  backup: PortableBackup | null,
  deviceKey: string,
): Promise<{ ok: boolean; user?: AgentUser; save?: any }> {
  if (!base || !backup || !deviceKey || rehydrating) return { ok: false }
  rehydrating = true
  try {
    const localSave = readLocalSlotSave(backup.username)
    const res = await fetchWithTimeout(
      base + '/api/rehydrate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backup, deviceKey, save: localSave }),
      },
      20000,
    )
    if (!res.ok) return { ok: false }
    const data = await res.json()
    auth.server = base
    auth.serverState = 'online'
    auth.user = data.user
    auth.token = data.token
    auth.deviceKey = data.deviceKey || deviceKey
    auth.backup = data.backup || backup
    auth.error = ''
    persistLocalAuth()
    return { ok: true, user: data.user, save: data.save || localSave }
  } catch {
    return { ok: false }
  } finally {
    rehydrating = false
  }
}

export async function restoreSession(): Promise<{
  user: AgentUser | null
  cloudSave: any
}> {
  let savedServer = ''
  try {
    const stored = JSON.parse(localStorage.eh_auth || 'null')
    if (stored && stored.server && !auth.server) {
      const clean = normalizeServer(stored.server)
      if (clean) {
        auth.server = clean
        savedServer = clean
      }
    }
    if (stored && stored.user) {
      if (stored.user.guest) {
        auth.user = stored.user
        auth.token = ''
        if (auth.server) checkServerHealth(auth.server)
        return { user: auth.user, cloudSave: null }
      }
      if (stored.token && auth.server) {
        const res = await fetchWithTimeout(
          auth.server + '/api/me',
          { headers: { Authorization: 'Bearer ' + stored.token } },
          10000,
        )
        if (res.ok) {
          const data = await res.json()
          auth.user = data.user
          auth.token = stored.token
          auth.deviceKey = stored.deviceKey || ''
          auth.backup = data.backup || stored.backup || null
          auth.serverState = 'online'
          persistLocalAuth()
          connectLobby()
          return { user: auth.user, cloudSave: data.save || null }
        }
        if (res.status === 401) {
          // Server may have slept/redeployed on Render free tier! Auto-rehydrate seamlessly via deviceKey!
          const rec = await tryRehydrateSession(
            auth.server,
            stored.backup || findInVault(stored.user.username),
            stored.deviceKey || '',
          )
          if (rec.ok && rec.user) {
            connectLobby()
            return { user: rec.user, cloudSave: rec.save || null }
          }
          auth.serverState = 'online'
          auth.error = 'Your session expired — please sign in again.'
          try {
            localStorage.removeItem('eh_auth')
          } catch {}
          return { user: null, cloudSave: null }
        }
      }
    }
  } catch {}
  if (auth.server || savedServer) {
    checkServerHealth(auth.server || savedServer)
  } else {
    auth.serverState = 'offline'
  }
  return { user: null, cloudSave: null }
}

export async function registerAgent(
  usernameRaw: string,
  password: string,
  callsignRaw: string,
  color: string,
  serverInput?: string,
): Promise<{ ok: boolean; cloudSave?: any }> {
  const username = (usernameRaw || '').trim()
  const callsign = (callsignRaw || username).trim()
  if (!/^[a-zA-Z0-9_-]{3,20}$/.test(username)) {
    auth.error =
      'Username must be 3–20 characters (letters, numbers, _ or -, no spaces).'
    onUpdate()
    return { ok: false }
  }
  if (!password || password.length < 6 || password.length > 72) {
    auth.error = 'Password must be at least 6 characters.'
    onUpdate()
    return { ok: false }
  }
  if (callsign.length < 2) {
    auth.error = 'Callsign must be at least 2 characters.'
    onUpdate()
    return { ok: false }
  }
  const base = normalizeServer(serverInput ?? auth.server)
  if (!base) {
    auth.error =
      'Enter a valid server URL (e.g. https://element-heist.onrender.com), or play Guest.'
    onUpdate()
    return { ok: false }
  }
  auth.busy = true
  auth.error = ''
  onUpdate()
  try {
    const res = await fetchWithTimeout(
      base + '/api/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, callsign, color }),
      },
      25000,
    )
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      auth.error = data.error || 'Registration failed (' + res.status + ').'
      auth.busy = false
      onUpdate()
      return { ok: false }
    }
    auth.server = base
    auth.serverState = 'online'
    auth.user = data.user
    auth.token = data.token
    auth.deviceKey = data.deviceKey || ''
    auth.backup = data.backup || null
    auth.busy = false
    auth.error = ''
    persistLocalAuth()
    connectLobby()
    onUpdate()
    return { ok: true, cloudSave: data.save || null }
  } catch (e: any) {
    auth.serverState = 'offline'
    auth.error =
      e?.name === 'AbortError'
        ? 'Server took too long to wake up. Tap Create Agent again in a few seconds.'
        : 'Cannot reach server at ' +
          base +
          '. Check your internet or use Guest / Offline.'
    auth.busy = false
    onUpdate()
    return { ok: false }
  }
}

export async function loginAgent(
  usernameRaw: string,
  password: string,
  serverInput?: string,
): Promise<{ ok: boolean; cloudSave?: any }> {
  const username = (usernameRaw || '').trim()
  if (!username) {
    auth.error = 'Please enter your username.'
    onUpdate()
    return { ok: false }
  }
  if (!password) {
    auth.error = 'Please enter your password.'
    onUpdate()
    return { ok: false }
  }
  const base = normalizeServer(serverInput ?? auth.server)
  if (!base) {
    auth.error =
      'Enter a valid server URL (e.g. https://element-heist.onrender.com), or play Guest.'
    onUpdate()
    return { ok: false }
  }
  auth.busy = true
  auth.error = ''
  onUpdate()
  try {
    const res = await fetchWithTimeout(
      base + '/api/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      },
      25000,
    )
    const data = await res.json().catch(() => ({}))

    // Self-healing recovery: if Render free server restarted and lost this account,
    // verify the password against this device's salted scrypt backup & restore seamlessly!
    if (res.status === 404 && data.code === 'account_not_found') {
      const localBackup = findInVault(username)
      if (localBackup) {
        const localSave = readLocalSlotSave(localBackup.username)
        const recRes = await fetchWithTimeout(
          base + '/api/restore-login',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: localBackup.username,
              password,
              backup: localBackup,
              save: localSave,
            }),
          },
          25000,
        )
        const recData = await recRes.json().catch(() => ({}))
        if (recRes.ok) {
          auth.server = base
          auth.serverState = 'online'
          auth.user = recData.user
          auth.token = recData.token
          auth.deviceKey = recData.deviceKey || ''
          auth.backup = recData.backup || localBackup
          auth.busy = false
          auth.error = ''
          persistLocalAuth()
          connectLobby()
          onUpdate()
          return { ok: true, cloudSave: recData.save || localSave }
        }
        auth.error = recData.error || 'Incorrect password. Please try again.'
        auth.busy = false
        onUpdate()
        return { ok: false }
      }
    }

    if (!res.ok) {
      auth.error = data.error || 'Login failed (' + res.status + ').'
      auth.busy = false
      onUpdate()
      return { ok: false }
    }
    auth.server = base
    auth.serverState = 'online'
    auth.user = data.user
    auth.token = data.token
    auth.deviceKey = data.deviceKey || ''
    auth.backup = data.backup || null
    auth.busy = false
    auth.error = ''
    persistLocalAuth()
    connectLobby()
    onUpdate()
    return { ok: true, cloudSave: data.save || null }
  } catch (e: any) {
    auth.serverState = 'offline'
    auth.error =
      e?.name === 'AbortError'
        ? 'Server took too long to wake up. Tap Sign In again in a few seconds.'
        : 'Cannot reach server at ' +
          base +
          '. Check your internet or use Guest / Offline.'
    auth.busy = false
    onUpdate()
    return { ok: false }
  }
}

export function loginGuest(callsign: string, color = '#58ffdc') {
  const clean =
    (callsign || 'Agent')
      .trim()
      .replace(/[^\w .-]/g, '')
      .slice(0, 16) || 'Agent'
  const num = 1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000)
  auth.user = {
    username: clean.toLowerCase().replace(/\s+/g, '_'),
    agentId: 'LOC-' + num,
    callsign: clean,
    color,
    guest: true,
  }
  auth.token = ''
  auth.deviceKey = ''
  auth.backup = null
  auth.error = ''
  disconnectLobby()
  persistLocalAuth()
  onUpdate()
}

export async function logoutAgent() {
  const tok = auth.token
  const base = auth.server
  clearTimeout(saveTimer)
  disconnectLobby()
  auth.user = null
  auth.token = ''
  auth.deviceKey = ''
  auth.backup = null
  auth.error = ''
  auth.busy = false
  try {
    localStorage.removeItem('eh_auth')
  } catch {}
  if (tok && base) {
    fetchWithTimeout(
      base + '/api/logout',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + tok },
      },
      3000,
    ).catch(() => {})
  }
  onUpdate()
}

export function syncCloudSave(saveObj: any) {
  if (!auth.token || !auth.server || auth.user?.guest) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(async () => {
    if (!auth.token || !auth.server) return
    try {
      const res = await fetch(auth.server + '/api/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + auth.token,
        },
        body: JSON.stringify({ save: saveObj }),
      })
      // If Render restarted mid-session, rehydrate transparently and re-upload save!
      if (res.status === 401 && auth.backup && auth.deviceKey) {
        const rec = await tryRehydrateSession(auth.server, auth.backup, auth.deviceKey)
        if (rec.ok) {
          connectLobby()
          await fetch(auth.server + '/api/save', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + auth.token,
            },
            body: JSON.stringify({ save: saveObj }),
          }).catch(() => {})
        }
      }
    } catch {}
  }, 500)
}

export function connectLobby() {
  disconnectLobby()
  if (!auth.token || !auth.server || auth.user?.guest) return
  const wsUrl = serverToWs(auth.server)
  if (!wsUrl) return
  try {
    const ws = new WebSocket(wsUrl)
    lobbyWs = ws
    ws.onopen = () => {
      if (lobbyWs !== ws) return
      const st = getStatus()
      ws.send(
        JSON.stringify({
          type: 'lobby_auth',
          token: auth.token,
          level: st.level,
          rank: st.rank,
          caseIndex: st.caseIndex,
        }),
      )
    }
    ws.onmessage = (ev) => {
      if (lobbyWs !== ws) return
      try {
        const m = JSON.parse(ev.data)
        if (m.type === 'lobby_ready') {
          lobby.connected = true
          lobby.error = ''
          onUpdate()
        } else if (m.type === 'presence') {
          lobby.agents = Array.isArray(m.agents) ? m.agents : []
          lobby.squads = Array.isArray(m.squads) ? m.squads : []
          onUpdate()
        } else if (m.type === 'squad_ready') {
          lobby.squadCode = m.squadCode || ''
          lobby.error = ''
          lobby.notice = m.invited
            ? `Invite sent to ${m.invited}! Joining squad ${m.squadCode}…`
            : `Joined squad ${m.squadCode}`
          onSquadJoin(m.room, m.pin, wsUrl, m.squadCode || '')
          onUpdate()
        } else if (m.type === 'squad_invite') {
          lobby.incomingInvite = {
            from: m.from,
            room: m.room,
            pin: m.pin,
            squadCode: m.squadCode || '',
          }
          onUpdate()
        } else if (m.type === 'lobby_error') {
          // If server restarted while playing, seamlessly rehydrate session and reconnect lobby!
          if (
            String(m.error || '').includes('session') &&
            auth.backup &&
            auth.deviceKey
          ) {
            tryRehydrateSession(auth.server, auth.backup, auth.deviceKey).then(
              (rec) => {
                if (rec.ok) connectLobby()
              },
            )
            return
          }
          lobby.error = m.error || 'Lobby action failed.'
          onUpdate()
        }
      } catch {}
    }
    ws.onclose = () => {
      if (lobbyWs !== ws) return
      lobbyWs = null
      lobby.connected = false
      onUpdate()
      if (auth.token && auth.server && !auth.user?.guest) {
        reconnectTimer = setTimeout(connectLobby, 4000)
      }
    }
  } catch {}
}

export function disconnectLobby() {
  clearTimeout(reconnectTimer)
  reconnectTimer = null
  if (lobbyWs) {
    lobbyWs.onclose = null
    lobbyWs.onmessage = null
    lobbyWs.close()
    lobbyWs = null
  }
  lobby.connected = false
  lobby.agents = []
  lobby.squads = []
  lobby.incomingInvite = null
  lobby.squadCode = ''
  lobby.notice = ''
  lobby.error = ''
}

export function pushLobbyStatus(inSquad: boolean) {
  if (lobbyWs?.readyState === 1) {
    const st = getStatus()
    lobbyWs.send(
      JSON.stringify({
        type: 'lobby_status',
        level: st.level,
        rank: st.rank,
        caseIndex: st.caseIndex,
        inSquad,
      }),
    )
  }
}

export function createSquad(open: boolean) {
  if (lobbyWs?.readyState !== 1) {
    lobby.error = 'Sign in to an online server to create a squad.'
    onUpdate()
    return
  }
  lobby.error = ''
  lobbyWs.send(JSON.stringify({ type: 'create_squad', open }))
}

export function joinSquadCode(squadCode: string) {
  if (lobbyWs?.readyState !== 1) {
    lobby.error = 'Sign in to an online server to join a squad.'
    onUpdate()
    return
  }
  lobby.error = ''
  lobbyWs.send(JSON.stringify({ type: 'join_squad', squadCode }))
}

export function inviteAgent(targetId: string) {
  if (lobbyWs?.readyState !== 1) {
    lobby.error = 'Sign in to an online server to invite agents.'
    onUpdate()
    return
  }
  lobby.error = ''
  lobbyWs.send(JSON.stringify({ type: 'invite_agent', targetId }))
}

export function acceptIncomingInvite() {
  const inv = lobby.incomingInvite
  if (!inv) return
  lobby.incomingInvite = null
  lobby.squadCode = inv.squadCode
  pushLobbyStatus(true)
  onSquadJoin(inv.room, inv.pin, serverToWs(auth.server), inv.squadCode)
  onUpdate()
}

export function declineIncomingInvite() {
  lobby.incomingInvite = null
  onUpdate()
}
