// Moteur du récit : une carte plein écran à la fois, la barre d'usage de Lilian en haut comme barre de progression.
import { META, CARDS } from './content.js'
import { clawd, phaseAt, RAINBOW } from './lilian-draw.js'
import * as sound from './sound.js'

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches
const LILLE = [50.63, 3.06]
const $ = s => document.querySelector(s)
// Typographie française : pas de retour à la ligne avant « ; : ! ? » % », après « et dans « 1 h 49 » ou « 26 538 ».
const fr = s => s.replace(/ ([;:!?»%])/g, ' $1').replace(/« /g, '« ').replace(/(\d) (?=\d{3}\b)/g, '$1 ').replace(/(\d) h\b/g, '$1 h').replace(/\bh (\d)/g, 'h $1')
const esc = s => fr(String(s ?? '')).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const nf = new Intl.NumberFormat('fr-FR')

function h(tag, cls, html) {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (html !== undefined) el.innerHTML = html
  return el
}

// ---------- Les dessins de Lilian, chacun dans son <img> (id isolés, SMIL animé) ----------
const svgUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
function art(svg, cls, alt = '') {
  const img = h('img', cls)
  img.src = svgUrl(svg)
  img.alt = alt
  img.decoding = 'async'
  return img
}

// Couleurs des verbes du panneau Équipe (register.tsx), par verbe et par pose.
const VERBS = {
  Lit: ['#5B8DEF', 'read'], Cherche: ['#3FB9A6', 'search'], Code: ['#A371F7', 'code'], Écrit: ['#DB61A2', 'write'],
  Lance: ['#E08A3C', 'run'], Teste: ['#57AB5A', 'test'], Installe: ['#B08355', 'install'], Déplace: ['#D29922', 'move'],
  Copie: ['#D29922', 'copy'], Supprime: ['#F47067', 'trash'], Navigue: ['#58A6FF', 'browse'], Utilise: ['#8B949E', 'work'],
  Réfléchit: ['#8B949E', 'think'], Attend: ['#D9A33A', 'wait'], Terminé: ['#3FB950', 'done'], Arrêté: ['#8B949E', 'fail'],
  Échec: ['#E5534B', 'fail'], 'Au repos': ['#8B949E', 'idle'],
}
const ACCENT = Object.fromEntries(Object.values(VERBS).map(([c, p]) => [p, c]).reverse())
const EFFORTS = { low: ['Bas', '#4C9AFF'], medium: ['Moyen', '#E8B923'], high: ['Élevé', '#F0842C'], xhigh: ['Extra', '#E5484D'], max: ['Max', 'rainbow'] }
const SIZES = [[/fable/i, 1.1], [/opus/i, 1], [/sonnet/i, 0.86], [/haiku/i, 0.72]]
const BONUS = { low: -0.06, medium: 0, high: 0.05, xhigh: 0.09, max: 0.13 }
const sizeOf = (model, effort) => Math.round(((SIZES.find(([r]) => r.test(model ?? ''))?.[1] ?? 0.86) + (BONUS[effort] ?? 0)) * 100) / 100
const modelName = id => {
  if (!id) return 'Claude'
  const m = /(fable|opus|sonnet|haiku)[-_ ]?(\d+)(?:[-.](\d+))?/i.exec(id)
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()} ${m[2]}${m[3] ? `.${m[3]}` : ''}` : id
}

const desk = ({ pose = 'idle', icon, phase = 'nuit', weather = 'clair', model, effort, isLead = false, room = true }) => {
  const e = EFFORTS[effort]
  return clawd({
    scale: sizeOf(model, effort),
    pose,
    accent: ACCENT[pose] ?? '#8B949E',
    isLead,
    ...(e ? { glow: e[1] } : {}),
    ...(icon ? { icon } : {}),
    ...(room ? { room: true, sky: { phase, weather } } : {}),
  })
}

// ---------- Heures et barre d'usage ----------
// Minutes de la nuit : avant midi compte comme le lendemain, pour que 23:50 précède 01:49.
const toMin = s => {
  const m = /(\d{1,2})\s*[h:]\s*(\d{2})?/.exec(String(s ?? ''))
  if (!m) return undefined
  const v = Number(m[1]) * 60 + Number(m[2] ?? 0)
  return v < 720 ? v + 1440 : v
}
const hhmm = v => { v = ((Math.round(v) % 1440) + 1440) % 1440; return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}` }
const hm = v => { v = ((Math.round(v) % 1440) + 1440) % 1440; const m = v % 60; return `${Math.floor(v / 60)}h${m ? String(m).padStart(2, '0') : ''}` }

const START = toMin(META.start) ?? toMin('01:49')
const END = toMin(META.end) ?? START + 300
const RESET = toMin(META.reset) ?? START + 300
const WINDOW_START = RESET - 300

// Valeur par carte : la sienne, sinon interpolée entre les cartes voisines qui en ont une.
function track(key, first, last, parse = v => v) {
  const known = CARDS.map(c => (c[key] === undefined ? undefined : parse(c[key])))
  if (known[0] === undefined) known[0] = first
  if (known[known.length - 1] === undefined) known[known.length - 1] = last
  return known.map((v, i) => {
    if (v !== undefined) return v
    let a = i - 1; while (known[a] === undefined) a--
    let b = i + 1; while (known[b] === undefined) b++
    return known[a] + ((known[b] - known[a]) * (i - a)) / (b - a)
  })
}
const USAGE = track('usage', 0, 100, Number)
const CLOCK = track('clock', START, END, toMin)

