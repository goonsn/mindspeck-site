// The shapes the dots take. Five come from files, the charts and the logo are worked out here.
// A shape is one block of 12 bytes per dot: place (3 x int16), a mark (int16), the way it faces (3 x int8) and its light (int8).
(() => {
  const HERE = self.document ? document.currentScript.src : self.location.href;
  const N = 28000, STEP = 12, PLACE = 16000;
  const PROJECTS = [
    ["Synth build", [44, 92, 222], [70, 70, 214]], ["The novel", [30, 126, 214], [24, 160, 204]], ["Greenhouse", [26, 168, 128], [40, 178, 96]],
    ["Night photography", [88, 92, 214], [128, 84, 206]], ["Trail running", [24, 162, 190], [30, 128, 214]], ["Spanish", [118, 206, 210], [150, 214, 190]],
    ["Bike repair", [206, 108, 58], [196, 78, 70]], ["Chess club", [54, 134, 236], [34, 176, 214]], ["Modular rack", [54, 186, 164], [96, 190, 116]], ["Unsorted", [146, 152, 160], [120, 134, 150]],
  ].map(([name, a, b]) => ({ name, a, b, many: 0, rows: [] }));
  const MONTHS = ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const part = (x) => x - Math.floor(x);

  // Both sets are halved again and again along the same directions, so neighbours stay neighbours on the way over.
  const AXES = [1, 0, 2, 0, 1, 2];
  function order(at, rows, deep = 0, out = []) {
    if (rows.length < 2) { if (rows.length) out.push(rows[0]); return out; }
    const k = AXES[deep % 6]; rows.sort((a, b) => at(a, k) - at(b, k)); const half = rows.length >> 1;
    order(at, rows.slice(0, half), deep + 1, out); return order(at, rows.slice(half), deep + 1, out);
  }

  class Block {
    constructor(buffer, unit = 1) { buffer ??= new ArrayBuffer(N * STEP); this.unit = unit; this.buffer = buffer; this.s = new Int16Array(buffer); this.b = new Int8Array(buffer); }
    at(i, k) { return this.s[i * 6 + k] / PLACE; }
    put(i, x, y, z = 0, light = 1, nx = 0, ny = 0, nz = 0, mark = 0) {
      const o = i * 6, q = i * 12; x /= this.unit; y /= this.unit; z /= this.unit; this.s[o] = x * PLACE; this.s[o + 1] = y * PLACE; this.s[o + 2] = z * PLACE; this.s[o + 3] = mark * 8000;
      this.b[q + 8] = nx * 127; this.b[q + 9] = ny * 127; this.b[q + 10] = nz * 127; this.b[q + 11] = light * 127;
    }
  }

  // The brain says which project every dot belongs to. That never changes again.
  let brain = null; const brainOrder = [];
  function learn(block) {
    brain = block; for (const p of PROJECTS) p.rows = [];
    for (let i = 0; i < N; i++) PROJECTS[Math.round(block.s[i * 6 + 3] / 800)].rows.push(i);
    PROJECTS.forEach((p) => { p.many = p.rows.length; });
  }
  const sorted = (p) => brainOrder[p] ??= order((i, k) => brain.at(i, k), PROJECTS[p].rows.slice());
  // Gives the dots of a project their places in a chart: `spots` holds x, y, z, light, nx, ny, nz, mark for each.
  function settle(block, p, spots) {
    const a = sorted(p), b = order((i, k) => spots[i][k] ?? 0, spots.map((_, i) => i));
    for (let i = 0; i < a.length; i++) block.put(a[i], ...spots[b[i % b.length]]);
  }

  // How much of each project there is in each month. Made up, like all the entries on this page.
  const share = PROJECTS.map((_, p) => { const r = random(40 + p), a = r() * 6.3, b = r() * 6.3, c = 0.35 + 0.4 * r(); return (x) => Math.max(0.16, 1 + c * Math.sin(x * 5.2 + a) + 0.34 * Math.sin(x * 11 + b)); });

  function timeline(wide, px) {
    const block = new Block(null, 4), K = 160, X = wide * 0.985, thick = PROJECTS.map(() => new Float64Array(K + 1)), all = new Float64Array(K + 1);
    PROJECTS.forEach((p, j) => { let sum = 0; for (let k = 0; k <= K; k++) sum += thick[j][k] = share[j](k / K); for (let k = 0; k <= K; k++) { thick[j][k] *= p.many / sum; all[k] += thick[j][k]; } });
    const top = Math.max(...all), labels = [], floor = all.map((v) => (0.94 * v) / top);
    PROJECTS.forEach((p, j) => {
      const sum = []; let run = 0; for (let k = 0; k <= K; k++) sum.push(run += thick[j][k]);
      const spots = [];
      for (let i = 0; i < p.many; i++) {
        const u = part(i * 0.754877666 + 0.5) * run, v = part(i * 0.569840291 + 0.5); let k = sum.findIndex((s) => s >= u); if (k < 0) k = K;
        const x = Math.min(1, Math.max(0, (k - (sum[k] - u) / thick[j][k]) / K)), h = (1.88 * thick[j][k]) / top, y = floor[k] - h * (0.035 + 0.93 * v);
        spots.push([(x * 2 - 1) * X, y, 0, 0.62 + 0.38 * Math.abs(v * 2 - 1)]);
      }
      settle(block, j, spots);
      let best = 0, most = 0; for (let k = 24; k < K - 24; k++) if (thick[j][k] > most) { most = thick[j][k]; best = k; }
      if ((1.88 * most) / top > Math.max(0.1, 40 / px[1]) && (wide > 1.2 || j < 9)) labels.push({ x: (best / K * 2 - 1) * X, y: floor[best] - (0.94 * thick[j][best]) / top, text: p.name, tag: true });
      for (let k = 0; k <= K; k++) floor[k] -= (1.88 * thick[j][k]) / top;
    });
    MONTHS.forEach((m, i) => { if (wide > 1.2 || i % 3 === 0) labels.push({ x: ((i + 0.5) / 14 * 2 - 1) * X, y: -1.05, text: m, below: true }); });
    return { block, half: [wide, 1], flat: true, gap: 0.0125 * Math.sqrt(wide), jitter: 1, labels };
  }

  // Five dots lie on every spot, so there is room to see each one.
  function table(wide, px) {
    const PILE = 5;
    const block = new Block(null, 4), small = px[0] < 560, left = (small ? 92 : 150) / px[0] * 2 * wide, W = (wide * 2 - left) / 14, H = 1.94 / 10, labels = [];
    const counts = PROJECTS.map((p, j) => { const w = MONTHS.map((_, m) => share[j]((m + 0.5) / 14)), s = w.reduce((a, b) => a + b), c = w.map((v) => Math.floor(v / s * p.many)); for (let k = 0, rest = p.many - c.reduce((a, b) => a + b); rest > 0; rest--, k++) c[k % 14]++; return c; });
    const most = Math.ceil(Math.max(...counts.flat()) / PILE), cw = W * 0.86, ch = H * 0.8, cols = Math.ceil(Math.sqrt(most * cw / ch)), gap = cw / cols, down = Math.min(gap, ch / Math.ceil(most / cols));
    PROJECTS.forEach((p, j) => {
      const spots = [], y0 = 0.94 - j * H;
      counts[j].forEach((c, m) => { for (let k = 0; k < c; k++) { const i = Math.floor(k / PILE); spots.push([-wide + left + m * W + ((i % cols) + 0.5) * gap, y0 - (Math.floor(i / cols) + 0.5) * down, 0, 0.92]); } });
      settle(block, j, spots); labels.push({ x: -wide, y: y0 - ch * 0.3, text: p.name, left: true, rule: y0 + H * 0.1 });
    });
    MONTHS.forEach((m, i) => { if (!small || i % 3 === 0) labels.push({ x: -wide + left + (i + 0.5) * W - W * 0.07, y: 1.045, text: m, above: true }); });
    return { block, half: [wide, 1], flat: true, jitter: 0, size: Math.min(gap, down) * 0.6, labels };
  }

  function planets(wide) {
    const block = new Block(null, 2), rnd = random(8), labels = [], long = Math.min(1.9, Math.max(1.05, wide * 0.95));
    PROJECTS.forEach((p, j) => {
      const sun = j === 9, r = sun ? 0.13 : 0.056 * Math.cbrt(p.many / 60), a = j * 2.39996 + 0.4, d = sun ? 0 : 0.42 + 0.58 * Math.sqrt((j + 0.6) / 9), c = [Math.cos(a) * d * long, sun ? 0 : 0.1 * Math.sin(a * 3), Math.sin(a) * d * long], spots = [], ring = j === 1 ? 0.36 : 0;
      const tilt = 0.5 + j, st = Math.sin(0.35), ct = Math.cos(0.35);
      for (let i = 0; i < p.many; i++) {
        if (part(i * 0.7549) < ring) { const q = rnd() * 6.283, R = r * (1.55 + 0.75 * Math.sqrt(rnd())); if (Math.abs(R / r - 1.95) < 0.05) { i--; continue; } const x = Math.cos(q) * R, z = Math.sin(q) * R; spots.push([c[0] + x * ct, c[1] + x * st, c[2] + z, 0.72]); continue; }
        const y = 1 - 2 * (i + 0.5) / p.many, s = Math.sqrt(1 - y * y), q = i * 2.399963, n = [Math.cos(q) * s, y, Math.sin(q) * s], loose = sun ? 1 + 0.75 * rnd() ** 5 : 1;
        const belt = 0.62 + 0.38 * Math.sin(y * (7 + j * 1.7) + 0.9 * Math.sin(n[0] * 3 + tilt) + 0.6 * Math.sin(n[2] * 4 + j)); spots.push([c[0] + n[0] * r * loose, c[1] + n[1] * r * loose, c[2] + n[2] * r * loose, sun ? 1 : belt, ...n]);
      }
      settle(block, j, spots); labels.push({ at: [c[0], c[1], c[2]], drop: r * 1.18, text: p.name });
    });
    return { block, half: [long * 1.1, (wide < 1.2 ? 1.12 : 0.6) * long], gap: 0.016, jitter: 0.6, labels, spin: 0.1, pitch: wide < 1.2 ? 1.05 : 0.42 };
  }

  const LIMBS = [[0.47, 1.09, 0.12], [-0.4, 1.08, 0.03], [0.08, 0.84, -0.63], [-0.03, 0.68, 0.71], [-0.62, 0.4, -0.46], [0.68, 0.36, -0.32], [-0.64, 0.32, 0.32], [0, 0.32, -0.01], [0.56, 0.25, 0.39]];

  // The logo: a small disc of dots for every dot in the picture.
  async function logo() {
    const text = await fetch(new URL("../assets/logo.svg", HERE)).then((r) => r.text()), at = [...text.matchAll(/M(\d+) (\d+)h0/g)].map((m) => [(m[1] - 32) / 27, (31 - m[2]) / 27]), block = new Block(), rows = order((i, k) => brain.at(i, k), Array.from({ length: N }, (_, i) => i)), spots = [];
    for (let i = 0; i < N; i++) { const [x, y] = at[i % at.length], k = Math.floor(i / at.length), r = 0.0275 * Math.sqrt((k + 0.4) / Math.ceil(N / at.length)), a = k * 2.399963; spots.push([x + Math.cos(a) * r, y + Math.sin(a) * r, 0, 1]); }
    order((i, k) => spots[i][k] ?? 0, spots.map((_, i) => i)).forEach((s, i) => block.put(rows[i], ...spots[s]));
    return { block, half: [1.02, 0.95], flat: true, jitter: 0, white: 1, size: 0.02 };
  }

  // Where the dots are before the page has opened: loose, all over the place.
  function loose() { const block = new Block(), r = random(2); for (let i = 0; i < N; i++) { const x = brain.at(i, 0), y = brain.at(i, 1), l = Math.hypot(x, y) || 1, k = 0.5 + 0.75 * r(); block.put(i, Math.max(-2, Math.min(2, x + x / l * k)), Math.max(-2, Math.min(2, y + y / l * k)), Math.max(-2, Math.min(2, brain.at(i, 2) + 1.4 * (r() - 0.5))), 0.45 * r()); } return { block, half: [1.02, 0.94], gap: 0.0155, jitter: 3 }; }

  const FILES = {
    brain: { gap: 0.0155, sway: 0.55, half: [1.02, 0.94], yaw: -0.3, pitch: 0.08, jitter: 1.05 },
    skeleton: { gap: 0.0075, sway: 0.6, half: [0.42, 1.24], yaw: 0.15, jitter: 0.85 },
    heart: { gap: 0.0165, heart: true, sway: 0.5, half: [0.98, 1.07], yaw: 0.1, jitter: 1.15, gain: 1.1 },
    cell: { gap: 0.022, half: [1.16, 1.02], yaw: -0.2, pitch: 0.12, sway: 0.4, jitter: 1.1, gain: 1.15 },
    dna: { gap: 0.0105, half: [0.8, 1.26], spin: 0.35, jitter: 0.9 },
    eye: { gap: 0.018, eye: true, half: [1.0, 1.03], jitter: 1.15, gain: 1.1 },
    tree: { gap: 0.021, wood: true, half: [1.2, 1.02], spin: 0.12, jitter: 1, gain: 1.15, labels: LIMBS.map((at, p) => ({ at, drop: -0.03, text: PROJECTS[p].name })).concat({ at: [0, -0.96, 0.35], drop: 0, text: "Unsorted" }) },
  };
  async function file(name) { const r = await fetch(`assets/shapes/${name}.bin`); if (!r.ok) throw new Error(`${name} could not be loaded`); return { block: new Block(await r.arrayBuffer()), ...FILES[name] }; }

  // Working out a chart takes a moment, so it happens in a worker: this same file, running beside the page.
  const make = { timeline, table, planets, logo };
  if (!self.document) {
    onmessage = async ({ data: { id, name, args, start } }) => {
      if (start) return learn(new Block(start));
      const f = await make[name](...args), { buffer, unit } = f.block; postMessage({ id, f: { ...f, block: null }, buffer, unit }, [buffer]);
    };
    return;
  }
  let worker = null, turn = 0; const waiting = new Map();
  function help() {
    if (worker !== null) return worker;
    try {
      worker = new Worker(HERE); worker.postMessage({ start: brain.buffer });
      worker.onmessage = ({ data: { id, f, buffer, unit } }) => { waiting.get(id).done({ ...f, block: new Block(buffer, unit) }); waiting.delete(id); };
      worker.onerror = () => { worker = false; for (const w of waiting.values()) w.done(make[w.name](...w.args)); waiting.clear(); };
    } catch { worker = false; }
    return worker;
  }
  const build = (name, ...args) => new Promise((done) => { const w = help(); if (!w) return done(make[name](...args)); waiting.set(++turn, { done, name, args }); w.postMessage({ id: turn, name, args }); });

  window.Shapes = { N, STEP, PROJECTS, file, learn, loose, build, random };
})();
