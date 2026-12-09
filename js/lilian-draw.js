// ../../../../../../../../.claude/plugins/cache/claude-team-panel/equipe-agents/0.11.0/hooks/rainbow.ts
var RAINBOW = ["#FF3B30", "#FF9500", "#FFCC00", "#34C759", "#32ADE6", "#5E5CE6", "#AF52DE"];
var STOPS = [...RAINBOW, RAINBOW[0]].map((c, i) => `<stop offset="${Math.round(i / RAINBOW.length * 1e3) / 1e3}" stop-color="${c}"/>`).join("");
var rainbowWord = (word, size = 13) => {
  const width = Math.ceil(word.length * size * 0.75);
  const height = Math.ceil(size * 1.4);
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="rb" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${width}" y2="0" spreadMethod="repeat">${STOPS}<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="${width} 0" dur="2.5s" repeatCount="indefinite"/></linearGradient></defs><text x="0" y="${size}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="${size}" font-weight="700" fill="url(#rb)">${word}</text></svg>`;
  return { source, width, height };
};

// ../../../../../../../../.claude/plugins/cache/claude-team-panel/equipe-agents/0.11.0/hooks/sky.ts
var LAT = 48.86;
var LON = 2.35;
var MIN = 6e4;
var DAY = 864e5;
var rad = (d) => d * Math.PI / 180;
var sunTimes = (t, zenith, lat = LAT, lon = LON) => {
  const d = new Date(t);
  const midnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const g = 2 * Math.PI / 365 * Math.round((midnight - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY);
  const eq = 229.18 * (75e-6 + 1868e-6 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 6918e-6 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 6758e-6 * Math.cos(2 * g) + 907e-6 * Math.sin(2 * g) - 2697e-6 * Math.cos(3 * g) + 148e-5 * Math.sin(3 * g);
  const cos = Math.cos(rad(zenith)) / (Math.cos(rad(lat)) * Math.cos(decl)) - Math.tan(rad(lat)) * Math.tan(decl);
  const ha = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
  return { rise: midnight + (720 - 4 * (lon + ha) - eq) * MIN, set: midnight + (720 - 4 * (lon - ha) - eq) * MIN };
};
var phaseAt = (t, lat = LAT, lon = LON) => {
  const sun = sunTimes(t, 90.833, lat, lon);
  const civil = sunTimes(t, 96, lat, lon);
  if (t < civil.rise || t >= civil.set) return "nuit";
  if (t < sun.rise - 10 * MIN) return "bleue";
  if (t < sun.rise + 45 * MIN) return "lever";
  if (t < sun.set - 45 * MIN) return "jour";
  if (t < sun.set + 10 * MIN) return "coucher";
  return "bleue";
};
var YELLOW = "#F2C94C";
var LOOKS = {
  lever: { sky: ["#8FB3E6", "#F6B58C"], sun: [21, 40, 5, "#FFD27A"], city: "#4A4466", lights: YELLOW, lit: 2, wall: "#2B2C42", floor: "#33344C", frame: "#3B4260", isLampOn: false, daylight: 0.04 },
  jour: { sky: ["#7FBDF0", "#B5DBF7"], sun: [42, 21, 4.5, "#FFE27A"], city: "#8A9DB8", lights: "#B9CCE0", lit: 7, wall: "#364056", floor: "#3F4A61", frame: "#4C5672", isLampOn: false, daylight: 0.09 },
  coucher: { sky: ["#E97F6E", "#FFC77A"], sun: [44, 41, 5.5, "#FFE08A"], city: "#5A3753", lights: YELLOW, lit: 4, wall: "#36293C", floor: "#3F3046", frame: "#4A3A52", isLampOn: true },
  bleue: { sky: ["#1F2C5C", "#7B5D90"], stars: 3, city: "#272B50", lights: YELLOW, lit: 6, wall: "#1E2440", floor: "#262D4A", frame: "#313A5C", isLampOn: true },
  nuit: { sky: ["#0E1626", "#101A2E"], moon: true, stars: 6, city: "#1A2540", lights: YELLOW, lit: 5, wall: "#1B2131", floor: "#232A3C", frame: "#2C3550", isLampOn: true }
};
var GREY = {
  jour: ["#7D899C", "#9AA5B6"],
  lever: ["#8A7F8F", "#AE9A98"],
  coucher: ["#8A7F8F", "#AE9A98"],
  bleue: ["#2A3150", "#46466A"],
  nuit: ["#131A28", "#1C2436"]
};
var CITY = "M13 45V37h5v-4h5v6h4v-9h6v11h5v-6h5v4h3V45z";
var ROOFS = [[13, 18, 37], [18, 23, 33], [23, 27, 39], [27, 33, 30], [33, 38, 41], [38, 43, 35], [43, 46, 39]];
var WINDOWS = [[15, 39], [20, 36], [29, 33], [30, 38], [40, 37], [35, 42.5], [24, 41.5]];
var STARS = [[20, 19, 0.9], [27, 24, 0.7], [16, 16, 0.6], [37, 16, 0.7], [48, 27, 0.6], [24, 15, 0.5]];
var FLAKES = [[16, 18], [22, 25], [28, 16], [33, 22], [40, 27], [46, 17], [19, 31], [44, 31], [30, 28], [36, 14], [25, 33], [49, 23], [14, 26], [38, 20]];
var loop = (values, dur) => `values="${values}" dur="${dur}" repeatCount="indefinite"`;
var drift = (values, dur) => `<animateTransform attributeName="transform" type="translate" ${loop(values, dur)}/>`;
var cloud = ([x, y], c) => `<g fill="${c}"><circle cx="${x}" cy="${y}" r="3.5"/><circle cx="${x + 4}" cy="${y - 1.5}" r="4.5"/><circle cx="${x + 8.5}" cy="${y}" r="3.5"/><rect x="${x}" y="${y}" width="8.5" height="3.5"/></g>`;
var rain = (c) => `<g>${drift("0 -6;0 6", "0.45s")}` + Array.from({ length: 26 }, (_, i) => `<path d="M${14 + i * 5.3 % 40} ${7 + i * 7.7 % 38}l-1.6 5" stroke="${c}" stroke-width="0.7" stroke-linecap="round"/>`).join("") + `</g>`;
var room = (s) => {
  var _a, _b, _c;
  const look = LOOKS[s.phase];
  const isDark = s.phase === "nuit" || s.phase === "bleue";
  const isCovered = s.weather !== "clair" && s.weather !== "nuages";
  const sky = s.weather === "orage" ? isDark ? ["#131A28", "#232C40"] : ["#4A5568", "#66728A"] : s.weather === "brouillard" ? isDark ? ["#1E2534", "#2A3243"] : ["#A9B4C2", "#C3CBD6"] : isCovered ? GREY[s.phase] : look.sky;
  const parts = [`<rect x="13" y="13" width="38" height="32" fill="url(#ciel)"/>`];
  if (!isCovered) {
    const stars = STARS.slice(0, s.weather === "nuages" ? Math.min(2, (_a = look.stars) != null ? _a : 0) : (_b = look.stars) != null ? _b : 0);
    parts.push(
      stars.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#F2E8C9">${i === 0 ? `<animate attributeName="opacity" ${loop("1;0.2;1", "2.6s")}/>` : ""}</circle>`).join("")
    );
    if (look.moon) parts.push(`<circle cx="43" cy="21" r="5" fill="#F2E8C9"/><circle cx="46" cy="19" r="4.4" fill="${look.sky[0]}"/>`);
    if (look.sun) {
      const [x, y, r, c] = look.sun;
      parts.push(`<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${c}" opacity="0.3"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`);
    }
  }
  if (s.weather !== "clair" && s.weather !== "brouillard") {
    const [a, b] = isDark || s.weather === "orage" ? ["#2E3750", "#283048"] : isCovered ? ["#C4CBD6", "#B3BBC8"] : s.phase === "jour" ? ["#F4F7FB", "#E9EEF5"] : ["#F6E3DA", "#F1D5C9"];
    parts.push(`<g>${drift("0 0;2.5 0;0 0", "14s")}${cloud([15, 18], a)}${cloud([34, 15], b)}</g>`);
  }
  if (s.weather === "orage")
    parts.push(
      `<g opacity="0"><animate attributeName="opacity" values="0;0;1;0;1;0;0" keyTimes="0;0.6;0.62;0.65;0.68;0.72;1" dur="6s" repeatCount="indefinite"/><rect x="13" y="13" width="38" height="32" fill="#fff" opacity="0.15"/><path d="M36 13l-5 11h4l-5 11 10-14h-4l4-8z" fill="#FFF3B0"/></g>`
    );
  parts.push(`<path d="${CITY}" fill="${look.city}"/>`);
  const lights = isCovered ? YELLOW : look.lights;
  parts.push(WINDOWS.slice(0, look.lit).map(([x, y]) => `<rect x="${x}" y="${y}" width="1.5" height="1.5" fill="${lights}" opacity="0.9"/>`).join(""));
  if (s.weather === "neige")
    parts.push(
      ROOFS.map(([a, b, top]) => `<rect x="${a}" y="${top - 1}" width="${b - a}" height="1.3" fill="#F4F7FB"/>`).join("") + `<g>${drift("0 -3;-1 3", "3s")}${FLAKES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.8" fill="#fff"/>`).join("")}</g><rect x="13" y="43.6" width="38" height="1.4" fill="#F4F7FB"/>`
    );
  if (s.weather === "pluie" || s.weather === "orage") parts.push(rain(isDark || s.weather === "orage" ? "#9FB2CF" : "#E2EAF4"));
  if (s.weather === "brouillard")
    parts.push([29, 35, 40].map((y) => `<rect x="13" y="${y}" width="38" height="3" fill="${isDark ? "#5A6378" : "#E4E9F0"}" opacity="0.45"/>`).join(""));
  const window = `<defs><linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><clipPath id="vitre"><rect x="13" y="13" width="38" height="32" rx="1"/></clipPath></defs><rect x="10" y="10" width="44" height="38" rx="3" fill="${look.frame}"/><g clip-path="url(#vitre)">${parts.join("")}</g><path d="M32 13v32M13 29h38" stroke="${look.frame}" stroke-width="2.5"/>`;
  return {
    window,
    wall: look.wall,
    floor: look.floor,
    // The lamp comes on in the evening, at night, and under a covered sky.
    isLampOn: look.isLampOn || isCovered,
    daylight: isCovered ? 0 : (_c = look.daylight) != null ? _c : 0
  };
};