// paceColor de meter.ts : vert 5 points sous le repère, jaune dessus, orange 4 au-delà, rouge 8, rouge sombre 15.
const PALETTE = [[0x43, 0xc4, 0x7e], [0xe8, 0xb2, 0x3f], [0xf0, 0x86, 0x3a], [0xe8, 0x45, 0x3c], [0xa8, 0x1c, 0x24]]
const STOPS = [-5, 0, 4, 8, 15]
const mix = (a, b, t) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')
const paceColor = (used, expected) => {
  const d = used >= 100 ? 15 : used - expected
  if (d <= STOPS[0]) return mix(PALETTE[0], PALETTE[0], 0)
  const i = STOPS.findIndex(s => d <= s)
  if (i === -1) return mix(PALETTE[4], PALETTE[4], 0)
  return mix(PALETTE[i - 1], PALETTE[i], (d - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]))
}

const bar = {
  el: $('#ubar'),
  shown: undefined,
  digits: [],
  set(percent, clock) {
    const p = clamp(percent, 0, 100)
    const expected = clamp(((clock - WINDOW_START) / 300) * 100, 0, 100)
    const color = paceColor(p, expected)
    const el = this.el
    el.style.setProperty('--st', color)
    el.style.setProperty('--p', p / 100)
    el.style.setProperty('--e', expected / 100)
    el.style.setProperty('--over', Math.max(0, p - expected) / 100)
    el.classList.toggle('is-over', p > expected)
    el.classList.toggle('is-full', p >= 100)
    if (this.shown !== undefined && p > this.shown + 0.4 && !REDUCED) {
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash')
    }
    this.drum(Math.round(p))
    this.shown = p
    // La seconde ligne, comme meter.ts : limite atteinte, à sec avant la remise à zéro, sinon le temps qui reste.
    const elapsed = clock - WINDOW_START
    let note = ''
    let warn = false
    if (p >= 100) { note = 'limite atteinte'; warn = true }
    else {
      const dry = p > 0 && elapsed >= 30 ? clock + ((100 - p) * elapsed) / p : Infinity
      if (dry < RESET - 10) { note = `à sec ${hm(Math.round(dry / 10) * 10)}`; warn = true }
      else {
        const left = Math.round(RESET - clock)
        note = left <= 0 ? '' : left < 60 ? `dans ${left} min` : `dans ${Math.floor(left / 60)} h ${String(left % 60).padStart(2, '0')}`
      }
    }
    $('#ub-reset').textContent = hm(RESET)
    const l2 = $('#ub-note')
    l2.textContent = note
    l2.classList.toggle('warn', warn)
    $('#ub-clock').textContent = hhmm(clock)
    el.title = `5h : ${Math.round(p)} % utilisés\nRythme régulier : ${Math.round(expected)} % (part du temps écoulée)\nRemise à zéro : ${hm(RESET)}`
  },
  // Le compteur à tambour de Lilian : chaque chiffre roule vers le haut jusqu'au nouveau.
  drum(n) {
    const box = $('#ub-drum')
    const s = String(n)
    if (this.digits.length !== s.length) {
      box.innerHTML = [...s].map(() => `<span class="dg"><span class="strip">${'01234567890123456789'.split('').map(d => `<i>${d}</i>`).join('')}</span></span>`).join('')
      this.digits = [...s].map(() => 0)
    }
    const strips = box.querySelectorAll('.strip')
    ;[...s].forEach((ch, i) => {
      const to = Number(ch)
      const from = this.digits[i]
      const st = strips[i]
      if (to === from) return
      const target = to < from ? to + 10 : to
      st.style.transitionDuration = REDUCED ? '0s' : i === s.length - 1 ? '.9s' : '.75s'
      st.style.transform = `translateY(${-target}em)`
      if (target !== to) setTimeout(() => { st.style.transitionDuration = '0s'; st.style.transform = `translateY(${-to}em)` }, REDUCED ? 0 : 950)
      this.digits[i] = to
    })
    box.setAttribute('aria-label', `${n} %`)
  },
}

