// Petits sons d'interface synthétisés en WebAudio : discrets, et tous coupés par le bouton muet.
import { SONG } from './song.js'
const KEY = 'cinq-heures-muet'
let ctx = null
let muted = false
try { muted = localStorage.getItem(KEY) === '1' } catch {}

// Crée ou réveille l'AudioContext partagé : à appeler dans un geste de l'utilisateur.
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().then(replay, () => {})
  else replay()
  return ctx
}

export const audio = () => ctx
export const isMuted = () => muted

export function setMuted(m) {
  muted = m
  try { localStorage.setItem(KEY, m ? '1' : '0') } catch {}
  document.documentElement.dataset.muted = m ? '1' : '0'
  // Les modules (chanson, jeu) peuvent écouter cet évènement s'ils veulent suivre le bouton.
  window.dispatchEvent(new CustomEvent('cinq-heures:muet', { detail: { muted: m } }))
}
document.documentElement.dataset.muted = muted ? '1' : '0'

const ready = () => !muted && ctx && ctx.state === 'running'

function tone(freq, to, dur, gain, type = 'sine', delay = 0) {
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

// Suivant : une note qui monte ; précédent : une note qui descend.
export function blip(dir = 1) {
  if (!ready()) return
  if (dir > 0) tone(620, 930, 0.11, 0.045)
  else tone(560, 380, 0.11, 0.04)
}

let noise = null
// Une touche de clavier : un souffle très court, filtré, à hauteur variable.
export function tick() {
  if (!ready()) return
  if (!noise) {
    noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.03), ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
  }
  const t = ctx.currentTime
  const s = ctx.createBufferSource()
  const f = ctx.createBiquadFilter()
  const g = ctx.createGain()
  s.buffer = noise
  f.type = 'bandpass'
  f.frequency.value = 2200 + Math.random() * 1600
  f.Q.value = 1.2
  g.gain.value = 0.05
  s.connect(f).connect(g).connect(ctx.destination)
  s.start(t)
}

// Un chiffre qui arrive à sa valeur : deux notes douces.
export function chime() {
  if (!ready()) return
  tone(784, 0, 0.35, 0.03, 'triangle')
  tone(1175, 0, 0.45, 0.022, 'triangle', 0.07)
}

// Pluie de fond : un souffle filtré et quelques gouttes au hasard, très bas.
// app.js dit à chaque carte si on la veut ; elle attend le déblocage et suit le muet.
let wantRain = false
let rain = null
export function ambience(on) {
  wantRain = on
  if (!ctx) return
  const t = ctx.currentTime
  if (on && ready() && !rain) {
    const out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    const f = ctx.createBiquadFilter()
    src.buffer = buf
    src.loop = true
    f.type = 'bandpass'
    f.frequency.value = 1400
    f.Q.value = 0.4
    src.connect(f).connect(out)
    src.start(t)
    const r = rain = { out, src, timer: 0 }
    const drop = () => {
      const t0 = ctx.currentTime
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.setValueAtTime(1800 + Math.random() * 2200, t0)
      o.frequency.exponentialRampToValueAtTime(600, t0 + 0.05)
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.1 + Math.random() * 0.15, t0 + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06)
      o.connect(g).connect(out)
      o.start(t0)
      o.stop(t0 + 0.08)
      r.timer = setTimeout(drop, 120 + Math.random() * 700)
    }
    drop()
    out.gain.linearRampToValueAtTime(0.035, t + 1.5)
  } else if (rain && !(on && ready())) {
    // Fondu de sortie, puis on arrête tout pour ne rien laisser tourner.
    const r = rain
    rain = null
    clearTimeout(r.timer)
    r.out.gain.cancelScheduledValues(t)
    r.out.gain.setValueAtTime(r.out.gain.value, t)
    r.out.gain.linearRampToValueAtTime(0, t + 1)
    r.src.stop(t + 1.1)
  }
}

// Boîte à musique sous la lettre : la mélodie du refrain, lente, en clochettes.
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const BOX = SONG.sections.find(s => s.name === 'Refrain').lead.split(/\s+/)
  .filter(t => t && t !== '|')
  .map(t => {
    const [n, b] = t.split('/')[0].split(':')
    const m = /^([A-G])(#|b)?(\d)$/.exec(n)
    return { f: m ? 440 * 2 ** ((NOTE[m[1]] + (m[2] === '#') - (m[2] === 'b') + 12 * (+m[3] + 1) - 69) / 12) : 0, b: +b }
  })
const SPB = 60 / 72
let wantBox = false
let box = null
export function musicBox(on) {
  wantBox = on
  if (!ctx) return
  const t = ctx.currentTime
  if (on && ready() && !box) {
    const out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    const r = box = { out, timer: 0 }
    const bell = (f, at) => {
      for (const [mul, g0] of [[1, 0.8], [2, 0.2]]) { // fondamentale + octave discrète
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.frequency.value = f * mul
        g.gain.setValueAtTime(0.0001, at)
        g.gain.exponentialRampToValueAtTime(g0, at + 0.006)
        g.gain.exponentialRampToValueAtTime(0.0001, at + 1.2)
        o.connect(g).connect(out)
        o.start(at)
        o.stop(at + 1.25)
      }
    }
    // Un passage du refrain d'un coup, puis deux mesures de silence avant de reboucler.
    const pass = () => {
      let at = ctx.currentTime + 0.05
      for (const n of BOX) { if (n.f) bell(n.f, at); at += n.b * SPB }
      r.timer = setTimeout(pass, (at - ctx.currentTime + 8 * SPB) * 1000)
    }
    pass()
    out.gain.linearRampToValueAtTime(0.04, t + 1.5)
  } else if (box && !(on && ready())) {
    const r = box
    box = null
    clearTimeout(r.timer)
    r.out.gain.cancelScheduledValues(t)
    r.out.gain.setValueAtTime(r.out.gain.value, t)
    r.out.gain.linearRampToValueAtTime(0, t + 1)
    setTimeout(() => r.out.disconnect(), 1100) // coupe les notes déjà programmées
  }
}

// Rejoue la décision de la carte quand le son se débloque ou quand on coupe / remet le son.
function replay() { ambience(wantRain); musicBox(wantBox) }
window.addEventListener('cinq-heures:muet', replay)
