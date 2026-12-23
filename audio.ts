// Original short motifs. No samples or external audio downloads.
let ctx,
  master,
  beat = 0,
  noise,
  engine,
  motorVolume,
  lastMode = ''
export let music = true
export function mute() {
  music = !music
  if (master)
    master.gain.setTargetAtTime(music ? 0.52 : 0, ctx.currentTime, 0.04)
}
export function note(f = 530, t = 0.2, type = 'sine', v = 0.07, end = 0) {
  if (!ctx || !music) return
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    time = ctx.currentTime
  o.type = type
  o.frequency.value = f
  if (end) o.frequency.exponentialRampToValueAtTime(end, time + t)
  o.connect(g)
  g.connect(master)
  g.gain.setValueAtTime(0.0001, time)
  g.gain.exponentialRampToValueAtTime(v, time + 0.007)
  g.gain.exponentialRampToValueAtTime(0.0001, time + t)
  o.start()
  o.stop(time + t + 0.01)
}
export function fanfare(kind: 'unlock' | 'contract' | 'act' | 'chat' | 'upgrade') {
  if (!ctx || !music) return
  const seq =
    kind === 'unlock'
      ? [
          [523, 0.12, 0],
          [659, 0.16, 75],
          [784, 0.22, 150],
        ]
      : kind === 'upgrade'
        ? [
            [440, 0.12, 0],
            [587, 0.14, 70],
            [880, 0.26, 140],
          ]
        : kind === 'contract'
          ? [
              [587, 0.14, 0],
              [784, 0.16, 90],
              [988, 0.28, 180],
            ]
          : kind === 'act'
            ? [
                [392, 0.22, 0],
                [523, 0.22, 130],
                [659, 0.24, 260],
                [784, 0.45, 390],
              ]
            : [
                [680, 0.09, 0],
                [860, 0.11, 70],
              ]
  for (const [f, dur, delay] of seq) {
    setTimeout(() => note(f, dur, 'triangle', 0.08), delay)
  }
}
function drum(low) {
  note(low ? 168 : 324, 0.21, 'sine', low ? 0.26 : 0.095, low ? 72 : 182)
  note(low ? 235 : 481, 0.14, 'sine', 0.058, low ? 138 : 330)
  const src = ctx.createBufferSource(),
    hp = ctx.createBiquadFilter(),
    g = ctx.createGain()
  hp.type = 'highpass'
  hp.frequency.value = low ? 880 : 1560
  src.buffer = noise
  src.connect(hp)
  hp.connect(g)
  g.connect(master)
  g.gain.setValueAtTime(0.041, ctx.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.046)
  src.start()
}
function pluck(freq, duration) {
  // A decaying, recirculating delay line gives each string its own attack.
  let n = Math.max(5, Math.round(ctx.sampleRate / freq)),
    len = Math.floor(ctx.sampleRate * duration)
  let wave = ctx.createBuffer(1, len, ctx.sampleRate),
    x = wave.getChannelData(0)
  for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1
  for (let i = n; i < len; i++) x[i] = 0.493 * (x[i - n] + x[i - n + 1])
  let src = ctx.createBufferSource(),
    g = ctx.createGain()
  src.buffer = wave
  src.connect(g)
  g.connect(master)
  g.gain.setValueAtTime(0.093, ctx.currentTime)
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  src.start()
}
export function driveSound(speed) {
  if (!engine) return
  let s = Math.abs(speed)
  engine.frequency.setTargetAtTime(48 + s * 5.1, ctx.currentTime, 0.096)
  motorVolume.gain.setTargetAtTime(s > 0.1 ? 0.045 : 0, ctx.currentTime, 0.12)
}
export function audio(mode) {
  if (ctx) {
    ctx.resume()
    return
  }
  if (!window.AudioContext) return
  ctx = new AudioContext()
  ctx.resume()
  master = ctx.createGain()
  master.gain.value = 0.52
  master.connect(ctx.destination)
  engine = ctx.createOscillator()
  motorVolume = ctx.createGain()
  motorVolume.gain.value = 0
  engine.type = 'triangle'
  engine.connect(motorVolume)
  motorVolume.connect(master)
  engine.start()
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate)
  let a = noise.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx.suspend()
    else ctx.resume()
  })
  window.addEventListener('fieldpause', () => {
    ctx?.suspend()
  })
  function pulse() {
    const m = mode() || 'walk'
    setTimeout(
      pulse,
      m === 'Bike'
        ? 147
        : m === 'alert'
          ? 180
          : m === 'Taxi' || m === 'Car'
            ? 273
            : 208,
    )
    if (document.hidden || !music) return
    if (m !== lastMode) {
      beat = 0
      lastMode = m
    }
    let i = beat++ % 32
    if (m === 'alert') {
      if (i % 3 !== 2) note(i % 3 ? 92 : 120, 0.2, 'sine', 0.41, 49)
      if (!(i % 6)) note(932, 0.26, 'sine', 0.14)
      return
    }
    if (m === 'Bike') {
      let n = [0, 7, 12, 7, 3, 10, 7, 12, 0, 7, 15, 7, 10, 12, 7, 3][i % 16]
      note(110 * 2 ** (n / 12), 0.21, 'triangle', 0.114)
      if (i % 2 === 0) drum(i % 4 === 0)
      return
    }
    if (m === 'Taxi' || m === 'Car') {
      let seq = [7, 8, 12, 10, 7, 5, 3, 2, 0, 3, 7, 8, 5, 3, 2, 0],
        f = 220 * 2 ** (seq[Math.floor(i / 2)] / 12)
      if (i % 2 === 0) {
        note(f * 0.98, 0.88, 'sine', 0.108, f)
        note(2 * f, 0.6, 'triangle', 0.024)
      }
      if (![1, 3, 4].includes(i % 6)) drum(i % 6 === 0)
      return
    }
    if (m === 'lab') {
      if (!(i % 4)) note([330, 440, 494, 659][(i / 4) % 4], 1.2, 'sine', 0.059)
      return
    }
    const scale = [0, 2, 7, 9, 12, 7, 4, 2, 0, 4, 9, 7, 14, 12, 7, 4]
    if (i % 2 === 0) pluck(220 * 2 ** (scale[i / 2] / 12), 0.72)
    if (i % 4 === 0) {
      pluck(110, 0.82)
      drum(true)
    } else if ([3, 6, 7].includes(i % 8)) drum(false)
  }
  pulse()
}