// ---------- Déroulé d'une carte : attentes qu'on peut accélérer (bouton Suivant) ou annuler (on quitte la carte) ----------
function makeCtx() {
  const pending = new Set()
  const c = {
    fast: REDUCED,
    dead: false,
    finished: false,
    cleanups: [],
    wait(ms) {
      if (c.dead) return new Promise(() => {})
      if (c.fast || ms <= 0) return Promise.resolve()
      return new Promise(r => {
        const p = { r, t: setTimeout(() => { pending.delete(p); if (!c.dead) r() }, ms) }
        pending.add(p)
      })
    },
    finish() {
      c.fast = true
      for (const p of pending) { clearTimeout(p.t); p.r() }
      pending.clear()
    },
    destroy() {
      c.dead = true
      for (const p of pending) clearTimeout(p.t)
      pending.clear()
      for (const f of c.cleanups) { try { f() } catch {} }
    },
    // Un élément apparaît ; sur un petit écran, on l'amène dans le champ.
    show(el, scroll = true) {
      if (!el) return
      el.classList.add('in')
      if (scroll && !c.fast) el.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' })
    },
    // Un chiffre qui compte jusqu'à sa valeur, puis une petite note.
    count(el, to, ms = 1400, fmt = v => nf.format(Math.round(v))) {
      if (c.fast) { el.textContent = fmt(to); return Promise.resolve() }
      return new Promise(res => {
        const t0 = performance.now()
        const step = now => {
          if (c.dead) return res()
          const k = c.fast ? 1 : Math.min(1, (now - t0) / ms)
          el.textContent = fmt(to * (1 - (1 - k) ** 3))
          if (k < 1) requestAnimationFrame(step)
          else { sound.chime(); res() }
        }
        requestAnimationFrame(step)
      })
    },
    // Écrit un texte caractère par caractère, avec le petit bruit de clavier.
    async type(el, text, ms = 34, ticks = true) {
      for (let i = 1; i <= text.length; i++) {
        if (c.fast) { el.textContent = text; return }
        el.textContent = text.slice(0, i)
        if (ticks && text[i - 1] !== ' ' && i % 2) sound.tick()
        const ch = text[i - 1]
        await c.wait(ch === '.' || ch === ',' || ch === ':' ? ms * 6 : ms * (0.6 + Math.random() * 0.8))
      }
    },
  }
  return c
}

// Paragraphes depuis un texte avec des retours à la ligne ou une liste.
const paras = v => (Array.isArray(v) ? v : String(v ?? '').split(/\n+/)).filter(Boolean)
const kicker = t => (t ? `<p class="kicker rv">${esc(t)}</p>` : '')

// ---------- Les types de cartes ----------
const RENDER = {}

RENDER.cover = (card, c) => {
  const el = h('div', 'cover')
  // Secret : trois petits coups sur le bureau réveillent le petit Claude un instant.
  const scene = { phase: card.phase ?? 'nuit', weather: card.weather ?? 'clair', isLead: true }
  const room = art(desk({ ...scene, pose: 'idle', icon: 'zzz' }), 'cover-room', 'Le petit Claude dort à son bureau, la nuit')
  const asleep = room.src
  const awake = svgUrl(desk({ ...scene, pose: 'done', icon: 'check' }))
  const nap = h('div', 'cover-nap')
  const knock = h('button', 'cover-knock')
  knock.type = 'button'
  knock.setAttribute('aria-label', 'Toquer au bureau du petit Claude')
  const bubble = h('p', 'cover-bubble')
  bubble.setAttribute('aria-live', 'polite')
  knock.append(room)
  nap.append(knock, bubble)
  el.append(nap)
  let taps = 0, timer = 0
  knock.addEventListener('click', () => {
    sound.unlock()
    sound.blip(1)
    knock.classList.remove('bounce')
    void knock.offsetWidth
    knock.classList.add('bounce')
    if (++taps < 3 || timer) return
    room.src = awake
    bubble.textContent = 'Chut. Je réfléchis.'
    timer = setTimeout(() => { room.src = asleep; bubble.textContent = ''; taps = 0; timer = 0 }, 2500)
  })
  c.cleanups.push(() => clearTimeout(timer))
  el.insertAdjacentHTML('beforeend', `
    <div class="cover-text">
      <h1 class="cover-title rv">${esc(card.title ?? META.title)}</h1>
      <p class="cover-sub rv">${esc(card.subtitle ?? META.subtitle)}</p>
      <button class="btn-primary cover-btn rv" type="button">${esc(card.button ?? 'Commencer')}</button>
      ${card.hint ? `<p class="cover-hint rv">${esc(card.hint)}</p>` : ''}
    </div>`)
  el.querySelector('.cover-btn').addEventListener('click', () => { sound.unlock(); go(index + 1) })
  return {
    el,
    async play() {
      for (const r of el.querySelectorAll('.rv')) { await c.wait(260); c.show(r) }
    },
  }
}

const SPIN = ['·', '✢', '✳', '✶', '✻', '✽']
RENDER.prompt = (card, c) => {
  const el = h('div', 'term-wrap')
  el.innerHTML = `
    <div class="term rv">
      <div class="term-head"><span class="star">✻</span> <b>Claude Code</b><span class="term-path">~/surprise</span></div>
      <div class="term-body">
        <div class="t-user"><span class="t-who">${esc(card.author ?? 'Paul')}</span><div class="t-box"><span class="t-caret">&gt;</span><span class="t-text"></span><span class="t-cursor"></span></div></div>
        <div class="t-spin"><span class="t-spin-ch">✻</span> <span>Réfléchit…</span></div>
        <div class="t-reply"></div>
      </div>
    </div>`
  const text = el.querySelector('.t-text')
  const box = el.querySelector('.t-box')
  const spin = el.querySelector('.t-spin')
  const reply = el.querySelector('.t-reply')
  const lines = paras(card.reply)
  return {
    el,
    async play() {
      c.show(el.querySelector('.term'))
      await c.wait(500)
      await c.type(text, card.text ?? '')
      box.classList.add('sent')
      await c.wait(350)
      if (!c.fast) {
        c.show(spin)
        const ch = spin.querySelector('.t-spin-ch')
        let k = 0
        const iv = setInterval(() => { ch.textContent = SPIN[k++ % SPIN.length] }, 120)
        c.cleanups.push(() => clearInterval(iv))
        await c.wait(1500)
        clearInterval(iv)
      }
      spin.remove()
      for (const [i, line] of lines.entries()) {
        const p = h('p', 't-line' + (i === 0 ? ' first' : ''), esc(line))
        reply.append(p)
        await c.wait(30)
        c.show(p)
        await c.wait(700 + line.length * 12)
      }
    },
  }
}

