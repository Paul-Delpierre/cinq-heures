// Uptime — garde la Pi de Lilian en vie. Mini-jeu canvas de 60 secondes.
// export function mount(container, { audio, onEnd, messages }) → { destroy() }

const ROUND = 60;
const MAX_PLAYERS = 7;
const COL = {
  orange: '#D97757', shadow: '#BD5F3D', wood: '#8A5A3B', text: '#ECE9E4',
  sub: '#9AA0AE', green: '#3FB950', red: '#F0524F', gold: '#E9B949',
};
const NUM = '"Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MESSAGES = [
  'tu peux me renvoyer le zip ?', "c'est quoi déjà WireGuard ?", 'le port c\'est 25565 ou 26565 ?',
  'je mets le .jar où ?', 'pourquoi ça s\'appelle .mrpack.zip ?', 'tu peux tester mon site ?',
  't\'as 2 min ?', 'Lilptv : c\'est quoi la nouvelle adresse ?', 't\'es réveillé ?',
  'ça marche pas 😭', 'tu me fais un kit ?',
];
const GOLD_TEXT = 'merci frérot 🙏';
const RANKS = [[98, "Lilian, c'est toi ?"], [90, 'Sysadmin certifié'], [70, 'Admin du dimanche'], [0, 'Stagiaire en panique']];
const BUG_COLS = ['#8E7CF0', '#4FC3B5', '#E46F9A', '#7FB3F5'];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const fmt1 = (v) => v.toFixed(1).replace('.', ',');

const CSS = `
.upt{position:relative;width:100%;height:min(80vh,680px);height:min(80svh,680px);min-height:440px;border-radius:16px;overflow:hidden;background:#1b2442;color:${COL.text};font-family:${SANS};-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
.upt canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.upt-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;background:rgba(12,15,30,.8);animation:upt-in .35s ease both}
.upt-ov[hidden]{display:none}
@keyframes upt-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.upt-kick{font-size:13px;font-weight:700;letter-spacing:.14em;color:${COL.orange}}
.upt-title{font:700 64px/1 ${NUM};color:${COL.text}}
.upt-sub{font:italic 19px/1.3 Newsreader,Georgia,serif;color:${COL.text}}
.upt-rules{max-width:330px;font-size:16px;line-height:1.45;color:${COL.sub};margin:4px 0 8px}
.upt-keys{font-size:13px;color:${COL.sub}}
@media (hover:none){.upt-keys{display:none}}
.upt-big{font:700 76px/1 ${NUM};color:${COL.text}}
.upt-rank{font:italic 24px/1.2 Newsreader,Georgia,serif;color:${COL.orange};margin-bottom:4px}
.upt-stats{list-style:none;margin:4px 0 10px;padding:0;font-size:16px;color:${COL.sub};line-height:1.7}
.upt-stats b{font:700 22px ${NUM};color:${COL.text};margin-right:4px}
.upt-row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
.upt-btn{min-height:48px;min-width:120px;padding:12px 24px;border-radius:12px;border:2px solid ${COL.orange};background:${COL.orange};color:#16171d;font:700 17px ${SANS};cursor:pointer}
.upt-btn:hover{background:${COL.shadow};border-color:${COL.shadow}}
.upt-btn.ghost{background:transparent;color:${COL.text}}
.upt-btn.ghost:hover{background:rgba(217,119,87,.15)}
.upt-btn:focus-visible{outline:3px solid ${COL.text};outline-offset:2px}
@media (prefers-reduced-motion:reduce){.upt-ov{animation:none}}
`;

const HTML = `
<canvas role="img" aria-label="Jeu Uptime : la Raspberry Pi de Lilian sur son bureau"></canvas>
<div class="upt-ov" data-s="start">
  <div class="upt-kick">MINI-JEU · 60 SECONDES</div>
  <div class="upt-title">Uptime</div>
  <div class="upt-sub">garde la Pi de Lilian en vie</div>
  <p class="upt-rules">Écrase les bugs, réponds aux questions de Paul, garde le doigt sur le ventilo quand ça chauffe et rebranche la prise si elle saute.</p>
  <button class="upt-btn" data-a="play">Jouer</button>
  <div class="upt-keys">Clavier : Espace = ventilo · Entrée = rebrancher</div>
</div>
<div class="upt-ov" data-s="end" hidden>
  <div class="upt-kick">FIN DU SERVICE · UPTIME</div>
  <div class="upt-big"><span data-v="up">0</span> %</div>
  <div class="upt-rank" data-v="rank"></div>
  <ul class="upt-stats">
    <li data-v="bugs"></li>
    <li data-v="qs"></li>
    <li data-v="score"></li>
  </ul>
  <div class="upt-row">
    <button class="upt-btn ghost" data-a="replay">Rejouer</button>
    <button class="upt-btn" data-a="cont">Continuer →</button>
  </div>
</div>`;

