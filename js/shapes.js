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

  // The planets of the app: the same grounds, made by the same sums from the same numbers.
  const TAU = Math.PI * 2, noise = (() => {
    const r = random(11), p = Uint8Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    const P = Uint8Array.from({ length: 512 }, (_, i) => p[i & 255]), fade = (t) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
    const grad = (h, x, y, z) => { const u = (h & 15) < 8 ? x : y, v = (h & 15) < 4 ? y : (h & 15) === 12 || (h & 15) === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
    return (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const u = fade(x), v = fade(y), w = fade(z), A = P[X & 255] + (Y & 255), B = P[(X + 1) & 255] + (Y & 255);
      const a = P[A & 511] + (Z & 255), b = P[(A + 1) & 511] + (Z & 255), c = P[B & 511] + (Z & 255), d = P[(B + 1) & 511] + (Z & 255), row = (k, z) => mix(mix(grad(P[(a + k) & 511], x, y, z), grad(P[(c + k) & 511], x - 1, y, z), u), mix(grad(P[(b + k) & 511], x, y - 1, z), grad(P[(d + k) & 511], x - 1, y - 1, z), u), v);
      return mix(row(0, z), row(1, z - 1), w);
    };
  })();
  // How thick the specks lie at each spot, how many of them are pale, and how high the ground is.
  function ground(look, rnd) {
    const o = [rnd() * 50, rnd() * 50, rnd() * 50], n = (p, k, d = 0) => noise(p[0] * k + o[0] + d, p[1] * k + o[1], p[2] * k + o[2] - d);
    const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, rough = (p, k) => n(p, k) + 0.5 * n(p, k * 2.1, 9) + 0.25 * n(p, k * 4.3, 21);
    const some = (count, lo, hi) => Array.from({ length: count }, () => { const y = 1.7 * rnd() - 0.85, q = Math.sqrt(1 - y * y), a = rnd() * TAU; return { c: [q * Math.cos(a), y, q * Math.sin(a)], r: lo + (hi - lo) * rnd() ** 2.2 }; });
    const away = (p, c) => Math.acos(Math.max(-1, Math.min(1, p[0] * c[0] + p[1] * c[1] + p[2] * c[2])));
    // Bands blown about by the wind, with a storm. The first of them also wears a ring.
    if (look < 2) {
      const bands = look ? 13 : 9, storm = [0.62, -0.32, 0.72], many = Array.from({ length: 3 }, () => rnd() * TAU);
      return (p) => {
        const s = away([p[0], p[1] * 1.7 + 0.22, p[2]], storm), spin = Math.exp(-((s / 0.3) ** 2)), y = p[1] + 0.05 * rough([p[0], p[1] * 3, p[2]], 2.2) + 0.09 * spin * Math.sin(s * 30);
        const w = 0.5 + 0.3 * Math.sin(y * bands + many[0]) + 0.2 * Math.sin(y * bands * 2.3 + many[1]) + 0.1 * Math.sin(y * bands * 5.1 + many[2]), eye = look ? step(0.2, 0.1, s) : 0;
        return { thick: 0.1 + 0.85 * step(0.25, 0.8, w) * (1 - eye), pale: 0.7 * eye + 0.16 * step(0.9, 1.05, w), up: 0 };
      };
    }
    // Craters: a dark floor, a bright rim, and rays from the youngest.
    if (look === 2) {
      const pits = some(46, 0.05, 0.36);
      return (p) => {
        let floor = 0, rim = 0, ray = 0;
        for (const [i, q] of pits.entries()) { const d = away(p, q.c) / (q.r * (1 + 0.12 * n(p, 6, i))); if (d < 1) { floor = Math.max(floor, step(1, 0.78, d)); rim *= step(0.6, 1, d); } rim = Math.max(rim, Math.exp(-(((d - 1.02) / 0.1) ** 2))); if (i < 3 && d > 1 && d < 3.4) ray = Math.max(ray, (1 - (d - 1) / 2.4) * step(0.25, 0.6, n(p, 9, i))); }
        return { thick: Math.max(0.12, 0.42 + 0.35 * rough(p, 2.4)) * (1 - 0.8 * floor) + 0.55 * rim, pale: 0.28 * rim + 0.2 * ray, up: 0.018 * rim - 0.02 * floor };
      };
    }
    // Land and sea, with ice at both ends.
    if (look === 3) return (p) => {
      const h = rough(p, 1.7) + 0.08, land = step(0.02, 0.07, h), shore = Math.exp(-(((h - 0.045) / 0.028) ** 2)), ice = step(0.8, 0.88, Math.abs(p[1]) + 0.12 * n(p, 5));
      return { thick: (0.08 + land * (0.5 + 0.5 * step(0.1, 0.5, h)) + 0.35 * shore) * (1 - ice), pale: 0.85 * ice + 0.05 * shore, up: 0.02 * land * Math.max(0, h) };
    };
    // A cracked crust that glows along the breaks.
    if (look === 4) return (p) => {
      const q = [p[0] + 0.12 * n(p, 4, 3), p[1] + 0.12 * n(p, 4, 7), p[2] + 0.12 * n(p, 4, 13)], a = Math.abs(n(q, 2.3)), e = Math.abs(n(q, 4.6, 31)), crack = Math.max(Math.exp(-((a / 0.035) ** 2)), 0.65 * Math.exp(-((e / 0.045) ** 2)));
      return { thick: 0.2 + 0.18 * rough(p, 5) + 0.75 * crack, pale: 0.3 * crack ** 3, up: -0.012 * crack };
    };
    // Marble: long folds that swirl into one another.
    if (look === 5) return (p) => {
      const a = 1.5 * n(p, 1.5, 4), e = 1.5 * n(p, 1.5, 17), w = Math.sin(9 * (n([p[0] + a, p[1] + e, p[2] - a], 1.1) + 0.35 * p[1])) * 0.5 + 0.5;
      return { thick: 0.06 + 0.9 * w ** 1.8, pale: 0.2 * step(0.93, 1, w), up: 0 };
    };
    // Spots of every size.
    if (look === 6) {
      const dots = some(70, 0.06, 0.24);
      return (p) => { let k = 0, ring = 0; for (const q of dots) { const d = away(p, q.c) / (q.r * (1 + 0.3 * n(p, 5))); k = Math.max(k, step(1, 0.82, d)); ring = Math.max(ring, Math.exp(-(((d - 0.45) / 0.12) ** 2))); } return { thick: 0.13 + 0.85 * k * (1 - 0.65 * ring), pale: 0.05 * k, up: 0.01 * k }; };
    }
    // Streaks of cloud over a deep sea.
    return (p) => {
      const t = p[1] * 2.6, x = p[0] * Math.cos(t) - p[2] * Math.sin(t), z = p[0] * Math.sin(t) + p[2] * Math.cos(t), cloud = step(0.12, 0.42, rough([x * 0.8, p[1] * 2.6, z * 0.8], 2.1)), h = step(0.05, 0.2, rough(p, 2.6));
      return { thick: (0.3 + 0.42 * h) * (1 - 0.8 * cloud), pale: 0.62 * cloud, up: 0.012 * cloud };
    };
  }

  // Where the app puts these ten projects, in a wide room and in a tall one: across, up, towards you, how big, and which ground.
  const SKY = [
    [[0.417, -0.019, -0.376, 0.2, 3], [-0.55, 0.001, -0.307, 0.191, 0], [-0.614, 0.004, 0.665, 0.184, 1], [0.058, 0.005, 0.707, 0.184, 2], [-0.114, -0.019, -0.774, 0.177, 4], [0.565, -0.019, 0.645, 0.163, 5], [0.972, 0.017, 0.082, 0.144, 7], [-1.048, -0.017, -0.07, 0.143, 6], [0.855, 0.018, -0.862, 0.118, 3], [0, 0, 0, 0.1]],
    [[-0.213, 0.003, 0.043, 0.098, 3], [0.205, -0.009, 0.123, 0.093, 0], [-0.04, -0.001, 0.393, 0.09, 1], [0.027, -0.001, -0.307, 0.09, 2], [-0.241, -0.006, -0.347, 0.086, 4], [0.323, 0.007, -0.199, 0.079, 5], [-0.444, 0.003, 0.07, 0.07, 7], [-0.27, -0.005, 0.389, 0.07, 6], [0.442, -0.008, 0.221, 0.058, 3], [0, 0, 0, 0.049]].map(([x, y, z, r, k]) => [x * 1.9, y * 1.9, z * 1.9, r * 1.9, k]),
  ];
  function planets(wide, px) {
    const tall = wide < 1.2, sky = SKY[tall ? 1 : 0], block = new Block(null, 2), rnd = random(8), labels = [], fine = [], unit = 2, grounds = [];
    const dir = () => { const y = 1 - 2 * rnd(), q = Math.sqrt(1 - y * y), a = rnd() * TAU; return [q * Math.cos(a), y, q * Math.sin(a)]; }, all = sky.reduce((s, [, , , r]) => s + r * r, 0), room = Math.round(Math.min(110000, Math.max(60000, px[0] * px[1] * 0.16)));
    PROJECTS.forEach((p, j) => {
      const [x, y, z, r, look] = sky[j], put = (q, l) => [x + q[0] * l, y + q[1] * l, z + q[2] * l], spots = [], more = Math.round(room * r * r / all); labels.push({ at: [x, y, z], drop: r * 1.14, text: p.name });
      if (j === 9) {
        // A pale sun, with its light thinning out around it.
        const speck = (i) => { const far = i % 11 < 4; return [...put(dir(), r * (far ? 1 + 0.75 * rnd() ** 3.2 : 1)), far ? 0.42 : 0.8, 0, 0, 0, 1]; };
        for (let i = 0; i < p.many; i++) spots.push(speck(i)); for (let i = 0; i < more * 1.4; i++) fine.push([j, speck(i)]); return settle(block, j, spots);
      }
      const at = grounds[look] ??= ground(look, random(40 + look)), turn = rnd() * TAU, ct = Math.cos(turn), st = Math.sin(turn), lean = (rnd() - 0.5) * 0.9, roll = (rnd() - 0.5) * 0.5, cl = Math.cos(lean), sl = Math.sin(lean), cr = Math.cos(roll), sr = Math.sin(roll);
      const tip = ([a, b, c]) => { const e = a * cl - b * sl, f = a * sl + b * cl; return [e, f * cr - c * sr, f * sr + c * cr]; };
      const skin = () => { for (;;) { const q = dir(), s = at(q), t = rnd(); if (t >= s.pale + s.thick) continue; const n = tip([q[0] * ct - q[2] * st, q[1], q[0] * st + q[2] * ct]); return [...put(n, r * (1 + s.up)), 0.62 + 0.38 * rnd(), ...n, t < s.pale ? 1 : 0]; } };
      const ring = () => { for (;;) { const a = rnd() * TAU, q = 1.38 + 0.78 * rnd(); if ((q > 1.74 && q < 1.82) || rnd() > 0.45 + 0.55 * Math.sin(q * 46) ** 2) continue; return [...put(tip([q * Math.cos(a), 0.012 * (rnd() - 0.5), q * Math.sin(a)]), r), 0.35 + 0.3 * rnd(), 0, 0, 0, rnd() < 0.12 ? 1 : 0]; } };
      for (let i = 0; i < p.many; i++) spots.push(look === 0 && i % 10 < 4 ? ring() : skin()); settle(block, j, spots);
      for (let i = 0; i < more; i++) fine.push([j, skin()]); if (look === 0) for (let i = 0; i < more * 0.7; i++) fine.push([j, ring()]);
      for (let i = 0; i < more * 0.05; i++) fine.push([j, [...put(dir(), r * (1.01 + 0.14 * rnd() ** 2)), 0.3, 0, 0, 0, 0]]);
      // The way it goes round the sun.
      const R = Math.hypot(x, z); for (let i = 0, k = Math.round(R * TAU * (tall ? 110 : 190)); i < k; i++) { const a = (i / k) * TAU; fine.push([j, [R * Math.cos(a), 0, R * Math.sin(a), 0.2, 0, 0, 0, 1]]); }
    });
    // Mixed, so that a weaker computer can leave out the last part of all of them alike.
    for (let i = fine.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [fine[i], fine[k]] = [fine[k], fine[i]]; }
    const rows = [...sky.map(([x, y, z, r], j) => [j, [x, y, z, 0, 0, 0, 0, r * (j === 9 ? 0.9 : 0.955)]]), ...fine], data = new ArrayBuffer(rows.length * 16), s = new Int16Array(data), b = new Int8Array(data), u = new Uint8Array(data);
    rows.forEach(([j, [x, y, z, l, nx, ny, nz, mark]], i) => { s.set([x / unit * PLACE, y / unit * PLACE, z / unit * PLACE, mark * 8000], i * 8); b.set([nx * 127, ny * 127, nz * 127, l * 127], i * 16 + 8); u.set([j, rnd() * 256, rnd() * 240, rnd() * 256], i * 16 + 12); });
    return { block, fine: { data, n: rows.length, bodies: 10, size: tall ? 0.0023 : 0.0029 }, half: tall ? [1.0, 0.98] : [1.25, 0.83], gap: 0.009, jitter: 0.6, labels, spin: 0.06, yaw: -0.12, pitch: tall ? 1.24 : 0.68, ball: true, pale: true, gain: 1.05 };
  }

  const LIMBS = [[0.47, 1.09, 0.12], [-0.4, 1.08, 0.03], [0.08, 0.84, -0.63], [-0.03, 0.68, 0.71], [-0.62, 0.4, -0.46], [0.68, 0.36, -0.32], [-0.64, 0.32, 0.32], [0, 0.32, -0.01], [0.56, 0.25, 0.39]];

  // The logo: a small disc of dots for every dot in the picture.
  async function logo() {
    const text = await fetch(new URL("../assets/logo.svg", HERE)).then((r) => { if (!r.ok) throw new Error("logo could not be loaded"); return r.text(); }), at = [...text.matchAll(/M(\d+) (\d+)h0/g)].map((m) => [(m[1] - 32) / 27, (31 - m[2]) / 27]), block = new Block(), rows = order((i, k) => brain.at(i, k), Array.from({ length: N }, (_, i) => i)), spots = [];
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
      // The logo is fetched, and that can fail. The page has to hear of it, or it would wait for ever.
      let f; try { f = await make[name](...args); } catch (e) { return postMessage({ id, failed: e.message }); } const { buffer, unit } = f.block; postMessage({ id, f: { ...f, block: null }, buffer, unit }, f.fine ? [buffer, f.fine.data] : [buffer]);
    };
    return;
  }
  let worker = null, turn = 0; const waiting = new Map();
  function help() {
    if (worker !== null) return worker;
    try {
      worker = new Worker(HERE); worker.postMessage({ start: brain.buffer });
      worker.onmessage = ({ data: { id, f, buffer, unit, failed } }) => { const w = waiting.get(id); waiting.delete(id); if (!w) return; if (failed) w.fail(new Error(failed)); else w.done({ ...f, block: new Block(buffer, unit) }); };
      worker.onerror = () => { worker = false; for (const w of waiting.values()) w.done(make[w.name](...w.args)); waiting.clear(); };
    } catch { worker = false; }
    return worker;
  }
  const build = (name, ...args) => new Promise((done, fail) => { const w = help(); if (!w) return done(make[name](...args)); waiting.set(++turn, { done, fail, name, args }); w.postMessage({ id: turn, name, args }); });

  window.Shapes = { N, STEP, PROJECTS, Block, file, learn, loose, build, random };
})();