RENDER.scene = (card, c) => {
  const e = EFFORTS[card.effort]
  const done = card.pose === 'done'
  const pct = Math.round(clamp(card.progress ?? USAGE[index], 0, 100))
  const [verb, ...rest] = String(card.status ?? '').split(' ')
  const vc = VERBS[verb] ? verb : VERBS[`${verb} ${rest[0]}`] ? `${verb} ${rest.shift()}` : undefined
  const status = vc ? `<b style="color:${VERBS[vc][0]}">${esc(vc)}</b> <span class="dim">${esc(rest.join(' '))}</span>` : esc(card.status)
  const effortHtml = e ? ` · ${e[1] === 'rainbow' ? `<b class="rainbow">${e[0]}</b>` : `<b style="color:${e[1]}">${e[0]}</b>`}` : ''
  const el = h('div', 'scene')
  const panel = h('article', 'desk-card rv')
  panel.append(art(desk({ ...card, isLead: true }), 'desk-art', `Claude à son bureau : ${card.task ?? ''}`))
  panel.insertAdjacentHTML('beforeend', `
    <div class="desk-info">
      ${card.thought ? `<div class="bubble"><span class="bubble-text"></span></div>` : ''}
      <div class="d-name">${esc(card.label ?? 'CLAUDE')}</div>
      <div class="d-model"><span class="dim">${esc(modelName(card.model))}</span>${effortHtml}</div>
      ${card.task ? `<div class="d-task">${esc(card.task)}</div>` : ''}
      ${card.status ? `<div class="d-status">${status}</div>` : ''}
      <div class="d-progress"><span class="gauge"><i></i></span><span class="d-pct">${done ? '' : '≈ '}${pct} %</span></div>
      ${card.actions ? `<div class="d-actions dim">${esc(card.actions)}</div>` : ''}
    </div>`)
  el.append(panel)
  const lines = h('div', 'lines')
  for (const l of paras(card.lines)) lines.append(h('p', 'line rv', esc(l)))
  el.append(lines)
  return {
    el,
    async play() {
      c.show(panel)
      await c.wait(400)
      panel.style.setProperty('--pct', pct / 100)
      panel.classList.add('go')
      const b = panel.querySelector('.bubble-text')
      if (b) { c.show(panel.querySelector('.bubble')); await c.type(b, card.thought, 38, false) }
      await c.wait(500)
      for (const p of lines.children) { c.show(p); await c.wait(900 + p.textContent.length * 14) }
    },
  }
}

