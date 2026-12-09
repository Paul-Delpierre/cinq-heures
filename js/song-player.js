// song-player.js : moteur chiptune WebAudio + karaoké. Format de la chanson : voir song.js.
// API : export async function mount(container, { song, audio, onEnd }) -> { destroy() }
import { clawd } from './lilian-draw.js'

const AHEAD = 0.12 // s planifiées d'avance
const TICK = 25 // ms entre deux passes du scheduler
const ORANGE = '#D97757'

// ---------------------------------------------------------------- parsing
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], aug: [0, 4, 8], add9: [0, 4, 7, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9] }
const pcOf = (l, a) => (PC[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12) % 12
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const warn = (...a) => console.debug('[song]', ...a)

function parseChords(str) {
  const out = []
  let start = 0
  for (const tok of String(str || '').split(/\s+/).filter(Boolean)) {
    const i = tok.lastIndexOf(':')
    const name = i < 0 ? tok : tok.slice(0, i)
    const beats = i < 0 ? 4 : parseFloat(tok.slice(i + 1)) || 4
    const m = /^([A-G])([#b]?)(maj7|m7|m6|sus2|sus4|dim|aug|add9|m|7|6|)(?:\/([A-G])([#b]?))?$/.exec(name)
    if (m) {
      const root = pcOf(m[1], m[2])
      out.push({ start, beats, root, bass: m[4] ? pcOf(m[4], m[5]) : root, iv: QUAL[m[3]] })
    } else {
      if (name !== 'r' && name !== '-') warn('accord inconnu', tok)
      out.push({ start, beats, rest: true })
    }
    start += beats
  }
  return { chords: out, len: start }
}

function parseLead(str) {
  const out = []
  let start = 0
  let nl = false
  for (const tok of String(str || '').split(/\s+/).filter(Boolean)) {
    if (tok === '|') { nl = true; continue }
    const c = tok.indexOf(':')
    const noteStr = c < 0 ? tok : tok.slice(0, c)
    const rest = c < 0 ? '1' : tok.slice(c + 1)
    const sl = rest.indexOf('/')
    const beats = parseFloat(sl < 0 ? rest : rest.slice(0, sl)) || 1
    const syl = sl < 0 ? undefined : rest.slice(sl + 1)
    let midi = null
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(noteStr)
    if (m) midi = 12 * (parseInt(m[3], 10) + 1) + pcOf(m[1], m[2])
    else if (noteStr !== 'r') warn('note inconnue', tok)
    out.push({ midi, beats, start, syl, nl })
    nl = false
    start += beats
  }
  return { notes: out, len: start }
}

function parseDrums(str) {
  return String(str || '').split('/').map((b) => b.trim()).filter(Boolean).map((bar) => {
    const [r1 = '', r2 = ''] = bar.split('|').map((r) => r.replace(/\s/g, ''))
    return [r1, r2]
  })
}

// Transforme la chanson en liste d'événements (secondes) + lignes de karaoké.
export function compile(song) {
  const spb = 60 / (song.bpm || 110)
  const sw = clamp(song.swing || 0, 0, 0.3)
  const tOf = (b) => (b + (b - Math.floor(b) >= 0.5 - 1e-6 ? sw * 0.5 : 0)) * spb
  const events = []
  const lines = []
  const segs = []
  let B = 0
  const ev = (beat, dur, k, o) => events.push({ t: tOf(beat), d: tOf(beat + dur) - tOf(beat), k, ...o })
  const bassMidi = (pc) => 36 + pc

  for (const sec of song.sections || []) {
    for (let rep = 0; rep < (sec.repeat || 1); rep++) {
      const ch = parseChords(sec.chords)
      const ld = parseLead(sec.lead)
      let len = Math.max(ch.len, ld.len)
      if (ld.len > ch.len + 1e-6) {
        warn(`section « ${sec.name} » : lead (${ld.len} temps) plus long que les accords (${ch.len}), section étendue`)
        if (ch.chords.length) { // les accords bouclent
          const base = ch.chords.slice()
          while (ch.len < ld.len - 1e-6) for (const c of base) { ch.chords.push({ ...c, start: ch.len }); ch.len += c.beats }
          len = ch.len
        }
      }
      if (!len) continue
      const G = clamp(sec.gain ?? 1, 0, 1.5)
      const voice = sec.leadVoice || 'square'
      segs.push({ name: sec.name || '', t0: tOf(B), t1: tOf(B + len) })

      // lead + karaoké
      let line = null
      let lastSyl = null
      let lastEnd = -1
      for (const n of ld.notes) {
        const a = B + n.start
        if (n.midi != null) ev(a, n.beats, 'lead', { m: n.midi, v: voice, g: G })
        if (n.nl || !line) { line = { sec: sec.name || '', syl: [] }; lines.push(line) }
        if (n.midi == null) continue
        if (n.syl && n.syl !== '_') {
          // « - » final : collé au suivant ; « = » final : collé avec un trait d'union visible ; « ~ » : une espace dans la syllabe.
          const hy = /-$/.test(n.syl), eq = /=$/.test(n.syl)
          const raw = hy || eq ? n.syl.slice(0, -1) : n.syl
          lastSyl = { text: raw.replace(/~/g, ' ') + (eq ? '-' : ''), join: hy || eq, t0: tOf(a), t1: tOf(a + n.beats) }
          line.syl.push(lastSyl)
        } else if (lastSyl && Math.abs(n.start - lastEnd) < 1e-6) lastSyl.t1 = tOf(a + n.beats)
        lastEnd = n.start + n.beats
      }

      // accords : basse + arpège
      const bs = sec.bass ?? 'none'
      const ar = sec.arp ?? 'none'
      ch.chords.forEach((c, ci) => {
        if (c.rest) return
        const a = B + c.start
        const root = bassMidi(c.bass)
        if (bs === 'roots') {
          ev(a, Math.min(2, c.beats) * 0.9, 'bass', { m: root, g: G })
          if (c.beats > 2) ev(a + 2, Math.min(2, c.beats - 2) * 0.9, 'bass', { m: root, g: G })
        } else if (bs === 'octaves' || bs === 'pulse8') {
          for (let k = 0; k < c.beats * 2; k++) ev(a + k / 2, 0.42, 'bass', { m: bs === 'octaves' && k % 2 ? root + 12 : root, g: G })
        } else if (bs === 'walk') {
          const next = ch.chords[ci + 1] || ch.chords[0]
          const third = bassMidi(c.root) + c.iv[1]
          const fifth = bassMidi(c.root) + c.iv[2]
          for (let k = 0; k < c.beats; k++) {
            const last = k === c.beats - 1 && c.beats >= 2
            const m = last ? bassMidi((next.root ?? c.root) + 11) : [root, third, fifth][k % 3]
            ev(a + k, 0.9, 'bass', { m: last ? m - (m - root > 7 ? 12 : 0) : m, g: G })
          }
        }
        const r0 = 48 + c.root
        if (ar === 'arp8' || ar === 'arp16') {
          const tones = [...c.iv.map((i) => r0 + i), ...c.iv.map((i) => r0 + 12 + i)].sort((x, y) => x - y)
          const st = ar === 'arp8' ? 0.5 : 0.25
          for (let k = 0; k * st < c.beats - 1e-6; k++) ev(a + k * st, st, 'arp', { m: tones[k % tones.length], g: G })
        } else if (ar === 'pad') {
          ev(a, c.beats, 'pad', { ms: c.iv.map((i) => r0 + 12 + i), g: G })
        } else if (ar === 'stabs') {
          for (let k = 0; k < c.beats; k++) ev(a + k + 0.5, 0.25, 'stab', { ms: c.iv.map((i) => r0 + 12 + i), g: G })
        }
      })

      // batterie
      const bars = parseDrums(song.drums?.[sec.drums])
      if (bars.length) {
        for (let b = 0; b * 4 < len - 1e-6; b++) {
          const [r1, r2] = bars[b % bars.length]
          for (let s = 0; s < 16; s++) {
            const a = B + b * 4 + s / 4
            if (a >= B + len - 1e-6) break
            const c1 = r1[s]
            const c2 = r2[s]
            if (c1 === 'k' || c1 === 'x') ev(a, 0.3, 'kick', { g: G })
            if (c1 === 's' || c1 === 'x') ev(a, 0.2, 'snare', { g: G })
            if (c2 === 'h' || c2 === 'o') ev(a, 0.2, 'hat', { o: c2 === 'o', g: G })
          }
        }
      }
      B += len
    }
  }
  events.sort((a, b) => a.t - b.t)
  const flat = []
  const keep = lines.filter((l) => l.syl.length)
  keep.forEach((l, i) => { l.t0 = l.syl[0].t0; l.t1 = l.syl[l.syl.length - 1].t1; l.syl.forEach((s) => flat.push(s)) })
  return { events, lines: keep, syls: flat, segs, total: tOf(B), spb }
}

// ---------------------------------------------------------------- synthèse
function wave(ctx, duty) {
  const n = 48
  const re = new Float32Array(n)
  const im = new Float32Array(n)
  for (let k = 1; k < n; k++) re[k] = (2 * Math.sin(k * Math.PI * duty)) / (k * Math.PI)
  return ctx.createPeriodicWave(re, im)
}

function buildGraph(ctx, spb) {
  const g = { ctx }
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -20
  comp.knee.value = 12
  comp.ratio.value = 4
  comp.attack.value = 0.005
  comp.release.value = 0.2
  const shaper = ctx.createWaveShaper() // écrêtage doux : jamais de saturation dure
  const curve = new Float32Array(2048)
  for (let i = 0; i < 2048; i++) curve[i] = Math.tanh((i / 1023.5 - 1) * 1)
  shaper.curve = curve
  g.master = ctx.createGain()
  g.master.gain.value = 0.95
  comp.connect(shaper).connect(g.master).connect(ctx.destination)
  const bus = (v) => { const b = ctx.createGain(); b.gain.value = v; b.connect(comp); return b }
  g.lead = bus(0.9)
  g.arp = bus(0.8)
  g.bass = bus(0.9)
  g.drums = bus(0.9)
  // écho doux sur le lead (croche pointée)
  const dl = ctx.createDelay(2)
  dl.delayTime.value = spb * 0.75
  const fb = ctx.createGain()
  fb.gain.value = 0.28
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 2600
  const send = ctx.createGain()
  send.gain.value = 0.22
  g.lead.connect(send).connect(dl)
  dl.connect(lp).connect(fb).connect(dl)
  lp.connect(comp)
  g.sq = wave(ctx, 0.5)
  g.p25 = wave(ctx, 0.25)
  g.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = g.noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return g
}

function osc(g, type, f, t, end, dest, gain = 1, detune = 0) {
  const o = g.ctx.createOscillator()
  if (type === 'sq') o.setPeriodicWave(g.sq)
  else if (type === 'p25') o.setPeriodicWave(g.p25)
  else o.type = type
  o.frequency.value = f
  o.detune.value = detune
  const v = g.ctx.createGain()
  v.gain.value = gain
  o.connect(v).connect(dest)
  o.start(t)
  o.stop(end)
  return o
}

function filt(g, type, f, dest, q = 0.7) {
  const b = g.ctx.createBiquadFilter()
  b.type = type
  b.frequency.value = f
  b.Q.value = q
  b.connect(dest)
  return b
}

function env(g, t, a, peak, hold, rel, dest) { // attaque linéaire, tenue, relâche : sans clic
  const e = g.ctx.createGain()
  e.gain.setValueAtTime(0, t)
  e.gain.linearRampToValueAtTime(peak, t + a)
  e.gain.setValueAtTime(peak, t + Math.max(a, hold))
  e.gain.linearRampToValueAtTime(0, t + Math.max(a, hold) + rel)
  e.connect(dest)
  return e
}

function noiseHit(g, t, dur, dest) {
  const s = g.ctx.createBufferSource()
  s.buffer = g.noise
  s.loop = true
  s.connect(dest)
  s.start(t, Math.random() * 0.5)
  s.stop(t + dur)
}

function decay(g, t, peak, d, dest) { // percussion : attaque 2 ms puis chute exponentielle
  const e = g.ctx.createGain()
  e.gain.setValueAtTime(0.0001, t)
  e.gain.linearRampToValueAtTime(peak, t + 0.002)
  e.gain.exponentialRampToValueAtTime(0.0001, t + d)
  e.connect(dest)
  return e
}

function playEvent(g, e, t) {
  const v = e.g ?? 1
  const end = t + e.d
  switch (e.k) {
    case 'lead': {
      const hold = Math.max(0.03, e.d - 0.03)
      const f = mtof(e.m)
      const stop = t + hold + 0.1
      const out = env(g, t, 0.008, 0.12 * v, hold, 0.06, g.lead)
      const lp = filt(g, 'lowpass', 5000, out, 0.5)
      const type = e.v === 'triangle' ? 'triangle' : e.v === 'pulse25' ? 'p25' : 'sq'
      const o1 = osc(g, type, f, t, stop, lp, 1)
      const o2 = osc(g, type, f, t, stop, lp, 0.5, 7)
      const lfo = g.ctx.createOscillator() // vibrato après 150 ms
      lfo.frequency.value = 5.5
      const dep = g.ctx.createGain()
      dep.gain.setValueAtTime(0, t)
      dep.gain.setValueAtTime(0, t + 0.15)
      dep.gain.linearRampToValueAtTime(9, t + 0.45)
      lfo.connect(dep)
      dep.connect(o1.detune)
      dep.connect(o2.detune)
      lfo.start(t)
      lfo.stop(stop)
      break
    }
    case 'arp': {
      const e1 = decay(g, t, 0.05 * v, Math.max(0.1, e.d * 0.95), g.arp)
      const lp = filt(g, 'lowpass', 3500, e1)
      osc(g, 'p25', mtof(e.m), t, t + Math.max(0.12, e.d) + 0.05, lp)
      break
    }
    case 'pad': {
      const out = env(g, t, 0.15, 0.032 * v, e.d - 0.05, 0.3, g.arp)
      const lp = filt(g, 'lowpass', 1400, out)
      for (const m of e.ms) osc(g, 'p25', mtof(m), t, end + 0.4, lp)
      break
    }
    case 'stab': {
      const e1 = decay(g, t, 0.04 * v, 0.14, g.arp)
      const lp = filt(g, 'lowpass', 2800, e1)
      for (const m of e.ms) osc(g, 'sq', mtof(m), t, t + 0.2, lp)
      break
    }
    case 'bass': {
      const hold = Math.max(0.05, e.d * 0.95)
      const out = env(g, t, 0.006, 0.3 * v, hold, 0.04, g.bass)
      osc(g, 'triangle', mtof(e.m), t, t + hold + 0.08, out)
      osc(g, 'sine', mtof(e.m - 12), t, t + hold + 0.08, out, 0.4)
      break
    }
    case 'kick': {
      const o = g.ctx.createOscillator()
      o.frequency.setValueAtTime(150, t)
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12)
      o.connect(decay(g, t, 0.55 * v, 0.28, g.drums))
      o.start(t)
      o.stop(t + 0.3)
      break
    }
    case 'snare': {
      noiseHit(g, t, 0.18, filt(g, 'bandpass', 1900, decay(g, t, 0.22 * v, 0.16, g.drums), 0.7))
      osc(g, 'triangle', 180, t, t + 0.12, decay(g, t, 0.14 * v, 0.09, g.drums))
      break
    }
    case 'hat': {
      const d = e.o ? 0.24 : 0.045
      noiseHit(g, t, d + 0.02, filt(g, 'highpass', 7000, decay(g, t, (e.o ? 0.07 : 0.06) * v, d, g.drums)))
      break
    }
  }
}

function encodeWav(buf) {
  const ch = buf.numberOfChannels
  const n = buf.length
  const out = new DataView(new ArrayBuffer(44 + n * ch * 2))
  const w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)))
  w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt ')
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true)
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true)
  out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * ch * 2, true)
  const data = [...Array(ch).keys()].map((c) => buf.getChannelData(c))
  let p = 44
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { out.setInt16(p, clamp(data[c][i], -1, 1) * 32767, true); p += 2 }
  return new Blob([out], { type: 'audio/wav' })
}