export function mount(container, opts = {}) {
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : () => {};
  const texts = Array.isArray(opts.messages) && opts.messages.length ? opts.messages : MESSAGES;
  const timeScale = (opts.debug && opts.debug.timeScale) || 1;
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let style = document.getElementById('upt-style');
  const ownStyle = !style;
  if (ownStyle) {
    style = document.createElement('style');
    style.id = 'upt-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  const root = document.createElement('div');
  root.className = 'upt';
  root.innerHTML = HTML;
  container.appendChild(root);
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const ovStart = root.querySelector('[data-s=start]');
  const ovEnd = root.querySelector('[data-s=end]');
  const $v = (k) => root.querySelector(`[data-v=${k}]`);

  // ---------- son (WebAudio, synthétisé) ----------
  let ac = opts.audio || null, ownAc = false, master = null, noiseBuf = null, fanSnd = null, fanSndOn = false;
  function audioUp() { // appelé seulement sur un geste
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ownAc = true; }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      if (!master) {
        master = ac.createGain();
        master.gain.value = 0.16;
        master.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
    } catch (e) { ac = null; }
  }
  const live = () => (ac && master ? ac : null);
  function tone(f, d, { type = 'sine', vol = 0.4, slide = 0, delay = 0 } = {}) {
    const c = live(); if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(master);
    o.start(t0); o.stop(t0 + d + 0.03);
  }
  function noise(d, freq, vol, delay = 0) {
    const c = live(); if (!c) return;
    const t0 = c.currentTime + delay;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f).connect(g).connect(master);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + d + 0.02);
  }
  const sfx = {
    squash() { noise(0.09, 1800, 0.5); tone(240, 0.12, { type: 'triangle', vol: 0.35, slide: 0.45 }); },
    answer() { tone(660, 0.09, { vol: 0.3 }); tone(990, 0.14, { vol: 0.3, delay: 0.07 }); },
    gold() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.28, delay: i * 0.06 })); },
    alarm() { tone(880, 0.12, { type: 'square', vol: 0.12 }); tone(660, 0.12, { type: 'square', vol: 0.12, delay: 0.14 }); },
    plug() { tone(520, 0.06, { type: 'square', vol: 0.15 }); tone(1040, 0.1, { vol: 0.3, delay: 0.05 }); },
    crash() { tone(150, 0.35, { type: 'sawtooth', vol: 0.22, slide: 0.4 }); noise(0.2, 600, 0.3); },
    hot() { tone(300, 0.25, { type: 'square', vol: 0.1, slide: 0.7 }); },
    jingle() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.16, { type: 'triangle', vol: 0.3, delay: i * 0.11 })); },
  };
  function fanSound(on) {
    const c = live(); if (!c || on === fanSndOn) return;
    fanSndOn = on;
    if (!fanSnd) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
      g.gain.value = 0;
      s.connect(f).connect(g).connect(master); s.start();
      fanSnd = { s, g };
    }
    fanSnd.g.gain.setTargetAtTime(on ? 0.35 : 0, c.currentTime, 0.06);
  }

  // ---------- géométrie ----------
  let W = 0, H = 0, dpr = 1, G = {};
  const stars = Array.from({ length: 30 }, () => ({ u: Math.random(), v: Math.random() * 0.85, r: rnd(0.6, 1.6), ph: rnd(0, 6) }));
  const grain = Array.from({ length: 8 }, (_, i) => ({ v: (i + 0.5) / 8 + rnd(-0.03, 0.03), a: rnd(0.05, 0.12) }));
  function layout() {
    W = root.clientWidth; H = root.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const deskY = H * 0.56, front = H * 0.92;
    const pw = Math.min(W * 0.5, 230, ((front - deskY) * 0.72) / 0.66), ph = pw * 0.66;
    const px = W / 2 - pw / 2 - pw * 0.03, py = (deskY + front) / 2 - ph / 2;
    G = {
      deskY, front, px, py, pw, ph, cx: px + pw / 2, cy: py + ph / 2,
      fanX: px + pw * 0.46, fanY: py + ph * 0.55, fanR: ph * 0.27,
      usbX: px + pw * 0.16, usbY: py + ph,
      btnX: W - 50, btnY: H - 52, btnR: 40,
    };
  }

  // ---------- état ----------
  let S;
  function reset(phase) {
    S = {
      phase, t: 0, online: 0, T: 46, bugs: [], bubbles: [], parts: [], pops: [],
      nextBug: 0.9, nextBub: 2.4, nextPlug: rnd(12, 15), plug: null, crash: 0, throttled: false,
      shield: 0, combo: 0, comboT: 0, score: 0, squashed: 0, answered: 0, hits: 0, golds: 0,
      players: MAX_PLAYERS, plT: 0, shake: 0, fanAng: 0, fanV: 5, wasOff: false, alarmT: 0,
      off: { crash: 0, heat: 0, plug: 0 }, bag: [],
    };
  }
  reset('menu');
  const fanPtrs = new Set();
  let keyFan = false, dbgFan = false;
  const fanOn = () => S.phase === 'play' && (fanPtrs.size > 0 || keyFan || dbgFan);
  const plugOff = () => !!(S.plug && S.t - S.plug.t0 > 2);
  const offline = () => S.crash > 0 || S.throttled || plugOff();
  const plugPos = () => {
    const k = S.plug ? Math.min(1, (S.t - S.plug.t0) * 6) : 0;
    return { x: G.usbX - 46 * k + Math.sin(S.t * 30) * 2 * k, y: G.usbY + 40 * k };
  };

  function nextText() {
    if (!S.bag.length) S.bag = texts.slice().sort(() => Math.random() - 0.5);
    return S.bag.pop();
  }
  function wrap(text, maxW) {
    ctx.font = `16px ${SANS}`;
    const lines = []; let cur = '';
    for (const w of String(text).split(' ')) {
      const t = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function spawnBug(p) {
    const side = Math.random();
    let x, y;
    if (side < 0.38) { x = -20; y = rnd(H * 0.3, H * 0.98); }
    else if (side < 0.76) { x = W + 20; y = rnd(H * 0.3, H * 0.98); }
    else { x = rnd(W * 0.05, W * 0.75); y = H + 20; }
    const d = Math.hypot(G.cx - x, G.cy - y) - G.pw * 0.45;
    const ttr = lerp(5.8, 3.9, p) * rnd(0.9, 1.1);
    S.bugs.push({ x, y, a: 0, v: Math.max(30, d / ttr), age: 0, col: BUG_COLS[(Math.random() * BUG_COLS.length) | 0], ph: rnd(0, 6) });
  }
  function spawnBubble(p) {
    const gold = S.t > 8 && S.golds < 3 && Math.random() < 0.13;
    const text = gold ? GOLD_TEXT : nextText();
    const lines = wrap(text, Math.min(210, W * 0.55));
    ctx.font = `16px ${SANS}`;
    const w = Math.max(130, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28);
    const h = 30 + lines.length * 21 + 8;
    const left = Math.random() < 0.5;
    const x = left ? -w / 2 : W + w / 2, y = rnd(H * 0.27, H * 0.42);
    const tx = G.cx, ty = G.py - h / 2;
    const ttr = lerp(8.5, 6.2, p) * rnd(0.9, 1.1);
    if (gold) S.golds++;
    S.bubbles.push({ x, y, w, h, lines, gold, v: Math.hypot(tx - x, ty - y) / ttr, age: 0, ans: 0 });
  }

  function burst(x, y, n, col, sp = 160, size = 4, g = 300) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(sp * 0.3, sp);
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g, life: rnd(0.4, 0.8), max: 0.8, size: rnd(size * 0.5, size), col });
    }
  }
  function hearts(x, y) {
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + rnd(-1.1, 1.1), v = rnd(60, 150);
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -20, life: rnd(0.8, 1.2), max: 1.2, size: rnd(14, 22), col: '#FF7A93', heart: true });
    }
  }
  const pop = (x, y, text, col = COL.text, size = 20) => S.pops.push({ x: clamp(x, 95, W - 95), y, text, col, size, life: 0.9 });
  const shake = (n) => { if (!reduced) S.shake = Math.max(S.shake, n); };

  function hitPi(x, y, kind) {
    if (S.shield > 0) {
      burst(x, y, 10, '#7FD8FF', 140, 4);
      pop(x, y - 16, 'bloqué !', '#7FD8FF', 18);
      sfx.plug();
      return;
    }
    S.hits++;
    S.crash = Math.min(S.crash + 1.3, 2.6);
    S.combo = 0;
    burst(x, y, 14, COL.red, 180, 5);
    pop(x, y - 18, kind === 'bug' ? 'bug en prod !' : 'question ignorée…', COL.red, 18);
    shake(10);
    sfx.crash();
  }

  function addCombo() {
    S.combo++; S.comboT = 2.6;
    return 5 * Math.min(S.combo - 1, 6);
  }
  function tapAt(x, y) {
    if (S.phase !== 'play') return false;
    if (S.plug) {
      const pp = plugPos();
      if (Math.hypot(x - pp.x, y - pp.y) < 50) {
        S.plug = null; sfx.plug(); burst(pp.x, pp.y, 10, COL.gold, 120, 4);
        pop(pp.x + 20, pp.y - 30, 'rebranché !', COL.green, 18);
        return true;
      }
    }
    let best = null, bd = Infinity, kind = '';
    for (const b of S.bubbles) {
      if (b.ans) continue;
      if (Math.abs(x - b.x) < b.w / 2 + 10 && Math.abs(y - b.y) < b.h / 2 + 12) {
        const d = Math.hypot(x - b.x, y - b.y) * 0.6; // les bulles sont grandes : on les favorise un peu
        if (d < bd) { bd = d; best = b; kind = 'bub'; }
      }
    }
    for (const b of S.bugs) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < 38 && d < bd) { bd = d; best = b; kind = 'bug'; }
    }
    if (!best) return false;
    if (kind === 'bug') {
      best.dead = true; S.squashed++;
      const pts = 10 + addCombo(); S.score += pts;
      burst(best.x, best.y, 12, '#B8E07A', 170, 5);
      pop(best.x, best.y - 18, `+${pts}`, '#B8E07A');
      sfx.squash(); shake(2);
    } else if (best.gold) {
      best.ans = 0.001; S.score += 50; addCombo();
      hearts(best.x, best.y);
      sfx.gold();
      if (S.T > 62) { S.T = Math.max(40, S.T - 25); pop(best.x, best.y - best.h / 2 - 6, 'bonus : Pi refroidie ❄', '#7FD8FF', 18); }
      else { S.shield = 6; pop(best.x, best.y - best.h / 2 - 6, 'bonus : bouclier 6 s', '#7FD8FF', 18); }
    } else {
      best.ans = 0.001; S.answered++;
      const pts = 15 + addCombo(); S.score += pts;
      burst(best.x, best.y + best.h / 2, 8, COL.green, 110, 4, 120);
      pop(best.x, best.y - best.h / 2 - 6, `+${pts}`, COL.green);
      sfx.answer();
    }
    return true;
  }
  const onFan = (x, y) => Math.hypot(x - G.btnX, y - G.btnY) < G.btnR + 8 || Math.hypot(x - G.fanX, y - G.fanY) < Math.max(G.fanR + 6, 34);

  // ---------- boucle ----------
  function update(dt) {
    const s = S;
    // effets visuels, même hors partie
    for (const q of s.parts) { q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
    s.parts = s.parts.filter((q) => q.life > 0);
    for (const q of s.pops) { q.y -= 34 * dt; q.life -= dt; }
    s.pops = s.pops.filter((q) => q.life > 0);
    s.shake = Math.max(0, s.shake - dt * 40);
    const fv = plugOff() ? 0 : fanOn() ? 28 : s.throttled ? 2 : 4 + (s.T - 40) * 0.16;
    s.fanV += (fv - s.fanV) * Math.min(1, dt * 4);
    s.fanAng += s.fanV * dt;
    if (s.phase !== 'play') return;

    s.t += dt;
    const p = clamp(s.t / ROUND, 0, 1);
    if ((s.nextBug -= dt) <= 0) { spawnBug(p); s.nextBug = lerp(2.0, 1.0, p) * rnd(0.75, 1.25); }
    if ((s.nextBub -= dt) <= 0) { spawnBubble(p); s.nextBub = lerp(4.6, 2.6, p) * rnd(0.8, 1.2); }
    if (!s.plug && s.t < ROUND - 4 && (s.nextPlug -= dt) <= 0) {
      s.plug = { t0: s.t }; s.alarmT = 0; s.nextPlug = rnd(12, 17);
      pop(G.usbX, G.usbY - 20, 'débranché !', COL.red, 20); shake(6);
    }
    if (s.plug && !plugOff() && (s.alarmT -= dt) <= 0) { sfx.alarm(); s.alarmT = 0.5; }

    for (const b of s.bugs) {
      b.age += dt;
      const dx = G.cx - b.x, dy = G.cy - b.y;
      b.a = Math.atan2(dy, dx) + Math.sin(b.age * 5 + b.ph) * 0.35;
      b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
      if (b.x > G.px - 4 && b.x < G.px + G.pw * 1.06 + 4 && b.y > G.py - 4 && b.y < G.py + G.ph + 4) { b.dead = true; hitPi(b.x, b.y, 'bug'); }
    }
    s.bugs = s.bugs.filter((b) => !b.dead);
    for (const b of s.bubbles) {
      b.age += dt;
      if (b.ans) { b.ans += dt; continue; }
      const tx = G.cx, ty = G.py - b.h / 2 + 6, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
      if (d < 4) {
        b.ans = b.gold ? 0.001 : 0; b.dead = !b.gold;
        if (b.gold) b.missed = true; else hitPi(b.x, b.y + b.h / 2, 'msg');
      } else { b.x += (dx / d) * b.v * dt; b.y += (dy / d) * b.v * dt; }
    }
    s.bubbles = s.bubbles.filter((b) => !b.dead && b.ans < 0.8);

    const threats = s.bugs.length + s.bubbles.filter((b) => !b.ans && !b.gold).length;
    let rate = 0.9 + 1.3 * p + 0.22 * threats;
    if (fanOn()) rate -= 17;
    if (plugOff()) rate = Math.min(rate, -3);
    s.T = clamp(s.T + rate * dt, 38, 99);
    if (!s.throttled && s.T >= 85) { s.throttled = true; sfx.hot(); shake(5); }
    if (s.throttled && s.T <= 72) s.throttled = false;

    s.crash = Math.max(0, s.crash - dt);
    s.shield = Math.max(0, s.shield - dt);
    if ((s.comboT -= dt) <= 0) s.combo = 0;
    const off = offline();
    if (off) {
      if (s.crash > 0) s.off.crash += dt; else if (s.throttled) s.off.heat += dt; else s.off.plug += dt;
    } else s.online += dt;
    if (off && !s.wasOff) { tone(330, 0.4, { type: 'sawtooth', vol: 0.12, slide: 0.5 }); }
    s.wasOff = off;
    if ((s.plT -= dt) <= 0) {
      if (off && s.players > 0) { s.players--; s.plT = 0.25; }
      else if (!off && s.players < MAX_PLAYERS) { s.players++; s.plT = 0.5; }
      else s.plT = 0.1;
    }
    fanSound(fanOn());
    if (s.t >= ROUND) finish();
  }

  const uptimePct = () => (S.t > 0.05 ? (S.online / S.t) * 100 : 100);
  let result = null;
  function finish() {
    S.phase = 'end';
    fanPtrs.clear(); keyFan = false; fanSound(false);
    const up = Math.round(uptimePct() * 10) / 10;
    result = { score: S.score + Math.round(up) * 10, uptime: up };
    $v('up').textContent = fmt1(up);
    $v('rank').textContent = RANKS.find(([min]) => up >= min)[1];
    const line = (k, n, one, many) => { $v(k).innerHTML = `<b>${n}</b> ${n > 1 ? many : one}`; };
    line('bugs', S.squashed, 'bug écrasé', 'bugs écrasés');
    line('qs', S.answered, 'question répondue', 'questions répondues');
    line('score', result.score, 'point', 'points');
    ovEnd.hidden = false;
    sfx.jingle();
    root.querySelector('[data-a=cont]').focus({ preventScroll: true });
  }
  function start() {
    audioUp();
    reset('play');
    result = null;
    ovStart.hidden = true; ovEnd.hidden = true;
  }

  // ---------- dessin ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawRoom(now) {
    let g = ctx.createLinearGradient(0, 0, 0, G.deskY);
    g.addColorStop(0, '#161d38'); g.addColorStop(1, '#25305a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, G.deskY);
    // fenêtre de nuit
    const wx = W * 0.07, wy = H * 0.2, ww = W * 0.36, wh = H * 0.25;
    g = ctx.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, '#070b1e'); g.addColorStop(1, '#1d2a5c');
    ctx.fillStyle = g; ctx.fillRect(wx, wy, ww, wh);
    for (const st of stars) {
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(now * 1.3 + st.ph));
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(wx + st.u * ww, wy + st.v * wh, st.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#F4EBD0';
    ctx.beginPath(); ctx.arc(wx + ww * 0.76, wy + wh * 0.28, wh * 0.11, 0, 7); ctx.fill();
    ctx.fillStyle = '#0c1230';
    ctx.beginPath(); ctx.arc(wx + ww * 0.76 + wh * 0.05, wy + wh * 0.25, wh * 0.1, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5b3d2a'; ctx.lineWidth = 6; ctx.strokeRect(wx, wy, ww, wh);
    ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
    // lueur de la lampe
    const lx = W * 0.84, ly = G.deskY - H * 0.12;
    g = ctx.createRadialGradient(lx, ly + 20, 0, lx, ly + 20, H * 0.42);
    g.addColorStop(0, 'rgba(255,196,120,.26)'); g.addColorStop(1, 'rgba(255,196,120,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // bureau
    g = ctx.createLinearGradient(0, G.deskY, 0, G.front);
    g.addColorStop(0, '#7a4f33'); g.addColorStop(1, COL.wood);
    ctx.fillStyle = g; ctx.fillRect(0, G.deskY, W, G.front - G.deskY);
    for (const gr of grain) {
      ctx.strokeStyle = `rgba(40,20,10,${gr.a})`; ctx.lineWidth = 1.5;
      const y = G.deskY + gr.v * (G.front - G.deskY);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * 0.3, y + 4, W * 0.6, y - 4, W, y + 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,220,170,.12)'; ctx.fillRect(0, G.deskY, W, 2);
    ctx.fillStyle = '#5e3c28'; ctx.fillRect(0, G.front, W, H - G.front);
    ctx.fillStyle = 'rgba(255,220,170,.18)'; ctx.fillRect(0, G.front, W, 2);
    // lampe
    ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W * 0.9, G.deskY + H * 0.05); ctx.lineTo(W * 0.93, G.deskY - H * 0.08); ctx.lineTo(lx + 8, ly - 6); ctx.stroke();
    ctx.fillStyle = '#2c313b'; ctx.beginPath(); ctx.ellipse(W * 0.9, G.deskY + H * 0.05, 20, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = COL.orange;
    ctx.beginPath(); ctx.moveTo(lx - 22, ly + 14); ctx.lineTo(lx - 8, ly - 10); ctx.lineTo(lx + 14, ly - 10); ctx.lineTo(lx + 24, ly + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFE3B0'; ctx.beginPath(); ctx.ellipse(lx + 1, ly + 14, 18, 4, 0, 0, 7); ctx.fill();
  }

  function drawPi(now) {
    const { px, py, pw, ph } = G;
    const off = offline(), unplugged = plugOff();
    ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(px + 5, py + 7, pw * 1.06, ph, 10); ctx.fill();
    // ports à droite (Ethernet + 2×USB)
    const port = (y, h, inner) => {
      const g = ctx.createLinearGradient(0, py + y, 0, py + y + h);
      g.addColorStop(0, '#e3e7ec'); g.addColorStop(1, '#9aa1a9');
      ctx.fillStyle = g; rr(px + pw * 0.8, py + y, pw * 0.27, h, 3); ctx.fill();
      ctx.fillStyle = inner; ctx.fillRect(px + pw * 0.97, py + y + h * 0.25, pw * 0.08, h * 0.5);
    };
    port(ph * 0.05, ph * 0.28, '#333');
    port(ph * 0.38, ph * 0.24, '#2b5fb3');
    port(ph * 0.68, ph * 0.24, '#222');
    // carte verte
    ctx.fillStyle = '#2f8a4e'; rr(px, py, pw * 0.84, ph, 8); ctx.fill();
    ctx.strokeStyle = '#1f6b3b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(180,230,160,.18)'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + pw * 0.08, py + ph * (0.3 + i * 0.12)); ctx.lineTo(px + pw * 0.26, py + ph * (0.3 + i * 0.12)); ctx.lineTo(px + pw * 0.3, py + ph * (0.26 + i * 0.12)); ctx.stroke(); }
    ctx.strokeStyle = '#d8b75a'; ctx.lineWidth = 2;
    for (const [u, v] of [[0.05, 0.1], [0.05, 0.9], [0.72, 0.1], [0.72, 0.9]]) { ctx.beginPath(); ctx.arc(px + pw * u, py + ph * v, ph * 0.04, 0, 7); ctx.stroke(); }
    // GPIO
    ctx.fillStyle = '#15171b'; ctx.fillRect(px + pw * 0.1, py + ph * 0.03, pw * 0.56, ph * 0.12);
    ctx.fillStyle = '#d8b75a';
    for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) ctx.fillRect(px + pw * (0.112 + i * 0.0275), py + ph * (0.05 + j * 0.05), 2, 2);
    // RAM
    ctx.fillStyle = '#17191d'; ctx.fillRect(px + pw * 0.62, py + ph * 0.34, pw * 0.14, ph * 0.34);
    ctx.fillStyle = '#9AA0AE'; ctx.font = `700 ${Math.max(7, ph * 0.065)}px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('4 Go', px + pw * 0.685, py + ph * 0.54);
    // ports du bas : USB-C, 2 micro-HDMI, jack
    ctx.fillStyle = '#c9ced4';
    ctx.fillRect(G.usbX - 8, py + ph - 7, 16, 9);
    ctx.fillRect(px + pw * 0.3, py + ph - 6, 13, 8); ctx.fillRect(px + pw * 0.4, py + ph - 6, 13, 8);
    ctx.fillStyle = '#15171b'; ctx.beginPath(); ctx.arc(px + pw * 0.53, py + ph - 3, 5, 0, 7); ctx.fill();
    // ventilo
    const { fanX: fx, fanY: fy, fanR: fr } = G;
    ctx.fillStyle = '#1b1d22'; rr(fx - fr - 4, fy - fr - 4, (fr + 4) * 2, (fr + 4) * 2, 5); ctx.fill();
    ctx.fillStyle = '#0d0e11'; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fill();
    if (S.fanV > 12) { ctx.fillStyle = 'rgba(120,130,150,.25)'; ctx.beginPath(); ctx.arc(fx, fy, fr * 0.92, 0, 7); ctx.fill(); }
    ctx.fillStyle = S.throttled ? '#6b4a4a' : '#4a5060';
    ctx.globalAlpha = S.fanV > 12 ? 0.55 : 1;
    for (let i = 0; i < 7; i++) {
      const a = S.fanAng + (i * Math.PI * 2) / 7;
      ctx.beginPath(); ctx.moveTo(fx, fy);
      ctx.arc(fx, fy, fr * 0.9, a, a + 0.55); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = COL.orange; ctx.beginPath(); ctx.arc(fx, fy, fr * 0.28, 0, 7); ctx.fill();
    // LED rouge (alim) et verte (activité)
    const led = (y, on, col) => {
      if (on) { ctx.fillStyle = col; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(px + pw * 0.04, y, 8, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.fillStyle = on ? col : '#333'; ctx.beginPath(); ctx.arc(px + pw * 0.04, y, 3, 0, 7); ctx.fill();
    };
    led(py + ph * 0.32, !unplugged, '#ff4a3d');
    led(py + ph * 0.44, !off && Math.sin(now * 17) + Math.sin(now * 7.3) > 0.3, '#5dff7a');
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `600 ${Math.max(8, ph * 0.075)}px ${SANS}`; ctx.textAlign = 'left';
    ctx.fillText('Raspberry Pi 4', px + pw * 0.08, py + ph * 0.92);
    if (S.shield > 0) {
      ctx.strokeStyle = `rgba(127,216,255,${0.4 + 0.3 * Math.sin(now * 8)})`; ctx.lineWidth = 3;
      rr(px - 10, py - 10, pw * 1.06 + 20, ph + 20, 16); ctx.stroke();
    }
  }

  function drawCable(now) {
    ctx.lineCap = 'round';
    if (!S.plug) {
      ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(G.usbX, G.usbY + 8); ctx.bezierCurveTo(G.usbX, G.usbY + 40, G.usbX - 60, H - 30, G.usbX - 70, H + 10); ctx.stroke();
      ctx.fillStyle = '#f4f4f4'; rr(G.usbX - 9, G.usbY, 18, 16, 4); ctx.fill();
      return;
    }
    const pp = plugPos();
    ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(pp.x, pp.y + 8); ctx.bezierCurveTo(pp.x, pp.y + 40, G.usbX - 60, H - 30, G.usbX - 70, H + 10); ctx.stroke();
    ctx.fillStyle = '#f4f4f4'; rr(pp.x - 9, pp.y - 8, 18, 18, 4); ctx.fill();
    ctx.fillStyle = '#888'; ctx.fillRect(pp.x - 5, pp.y - 13, 10, 6);
    const pulse = 0.5 + 0.5 * Math.sin(now * 10);
    ctx.strokeStyle = `rgba(240,82,79,${0.5 + 0.5 * pulse})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pp.x, pp.y, 30 + pulse * 6, 0, 7); ctx.stroke();
    if (!plugOff()) { // compte à rebours des 2 s de grâce
      const k = 1 - (S.t - S.plug.t0) / 2;
      ctx.strokeStyle = COL.gold; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(pp.x, pp.y, 42, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
    }
    ctx.font = `700 16px ${SANS}`; ctx.textAlign = 'center';
    const lbl = 'débranché ! touche la prise';
    const tw = ctx.measureText(lbl).width + 20, lx = clamp(pp.x + 10, tw / 2 + 6, W - tw / 2 - 6), ly = pp.y - 66;
    ctx.fillStyle = COL.red; rr(lx - tw / 2, ly - 16, tw, 28, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(lbl, lx, ly + 4);
  }

  function drawBug(b) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
    ctx.strokeStyle = '#1a1c24'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const w = Math.sin(b.age * 22 + i * 2) * 4;
      ctx.beginPath(); ctx.moveTo(i * 6, 0); ctx.lineTo(i * 6 + w, -15); ctx.moveTo(i * 6, 0); ctx.lineTo(i * 6 - w, 15); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(16, -3); ctx.quadraticCurveTo(24, -8, 26, -12); ctx.moveTo(16, 3); ctx.quadraticCurveTo(24, 8, 26, 12); ctx.stroke();
    ctx.fillStyle = '#20222c'; ctx.beginPath(); ctx.arc(13, 0, 7, 0, 7); ctx.fill();
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.ellipse(-2, 0, 14, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(9, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.arc(-5, -5, 2.5, 0, 7); ctx.arc(-6, 5, 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(16, -3, 2.6, 0, 7); ctx.arc(16, 3, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(17, -3, 1.2, 0, 7); ctx.arc(17, 3, 1.2, 0, 7); ctx.fill();
    ctx.restore();
  }

  function drawBubble(b, now) {
    const a = b.ans ? Math.max(0, 1 - b.ans / 0.8) : Math.min(1, b.age * 4);
    const x = b.x - b.w / 2, y = b.y - b.h / 2 - (b.ans ? b.ans * 24 : 0);
    ctx.globalAlpha = a;
    let fill = '#232838';
    if (b.gold) { const g = ctx.createLinearGradient(x, y, x + b.w, y + b.h); g.addColorStop(0, '#F6D36B'); g.addColorStop(0.5 + 0.3 * Math.sin(now * 3), '#FFF0B8'); g.addColorStop(1, '#D9A43A'); fill = g; }
    ctx.fillStyle = fill;
    rr(x, y, b.w, b.h, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(b.x - 8, y + b.h - 1); ctx.lineTo(b.x, y + b.h + 10); ctx.lineTo(b.x + 8, y + b.h - 1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = b.ans && !b.missed ? COL.green : b.gold ? '#B8862B' : 'rgba(217,119,87,.7)'; ctx.lineWidth = 2;
    rr(x, y, b.w, b.h, 14); ctx.stroke();
    ctx.textAlign = 'left';
    if (b.ans && !b.gold) {
      ctx.fillStyle = COL.green; ctx.font = `700 18px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText('✓ répondu', b.x, y + b.h / 2 + 6);
    } else {
      ctx.fillStyle = b.gold ? '#6b4a0c' : COL.orange; ctx.font = `700 12px ${SANS}`;
      ctx.fillText('PAUL', x + 14, y + 20);
      ctx.fillStyle = b.gold ? '#2a1d05' : COL.text; ctx.font = `16px ${SANS}`;
      b.lines.forEach((l, i) => ctx.fillText(l, x + 14, y + 42 + i * 21));
    }
    ctx.globalAlpha = 1;
  }

  function drawFanBtn() {
    const { btnX: x, btnY: y, btnR: r } = G, on = fanOn();
    if (S.phase === 'play' && S.T > 74 && !on) {
      ctx.strokeStyle = `rgba(217,119,87,${0.4 + 0.4 * Math.sin(S.t * 10)})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, r + 7, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = on ? COL.orange : 'rgba(22,27,48,.92)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = COL.orange; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = on ? '#16171d' : COL.text;
    for (let i = 0; i < 4; i++) {
      const a = S.fanAng * 0.8 + (i * Math.PI) / 2;
      ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.arc(x, y - 7, 14, a, a + 0.8); ctx.closePath(); ctx.fill();
    }
    ctx.font = `700 12px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('VENTILO', x, y + 25);
  }

  function drawHUD() {
    const g = ctx.createLinearGradient(0, 0, 0, 130);
    g.addColorStop(0, 'rgba(10,12,24,.85)'); g.addColorStop(1, 'rgba(10,12,24,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 130);
    const up = uptimePct();
    ctx.textAlign = 'left'; ctx.fillStyle = COL.orange; ctx.font = `700 12px ${SANS}`;
    ctx.fillText('UPTIME', 16, 20);
    ctx.fillStyle = up >= 95 ? COL.text : up >= 85 ? COL.gold : up >= 70 ? COL.orange : COL.red;
    ctx.font = `700 46px ${NUM}`; ctx.fillText(`${fmt1(up)} %`, 14, 62);
    ctx.textAlign = 'right'; ctx.fillStyle = COL.orange; ctx.font = `700 12px ${SANS}`;
    ctx.fillText('TEMPS', W - 16, 20);
    const rem = Math.max(0, Math.ceil(ROUND - S.t));
    ctx.fillStyle = rem <= 10 && S.phase === 'play' ? COL.orange : COL.text;
    ctx.font = `700 46px ${NUM}`; ctx.fillText(`${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`, W - 16, 62);
    // joueurs
    const n = S.players;
    ctx.textAlign = 'left'; ctx.font = `16px ${SANS}`;
    ctx.fillStyle = offline() ? COL.red : COL.green; ctx.beginPath(); ctx.arc(21, 84, 5, 0, 7); ctx.fill();
    ctx.fillStyle = COL.text;
    ctx.fillText(`Ender Galère · ${n} joueur${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''}`, 33, 90);
    // température
    const gy = 104, gx = 52, gw = W - gx - 74;
    ctx.fillStyle = COL.sub; ctx.font = `700 12px ${SANS}`; ctx.fillText('CPU', 16, gy + 10);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; rr(gx, gy, gw, 12, 6); ctx.fill();
    const k = clamp((S.T - 35) / (95 - 35), 0, 1);
    ctx.fillStyle = S.T >= 85 ? COL.red : S.T >= 70 ? COL.orange : S.T >= 58 ? COL.gold : COL.green;
    rr(gx, gy, Math.max(12, gw * k), 12, 6); ctx.fill();
    const mk = gx + gw * ((85 - 35) / 60);
    ctx.fillStyle = COL.text; ctx.fillRect(mk - 1, gy - 3, 2, 18);
    ctx.textAlign = 'right'; ctx.font = `700 24px ${NUM}`;
    ctx.fillStyle = S.T >= 85 ? COL.red : COL.text;
    ctx.fillText(`${Math.round(S.T)} °C`, W - 16, gy + 13);
    // combo
    if (S.combo >= 3 && S.phase === 'play') {
      ctx.textAlign = 'center'; ctx.fillStyle = COL.orange; ctx.font = `700 ${26 + Math.min(S.combo, 10)}px ${NUM}`;
      ctx.fillText(`COMBO ×${S.combo}`, W / 2, 152);
    }
  }

  function drawStatus(now) {
    if (S.phase !== 'play') return;
    const unplugged = plugOff();
    if (S.throttled) {
      ctx.fillStyle = `rgba(255,70,40,${0.12 + 0.06 * Math.sin(now * 6)})`; ctx.fillRect(0, 0, W, H);
    }
    if (offline()) {
      ctx.fillStyle = `rgba(0,0,0,${0.18 + Math.random() * 0.2})`; ctx.fillRect(0, 0, W, H);
      if (Math.random() < 0.3) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(0, Math.random() * H, W, 3 + Math.random() * 8); }
      const why = S.crash > 0 ? 'crash : reboot en cours…' : S.throttled ? 'surchauffe : ventilo !' : 'plus de courant : rebranche !';
      const y = H * 0.5;
      ctx.fillStyle = 'rgba(20,6,8,.85)'; rr(W / 2 - 130, y - 30, 260, 62, 12); ctx.fill();
      ctx.strokeStyle = COL.red; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = COL.red; ctx.font = `700 28px ${NUM}`;
      ctx.fillText('SERVEUR HORS LIGNE', W / 2, y);
      ctx.fillStyle = COL.text; ctx.font = `15px ${SANS}`; ctx.fillText(why, W / 2, y + 22);
    } else if (S.T >= 76 && !unplugged) {
      ctx.textAlign = 'center'; ctx.font = `700 16px ${SANS}`;
      ctx.fillStyle = Math.sin(now * 10) > 0 ? COL.orange : COL.text;
      ctx.fillText('⚠ ça chauffe : maintiens le ventilo', W / 2, 152 + (S.combo >= 3 ? 26 : 0));
    }
  }

  function draw(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(-S.shake, S.shake) * 0.6, rnd(-S.shake, S.shake) * 0.6);
    drawRoom(now);
    drawPi(now);
    drawCable(now);
    for (const b of S.bugs) drawBug(b);
    for (const b of S.bubbles) drawBubble(b, now);
    for (const q of S.parts) {
      ctx.globalAlpha = clamp(q.life / q.max * 1.5, 0, 1); ctx.fillStyle = q.col;
      if (q.heart) { ctx.font = `${q.size}px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText('♥', q.x, q.y); }
      else { ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (const q of S.pops) {
      ctx.globalAlpha = clamp(q.life * 2, 0, 1);
      ctx.font = `700 ${q.size}px ${SANS}`; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,12,24,.8)'; ctx.strokeText(q.text, q.x, q.y);
      ctx.fillStyle = q.col; ctx.fillText(q.text, q.x, q.y);
    }
    ctx.globalAlpha = 1;
    drawFanBtn();
    ctx.restore();
    drawStatus(now);
    drawHUD();
  }

  let raf = 0, last = performance.now(), dead = false;
  function frame(ts) {
    if (dead) return;
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)) * timeScale;
    last = ts;
    if (!document.hidden) { update(dt); draw(ts / 1000); }
    raf = requestAnimationFrame(frame);
  }

  // ---------- entrées ----------
  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function onDown(e) {
    audioUp();
    if (S.phase !== 'play') return;
    e.preventDefault();
    const { x, y } = local(e);
    if (tapAt(x, y)) return;
    if (onFan(x, y)) fanPtrs.add(e.pointerId);
  }
  function onUp(e) { fanPtrs.delete(e.pointerId); }
  function onKey(e) {
    if (S.phase !== 'play') return;
    if (e.code === 'Space') { e.preventDefault(); audioUp(); keyFan = e.type === 'keydown'; }
    else if (e.type === 'keydown' && e.key === 'Enter' && S.plug) { e.preventDefault(); const pp = plugPos(); tapAt(pp.x, pp.y); }
  }
  function onVis() { last = performance.now(); fanPtrs.clear(); keyFan = false; if (document.hidden) fanSound(false); }
  function onBlur() { fanPtrs.clear(); keyFan = false; }
  function onClick(e) {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a;
    if (act === 'play' || act === 'replay') start();
    else if (act === 'cont' && result) onEnd({ ...result });
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVis);
  root.addEventListener('click', onClick);
  const ro = new ResizeObserver(layout);
  ro.observe(root);
  layout();
  raf = requestAnimationFrame(frame);

  const handle = {
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      try { if (fanSnd) fanSnd.s.stop(); } catch (e) { /* déjà arrêté */ }
      if (master) master.disconnect();
      if (ownAc && ac) ac.close().catch(() => {});
      root.remove();
      if (ownStyle) style.remove();
    },
  };
  if (opts.debug) {
    handle.debug = {
      get state() { return S; }, get geom() { return G; },
      tap: tapAt, fan: (on) => { dbgFan = on; }, plugPos, start,
    };
  }
  return handle;
}