RENDER.dossier = (card, c) => {
  const el = h('div', 'dossier')
  el.innerHTML = `
    <div class="sheet rv">
      <div class="sheet-head">
        <div class="portrait"></div>
        <div>
          <p class="kicker">Fiche de personnage</p>
          <h2 class="sheet-name">${esc(card.title)}</h2>
          <p class="sheet-class">${esc(card.subtitle)}</p>
        </div>
      </div>
      <dl class="fields">${(card.fields ?? []).map(f => `<div class="field rv"><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl>
      <div class="stats">${(card.stats ?? []).map(s => `<div class="stat-row rv"><span class="s-label">${esc(s.label)}</span><span class="s-bar"><i style="--v:${clamp(Number(s.value) || 0, 0, 20) / 20}"></i></span><span class="s-val">0</span><span class="s-max">/20</span></div>`).join('')}</div>
      ${card.note ? `<p class="sheet-note rv">${esc(card.note)}</p>` : ''}
    </div>`
  el.querySelector('.portrait').append(art(desk({ pose: 'idle', room: false, model: 'opus' }), 'avatar', 'Portrait : le petit Claude'))
  return {
    el,
    async play() {
      c.show(el.querySelector('.sheet'))
      await c.wait(500)
      for (const f of el.querySelectorAll('.field')) { c.show(f); await c.wait(260) }
      const rows = [...el.querySelectorAll('.stat-row')]
      for (const [i, r] of rows.entries()) {
        c.show(r)
        c.count(r.querySelector('.s-val'), clamp(Number(card.stats[i].value) || 0, 0, 20), 900)
        await c.wait(320)
      }
      await c.wait(700)
      c.show(el.querySelector('.sheet-note'))
    },
  }
}

RENDER.traces = (card, c) => {
  const el = h('div', 'traces')
  const t = card.total
  el.innerHTML = `
    <h2 class="title rv">${esc(card.title)}</h2>
    ${card.intro ? `<p class="intro rv">${esc(card.intro)}</p>` : ''}
    <ul class="inv">${(card.items ?? []).map(it => `<li class="inv-item rv"><div class="inv-top"><span class="inv-name">${esc(it.name)}</span><span class="inv-meta">${esc(it.meta)}</span></div>${it.text ? `<p class="inv-text">${esc(it.text)}</p>` : ''}</li>`).join('')}</ul>
    ${t ? `<div class="total rv"><div><span class="big total-big">0</span> <span class="unit">${esc(t.unit)}</span></div><p class="total-text">${esc(t.text)}</p></div>` : ''}`
  return {
    el,
    async play() {
      for (const r of el.querySelectorAll('.title, .intro')) { c.show(r); await c.wait(350) }
      for (const r of el.querySelectorAll('.inv-item')) { c.show(r); sound.tick(); await c.wait(900 + r.textContent.length * 12) }
      if (t) {
        c.show(el.querySelector('.total'))
        const b = el.querySelector('.total-big')
        if (typeof t.big === 'number') await c.count(b, t.big)
        else b.textContent = t.big
      }
    },
  }
}

RENDER.stat = (card, c) => {
  const el = h('div', 'stat')
  const bars = card.bars ?? []
  const max = Math.max(1, ...bars.map(b => Number(b.value) || 0))
  el.innerHTML = `
    ${kicker(card.kicker)}
    <div class="stat-big rv"><span class="big">${typeof card.big === 'number' ? '0' : esc(card.big)}</span>${card.unit ? `<span class="unit">${esc(card.unit)}</span>` : ''}</div>
    ${card.text ? `<p class="stat-text rv">${esc(card.text)}</p>` : ''}
    ${card.detail ? `<p class="detail rv">${esc(card.detail)}</p>` : ''}
    ${bars.length ? `<div class="hbars">${bars.map(b => `<div class="hb rv"><span class="hb-label">${esc(b.label)}</span><span class="hb-track"><i style="--v:${(Number(b.value) || 0) / max}"></i></span><span class="hb-val">${esc(typeof b.value === 'number' ? nf.format(b.value) : b.value)}</span></div>`).join('')}</div>` : ''}`
  return {
    el,
    async play() {
      c.show(el.querySelector('.kicker'))
      await c.wait(300)
      c.show(el.querySelector('.stat-big'))
      if (typeof card.big === 'number') await c.count(el.querySelector('.big'), card.big, 1600, v => nf.format(Number.isInteger(card.big) ? Math.round(v) : Math.round(v * 10) / 10))
      await c.wait(250)
      for (const r of el.querySelectorAll('.stat-text, .detail, .hb')) { c.show(r); await c.wait(r.classList.contains('hb') ? 220 : 700) }
    },
  }
}

RENDER.versus = (card, c) => {
  const el = h('div', 'versus')
  const L = card.left ?? {}, R = card.right ?? {}
  const nums = typeof L.value === 'number' && typeof R.value === 'number'
  const max = nums ? Math.max(L.value, R.value, 1e-9) : 1
  const col = (s, side) => `
    <div class="vs-col ${side}">
      <span class="vs-val"><span class="vs-n">${nums ? '0' : esc(s.value)}</span>${card.unit ? `<small>${esc(card.unit)}</small>` : ''}</span>
      <span class="vs-bar"><i style="--v:${nums ? s.value / max : 1}"></i></span>
      <span class="vs-label">${esc(s.label)}</span>
    </div>`
  el.innerHTML = `${kicker(card.kicker)}<div class="vs rv">${col(L, 'left')}<span class="vs-mid">vs</span>${col(R, 'right')}</div>${card.text ? `<p class="vs-text rv">${esc(card.text)}</p>` : ''}`
  return {
    el,
    async play() {
      c.show(el.querySelector('.kicker'))
      await c.wait(300)
      c.show(el.querySelector('.vs'))
      await c.wait(200)
      el.classList.add('go')
      if (nums) await Promise.all([[L, '.left'], [R, '.right']].map(([s, k]) => c.count(el.querySelector(`${k} .vs-n`), s.value, 1300, v => nf.format(Number.isInteger(s.value) ? Math.round(v) : Math.round(v * 10) / 10))))
      await c.wait(400)
      c.show(el.querySelector('.vs-text'))
    },
  }
}

RENDER.quotes = (card, c) => {
  const el = h('div', 'quotes')
  el.innerHTML = `
    <div class="chat rv">
      <div class="chat-head"><span class="chat-avatar">L</span><div><b>Lilian</b><small>en ligne</small></div></div>
      ${card.title ? `<p class="chat-day">${esc(card.title)}</p>` : ''}
      <div class="chat-body">${(card.items ?? []).map(q => `<div class="msg ${/paul/i.test(q.who) ? 'me' : 'them'} rv"><p>${esc(q.text)}</p><span class="msg-time">${esc(q.date)}${/paul/i.test(q.who) ? ' <span class="ticks">✓✓</span>' : ''}</span></div>`).join('')}</div>
    </div>`
  return {
    el,
    async play() {
      c.show(el.querySelector('.chat'))
      await c.wait(500)
      for (const m of el.querySelectorAll('.msg')) {
        c.show(m)
        sound.blip(m.classList.contains('me') ? 1 : -1)
        m.scrollIntoView({ block: 'nearest', behavior: c.fast ? 'auto' : 'smooth' })
        await c.wait(800 + m.textContent.length * 18)
      }
    },
  }
}

// Chanson et jeu : modules d'autres agents, montés à la demande ; s'ils manquent, un message propre.
function mounted(card, c, kind) {
  const el = h('div', `module ${kind}`)
  el.innerHTML = `
    ${card.title ? `<h2 class="title rv">${esc(card.title)}</h2>` : ''}
    ${card.intro ? `<p class="intro rv">${esc(card.intro)}</p>` : ''}
    <div class="mount rv"></div>
    ${card.credits ? `<p class="credits-line rv">${esc(card.credits)}</p>` : ''}`
  const box = el.querySelector('.mount')
  return {
    el,
    async play() {
      for (const r of el.querySelectorAll('.rv')) { c.show(r, false); await c.wait(250) }
      try {
        const mod = await import(kind === 'song' ? './song-player.js' : './game.js')
        if (c.dead) return
        // Le jeu rend son uptime : la carte de fin s'en souviendra.
        const onEnd = r => {
          if (typeof r?.uptime === 'number') try { sessionStorage.setItem('cinq-uptime', String(r.uptime)) } catch {}
          if (!c.dead) $('#next').classList.add('pulse')
        }
        let inst
        if (kind === 'song') {
          const sm = await import('./song.js')
          const song = sm.song ?? sm.SONG ?? sm.default
          if (c.dead) return
          inst = await mod.mount(box, { song, audio: sound.audio(), onEnd })
          if (!c.dead) lyricsSheet(el, mod.compile(song).lines)
        } else {
          inst = mod.mount(box, { audio: sound.audio(), onEnd })
        }
        if (c.dead) { inst?.destroy?.(); return }
        c.cleanups.push(() => inst?.destroy?.())
      } catch (err) {
        if (c.dead) return
        box.classList.add('missing')
        box.innerHTML = `<p>${kind === 'song' ? 'La chanson n’est pas encore arrivée.' : 'Le jeu n’est pas encore arrivé.'}</p><p class="dim">Passe à la suite, elle t’attend.</p>`
        console.warn(`[cinq-heures] ${kind} indisponible :`, err?.message ?? err)
      }
    },
  }
}
// Bouton « Paroles » sous la chanson : toutes les paroles, rangées par partie.
function lyricsSheet(el, lines) {
  const parts = []
  for (const l of lines) {
    const text = l.syl.map(s => s.text + (s.join ? '' : ' ')).join('').trim()
    if (!text) continue
    if (parts.at(-1)?.name !== l.sec) parts.push({ name: l.sec, lines: [] })
    parts.at(-1).lines.push(text)
  }
  const seen = new Set()
  const btn = h('button', 'lyrics-btn', 'Paroles')
  btn.type = 'button'
  btn.setAttribute('aria-expanded', 'false')
  const sheet = h('div', 'lyrics')
  sheet.hidden = true
  sheet.innerHTML = parts.map(p => {
    const again = seen.has(p.name)
    seen.add(p.name)
    return `<section${again ? ' class="again"' : ''}><h3>${esc(p.name)}</h3>${p.lines.map(x => `<p>${esc(x)}</p>`).join('')}</section>`
  }).join('')
  btn.addEventListener('click', () => {
    sheet.hidden = !sheet.hidden
    btn.setAttribute('aria-expanded', String(!sheet.hidden))
    if (!sheet.hidden) sheet.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' })
  })
  el.append(btn, sheet)
}
RENDER.song = (card, c) => mounted(card, c, 'song')
RENDER.game = (card, c) => mounted(card, c, 'game')

RENDER.letter = (card, c) => {
  const el = h('div', 'letter')
  el.append(art(desk({ pose: 'write', icon: 'pencil', phase: card.phase ?? 'bleue', weather: card.weather ?? 'clair', isLead: true }), 'letter-room rv', 'Le petit Claude écrit, à l’heure bleue'))
  const paper = h('div', 'paper')
  for (const p of paras(card.paragraphs)) paper.append(h('p', 'lp rv', esc(p)))
  if (card.signature) paper.append(h('p', 'sign rv', esc(card.signature)))
  el.append(paper)
  return {
    el,
    async play() {
      c.show(el.querySelector('.letter-room'))
      await c.wait(600)
      for (const p of paper.children) { c.show(p); await c.wait(p.classList.contains('sign') ? 0 : 900 + p.textContent.length * 22) }
    },
  }
}

// Si Lilian a joué : le score de sa Pi, sous « Limite atteinte ».
function uptimeLine() {
  let up
  try { up = parseFloat(sessionStorage.getItem('cinq-uptime')) } catch {}
  if (!Number.isFinite(up)) return ''
  const txt = up >= 99.95 ? 'Ta Pi, elle, a tenu 100 % du temps. Comme en vrai.' : `Ta Pi, elle, a tenu ${nf.format(up)} % du temps. En vrai, elle tourne h24, t'inquiète.`
  return `<p class="end-line uptime rv">${esc(txt)}</p>`
}