// ../../../../../../../../.claude/plugins/cache/claude-team-panel/equipe-agents/0.11.0/hooks/clawd.ts
var BODY = "#D97757";
var SHADE = "#BD5F3D";
var LINE = "#9C4A2C";
var EYE = "#2B1A12";
var W = 'stroke="#fff" fill="none" stroke-linecap="round" stroke-linejoin="round"';
var loop2 = (values, dur) => `values="${values}" dur="${dur}" repeatCount="indefinite"`;
var at = (values, keyTimes, dur) => `${loop2(values, dur)} keyTimes="${keyTimes}"`;
var shift = (values, dur, keyTimes) => `<animateTransform attributeName="transform" type="translate" ${keyTimes ? at(values, keyTimes, dur) : loop2(values, dur)}/>`;
var fade = (values, keyTimes, dur) => `<animate attributeName="opacity" ${at(values, keyTimes, dur)}/>`;
var shown = (t, dur) => fade("0;0;1;1", `0;${t.toFixed(2)};${t.toFixed(2)};1`, dur);
var f = (v) => Math.round(v * 100) / 100;
var eye = (x, y) => `<rect x="${x}" y="${y}" width="3.4" height="5.6" rx="1.5" fill="${EYE}"><animate attributeName="height" ${at("5.6;5.6;0.8;5.6", "0;0.9;0.95;1", "3.4s")}/><animate attributeName="y" ${at(`${y};${y};${f(y + 2.4)};${y}`, "0;0.9;0.95;1", "3.4s")}/></rect>`;
var DRIFT = shift("0 0;0 0;0.9 0;0.9 0;-0.7 0.3;-0.7 0.3;0 0", "5.2s", "0;0.3;0.34;0.6;0.64;0.9;1");
var PONDER = "12s";
var PATIENCE = "10s";
var EYES = {
  // Looking down at the laptop.
  down: `<g>${DRIFT}${eye(-10, -24)}${eye(4, -24)}</g>`,
  // Looking at the screen, on its left.
  screen: `<g>${DRIFT}${eye(-12.5, -25)}${eye(1.5, -25)}</g>`,
  // Running along the lines.
  reading: `<g>${shift("0 0;1.4 0;0 0", "1.3s")}${eye(-12.5, -25)}${eye(1.5, -25)}</g>`,
  // Following the throw, on its right.
  right: eye(-7, -25) + eye(7.5, -25),
  // Up toward its bubble, along its walk, around, up at its raised hand, back, down at the keys, up again.
  think: `<g>${shift("-2.2 -2;-2.2 -2;2 0;2 0;-2 0;-2 0;0 -2;0 -2;-2 0;-2 0;-3 1.5;-3 1.5;-1 -2;-1 -2;-2.2 -2", PONDER, "0;0.14;0.16;0.29;0.31;0.37;0.38;0.45;0.46;0.58;0.6;0.79;0.81;0.98;1")}${eye(-8.5, -25)}${eye(5, -25)}</g>`,
  // Eyes shut, patient; then open, up at the hourglass, along its stroll, around, and shut again.
  wait: `<g>${fade("1;1;0;0;1;1", "0;0.3;0.31;0.79;0.8;1", PATIENCE)}<path d="M-11 -22h6M5 -22h6" stroke="${EYE}" stroke-width="2.2" stroke-linecap="round"/></g><g opacity="0">${fade("0;0;1;1;0;0", "0;0.3;0.31;0.79;0.8;1", PATIENCE)}<g>${shift("2.5 -2.5;2.5 -2.5;2 0;2 0;-2 0;2 -1;2 -1;-2 0;-2 0", PATIENCE, "0;0.39;0.41;0.55;0.57;0.6;0.64;0.66;1")}${eye(-9.5, -25)}${eye(4.5, -25)}</g></g>`,
  // The mascot's happy face: > <
  done: `<path d="M-11 -25.5l5 3.5-5 3.5M11 -25.5l-5 3.5 5 3.5" stroke="${EYE}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  fail: `<path d="M-11 -25l5 5m0-5l-5 5M6 -25l5 5m0-5l-5 5" stroke="${EYE}" stroke-width="2" stroke-linecap="round"/>`,
  idle: `<path d="M-11 -21q3 2.6 6 0M5 -21q3 2.6 6 0" stroke="${EYE}" stroke-width="2" fill="none" stroke-linecap="round"/>`
};
var ARM_L = `<rect x="-22" y="-23.5" width="5.5" height="7" rx="1.6" fill="${SHADE}" stroke="${LINE}"/>`;
var ARM_R = `<rect x="16.5" y="-23.5" width="5.5" height="7" rx="1.6" fill="${SHADE}" stroke="${LINE}"/>`;
var TAP = shift("0 0;0 -2.4;0 0", "0.34s");
var TAP_LATE = shift("0 -2.4;0 0;0 -2.4", "0.34s");
var LIFT = shift("0 0;0 -4;0 0;0 0", "1.6s", "0;0.12;0.32;1");
var CLICK = shift("0 0;0 0;0 -1.8;0 0;0 0", "2s", "0;0.6;0.68;0.76;1");
var steps = (spans, dur) => {
  const times = ["0"];
  const values = ["0 0"];
  for (const [a, b, step, lift, isUp] of spans) {
    times.push(a.toFixed(3));
    values.push("0 0");
    let up = isUp;
    for (let t = a + step; t < b - step / 2; t += step) {
      times.push(t.toFixed(3));
      values.push(up ? lift : "0 0");
      up = !up;
    }
    times.push(b.toFixed(3));
    values.push("0 0");
  }
  times.push("1");
  values.push("0 0");
  return `<animateTransform attributeName="transform" type="translate" additive="sum" values="${values.join(";")}" keyTimes="${times.join(";")}" dur="${dur}" repeatCount="indefinite"/>`;
};
var STROLL = 14;
var stride = (spans, isUp, dur, lift = "0 -1.8") => steps(spans.map(([a, b]) => [a, b, 0.025, lift, isUp]), dur);
var PACE = [[0.15, 0.3], [0.45, 0.58]];
var KEYS = [0.61, 0.79];
var SCRATCH = `<animateTransform attributeName="transform" type="translate" additive="sum" ${at("0 0;0 0;0 -9;0 -7;0 -9;0 -7;0 -9;0 0;0 0", "0;0.31;0.33;0.355;0.38;0.405;0.43;0.45;1", PONDER)}/>`;
var ROAM = [[0.4, 0.55], [0.65, 0.8]];
var TAPPING = [[0.05, 0.28], [0.83, 0.97]];
var THROW = `<animateTransform attributeName="transform" type="rotate" ${at("0 17 -22;30 17 -22;-75 17 -22;-75 17 -22;0 17 -22;0 17 -22", "0;0.1;0.18;0.26;0.45;1", "1.5s")}/>`;
var ICONS = {
  book: `<path d="M108 11c-1.6-1.3-3.6-1.8-5.6-1.6v8.6c2-.2 4 .3 5.6 1.6 1.6-1.3 3.6-1.8 5.6-1.6V9.4c-2-.2-4 .3-5.6 1.6zM108 11v8.6" stroke-width="1.3" ${W}/>`,
  search: `<circle cx="107" cy="13" r="3.6" stroke-width="1.9" ${W}/><path d="M109.7 15.7l3 3" stroke-width="1.9" ${W}/>`,
  pencil: `<path d="M103 19.5l1-4.2 7.2-7.2 3.2 3.2-7.2 7.2z" fill="#fff"/>`,
  code: `<path d="M104.5 10.5l-3 3.5 3 3.5M111.5 10.5l3 3.5-3 3.5M109.2 9.5l-2.4 9" stroke-width="1.7" ${W}/>`,
  terminal: `<path d="M103 10l3.6 3.6-3.6 3.6" stroke-width="1.9" ${W}/><path d="M108.4 17.4h4.8" stroke-width="1.9" ${W}/>`,
  flask: `<path d="M106 9.2h4M106.8 9.2v3.6l-3.4 5.4c-.3.6 0 1.1.7 1.1h7.8c.7 0 1-.5.7-1.1l-3.4-5.4V9.2" stroke-width="1.4" ${W}/>`,
  box: `<path d="M108 9l4.6 2.4v5.2L108 19l-4.6-2.4v-5.2zM103.4 11.4l4.6 2.4 4.6-2.4M108 13.8V19" stroke-width="1.3" ${W}/>`,
  globe: `<circle cx="108" cy="14" r="5" stroke-width="1.4" ${W}/><path d="M103 14h10M108 9c-2.6 3-2.6 7 0 10M108 9c2.6 3 2.6 7 0 10" stroke-width="1.1" ${W}/>`,
  folder: `<path d="M102.5 10.5h3.6l1.4 1.5h6v6.5h-11z" fill="#fff"/>`,
  copy: `<rect x="102.8" y="11.6" width="6.6" height="6.6" rx="1" stroke-width="1.5" ${W}/><path d="M105.6 9.4h5.8v5.8" stroke-width="1.5" ${W}/>`,
  trash: `<path d="M103.5 11.2h9M106.3 11.2V9.8h3.4v1.4M104.6 11.2l.7 7.6h5.4l.7-7.6" stroke-width="1.5" ${W}/>`,
  hourglass: `<path d="M104 9h8M104 19h8M105 9.5c0 3 6 3 6 4.5s-6 1.5-6 4.5M111 9.5c0 3-6 3-6 4.5s6 1.5 6 4.5" stroke-width="1.4" ${W}/>`,
  check: `<path d="M104 14.5l2.8 2.8 5.6-6" stroke-width="2.3" ${W}/>`,
  bang: `<path d="M108 9.2v5.8" stroke-width="2.3" ${W}/><circle cx="108" cy="18.6" r="1.3" fill="#fff"/>`,
  zzz: `<path d="M104.6 10.4h6.2l-6.2 7.2h6.2" stroke-width="1.9" ${W}/>`
};
var THOUGHT = [
  [-22, -38, 1.6, "0s"],
  [-27, -44, 2.1, "0.25s"],
  [-33, -51, 2.7, "0.5s"]
].map(
  ([x, y, r, begin]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9AA3AF" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.5s" begin="${begin}" repeatCount="indefinite"/></circle>`
).join("");
var SAY_W = 156;
var SAY_H = 46;
var SAY_ROOM_W = SAY_W - 6 - 8;
var SAY_ROOM_H = SAY_H - 6;
var CROWN = `<path d="M-7.5 -33v-7.5l3.75 3.5L0 -42l3.75 5 3.75-3.5v7.5z" fill="#F2C94C" stroke="#C9A227" stroke-width="1" stroke-linejoin="round"/>`;
var LOGO = `<path d="M34 52.5v10M29 57.5h10M30.5 54l7 7M37.5 54l-7 7" stroke="${BODY}" stroke-width="1.6" stroke-linecap="round"/>`;
var display = (fill, inner) => `<rect x="16.5" y="47.5" width="35" height="19" rx="1.5" fill="${fill}"/>${inner}`;
var ROWS = [49.4, 52.4, 55.4, 58.4, 61.4];
var bar = (x, y, w, fill, inner = "") => `<rect x="${x}" y="${y}" width="${w}" height="1.8" rx="0.9" fill="${fill}">${inner}</rect>`;
var BLINK = `<animate attributeName="opacity" values="1;0" dur="0.8s" calcMode="discrete" repeatCount="indefinite"/>`;
var caret = (x, y, fill) => `<rect x="${x}" y="${y}" width="1.3" height="2.4" fill="${fill}">${BLINK}</rect>`;
var typed = (rows, caretFill) => {
  const times = ["0"];
  const xs = [rows[0][0]];
  const starts = [];
  const lines = rows.map(([x, w, fill], i) => {
    const from = (0.02 + i * 0.14).toFixed(2);
    const to = (0.14 + i * 0.14).toFixed(2);
    if (i > 0) {
      times.push(from);
      xs.push(xs[xs.length - 1]);
      starts.push(from);
    }
    times.push(from, to);
    xs.push(x, x + w);
    return bar(x, ROWS[i], w, fill, `<animate attributeName="width" ${at(`0;0;${w};${w}`, `0;${from};${to};1`, "2.6s")}/>`);
  }).join("");
  times.push("1");
  xs.push(xs[xs.length - 1]);
  const ys = rows.map((_, i) => f(ROWS[i] - 0.3));
  return lines + `<rect x="${f(xs[xs.length - 1] + 0.6)}" y="${ys[ys.length - 1]}" width="1.3" height="2.4" fill="${caretFill}"><animate attributeName="x" ${at(xs.map((x) => f(x + 0.6)).join(";"), times.join(";"), "2.6s")}/><animate attributeName="y" values="${ys.join(";")}" keyTimes="0;${starts.join(";")}" dur="2.6s" calcMode="discrete" repeatCount="indefinite"/>${BLINK}</rect>`;
};
var page = (fill) => [30, 26, 31, 24, 29].map((w, i) => bar(18.5, ROWS[i], w, fill)).join("");
var prompt = (y) => `<path d="M18.3 ${y}l1.6 1.1-1.6 1.1" stroke="#3FB950" stroke-width="0.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
var tick = (y, t) => `<rect x="18.3" y="${y}" width="2.6" height="2.6" rx="0.6" fill="none" stroke="#8B949E" stroke-width="0.6"/><path d="M18.8 ${f(y + 1.4)}l0.8 0.8 1.6-1.9" stroke="#3FB950" stroke-width="0.9" fill="none" stroke-linecap="round" stroke-linejoin="round">${shown(t, "2.4s")}</path>`;
var LENS = `<circle r="4.2" fill="#fff" fill-opacity="0.4" stroke="${EYE}" stroke-width="1.3"/><path d="M3 3l3.4 3.4" stroke="${EYE}" stroke-width="1.8" stroke-linecap="round"/>`;
var BOX = `<rect x="-4.5" y="-4.5" width="9" height="9" rx="1" fill="#C69C6D" stroke="#8A5A3B" stroke-width="0.8"/><path d="M-4.5 -1.5h9M-1 -4.5v3" stroke="#8A5A3B" stroke-width="0.8"/>`;
var FOLDER = `<path d="M-9 -7h6.5l2 2h9.5v12h-18z" fill="#C9922B"/><rect x="-9" y="-4" width="18" height="11" rx="1.5" fill="#F2C94C"/>`;
var BALL = `<circle r="2.4" fill="#fff" stroke="#B8BEC9" stroke-width="0.6"/><path d="M-1.2 -0.6l1 0.8 1-1.1M-0.8 1.1l1.4-0.5" stroke="#B8BEC9" stroke-width="0.5" fill="none" stroke-linecap="round"/>`;
var doc = (stroke) => `<path d="M-3 -4h4.2l1.8 1.8v6.2h-6z" fill="#fff" stroke="${stroke}" stroke-width="0.6" stroke-linejoin="round"/><path d="M-1.6 -0.8h3.2M-1.6 0.9h3.2M-1.6 2.6h2" stroke="${stroke}" stroke-width="0.55" stroke-linecap="round"/>`;
var onScreen = (isCopy) => display("#F5F6F8", `<g transform="translate(34 56) scale(1.3)">${isCopy ? "" : fade("1;1;0;0;1", "0;0.1;0.1;0.95;1", "1.6s")}${doc("#9AA1AD")}</g>`);
var flight = (stroke) => [
  `<g transform="translate(13 27)"><g><animateTransform attributeName="transform" type="scale" ${at("1;1;1.14;1;1", "0;0.72;0.8;0.9;1", "1.6s")}/>${FOLDER}</g></g>`,
  `<g><animateMotion path="M34 55Q31 14 13 26" dur="1.6s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;0.1;0.75;1" calcMode="linear"/>`,
  `<g>${fade("0;0;1;1;0;0", "0;0.09;0.1;0.7;0.76;1", "1.6s")}<animateTransform attributeName="transform" type="scale" ${at("1.3;1.3;0.8;0.8", "0;0.1;0.75;1", "1.6s")}/>${doc(stroke)}</g></g>`
].join("");
var bin = (scale) => {
  const x = f(80 + 24 * scale);
  const y = f(71 - 22.5 * scale);
  return [
    `<g><animateMotion path="M${x} ${y}Q${f((x + 109) / 2)} ${f(Math.min(y, 57) - 14)} 109 57L109 64" dur="1.5s" repeatCount="indefinite" keyPoints="0;0;0.82;1;1" keyTimes="0;0.2;0.5;0.6;1" calcMode="linear"/>`,
    `<g>${fade("0;0;1;1;0;0", "0;0.19;0.2;0.58;0.6;1", "1.5s")}<animateTransform attributeName="transform" type="rotate" ${loop2("0;360", "0.5s")}/>${BALL}</g></g>`,
    `<path d="M103.6 60h10.8l-1.2 11h-8.4z" fill="#8B949E" stroke="#6E7681" stroke-width="0.8" stroke-linejoin="round"/>`,
    `<path d="M106.6 62.5v6.5M109 62.5v6.5M111.4 62.5v6.5" stroke="#6E7681" stroke-width="0.7" stroke-linecap="round"/>`,
    `<g><animateTransform attributeName="transform" type="rotate" ${at("0 115 59;0 115 59;-38 115 59;-38 115 59;0 115 59;0 115 59", "0;0.3;0.38;0.6;0.7;1", "1.5s")}/>`,
    `<rect x="102.5" y="57.8" width="13" height="2.2" rx="1" fill="#A2AAB4" stroke="#6E7681" stroke-width="0.8"/><rect x="107.2" y="56.3" width="3.6" height="1.7" rx="0.8" fill="#6E7681"/></g>`
  ].join("");
};
var SCENES = {
  code: {
    eyes: "down",
    left: TAP,
    right: TAP_LATE,
    screen: () => display(
      "#1E2230",
      typed([
        [18.5, 14, "#C792EA"],
        [21, 22, "#82AAFF"],
        [21, 17, "#C3E88D"],
        [23.5, 19, "#F78C6C"],
        [18.5, 8, "#C792EA"]
      ], "#fff")
    )
  },
  write: {
    eyes: "down",
    left: TAP,
    right: TAP_LATE,
    screen: () => display(
      "#FFFFFF",
      typed([
        [18.5, 15, "#6E7681"],
        [18.5, 30, "#B8BEC9"],
        [18.5, 27, "#B8BEC9"],
        [18.5, 31, "#B8BEC9"],
        [18.5, 14, "#B8BEC9"]
      ], "#6E7681")
    )
  },
  // A band going down the page, line by line.
  read: {
    eyes: "reading",
    left: CLICK,
    screen: (a) => display(
      "#FFFFFF",
      `<rect x="17.5" y="48.7" width="33" height="3.2" rx="1" fill="${a}" opacity="0.3"><animate attributeName="y" values="48.7;51.7;54.7;57.7;60.7" dur="3s" calcMode="discrete" repeatCount="indefinite"/></rect>${page("#C2C8D2")}`
    )
  },
  // A magnifier going over the page, a match lighting up.
  search: {
    eyes: "reading",
    right: CLICK,
    screen: (a) => display(
      "#FFFFFF",
      page("#C2C8D2") + bar(18.5, ROWS[2], 14, "#C2C8D2", `<animate attributeName="fill" ${loop2(`#C2C8D2;${a};#C2C8D2`, "1.5s")}/>`) + `<g><animateMotion path="M24 53L41 51L44 60L27 61Z" dur="3s" repeatCount="indefinite"/>${LENS}</g>`
    )
  },
  // A command typed at the prompt, its output, the prompt again.
  run: {
    eyes: "down",
    left: TAP,
    right: TAP_LATE,
    screen: () => display(
      "#0D1117",
      prompt(49.7) + bar(21.5, ROWS[0], 17, "#E6EDF3", `<animate attributeName="width" ${at("0;17;17", "0;0.3;1", "2.4s")}/>`) + [26, 20, 23].map((w, i) => bar(18.5, ROWS[i + 1], w, "#8B949E", shown(0.4 + i * 0.1, "2.4s"))).join("") + `<g>${shown(0.7, "2.4s")}${prompt(61.7)}${caret(21.5, 61.1, "#E6EDF3")}</g>`
    )
  },
  // The checks turning green one by one.
  test: {
    eyes: "screen",
    screen: () => display(
      "#0D1117",
      [18, 14, 20, 12].map((w, i) => tick(f(ROWS[i] - 0.4), 0.15 + i * 0.17) + bar(22.6, ROWS[i], w, "#8B949E")).join("") + bar(18.3, ROWS[4], 13, "#3FB950", shown(0.85, "2.4s"))
    )
  },
  // A parcel dropping onto the laptop, then its progress bar filling.
  install: {
    eyes: "screen",
    screen: (a) => display(
      "#F5F6F8",
      `<path d="M34 49.5v4.2M31.9 51.7l2.1 2.1 2.1-2.1" stroke="${a}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round">${shift("0 -0.8;0 0.8;0 -0.8", "0.8s")}</path><rect x="21" y="58" width="26" height="3" rx="1.5" fill="#DDE1E7"/><rect x="21" y="58" width="26" height="3" rx="1.5" fill="${a}"><animate attributeName="width" ${at("0;0;26;26", "0;0.45;0.95;1", "2s")}/></rect>`
    ),
    around: () => `<g transform="translate(34 40.5)"><g>${shift("0 -40;0 0;0 -2;0 0;0 0", "2s", "0;0.3;0.36;0.42;1")}${fade("0;1;1;0;0", "0;0.08;0.45;0.55;1", "2s")}${BOX}</g></g>`
  },
  // A page loading, its bar running across the top.
  browse: {
    eyes: "screen",
    left: CLICK,
    screen: (a) => display(
      "#FFFFFF",
      `<rect x="16.5" y="47.5" width="35" height="3.8" rx="1.5" fill="#E3E6EB"/>` + ["#FF5F57", "#FEBC2E", "#28C840"].map((c, i) => `<circle cx="${f(18.7 + i * 2.1)}" cy="49.4" r="0.75" fill="${c}"/>`).join("") + `<rect x="25.5" y="48.5" width="24" height="1.8" rx="0.9" fill="#fff"/><rect x="16.5" y="51.3" width="35" height="0.9" fill="${a}"><animate attributeName="width" ${at("0;35;35", "0;0.55;1", "2s")}/>${fade("1;1;0;0", "0;0.55;0.65;1", "2s")}</rect><g>${fade("0;0;1;1", "0;0.55;0.65;1", "2s")}<rect x="18.5" y="53.3" width="12" height="11" rx="1" fill="#DCE3EE"/>${[16, 13, 15, 10].map((w, i) => bar(32.5, ROWS[i + 1], w, "#C2C8D2")).join("")}</g>`
    )
  },
  move: { eyes: "screen", left: LIFT, screen: () => onScreen(false), around: () => flight("#9AA1AD") },
  copy: { eyes: "screen", left: LIFT, screen: () => onScreen(true), around: (_, a) => flight(a) },
  trash: { eyes: "right", right: THROW, around: (scale) => bin(scale) },
  work: { eyes: "down", left: TAP },
  // Pacing while it thinks, then back at the laptop: its screen wakes up while it types a few lines.
  think: {
    eyes: "think",
    walk: shift(`0 0;0 0;${STROLL} 0;${STROLL} 0;0 0;-3 0;-3 0;0 0;0 0`, PONDER, "0;0.15;0.3;0.45;0.58;0.61;0.79;0.82;1"),
    legs: [true, false, true, false].map((isUp) => stride(PACE, isUp, PONDER)),
    left: steps([...PACE.map(([a, b]) => [a, b, 0.025, "0 -1", false]), [...KEYS, 0.014, "0 -2.4", true]], PONDER),
    right: steps([...PACE.map(([a, b]) => [a, b, 0.025, "0 -1", true]), [...KEYS, 0.014, "0 -2.4", false]], PONDER) + SCRATCH,
    screen: () => LOGO + `<g opacity="0">${fade("0;0;1;1;0;0", `0;0.6;${KEYS[0]};${KEYS[1]};0.8;1`, PONDER)}${display(
      "#1E2230",
      typed([
        [18.5, 14, "#C792EA"],
        [21, 22, "#82AAFF"],
        [21, 17, "#C3E88D"],
        [18.5, 8, "#C792EA"]
      ], "#fff")
    )}</g>`
  },
  // Waiting: a foot tapping, then a stroll down the desk and back.
  wait: {
    eyes: "wait",
    walk: shift(`0 0;0 0;${STROLL} 0;${STROLL} 0;0 0;0 0`, PATIENCE, "0;0.4;0.55;0.65;0.8;1"),
    legs: [
      stride(ROAM, true, PATIENCE),
      stride(ROAM, false, PATIENCE),
      stride(ROAM, true, PATIENCE),
      steps(
        [
          [...TAPPING[0], 0.03, "0 -1.6", true],
          ...ROAM.map(([a, b]) => [a, b, 0.025, "0 -1.8", false]),
          [...TAPPING[1], 0.03, "0 -1.6", true]
        ],
        PATIENCE
      )
    ],
    left: stride(ROAM, false, PATIENCE, "0 -1"),
    right: stride(ROAM, true, PATIENCE, "0 -1")
  },
  done: { eyes: "done" },
  fail: { eyes: "fail" },
  idle: { eyes: "idle" }
};
var FRAME = { x: -4, y: -18, w: 146, h: 118 };
var FLOOR = 88;
var ROOM_DESK = `<rect x="2" y="71" width="138" height="7" rx="3" fill="#8A5A3B"/><rect x="2" y="71" width="138" height="2" rx="1" fill="#A36D49"/><rect x="8" y="78" width="4" height="14" fill="#6B4430"/><rect x="130" y="78" width="4" height="14" fill="#6B4430"/>`;
var LAMP_LIGHT = `<path d="M116 45L86 71h44z" fill="#F2C94C" opacity="0.12"/>`;
var lamp = (isOn) => `<rect x="126" y="68.5" width="12" height="2.5" rx="1.2" fill="#5B6378"/><path d="M132 69L128 44L120 40" stroke="#5B6378" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M111 42l9-7 6 5-9 7z" fill="#7C859B"/><circle cx="116" cy="44.5" r="1.8" fill="${isOn ? "#FFE9A8" : "#8B93A5"}"/>`;
var clawd = (o) => {
  var _a, _b, _c, _d, _e, _f, _g, _h;
  const scene = SCENES[o.pose];
  const cy = f(71 - 20 * o.scale);
  const rx = f(31 * o.scale);
  const ry = f(27 * o.scale);
  const halo = !o.glow ? "" : o.glow === "rainbow" ? `<defs><linearGradient id="rb" gradientUnits="userSpaceOnUse" x1="${f(80 - rx)}" y1="${cy}" x2="${f(80 + rx)}" y2="${cy}">${STOPS}<animateTransform attributeName="gradientTransform" type="rotate" from="0 80 ${cy}" to="360 80 ${cy}" dur="3s" repeatCount="indefinite"/></linearGradient><radialGradient id="halo"><stop offset="0.35" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="fade"><ellipse cx="80" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#halo)"/></mask></defs><ellipse cx="80" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#rb)" mask="url(#fade)"><animate attributeName="opacity" ${loop2("0.55;1;0.55", "1.8s")}/></ellipse>` : `<defs><radialGradient id="halo"><stop offset="0.35" stop-color="${o.glow}" stop-opacity="0.85"/><stop offset="1" stop-color="${o.glow}" stop-opacity="0"/></radialGradient></defs><ellipse cx="80" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#halo)"><animate attributeName="opacity" ${loop2("0.45;1;0.45", "1.8s")}/></ellipse>`;
  const isBusy = !["wait", "done", "fail", "idle"].includes(o.pose);
  const bob = isBusy ? shift("0 0;0 -1.2;0 0", "1.1s") : o.pose === "idle" ? shift("0 0;0 0.8;0 0", "3s") : "";
  const legs = [-14, -9, 5.4, 10.4].map((x2, i) => {
    var _a2, _b2;
    return `<g>${(_b2 = (_a2 = scene.legs) == null ? void 0 : _a2[i]) != null ? _b2 : ""}<rect x="${x2}" y="-7.5" width="3.6" height="7.5" rx="1" fill="${SHADE}"/></g>`;
  }).join("");
  const walk = (_a = scene.walk) != null ? _a : "";
  const claude = [
    `<g>${walk}<g transform="translate(80 71) scale(${o.scale})"><g>${bob}`,
    legs,
    `<g>${(_b = scene.left) != null ? _b : ""}${ARM_L}</g>`,
    `<g>${(_c = scene.right) != null ? _c : ""}${ARM_R}</g>`,
    `<rect x="-17" y="-33" width="34" height="26" rx="4" fill="${BODY}" stroke="${LINE}" stroke-width="1.2"/>`,
    `<rect x="-14" y="-31" width="11" height="3" rx="1.5" fill="#fff" fill-opacity="0.28"/>`,
    `<ellipse cx="-12.5" cy="-15.5" rx="2.6" ry="1.5" fill="#F4A08A" opacity="0.75"/><ellipse cx="12.5" cy="-15.5" rx="2.6" ry="1.5" fill="#F4A08A" opacity="0.75"/>`,
    EYES[scene.eyes],
    o.isLead ? CROWN : "",
    o.pose === "think" ? THOUGHT : "",
    `</g></g></g>`
  ].join("");
  const laptop = [
    `<rect x="14" y="45" width="40" height="25" rx="3" fill="#CDD2DB" stroke="#9AA1AD" stroke-width="1.2"/>`,
    (_e = (_d = scene.screen) == null ? void 0 : _d.call(scene, o.accent)) != null ? _e : LOGO,
    `<rect x="10" y="68.5" width="50" height="3" rx="1.5" fill="#B3B9C5"/>`
  ].join("");
  const pulse = isBusy ? `<animate attributeName="r" ${loop2("9;10.2;9", "1.4s")}/>` : "";
  const sway = o.pose === "wait" ? `<animateTransform attributeName="transform" type="rotate" ${at("0 108 14;0 108 14;180 108 14", "0;0.75;1", "2s")}/>` : o.pose === "idle" ? shift("0 0.6;0 -0.9;0 0.6", "2.4s") : "";
  const badge = o.icon ? `<circle cx="108" cy="14" r="9" fill="${o.accent}">${pulse}</circle><g>${sway}${ICONS[o.icon]}</g>` : "";
  const glow = walk && halo ? `<g>${walk}${halo}</g>` : halo;
  const around = (_g = (_f = scene.around) == null ? void 0 : _f.call(scene, o.scale, o.accent)) != null ? _g : "";
  if (!o.room) {
    const desk = `<rect x="2" y="71" width="116" height="7" rx="3" fill="#8A5A3B"/><rect x="2" y="71" width="116" height="2" rx="1" fill="#A36D49"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" id="${o.pose}">${glow}${desk}${claude}${laptop}${around}${badge}</svg>`;
  }
  const sky = (_h = o.sky) != null ? _h : { phase: "nuit", weather: "clair" };
  const r = room(sky);
  const { x, y, w, h } = FRAME;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="300" height="${Math.round(300 * h / w)}" id="${o.pose}">`,
    `<defs><clipPath id="cadre"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath></defs><g clip-path="url(#cadre)">`,
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${r.wall}"/><rect x="${x}" y="${FLOOR}" width="${w}" height="${y + h - FLOOR}" fill="${r.floor}"/>`,
    r.daylight ? `<path d="M4.7 19.5h34.2L70 100H30z" fill="#fff" opacity="${r.daylight}"/>` : "",
    // The window's own drawing (sky.ts), set in the top left corner.
    `<g transform="translate(-7 -21) scale(0.9)" data-moment="${sky.phase}" data-meteo="${sky.weather}">${r.window}</g>`,
    glow,
    r.isLampOn ? LAMP_LIGHT : "",
    ROOM_DESK,
    // Behind Claude: it walks in front of the lamp when it strolls to the end of the desk.
    lamp(r.isLampOn),
    claude,
    laptop,
    around,
    badge,
    `</g></svg>`
  ].join("");
};
export {
  RAINBOW,
  STOPS,
  clawd,
  phaseAt,
  rainbowWord,
  room,
  sunTimes
};
