import { Peer } from 'peerjs'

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

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  let len = 0
  for (const p of parts) len += p.length
  const out = new Uint8Array(len)
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}

function makeNonce(prefix: Uint8Array, seq: number): Uint8Array {
  const nonce = new Uint8Array(12)
  nonce.set(prefix.subarray(0, 4), 0)
  const view = new DataView(nonce.buffer)
  view.setUint32(4, Math.floor(seq / 0x100000000), false)
  view.setUint32(8, seq >>> 0, false)
  return nonce
}

async function deriveSession(
  host: boolean,
  myPriv: CryptoKey,
  myPub: Uint8Array,
  myNonce: Uint8Array,
  peerPubBytes: Uint8Array,
  peerNonce: Uint8Array,
  psk: Uint8Array,
) {
  const peerPub = await crypto.subtle.importKey(
    'raw',
    peerPubBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: peerPub },
      myPriv,
      256,
    ),
  )
  const hostNonce = host ? myNonce : peerNonce
  const guestNonce = host ? peerNonce : myNonce
  const hostPub = host ? myPub : peerPubBytes
  const guestPub = host ? peerPubBytes : myPub
  const transcript = concatBytes(hostNonce, guestNonce, hostPub, guestPub)
  const ikm = concatBytes(shared, psk)
  const hkdfKey = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, [
    'deriveBits',
  ])
  const material = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: transcript,
        info: enc.encode('eh-peer-v1'),
      },
      hkdfKey,
      (16 + 16 + 4 + 4 + 32) * 8,
    ),
  )
  const h2gKey = await crypto.subtle.importKey(
    'raw',
    material.subarray(0, 16),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
  const g2hKey = await crypto.subtle.importKey(
    'raw',
    material.subarray(16, 32),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
  const h2gIv = material.slice(32, 36)
  const g2hIv = material.slice(36, 40)
  const aad = material.slice(40, 72)
  return host
    ? { txKey: h2gKey, rxKey: g2hKey, txIv: h2gIv, rxIv: g2hIv, aad }
    : { txKey: g2hKey, rxKey: h2gKey, txIv: g2hIv, rxIv: h2gIv, aad }
}

export function pair(kind, code, receive, linked, invite, fail) {
  const w = window as any,
    host = kind.endsWith('Host'),
    lan = kind.startsWith('lan')
  let ended = false,
    peer,
    conn,
    session = null as any,
    txSeq = 1,
    rxSeq = 1,
    txChain = Promise.resolve(),
    authAttempts = 0

  const error = (msg?: string) => {
    if (!ended)
      fail(
        msg ||
          'Link closed. Check the invite and network. Try a shared hotspot or a secure relay.',
      )
  }
  let timer = setTimeout(() => error(), 28000)

  const socket = {
    readyState: 0,
    direct: true,
    get bufferedAmount() {
      if (lan) return w.FieldLan?.bufferedAmount?.() || 0
      return conn?.dataChannel?.bufferedAmount || 0
    },
    send(s) {
      if (ended || typeof s !== 'string') return
      if (lan) {
        w.FieldLan.send(s)
        return
      }
      if (!conn?.open || !session) return
      const seq = txSeq++
      const activeConn = conn
      const activeSession = session
      txChain = txChain
        .then(async () => {
          if (ended || activeConn !== conn || !activeConn.open) return
          const ct = new Uint8Array(
            await crypto.subtle.encrypt(
              {
                name: 'AES-GCM',
                iv: makeNonce(activeSession.txIv, seq),
                additionalData: activeSession.aad,
              },
              activeSession.txKey,
              enc.encode(s),
            ),
          )
          if (!ended && activeConn === conn && activeConn.open) {
            activeConn.send(JSON.stringify({ __ehEnc: 1, s: seq, d: toB64(ct) }))
          }
        })
        .catch(() => {})
    },
    close() {
      ended = true
      clearTimeout(timer)
      session = null
      if (lan) {
        w.__fieldEvent = null
        w.FieldLan.close()
      } else peer?.destroy()
    },
  }

  const event = (k, v) => {
    if (ended) return
    if (k === 'invite') {
      clearTimeout(timer)
      invite(v)
    }
    if (k === 'ready') {
      clearTimeout(timer)
      socket.readyState = 1
      linked()
    }
    if (k === 'data' && typeof v === 'string' && v.length < 80000) {
      try {
        receive(JSON.parse(v))
      } catch {}
    }
    if (k === 'error') fail(v)
  }

  if (lan) {
    if (!w.FieldLan) throw Error()
    if (!host && !/^LAN-[0-9.]+(?::[0-9]{1,5})?-[a-f0-9]{16,32}$/.test(code))
      throw Error()
    w.__fieldEvent = event
    w.FieldLan.start(host, code)
  } else {
    if (!crypto?.subtle) {
      throw Error('Secure context required for online rooms')
    }
    const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const randomCode = (len: number) => {
      const b = crypto.getRandomValues(new Uint8Array(len))
      let s = ''
      for (let i = 0; i < len; i++) s += ALPH[b[i] % ALPH.length]
      return s
    }

    let targetPeerId = ''
    let authSecret = ''
    let psk: Uint8Array
    if (host) {
      // Compact 18-char invite code: EH-XXXXXX-XXXXXXXX (paired with P-256 ECDH + max 8 auth tries)
      targetPeerId = 'EH-' + randomCode(6)
      authSecret = randomCode(8)
      psk = enc.encode(authSecret)
    } else {
      const clean = (code || '').trim()
      const shortMatch = /^(EH-[A-Z2-9]{6})-([A-Z2-9]{8})$/i.exec(clean)
      const legacyMatch = /^(EH-[0-9a-f]{32})-([0-9a-f]{32})$/.exec(clean)
      if (shortMatch) {
        targetPeerId = shortMatch[1].toUpperCase()
        authSecret = shortMatch[2].toUpperCase()
        psk = enc.encode(authSecret)
      } else if (legacyMatch) {
        targetPeerId = legacyMatch[1]
        authSecret = legacyMatch[2]
        psk = hexToBytes(authSecret)
      } else {
        throw Error()
      }
    }
    const localId = host ? targetPeerId : 'EH-' + randomCode(8)
    peer = new Peer(localId, { debug: 0, secure: true })

    function negotiate(c) {
      if (ended || conn || !c) {
        c?.close()
        return
      }
      if (host && ++authAttempts > 8) {
        c.close()
        error('Too many failed connection attempts. Host a fresh invite.')
        return
      }
      let stage = 0
      let candSession = null as any
      const myNonce = crypto.getRandomValues(new Uint8Array(16))
      const keyReady = crypto.subtle
        .generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
          'deriveBits',
        ])
        .then(async (kp) => ({
          kp,
          pub: new Uint8Array(
            await crypto.subtle.exportKey('raw', kp.publicKey),
          ),
        }))
      let rxChain = Promise.resolve()
      let authTimer = null as any

      const reject = () => {
        clearTimeout(authTimer)
        c.close()
        if (!host && !ended) error()
      }

      c.on('open', async () => {
        authTimer = setTimeout(() => {
          if (conn !== c) {
            c.close()
            if (!host) error()
          }
        }, 10000)
        try {
          const { pub } = await keyReady
          c.send(
            JSON.stringify({
              __ehAuth: 1,
              n: toB64(myNonce),
              p: toB64(pub),
            }),
          )
        } catch {
          reject()
        }
      })

      c.on('data', (raw) => {
        rxChain = rxChain.then(async () => {
          if (ended || typeof raw !== 'string' || raw.length > 110000) {
            return reject()
          }
          let msg
          try {
            msg = JSON.parse(raw)
          } catch {
            return reject()
          }
          if (!msg || typeof msg !== 'object') return reject()

          if (stage === 0) {
            const { kp, pub } = await keyReady
            if (
              msg.__ehAuth !== 1 ||
              typeof msg.n !== 'string' ||
              typeof msg.p !== 'string'
            ) {
              return reject()
            }
            const peerNonce = fromB64(msg.n)
            const peerPub = fromB64(msg.p)
            if (peerNonce.length !== 16 || peerPub.length !== 65) {
              return reject()
            }
            candSession = await deriveSession(
              host,
              kp.privateKey,
              pub,
              myNonce,
              peerPub,
              peerNonce,
              psk,
            )
            stage = 1
            const tag = new Uint8Array(
              await crypto.subtle.encrypt(
                {
                  name: 'AES-GCM',
                  iv: makeNonce(candSession.txIv, 0),
                  additionalData: candSession.aad,
                },
                candSession.txKey,
                enc.encode(host ? 'host' : 'guest'),
              ),
            )
            c.send(JSON.stringify({ __ehAuth: 2, d: toB64(tag) }))
            return
          }

          if (stage === 1) {
            if (msg.__ehAuth !== 2 || typeof msg.d !== 'string' || !candSession) {
              return reject()
            }
            const pt = await crypto.subtle.decrypt(
              {
                name: 'AES-GCM',
                iv: makeNonce(candSession.rxIv, 0),
                additionalData: candSession.aad,
              },
              candSession.rxKey,
              fromB64(msg.d),
            )
            if (dec.decode(pt) !== (host ? 'guest' : 'host')) {
              return reject()
            }
            if (ended || conn) {
              clearTimeout(authTimer)
              c.close()
              return
            }
            clearTimeout(authTimer)
            stage = 2
            conn = c
            session = candSession
            txSeq = 1
            rxSeq = 1
            event('ready', '')
            return
          }

          if (stage === 2 && conn === c && session) {
            if (
              msg.__ehEnc !== 1 ||
              msg.s !== rxSeq ||
              typeof msg.d !== 'string'
            ) {
              return error()
            }
            rxSeq++
            const pt = await crypto.subtle.decrypt(
              {
                name: 'AES-GCM',
                iv: makeNonce(session.rxIv, msg.s),
                additionalData: session.aad,
              },
              session.rxKey,
              fromB64(msg.d),
            )
            event('data', dec.decode(pt))
          }
        }).catch(() => {
          if (stage < 2) reject()
          else error()
        })
      })

      c.on('close', () => {
        clearTimeout(authTimer)
        if (conn === c || !host) error()
      })
      c.on('error', () => {
        clearTimeout(authTimer)
        if (conn === c || !host) error()
      })
    }

    peer.on('connection', (c) => (host ? negotiate(c) : c.close()))
    peer.on('open', (id) => {
      if (!ended) {
        if (host) event('invite', id + '-' + authSecret)
        else negotiate(peer.connect(targetPeerId, { reliable: true }))
      }
    })
    let reconnected = false
    peer.on('error', () => {
      if (!conn?.open) error()
    })
    peer.on('disconnected', () => {
      if (ended || conn?.open) return
      if (host && !reconnected) {
        reconnected = true
        try {
          peer.reconnect()
          return
        } catch {}
      }
      error()
    })
  }
  return socket
}