RENDER.end = (card, c) => {
  const el = h('div', 'end')
  el.append(art(desk({ pose: 'done', icon: 'check', phase: card.phase ?? 'bleue', weather: card.weather ?? 'clair', isLead: true, model: 'opus', effort: 'max' }), 'end-room rv', 'Claude a fini : une coche verte'))
  el.insertAdjacentHTML('beforeend', `
    <div class="end-lines">${paras(card.lines).map((l, i) => `<p class="${i === 0 ? 'end-title' : 'end-line'} rv">${esc(l)}</p>`).join('')}${uptimeLine()}</div>
    ${card.credits?.length ? `<ul class="credits">${card.credits.map(x => `<li class="rv">${esc(x)}</li>`).join('')}</ul>` : ''}`)
  return {
    el,
    async play() {
      for (const r of el.querySelectorAll('.rv')) {
        c.show(r)
        if (r.classList.contains('end-title')) { confetti(c); sound.chime() }
        await c.wait(r.tagName === 'LI' ? 260 : 800)
      }
    },
  }
}

// Une pluie de confettis aux couleurs de ton arc-en-ciel (celui de l'effort max, dans ton panneau).
function confetti(c) {
  if (REDUCED) return
  const layer = h('div', 'confetti')
  for (let i = 0; i < 56; i++) {
    const s = h('i')
    s.style.cssText = `left:${Math.random() * 100}%;background:${RAINBOW[i % RAINBOW.length]};animation-delay:${(Math.random() * 0.7).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.6).toFixed(2)}s;--dx:${Math.round((Math.random() - 0.5) * 140)}px;--r:${Math.round(Math.random() * 900 - 450)}deg`
    layer.append(s)
  }
  $('#stage').append(layer)
  const t = setTimeout(() => layer.remove(), 4800)
  c.cleanups.push(() => { clearTimeout(t); layer.remove() })
}