// ---------------------------------------------------------------- interface
const CSS = `
.sp{display:flex;flex-direction:column;align-items:center;gap:14px;color:#ECE9E4;font:16px/1.4 system-ui,sans-serif;text-align:center;user-select:none;-webkit-user-select:none}
.sp-title{font:italic 400 24px/1.2 Newsreader,Georgia,serif}
.sp-sec{font:500 16px/1 'JetBrains Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:${ORANGE};min-height:16px}
.sp-stage{position:relative;width:100%;height:150px;display:flex;justify-content:center;align-items:flex-end}
.sp-singer{width:150px;height:auto;transform-origin:50% 100%;will-change:transform}
.sp-notes{position:absolute;inset:0;pointer-events:none;overflow:visible}
.sp-note{position:absolute;bottom:90px;font:700 22px/1 Newsreader,serif;color:${ORANGE};opacity:0;animation:sp-float 1.6s ease-out forwards}
@keyframes sp-float{0%{opacity:0;transform:translate(0,0) scale(.7)}15%{opacity:.95}100%{opacity:0;transform:translate(var(--dx,10px),-80px) scale(1.1)}}
.sp-eq{width:240px;height:44px}
.sp-lyrics{width:100%;min-height:150px;display:flex;flex-direction:column;justify-content:center;gap:14px}
.sp-cur{font:400 30px/1.25 Newsreader,Georgia,serif;min-height:38px}
.sp-cur .s{color:#686c7a;background:linear-gradient(90deg,${ORANGE} var(--p,0%),#686c7a var(--p,0%));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.sp-cur .i{color:#686c7a;font-style:italic}
.sp-next{font:italic 400 20px/1.3 Newsreader,Georgia,serif;color:#4d515e;min-height:26px}
.sp-bar{position:relative;width:100%;height:44px;cursor:pointer;touch-action:none;outline-offset:2px}
.sp-bar::before{content:'';position:absolute;left:0;right:0;top:19px;height:6px;border-radius:3px;background:#272a35}
.sp-fill{position:absolute;left:0;top:19px;height:6px;border-radius:3px;background:linear-gradient(90deg,#BD5F3D,${ORANGE});width:0}
.sp-time{display:flex;justify-content:space-between;width:100%;margin-top:-10px;font:16px/1 'JetBrains Mono',monospace;color:#9AA0AE}
.sp-ctl{display:flex;align-items:center;justify-content:center;gap:22px}
.sp button{font:inherit;color:#ECE9E4;cursor:pointer;border:0;-webkit-tap-highlight-color:transparent}
.sp-play{width:72px;height:72px;border-radius:50%;background:${ORANGE};display:grid;place-items:center;box-shadow:0 4px 0 #BD5F3D}
.sp-play:active{transform:translateY(2px);box-shadow:0 2px 0 #BD5F3D}
.sp-play svg{width:30px;height:30px;fill:#16171d}
.sp-rs{width:52px;height:52px;border-radius:50%;background:#20222c;border:1px solid #343846!important;display:grid;place-items:center}
.sp-rs svg{width:22px;height:22px;fill:none;stroke:#ECE9E4;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sp-again,.sp-dl{min-height:44px;padding:0 20px;border-radius:22px;background:transparent;border:1px solid ${ORANGE}!important;color:${ORANGE}!important}
.sp-again{font:italic 400 20px Newsreader,Georgia,serif;background:${ORANGE};color:#16171d!important}
.sp-dl{font:16px 'JetBrains Mono',monospace;border-color:#343846!important;color:#9AA0AE!important}
.sp-again[hidden]{display:none}
.sp button:focus-visible{outline:2px solid #F0A47F;outline-offset:3px}
@media (prefers-reduced-motion:reduce){.sp-note{display:none}}
`
const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>'
const ICON_PAUSE = '<svg viewBox="0 0 24 24"><rect x="5.5" y="4.5" width="4.5" height="15" rx="1"/><rect x="14" y="4.5" width="4.5" height="15" rx="1"/></svg>'
const ICON_RESTART = '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/></svg>'

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export async function mount(container, { song, audio = null, onEnd } = {}) {
  if (!song) throw new Error('song-player : song manquant')
  const C = compile(song)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let ctx = null
  let own = false
  let g = null
  let analyser = null
  let timer = 0
  let raf = 0
  let t0 = 0
  let idx = 0
  let posSec = 0
  let playing = false
  let starting = false
  let ended = false
  let endFired = false
  let destroyed = false
  const stats = { n: 0, late: 0, minLead: Infinity }

  // ---- DOM
  if (!document.querySelector('style[data-song-player]')) {
    const st = document.createElement('style')
    st.dataset.songPlayer = ''
    st.textContent = CSS
    document.head.appendChild(st)
  }
  const root = document.createElement('div')
  root.className = 'sp'
  root.innerHTML = `
    <div><div class="sp-title"></div><div class="sp-sec"></div></div>
    <div class="sp-stage"><img class="sp-singer" alt="" draggable="false"><div class="sp-notes"></div></div>
    <canvas class="sp-eq"></canvas>
    <div class="sp-lyrics"><div class="sp-cur"></div><div class="sp-next"></div></div>
    <div class="sp-bar" role="slider" tabindex="0" aria-label="Position dans la chanson" aria-valuemin="0" aria-valuemax="100"><div class="sp-fill"></div></div>
    <div class="sp-time"><span class="sp-t0">0:00</span><span class="sp-t1">${fmt(C.total)}</span></div>
    <div class="sp-ctl"><button class="sp-rs" aria-label="Recommencer">${ICON_RESTART}</button><button class="sp-play" aria-label="Lecture">${ICON_PLAY}</button></div>
    <button class="sp-again" hidden>Encore ?</button>
    <button class="sp-dl">Télécharger (.wav)</button>`
  container.appendChild(root)
  const $ = (s) => root.querySelector(s)
  $('.sp-title').textContent = song.title || ''
  $('.sp-singer').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clawd({ scale: 1, pose: 'idle', accent: ORANGE }))
  const elSec = $('.sp-sec'), elCur = $('.sp-cur'), elNext = $('.sp-next'), elFill = $('.sp-fill'), elT0 = $('.sp-t0')
  const elPlay = $('.sp-play'), elAgain = $('.sp-again'), elBar = $('.sp-bar'), elSinger = $('.sp-singer'), elNotes = $('.sp-notes')
  const eq = $('.sp-eq')
  const eqc = eq.getContext('2d')
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  eq.width = 240 * dpr
  eq.height = 44 * dpr

  // ---- audio
  const ensureCtx = () => {
    if (!ctx) {
      ctx = audio || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
      own = !audio
      analyser = ctx.createAnalyser()
      analyser.fftSize = 64
      analyser.smoothingTimeConstant = 0.78
    }
  }
  const stopGraph = (fast) => {
    if (!g) return
    const old = g
    g = null
    const now = ctx.currentTime
    if (fast) { try { old.master.disconnect() } catch (e) { /* déjà déconnecté */ } return }
    old.master.gain.cancelScheduledValues(now)
    old.master.gain.setTargetAtTime(0, now, 0.015)
    setTimeout(() => { try { old.master.disconnect() } catch (e) { /* idem */ } }, 160)
  }
  const firstIdx = (s) => { let i = 0; while (i < C.events.length && C.events[i].t < s - 1e-6) i++; return i }
  const tick = () => {
    if (!playing || !g) return
    const now = ctx.currentTime
    while (idx < C.events.length) {
      const e = C.events[idx]
      const at = t0 + e.t
      if (at > now + AHEAD) break
      idx++
      if (at < now - 0.005) { stats.late++; if (at < now - 0.05) continue }
      stats.minLead = Math.min(stats.minLead, at - now)
      stats.n++
      playEvent(g, e, Math.max(at, now))
    }
    if (now - t0 >= C.total + 0.8) finish()
  }
  const setPlayIcon = () => {
    elPlay.innerHTML = playing ? ICON_PAUSE : ICON_PLAY
    elPlay.setAttribute('aria-label', playing ? 'Pause' : 'Lecture')
  }
  async function play() {
    if (destroyed || playing || starting) return
    starting = true
    try {
      ensureCtx()
      const rp = ctx.resume() // dans le geste utilisateur (iOS)
      if (ended) { posSec = 0; ended = false; elAgain.hidden = true }
      try { await rp } catch (e) { warn('resume refusé', e) }
      if (destroyed) return
      g = buildGraph(ctx, C.spb)
      const now = ctx.currentTime
      g.master.gain.setValueAtTime(0, now)
      g.master.gain.linearRampToValueAtTime(0.95, now + 0.03)
      g.master.connect(analyser)
      t0 = now + 0.12 - posSec
      idx = firstIdx(posSec)
      playing = true
      timer = setInterval(tick, TICK)
      tick()
      setPlayIcon()
    } finally { starting = false }
  }
  function pause() {
    if (!playing) return
    posSec = clamp(ctx.currentTime - t0, 0, C.total)
    playing = false
    clearInterval(timer)
    stopGraph(false)
    setPlayIcon()
  }
  function finish() {
    playing = false
    clearInterval(timer)
    stopGraph(false)
    posSec = 0
    ended = true
    elAgain.hidden = false
    setPlayIcon()
    if (!endFired) { endFired = true; try { onEnd && onEnd() } catch (e) { console.warn(e) } }
  }
  function seek(s) {
    const was = playing
    if (playing) { playing = false; clearInterval(timer); stopGraph(false) }
    posSec = clamp(s, 0, C.total - 0.01)
    ended = false
    elAgain.hidden = true
    if (was) play(); else setPlayIcon()
  }

  // ---- événements UI
  $('.sp-play').addEventListener('click', () => (playing ? pause() : play()))
  $('.sp-rs').addEventListener('click', () => { seek(0); play() })
  elAgain.addEventListener('click', () => { seek(0); play() })
  elBar.addEventListener('pointerdown', (e) => {
    const r = elBar.getBoundingClientRect()
    seek(((e.clientX - r.left) / r.width) * C.total)
  })
  elBar.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0
    if (d) { e.preventDefault(); seek(curPos() + d) }
  })
  const onVis = () => { if (document.hidden) pause() }
  document.addEventListener('visibilitychange', onVis)

  const dl = $('.sp-dl')
  dl.addEventListener('click', async () => {
    const label = dl.textContent
    dl.disabled = true
    dl.textContent = 'Préparation…'
    try {
      const buf = await renderOffline()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(encodeWav(buf))
      a.download = (song.title || 'chanson').replace(/[^\w\-]+/g, '_') + '.wav'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    } catch (e) { console.warn('wav', e); dl.textContent = 'Échec du rendu' ; setTimeout(() => { dl.textContent = label }, 2000); dl.disabled = false; return }
    dl.textContent = label
    dl.disabled = false
  })
  async function renderOffline() {
    const sr = 44100
    const oc = new OfflineAudioContext(2, Math.ceil((C.total + 2) * sr), sr)
    const og = buildGraph(oc, C.spb)
    for (const e of C.events) playEvent(og, e, e.t + 0.05)
    return oc.startRendering()
  }

  // ---- boucle d'affichage
  const curPos = () => (playing ? Math.max(0, ctx.currentTime - t0 - (ctx.baseLatency || 0) - (ctx.outputLatency || 0)) : posSec)
  let shown = -2
  let sylEls = []
  let lastSec = ''
  let lastClock = -1
  let lastSyl = -1
  let nNotes = 0
  const lineText = (l) => l.syl.map((s) => s.text + (s.join ? '' : ' ')).join('').trim()
  const lineIdx = (p) => {
    let k = -1
    for (let i = 0; i < C.lines.length; i++) {
      const prev = C.lines[i - 1]
      const flip = Math.max(C.lines[i].t0 - 0.35, prev ? Math.min(prev.t1, C.lines[i].t0) : -Infinity)
      if (p >= flip) k = i; else break
    }
    return k
  }
  const buildLine = (k) => {
    elCur.textContent = ''
    sylEls = []
    const l = C.lines[k]
    if (!l) {
      const i = document.createElement('span')
      i.className = 'i'
      i.textContent = '♪ ♪ ♪'
      elCur.appendChild(i)
    } else {
      for (const s of l.syl) {
        const sp = document.createElement('span')
        sp.className = 's'
        sp.textContent = s.text + (s.join ? '' : ' ')
        elCur.appendChild(sp)
        sylEls.push(sp)
      }
    }
    const nx = C.lines[k + 1]
    elNext.textContent = nx ? lineText(nx) : ''
  }
  const spawnNote = () => {
    if (reduced || nNotes > 6) return
    const n = document.createElement('span')
    n.className = 'sp-note'
    n.textContent = Math.random() < 0.5 ? '♪' : '♫'
    n.style.left = 50 + (Math.random() * 30 - 5) + '%'
    n.style.setProperty('--dx', Math.round(Math.random() * 50 - 10) + 'px')
    n.addEventListener('animationend', () => { n.remove(); nNotes-- })
    elNotes.appendChild(n)
    nNotes++
  }
  const frame = () => {
    raf = requestAnimationFrame(frame)
    const p = curPos()
    const k = lineIdx(p)
    if (k !== shown) { shown = k; buildLine(k) }
    const l = C.lines[k]
    if (l) l.syl.forEach((s, i) => sylEls[i].style.setProperty('--p', (clamp((p - s.t0) / Math.max(0.05, s.t1 - s.t0), 0, 1) * 100).toFixed(1) + '%'))
    // section, temps, progression
    const sg = C.segs.find((x) => p >= x.t0 && p < x.t1)
    const nm = sg ? sg.name : ''
    if (nm !== lastSec) { lastSec = nm; elSec.textContent = nm }
    const sc = Math.floor(p)
    if (sc !== lastClock) { lastClock = sc; elT0.textContent = fmt(p); elBar.setAttribute('aria-valuenow', Math.round((p / C.total) * 100)) }
    elFill.style.width = (clamp(p / C.total, 0, 1) * 100).toFixed(2) + '%'
    // chanteur sur le temps + notes flottantes à chaque nouvelle syllabe
    if (!reduced) {
      const ph = playing ? (p / C.spb) % 1 : 0
      const bump = playing ? Math.pow(1 - ph, 3) : 0
      elSinger.style.transform = `translateY(${(-7 * bump).toFixed(1)}px) scale(${(1 + 0.02 * (1 - bump)).toFixed(3)},${(1 - 0.03 * (1 - bump)).toFixed(3)})`
    }
    let si = lastSyl
    if (playing) { si = -1; for (let i = 0; i < C.syls.length && C.syls[i].t0 <= p; i++) si = i } else si = -1
    if (si !== lastSyl) { if (si >= 0 && playing) spawnNote(); lastSyl = si }
    drawEq()
  }
  const bins = new Uint8Array(32)
  const drawEq = () => {
    const w = eq.width, h = eq.height
    eqc.clearRect(0, 0, w, h)
    if (analyser && playing) analyser.getByteFrequencyData(bins); else bins.fill(0)
    const n = 16, gap = 4 * dpr, bw = (w - gap * (n - 1)) / n
    for (let i = 0; i < n; i++) {
      const v = Math.pow(bins[i + 1] / 255, 1.2)
      const bh = Math.max(3 * dpr, v * h)
      eqc.fillStyle = v > 0.75 ? '#F0A47F' : v > 0.4 ? ORANGE : '#BD5F3D'
      eqc.fillRect(i * (bw + gap), h - bh, bw, bh)
    }
  }
  raf = requestAnimationFrame(frame)

  // exposé pour les tests de la page _test
  container.__song = {
    C, stats, renderOffline,
    get state() { return { playing, ended, pos: curPos(), idx, ctxState: ctx && ctx.state, ctxTime: ctx && ctx.currentTime, t0, endFired } },
    play, pause, seek,
  }

  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      playing = false
      clearInterval(timer)
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
      stopGraph(true)
      if (own && ctx) ctx.close().catch(() => {})
      delete container.__song
      root.remove()
    },
  }
}
