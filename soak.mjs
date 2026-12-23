import { WebSocket } from 'ws'
const url = process.env.RELAY || 'ws://127.0.0.1:8787'
const seconds = Number(process.argv[2] || 60)
let start = Date.now(),
  total = [0, 0],
  latest = [0, 0],
  clients = [],
  failed = false
function fail(m) {
  console.error(m)
  failed = true
}
for (let id = 0; id < 2; id++) {
  let ws = new WebSocket(url)
  clients.push(ws)
  ws.on('open', () =>
    ws.send(JSON.stringify({ id, room: '8254', pin: '402681' })),
  )
  ws.on('message', (raw) => {
    const m = JSON.parse(raw)
    if (m.ready) return
    if (m.id === id || m.floor < 0 || m.floor >= 100) fail('unexpected message')
    total[id]++
    latest[id] = Date.now()
  })
  ws.on('error', (e) => fail(e.message))
}
let ticker = setInterval(() => {
  let delta = (Date.now() - start) / 1000
  clients.forEach((ws, id) => {
    if (ws.readyState === 1)
      ws.send(
        JSON.stringify({
          type: 'state',
          x: Math.sin(delta) * 100,
          z: Math.cos(delta) * 100,
          floor: Math.floor(delta + id) % 100,
          tower: id ? 'C' : 'H',
        }),
      )
    if (delta > 3 && Date.now() - latest[id] > 2500) {
      fail('stale state')
      process.exit(1)
    }
  })
  if (delta >= seconds) {
    clearInterval(ticker)
    clients.forEach((ws) => ws.close())
    console.log({ delta, total, failed })
    process.exitCode = failed ? 1 : 0
  }
}, 150)