const PHASES = { nuit: 'la nuit', bleue: 'l’heure bleue', lever: 'le lever du soleil', jour: 'le jour', coucher: 'le coucher du soleil' }
// La météo de Lille en ce moment, rangée comme dans ta fenêtre (mêmes seuils que ton panneau).
const weatherOf = w => w >= 95 ? 'orage' : (w >= 71 && w <= 77) || w === 85 || w === 86 ? 'neige' : w >= 51 ? 'pluie' : w === 45 || w === 48 ? 'brouillard' : w >= 2 ? 'nuages' : 'clair'
const METEO = { clair: 'ciel dégagé', nuages: 'ciel couvert', brouillard: 'brouillard', pluie: 'il pleut', neige: 'il neige', orage: 'orage' }
async function liveWeather() {
  try {
    const ctl = new AbortController()
    setTimeout(() => ctl.abort(), 4000)
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LILLE[0]}&longitude=${LILLE[1]}&current=weather_code`, { signal: ctl.signal })
    const code = (await r.json())?.current?.weather_code
    return typeof code === 'number' ? weatherOf(code) : undefined
  } catch { return undefined }
}

RENDER.live = (card, c) => {
  const now = new Date()
  const phase = phaseAt(now.getTime(), ...LILLE)
  const heure = `${now.getHours()}h${String(now.getMinutes()).padStart(2, '0')}`
  const fill = (s, w) => String(s).replaceAll('{heure}', heure).replaceAll('{phase}', PHASES[phase] ?? phase).replaceAll('{meteo}', w ? `, ${METEO[w]}` : '')
  const el = h('div', 'live')
  const room = w => art(desk({ pose: 'idle', icon: 'zzz', phase, weather: w ?? 'clair', isLead: true }), 'live-room rv', `La pièce, avec le ciel de Lille en ce moment (${PHASES[phase]}${w ? `, ${METEO[w]}` : ''})`)
  el.append(room())
  const lines = paras(card.lines)
  el.insertAdjacentHTML('beforeend', `<div class="live-lines">${lines.map(() => '<p class="rv"></p>').join('')}</div>`)
  if (card.reply) el.insertAdjacentHTML('beforeend', `<a class="reply-btn rv" href="https://wa.me/?text=${encodeURIComponent(card.reply.text)}" target="_blank" rel="noopener">${esc(card.reply.label)}</a>`)
  return {
    el,
    async play() {
      const img = el.querySelector('.live-room')
      c.show(img)
      const w = await liveWeather()
      if (c.dead) return
      if (w) { const fresh = room(w); img.src = fresh.src; img.alt = fresh.alt }
      el.querySelectorAll('.live-lines p').forEach((p, i) => { p.textContent = fr(fill(lines[i], w)) })
      for (const r of el.querySelectorAll('.live-lines p, .reply-btn')) { c.show(r); await c.wait(1000) }
    },
  }
}

// L'équipe de la nuit, façon panneau Équipe : un bureau par agent, dessiné par ton code.
RENDER.team = (card, c) => {
  const el = h('div', 'team')
  el.innerHTML = `
    ${card.title ? `<h2 class="title rv">${esc(card.title)}</h2>` : ''}
    ${card.intro ? `<p class="intro rv">${esc(card.intro)}</p>` : ''}
    <div class="team-grid"></div>`
  const grid = el.querySelector('.team-grid')
  for (const a of card.agents ?? []) {
    const cell = h('div', `mate rv${a.lead ? ' lead' : ''}`)
    cell.append(art(desk({ pose: a.pose, icon: a.icon, phase: card.phase ?? 'nuit', weather: card.weather ?? 'clair', model: a.model, effort: a.effort, isLead: !!a.lead }), 'mate-art', `${a.name} à son bureau`))
    cell.insertAdjacentHTML('beforeend', `<div class="mate-name">${esc(a.name)}</div><div class="mate-model">${esc(a.label)}</div>${a.stats ? `<div class="mate-stats">${esc(a.stats)}</div>` : ''}`)
    grid.append(cell)
  }
  return {
    el,
    async play() {
      for (const r of el.querySelectorAll('.rv')) { c.show(r); sound.tick(); await c.wait(r.classList.contains('mate') ? 520 : 350) }
    },
  }
}

// ---------- Navigation ----------
const stage = $('#stage')
const nextBtn = $('#next')
const prevBtn = $('#prev')
let index = -1
let current = null

const LOCKED = new Set(['song', 'game'])
const phaseOf = (card, i) => card.type === 'live' ? phaseAt(Date.now(), ...LILLE) : card.phase ?? (CLOCK[i] >= toMin('06:00') ? 'bleue' : 'nuit')

let ambientPhase
function ambient(i) {
  const ph = phaseOf(CARDS[i], i)
  if (ph === ambientPhase || innerWidth < 640) return
  ambientPhase = ph
  $('#ambient').style.backgroundImage = `url("${svgUrl(desk({ pose: 'idle', phase: ph }))}")`
}

function go(i, dir = i >= index ? 1 : -1) {
  i = clamp(i, 0, CARDS.length - 1)
  if (i === index && current) return
  if (current) {
    current.ctx.destroy()
    const old = current.wrap
    old.classList.add(dir > 0 ? 'out-left' : 'out-right')
    setTimeout(() => old.remove(), REDUCED ? 0 : 260)
  }
  if (index !== -1) sound.blip(dir)
  index = i
  const card = CARDS[i]
  const ctx = makeCtx()
  const r = (RENDER[card.type] ?? (() => ({ el: h('p', 'intro', esc(`Type inconnu : ${card.type}`)), play: async () => {} })))(card, ctx)
  const wrap = h('section', `card t-${card.type} ${dir > 0 ? 'from-right' : 'from-left'}`)
  wrap.setAttribute('aria-roledescription', 'carte')
  wrap.setAttribute('aria-label', `${i + 1} sur ${CARDS.length}`)
  wrap.append(r.el)
  stage.append(wrap)
  current = { wrap, ctx, card }
  // Petit dégradé en bas tant que la carte a de la suite plus bas.
  const more = () => current?.wrap === wrap && stage.classList.toggle('more', wrap.scrollHeight - wrap.scrollTop - wrap.clientHeight > 24)
  wrap.addEventListener('scroll', more, { passive: true })
  const ro = new ResizeObserver(more)
  ro.observe(r.el)
  ctx.cleanups.push(() => ro.disconnect())
  document.body.dataset.type = card.type
  bar.set(USAGE[i], CLOCK[i])
  prevBtn.disabled = i === 0
  nextBtn.classList.remove('pulse', 'ready')
  nextBtn.querySelector('span').textContent = i === CARDS.length - 1 ? 'Revoir ↺' : 'Suivant →'
  history.replaceState(null, '', `#${i}`)
  ambient(i)
  sound.ambience(card.weather === 'pluie' && !LOCKED.has(card.type))
  sound.musicBox(card.type === 'letter')
  r.play().then(() => { if (!ctx.dead) { ctx.finished = true; nextBtn.classList.add('ready') } }, err => console.warn('[cinq-heures]', err))
}

function next() {
  // Premier appui pendant une animation : on la termine ; le suivant change de carte.
  if (current && !current.ctx.finished && !current.ctx.fast && !LOCKED.has(current.card.type)) return current.ctx.finish()
  if (index === CARDS.length - 1) return go(0, 1)
  go(index + 1, 1)
}
const prev = () => index > 0 && go(index - 1, -1)

nextBtn.addEventListener('click', next)
prevBtn.addEventListener('click', prev)

addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
  const t = current?.card.type
  // Le jeu se joue au clavier : les flèches et l'espace lui reviennent.
  if (t === 'game') return
  if (e.key === 'ArrowRight' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); t === 'cover' ? $('.cover-btn')?.click() : next() }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
})

// Balayage horizontal (pas sur la chanson ni le jeu).
let touch
stage.addEventListener('touchstart', e => {
  touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : undefined
}, { passive: true })
stage.addEventListener('touchend', e => {
  if (!touch || LOCKED.has(current?.card.type) || current?.card.type === 'cover') return
  const dx = e.changedTouches[0].clientX - touch.x
  const dy = e.changedTouches[0].clientY - touch.y
  touch = undefined
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? next() : prev()
}, { passive: true })

// Le son se débloque au premier geste, même en arrivant par un lien #n.
const firstGesture = () => { sound.unlock(); removeEventListener('pointerdown', firstGesture); removeEventListener('keydown', firstGesture) }
addEventListener('pointerdown', firstGesture)
addEventListener('keydown', firstGesture)

// Bouton muet, mémorisé.
const muteBtn = $('#mute')
const paintMute = () => {
  const m = sound.isMuted()
  muteBtn.setAttribute('aria-pressed', String(m))
  muteBtn.setAttribute('aria-label', m ? 'Remettre le son' : 'Couper le son')
}
muteBtn.addEventListener('click', () => { sound.setMuted(!sound.isMuted()); paintMute() })
paintMute()

addEventListener('hashchange', () => {
  const n = parseInt(location.hash.slice(1), 10)
  if (!Number.isNaN(n) && n !== index) go(n)
})

document.title = META.title ?? document.title
const start = parseInt(location.hash.slice(1), 10)
go(Number.isNaN(start) ? 0 : start, 1)
