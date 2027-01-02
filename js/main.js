(() => {
  const S = window.SITE, $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];

  // Names and links come from config.js.
  $$("[data-name]").forEach((e) => { e.textContent = S.name; });
  $$("[data-link]").forEach((e) => { if (S[e.dataset.link]) e.href = S[e.dataset.link]; });
  $$("[data-version]").forEach((e) => { e.textContent = S.version; }); $$("[data-size]").forEach((e) => { e.textContent = S.sizes[e.dataset.size]; });

  // What you are on decides which download comes first. An iPad says it is a Mac, but a Mac has no touch screen.
  const root = document.documentElement, ua = navigator.userAgent, here = /iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : /Android/i.test(ua) ? "android" : /Mac/.test(ua) ? "mac" : /Linux|X11|CrOS/.test(ua) ? "linux" : "windows";
  root.dataset.here = here;
  { const get = $("[data-get]"), size = $("[data-get-size]"), says = $("[data-get-says]"), all = (t) => `<a href="#download">${t}</a>`;
    if (S.sizes[here]) { get.href = S[here]; get.textContent = `Download for ${{ windows: "Windows", mac: "Mac", android: "Android" }[here]}`; size.textContent = `Version ${S.version}, ${S.sizes[here]}.`; $(`[data-for="${here}"] .line`).className = "solid"; }
    if (here === "mac") says.innerHTML = `For Apple chips. ${all("Older Mac, Windows or Android?")}`;
    if (here === "android") says.innerHTML = `Free. Also for ${all("Windows and Mac")}.`;
    if (here === "linux") { get.href = S.source; get.textContent = "See the source"; size.textContent = "There is no ready-made Linux version."; says.innerHTML = `The app runs on ${all("Windows, Mac and Android")}.`; }
    if (here === "ios") {
      $("[data-see]").remove();
      const url = "https://mindspeck.com/"; size.textContent = "There is no iPhone or iPad app."; says.innerHTML = `Mindspeck runs on ${all("Windows, Mac and Android")}.`;
      if (navigator.share) { get.href = "#download"; get.textContent = "Send the link to your computer"; get.onclick = (e) => { e.preventDefault(); navigator.share({ title: S.name, url }).catch(() => {}); }; } else { get.href = "#app"; get.textContent = "See the app"; }
    } }

  // A long way down the page is not scrolled through, or every shape on the way would be fetched.
  document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'), to = a && $(a.getAttribute("href")); if (!to || Math.abs(to.getBoundingClientRect().top) < innerHeight * 3) return; root.style.scrollBehavior = "auto"; setTimeout(() => { root.style.scrollBehavior = ""; }, 60); });

  // Films play only while you can see them.
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const seen = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => { if (!isIntersecting) v.pause(); else if (!calm.matches && !v.dataset.held && !v.dataset.wait) v.play().catch(() => {}); }), { threshold: 0.25 });
  // Their first pictures are fetched a little before that. An upright phone gets a film of its own where there is one.
  const tall = matchMedia("(max-width: 760px) and (orientation: portrait)").matches, soon = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => { if (isIntersecting) { v.poster = `assets/media/${v.dataset.poster}.webp`; soon.unobserve(v); } }), { rootMargin: "120% 0px" });
  $$("video").forEach((v) => {
    if (tall && v.dataset.phone) { v.dataset.poster = v.dataset.phone; v.width = 412; v.height = 892; v.classList.add("upright"); $("source", v).src = `assets/media/${v.dataset.phone}.mp4`; v.load(); }
    v.controls = false; soon.observe(v); seen.observe(v); const b = v.parentElement.querySelector("button"); if (v.dataset.steps) steps(v, () => (tall ? v.dataset.phoneSteps : v.parentElement.offsetWidth < 480 ? v.dataset.lowSteps : v.dataset.steps).split("|")); if (!b) return;
    const say = () => { b.textContent = v.paused ? "Play" : "Pause"; b.setAttribute("aria-label", `${v.paused ? "Play" : "Pause"} the film: ${v.getAttribute("aria-label")}`); };
    b.hidden = false; b.onclick = () => { if (v.paused) { delete v.dataset.held; v.play(); } else { v.dataset.held = 1; v.pause(); } }; v.addEventListener("play", say); v.addEventListener("pause", say); say();
  });

  // The moments of a film: press one to go there. A red line shows how far it is.
  function steps(v, says) {
    const all = says(), row = document.createElement("div"), at = all.map((s) => +s.split(" ")[0]), bars = all.map((s, i) => { const b = document.createElement("button"), bar = document.createElement("i"); b.type = "button"; b.textContent = s.slice(s.indexOf(" ") + 1); b.append(bar); b.onclick = () => { delete v.dataset.held; const go = () => { v.currentTime = at[i] + 0.05; draw(); }; if (v.readyState) go(); else { v.addEventListener("loadedmetadata", go, { once: true }); if (calm.matches) v.load(); } if (!calm.matches) v.play().catch(() => {}); else v.preload = "auto"; }; row.append(b); return bar; });
    row.className = "steps"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Moments in the film"); v.parentElement.append(row); addEventListener("resize", () => says().forEach((s, i) => { row.children[i].firstChild.data = s.slice(s.indexOf(" ") + 1); }));
    const draw = () => { const now = v.currentTime, end = v.duration || 1e9; bars.forEach((b, i) => { const stop = at[i + 1] ?? end; b.style.transform = `scaleX(${now < at[i] || (!now && !v.played.length) ? 0 : now >= stop ? 1 : (now - at[i]) / (stop - at[i])})`; }); if (!v.paused) requestAnimationFrame(draw); }; v.addEventListener("play", draw); v.addEventListener("seeked", draw);
  }

  // You are here.
  const rail = $(".rail"), spots = $$("[data-label]"), ticks = spots.map((s) => { const a = document.createElement("a"); a.href = `#${s.id}`; a.innerHTML = `<span>${s.dataset.label}</span><i></i>`; rail.append(a); return a; });
  const here2 = document.createElement("b"), bar = $(".top"); here2.setAttribute("aria-hidden", "true"); rail.append(here2); let marked = -1, hush = 0;
  // Where shapes share one place, the next one counts from the middle of the change.
  const mark = () => {
    let k = 0; spots.forEach((s, i) => { if (s.getBoundingClientRect().top <= V * (stack && shared(s) ? (i === 1 ? -0.1 : -0.35) : 0.5)) k = i; }); bar.style.setProperty("--p", (scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4)); if (k === marked) return; if (marked >= 0) { rail.classList.add("says"); clearTimeout(hush); hush = setTimeout(() => rail.classList.remove("says"), 1500); }
    marked = k; here2.style.transform = `translateY(${k * 24}px)`; ticks.forEach((a, i) => (i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  }, shared = (s) => s.classList.contains("stage") && !!s.previousElementSibling?.classList.contains("stage");

  let canvas = $("#dots"); const { PROJECTS, N } = window.Shapes, { turnX, turnY, times, apply } = window.Dots;
  let gfx; try { if (/[?&]still\b/.test(location.search)) throw 0; gfx = new window.Dots.Dots(canvas); } catch { if (!canvas.getContext("2d")) { const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh; } gfx = new window.Dots.Still(canvas); }
  const quiet = () => calm.matches || gfx.still, tone = () => { root.classList.toggle("calm", !!quiet()); root.classList.toggle("by-hand", !!gfx.still); }; tone(); calm.addEventListener("change", () => { tone(); if (calm.matches && window.Motion) { const m = window.Motion; m.off(); measure(); } });

  const stages = $$(".stage").map((el) => ({ el, pin: $(".pin", el), text: $(".text", el), slot: $(".slot", el), name: el.dataset.shape, id: el.id, top: 0, high: 0, box: [0, 0, 1, 1] }));
  let stack = false; const CHARTS = stages.findIndex((s) => s.name === "chart"), LAST = stages.length - 1, shapes = new Map(), under = new Map();
  let V = 1, W = 1, ratio = 1, level = 0, projects = null, chart = "timeline", wish = chart, old = null;

  const measure = () => {
    const was = [V, W, stack].join(), y = scrollY; V = canvas.offsetHeight; W = document.documentElement.clientWidth; share();
    ratio = Math.min(devicePixelRatio || 1, level === 0 ? 2 : level === 1 ? 1.5 : 1); gfx.size(W, V, ratio);
    for (const s of stages) { s.top = s.el.getBoundingClientRect().top + scrollY; s.high = s.el.offsetHeight; const p = s.pin.getBoundingClientRect(), b = s.slot.getBoundingClientRect(); s.box = [b.left - p.left, b.top - p.top, b.width, b.height]; }
    // Where something else lies between two shapes, the shape goes along with its own part of the page.
    stages.forEach((s, i) => { s.after = i === LAST || stages[i + 1].top > s.top + s.high + 2; s.before = i > 0 && stages[i - 1].after; });
    // From where to where the page is scrolled while one shape turns into the next. In a shared place the words of both stand still meanwhile.
    stages.forEach((s, i) => { const [a, b] = !stack ? [-1, 0] : i === LAST ? [-0.8, -0.12] : s.before ? [-0.4, 0.3] : i === 1 ? [-0.25, 0.45] : [0, 0.7]; s.a = s.top + a * V; s.b = s.top + b * V; });
    for (const [k, f] of shapes) if (f.wide && stale(f)) void makeChart(k);
    // After a reload the browser puts the page back by itself, and it knows the place in pixels.
    if (back && !touched) { if (Math.abs(scrollY - y) > 1) { root.style.scrollBehavior = "auto"; scrollTo(0, y); root.style.scrollBehavior = ""; } }
    else if (spot && ([V, W, stack].join() !== was || performance.now() - sizedAt < 500)) { const [from, to] = span(spot.i); root.style.scrollBehavior = "auto"; scrollTo(0, from + spot.part * (to - from)); root.style.scrollBehavior = ""; }
    mark();
  };
  // What you were reading stays there when the window changes its size or a phone is turned: which part it was, and how far into it.
  let spot = null, sizedAt = -1e9, touched = false; const back = performance.getEntriesByType("navigation")[0]?.type !== "navigate";
  function span(i) {
    const s = stages.find((s) => s.el === spots[i]); if (!s) { const r = spots[i].getBoundingClientRect(), y = r.top + scrollY - V / 2; return [y, y + r.height]; }
    const k = stages.indexOf(s); return [k === 0 ? 0 : s.before ? s.top - V / 2 : s.b, s.after ? s.top + s.high - V / 2 : stages[k + 1].a];
  }
  const keep = () => { if (performance.now() - sizedAt < 500) return; if (scrollY < 5) { spot = null; return; } const [from, to] = span(marked); spot = { i: marked, part: Math.max(0, Math.min(1, (scrollY - from) / (to - from))) }; };
  // The shapes share one place when there is GSAP to change the words, and when every text fits the window.
  function share() {
    const on = !!window.Motion && !quiet() && stages.slice(0, LAST).every((s) => s.pin.offsetHeight <= V + 2); if (on === stack) return;
    stack = on; root.classList.toggle("stack", on); window.Motion?.stack(on); latch = null; for (const s of stages) { s.shown = null; s.pin.style.removeProperty("--in"); }
    window.Motion?.refresh();
  }
  const stale = (f) => Math.abs(f.wide - wide()) > 0.01 || f.px !== stages[CHARTS].box[2];
  const wide = () => { const b = stages[CHARTS].box; return Math.min(8, b[2] / b[3]); };

  // Tries until it works, with a pause after each time it doesn't.
  async function patient(get, stumble) {
    for (let i = 0; ; i++) try { return await get(); } catch (e) { console.warn(e.message); stumble?.(); await new Promise((go) => { setTimeout(go, [1000, 3000, 8000][Math.min(i, 2)]); addEventListener("online", go, { once: true }); }); }
  }
  // Shapes are fetched one at a time: the one you are looking at, then the next, then the one before.
  const coming = new Set(); let busy = false;
  async function near() {
    if (busy || !projects) return; const k = Math.round(along()), s = [k, k + 1, k - 1, k + 2, k - 2, k + 3].map((j) => stages[j]).find((s, i) => s && !ready(stages.indexOf(s)) && !coming.has(s.name)); if (!s) { if (stack && k === CHARTS) ahead(); return; }
    const free = () => { busy = false; void near(); }; busy = true; coming.add(s.name); let first = true;
    await patient(() => want(s.name), () => { if (first) { first = false; free(); } }); coming.delete(s.name); if (first) free();
  }
  // The other charts are made while you look at the first, so none has to be waited for.
  let ahead = () => { ahead = () => {}; void kinds.reduce((one, b) => one.then(() => makeChart(b.dataset.kind)), Promise.resolve()); };
  async function want(name) {
    if (shapes.has(name)) return;
    if (name === "chart") return makeChart(chart);
    if (name === "brain2") { shapes.set(name, { ...shapes.get("brain"), yaw: 0.8, pitch: 0.42, sway: 0.35 }); return; }
    const f = name === "logo" ? await window.Shapes.build("logo") : await window.Shapes.file(name); if (!shapes.has(name)) shapes.set(name, gfx.load(f)); wake();
  }
  // A chart fits the window. After a resize the old one stays until the new one is there.
  async function makeChart(name) {
    if (name === "tree") return patient(() => want("tree"));
    const now = shapes.get(name); if (now && !stale(now)) return;
    const b = stages[CHARTS].box, w = wide(), f = await window.Shapes.build(name, w, [b[2], b[3]]); f.wide = w; f.px = b[2];
    if (stale(f)) return makeChart(name); const before = shapes.get(name); shapes.set(name, gfx.load(f)); if (before) gfx.free(before); wake();
  }

  // Which way things are turned. Dragging adds to it.
  let time = 0, drag = null; const own = { yaw: 0, pitch: 0, vy: 0, vp: 0 }, ptr = { x: 0, y: 0, on: false, at: -1e9 }, look = { yaw: 0, pitch: 0 };
  const shapeAt = (k) => k === "loose" ? shapes.get("loose") : k === "old" ? shapes.get(old) : shapes.get(stages[k].name === "chart" ? chart : stages[k].name);
  const slotOf = (k) => stages[k === "loose" ? 0 : k === "old" ? CHARTS : k === "now" ? Math.round(pos) : k];
  function pose(k, slot = slotOf(k)) {
    if (k === "now") return { shape: now, m: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1, off: [0, 0] };
    const f = shapeAt(k), [x, y, w, h] = slot.box, hs = h / V, ws = w / V, scale = f.flat && f.wide ? hs : Math.min(hs / f.half[1], ws / f.half[0]) * 0.965, still = quiet();
    let m; if (f.flat) m = [scale, 0, 0, 0, scale, 0, 0, 0, scale];
    else { const yaw = (f.yaw ?? 0) + (still ? 0 : (f.spin ?? 0) * time + (f.sway ?? 0) * Math.sin(time * 0.2)) + (f.eye ? own.yaw * 0.6 : own.yaw), pitch = (f.pitch ?? 0) + own.pitch; m = times(turnX(pitch), turnY(yaw)).map((v) => v * scale); }
    const r = slot.pin.getBoundingClientRect().top, hang = (r < 0 && slot.after) || (r > 0 && slot.before) ? r : 0;
    const lift = f.lift ?? [0, 0]; return { shape: f, m, scale, off: [(x + w / 2 - W / 2) / (V / 2) - lift[0] * scale, (V / 2 - y - h / 2 - hang) / (V / 2) - lift[1] * scale] };
  }

  // Where the page is, as a number: 2.4 is almost halfway from the third shape to the fourth.
  const along = () => { const y = scrollY; let k = 0; while (k < LAST && y >= stages[k + 1].b - 1) k++; const n = stages[k + 1]; return k + (n ? Math.max(0, Math.min(1, (y - n.a) / (n.b - n.a))) : 0); };
  const firm = (f) => Math.max(0, Math.min(1, (f - 0.08) / 0.84));
  // While the page moves, the change follows it. Once it rests, the change goes on by itself to a whole shape, in the direction you were going, so you never look at half of one.
  let latch = null, moved = 0, way = 1, lastY = scrollY;
  function aimed() {
    const at = along(), k = Math.floor(at), raw = k + firm(at - k); if (!stack) return raw;
    if (latch !== null && Math.abs(raw - latch) >= 1) latch = null; const f = raw - k;
    if (latch === null && f > 0 && performance.now() - moved > 240) latch = way > 0 ? k + (f > 0.12 ? 1 : 0) : k + (f < 0.88 ? 0 : 1); return latch ?? raw;
  }
  const rode = () => { const d = scrollY - lastY; lastY = scrollY; if (!d) return; moved = performance.now(); way = Math.sign(d); if (latch !== null && (latch - along()) * way <= 0) latch = null; };
  // Which words are there: those of the whole shape you see or are about to see.
  function speak(now) {
    if (!stack) return; const g = aimed(), k = Math.round(g), still = Math.abs(g - k) < 0.28, sure = !projects || away || (Math.abs(pos - k) < 0.3 && !(trans && trans.b !== k && trans.b !== "now"));
    stages.slice(0, LAST).forEach((s, i) => { const riding = s.before && scrollY < s.b; window.Motion.words(i, riding || (i === k && still && sure) || (s.after && i === k && scrollY >= s.b && (!projects || away || (pos > i - 0.3 && !(trans && trans.b < i)))), way > 0, now); });
    kindAt();
  }
  // Staying with the charts goes through all four. One you press yourself stays until you move on to the next.
  let passed = 0, later = 0;
  function kindAt() { const s = stages[CHARTS], k = Math.max(0, Math.min(kinds.length - 1, Math.floor((scrollY - s.b) / (V * 0.7)))); if (k === passed) return; passed = k; clearTimeout(later); later = setTimeout(() => choose(kinds[k].dataset.kind), 90); }
  // `trans` is a morph that runs on its own clock. It starts from where the dots are, also when they are between two shapes.
  let pos = 0, trans = null, now = null, frozen = null, since = 0, away = false;
  const ready = (k) => { const n = stages[k].name; return shapes.has(n === "chart" ? chart : n); };

  function step(dt, gap) {
    const goal = aimed();
    void near();
    const plain = quiet(), aim = Math.round(goal); since += dt;
    // Nobody saw the last part of the way: the shape that belongs here is simply there.
    if (away && ready(aim)) { away = false; const done = trans?.done; if (!trans || typeof trans.b === "number") { trans = null; pos = aim; done?.(); return goal; } }
    // Scrolled past a whole shape, or on to another one while on the way: straight there from here, without passing through the others.
    if (!plain && frozen && since > 0.12 && ready(aim) && (trans ? trans.t < 0.22 && typeof trans.b === "number" && Math.abs(goal - trans.b) > 0.75 && aim !== trans.b : Math.abs(goal - pos) > 1)) {
      const rest = !trans && pos === Math.round(pos), done = trans?.done; if (!rest) { const f = gfx.freeze(...frozen, window.Shapes.Block); f.buffer = now?.buffer; now = gfx.load(f); }
      trans = { a: rest ? pos : "now", b: aim, t: 0, long: rest ? 0.8 : 0.7, done }; since = 0; return goal;
    }
    // Well on the way to a shape that has already been passed: finish it, only quicker, so that what you see is always a whole shape.
    if (trans) { trans.t += Math.min(0.12, gap) / trans.long * (trans.next ? 2.2 : typeof trans.b === "number" && aim !== trans.b ? 1.7 : 1); if (trans.t >= 1) { const { b, done } = trans; if (typeof b === "number") pos = b; trans = null; done?.(); } return goal; }
    if (Math.abs(goal - pos) > 1) { if (plain && ready(aim) && aim !== Math.round(pos)) trans = { a: Math.round(pos), b: aim, t: 0, long: 0.3 }; if (!ready(aim) || trans || !plain) return goal; }
    const far = goal - pos; let next = pos + (quiet() ? far : Math.sign(far) * Math.min(Math.abs(far) * (1 - Math.exp(-dt * 7)), dt * 2.2)); if (Math.abs(goal - next) < 0.0004) next = goal;
    if (next > pos && Math.ceil(next) <= LAST && !ready(Math.ceil(next))) next = Math.min(next, Math.floor(pos)); if (next < pos && !ready(Math.floor(next))) next = pos; pos = next; return goal;
  }

  // Words fade before the next shape arrives, so they never lie on it.
  function words() { if (stack) return speak(); stages.forEach((s, i) => { const r = s.pin.getBoundingClientRect().top / V, o = r > 0 ? 1 - (r - 0.06) / 0.4 : 1 + (r + 0.04) / 0.3; const v = Math.max(0, Math.min(1, (s.after && r < 0) || (s.before && r > 0) ? 1 : o)).toFixed(3); if (s.shown !== v) { s.shown = v; s.pin.style.setProperty("--in", v); } }); }

  // Labels of the charts.
  const board = $(".labels"); let written = "";
  function labels(v, on) {
    board.style.opacity = on ? 1 : 0; if (!v || !on && !written) return; const f = v.shape, key = chart + (f.wide ?? "") + V;
    if (written !== key && on) {
      written = key; board.textContent = ""; board.className = `labels ${chart}`; f.nodes = null;
      f.nodes = (f.labels ?? []).map((l) => { const e = document.createElement("span"); e.textContent = l.text; e.className = l.tag ? "tag" : l.left ? "left" : l.above ? "above" : l.below ? "below" : "tag bare"; if (l.x !== undefined) { e.style.left = `${(l.x / f.half[0] * 0.5 + 0.5) * 100}%`; e.style.top = `${(0.5 - l.y * 0.5) * 100}%`; } board.append(e); if (l.rule !== undefined) { const r = document.createElement("hr"); r.style.top = `${(0.5 - l.rule * 0.5) * 100}%`; board.append(r); } return e; });
    }
    if (!on || !f.nodes || !f.labels[0].at) return;
    // Names of things in space move along with them. Of two that would overlap, the nearer one stays.
    const b = stages[CHARTS].box, hang = Math.min(0, stages[CHARTS].pin.getBoundingClientRect().top), kept = [];
    f.labels.map((l, i) => { const p = apply(v.m, ...l.at), w = 1 - p[2] / 5.2; return { e: f.nodes[i], z: p[2], x: (p[0] / w + v.off[0]) * V / 2 + W / 2 - b[0], y: V / 2 - ((p[1] - l.drop * v.scale) / w + v.off[1]) * V / 2 - b[1] - hang + 3 }; }).sort((p, q) => q.z - p.z).forEach((p) => {
      p.w = p.e.wide ??= p.e.offsetWidth; const clash = kept.some((q) => Math.abs(p.x - q.x) < (p.w + q.w) / 2 && Math.abs(p.y - q.y) < 20) || (f.wood && p.z < -0.12 * v.scale); if (!clash) kept.push(p);
      p.e.style.transform = `translate(-50%, 0) translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; p.e.style.opacity = clash ? 0 : 1;
    });
  }

  // Pointing at a dot shows what it stands for.
  const tag = $(".entry"), ring = $(".ring"), SAY = window.ENTRIES; let hit = -1, shown = null;
  function pick(v) {
    if (!ptr.on || drag?.far || !v || v.shape.name === "logo" || v.shape.white) return -1; const k = v.shape.block, m = v.m, u = k.unit / 16000, H = V / 2, px = (ptr.x - W / 2) / H - v.off[0], py = (V / 2 - ptr.y) / H - v.off[1], R = 13 / H; let best = 1e9, who = -1;
    const s = k.s, b = k.b, flat = v.shape.flat;
    for (let i = 0; i < N; i++) {
      const o = i * 6, x = s[o] * u, y = s[o + 1] * u, z = s[o + 2] * u, Z = m[2] * x + m[5] * y + m[8] * z, w = 1 - Z / 5.2, dx = (m[0] * x + m[3] * y + m[6] * z) / w - px; if (dx > R || dx < -R) continue; const dy = (m[1] * x + m[4] * y + m[7] * z) / w - py; if (dy > R || dy < -R) continue;
      if (!flat) { const q = i * 12; if (m[2] * b[q + 8] + m[5] * b[q + 9] + m[8] * b[q + 10] < 0) continue; }
      const d = dx * dx + dy * dy - Z * 0.0006; if (d < best) { best = d; who = i; }
    }
    return who;
  }
  function tell(v) {
    if (hit < 0 || !v) { if (shown !== null) { tag.hidden = ring.hidden = true; shown = null; } return; }
    const k = v.shape.block, p = apply(v.m, k.at(hit, 0) * k.unit, k.at(hit, 1) * k.unit, k.at(hit, 2) * k.unit), w = 1 - p[2] / 5.2, x = (p[0] / w + v.off[0]) * V / 2 + W / 2, y = V / 2 - (p[1] / w + v.off[1]) * V / 2;
    if (shown !== hit) { shown = hit; const j = projects[hit], all = SAY[j], [kind, day, text] = all[hit % all.length]; $("b", tag).textContent = PROJECTS[j].name; $("small", tag).textContent = `${kind}, ${day}`; $("p", tag).textContent = text; $("i", tag).style.background = `rgb(${PROJECTS[j].a.map((c) => Math.min(255, c * 1.15 | 0))})`; tag.hidden = ring.hidden = false; tag.w = tag.offsetWidth; tag.h = tag.offsetHeight; }
    ring.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; const s = slotOf(Math.round(pos)).slot.getBoundingClientRect(); let l = x + 18, high = y - 14, low = V - 12;
    // With no room beside the dot, as on a phone, the entry goes below or above it. It stays off the words next to the shape.
    if (l + tag.w > Math.min(W - 16, s.right + 24)) l = x - 18 - tag.w;
    if (l < Math.max(8, s.left - 24)) { l = Math.max(s.left, Math.min(s.right - tag.w, x - tag.w / 2)); low = s.bottom; high = y + 16 + tag.h <= low || y - 16 - tag.h < 64 ? y + 16 : y - 16 - tag.h; }
    tag.style.transform = `translate(${Math.round(l)}px, ${Math.round(Math.max(narrow.matches ? 60 : 72, Math.min(low - tag.h, high)))}px)`;
  }

  // Projects you can light up.
  let hot = -1, picked = -1, over = -1, hotK = 0; const list = $(".projects"), pressed = () => { $$("button", list).forEach((e, k) => e.setAttribute("aria-pressed", k === picked)); wake(); };
  PROJECTS.slice(0, 9).forEach((p, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.innerHTML = `<i style="background:rgb(${p.a.map((c) => Math.min(255, c * 1.15 | 0))})"></i>${p.name}`; b.onclick = () => { if (word.value) { word.value = ""; search(); } picked = picked === i ? -1 : i; pressed(); }; b.onpointerenter = (e) => { if (e.pointerType === "mouse") { over = i; wake(); } }; b.onpointerleave = () => { over = -1; wake(); }; list.append(b); });

  // Searching the made-up entries. The dots that have the word light up, and one of them opens.
  const word = $("#word"), told = $(".find p"), next = $("[data-next]"), offer = [...told.childNodes]; let found = [], turn = 0, aim = null, held = -1; const narrow = matchMedia("(max-width: 760px) and (orientation: portrait)"), thumb = matchMedia("(hover: none)"); // a keyboard on the glass would cover the brain
  function search() {
    if (!projects) return; const plain = (t) => t.toLowerCase().replace(/’/g, "'"), q = plain(word.value.trim()), hits = SAY.map((all, j) => all.map(([, , text]) => q.length > 1 && plain(`${PROJECTS[j].name} ${text}`).includes(q))), lit = new Uint8Array(N), of = SAY.map(() => []); found = []; turn = 0;
    for (let i = 0; i < N; i++) { const h = hits[projects[i]]; if (h[i % h.length]) { lit[i] = 1; of[projects[i]].push(i); found.push(i); } }
    const rows = of.map((o, j) => (o.length ? j : -1)).filter((j) => j >= 0), names = rows.length > 4 ? [`${rows.length} projects`] : rows.map((j) => PROJECTS[j].name); next.hidden = found.length < 2;
    if (q.length < 2) told.replaceChildren(...offer); else told.textContent = rows.length ? `${found.length.toLocaleString("en")} dots in ${names.length < 2 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`}` : `Nothing here mentions “${word.value.trim()}”`;
    // One from each project, in turn. On a phone from the upper half, so the entry has room below it.
    const brain = shapes.get("brain").block;
    found = rows.length ? Array.from({ length: rows.length * 4 }, (_, k) => { let o = of[rows[k % rows.length]]; if (narrow.matches) { const up = o.filter((i) => brain.at(i, 1) > 0.15); if (up.length) o = up; } return o[Math.floor(o.length * (0.37 + 0.618 * k) % o.length)]; }) : [];
    seek = q.length > 1; if (seek) { gfx.find(lit); if (picked >= 0) { picked = -1; pressed(); } } show();
  }
  let seek = false;
  function show() {
    held = found.length ? found[turn++ % found.length] : -1; ptr.on = false; aim = null;
    if (held >= 0) { const f = shapes.get("brain"), k = f.block; aim = Math.atan2(-k.at(held, 0), k.at(held, 2)); } wake();
  }
  word.oninput = search; next.onclick = show; $(".find").onsubmit = (e) => { e.preventDefault(); if (thumb.matches) word.blur(); show(); }; word.onkeydown = (e) => { if (e.key === "Escape") { word.value = ""; search(); } };
  $$("[data-word]").forEach((b) => { b.onclick = () => { word.value = b.dataset.word; search(); if (!thumb.matches) word.focus({ preventScroll: true }); }; });

  // The heart: 62 beats on an ordinary day, up to 1.7 times as many on a full one.
  const day = $("#day"), beat = $("#beat"), said = $("#written"); let bpm = 62, thump = 0;
  const pace = () => { const n = +day.value, x = n / 12; bpm = 62 * (x < 1 ? 0.9 + 0.1 * x : 1 + 0.7 * (1 - Math.exp(-(x - 1) / 2))); said.textContent = n === 1 ? "1 entry" : `${n} entries`; beat.textContent = `${Math.round(bpm)} beats a minute`; day.style.setProperty("--at", `${n / day.max * 100}%`); }; day.oninput = pace; pace();

  // Charts.
  const kinds = $$(".kinds button"); kinds.forEach((b) => { b.onclick = () => choose(b.dataset.kind); });
  // The one pressed last counts, also when an earlier one takes longer to come.
  function choose(name) {
    if (name === wish) return; wish = name; kinds.forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === name)); $("#kind-says").textContent = $(`[data-kind="${name}"]`).dataset.says; measure();
    const go = async () => { wake(); await makeChart(name); if (wish !== name || chart === name) return; if (trans) { trans.next = true; trans.done = go; return; } old = chart; chart = name; if (Math.round(pos) === CHARTS && !quiet()) trans = { a: "old", b: CHARTS, t: 0, long: 1.3 }; wake(); };
    if (trans) { trans.next = true; trans.done = go; } else void go();
  }

  let last = 0, dim = 1, count = 0, costs = [], least = 0, rose = false, steady = 0, running = false; const stats = (window.__dots = { frames: 0, get level() { return level; }, get pos() { return pos; }, get ratio() { return ratio; } });
  const visible = () => stages.some((s) => scrollY + V > s.top && scrollY < s.top + s.high);
  function frame(now) {
    running = false; if (document.hidden || !projects) return; const see = visible(); canvas.style.visibility = see ? "visible" : "hidden"; if (!see) { away = true; tell(null); void near(); return; }
    const gone = (now - last) / 1000, dt = Math.min(0.05, last ? gone : 0.016); last = now; if (!quiet()) time += dt;
    const goal = step(dt, Math.max(dt, gone)); words(); dim += ((ready(Math.round(goal)) && (trans || wish === chart || Math.round(goal) !== CHARTS) ? 1 : 0.2) - dim) * (quiet() ? 1 : 1 - Math.exp(-dt * 6));
    if (!drag) { own.yaw += own.vy * dt; own.pitch += own.vp * dt; const f = Math.exp(-dt * 2.6); own.vy *= f; own.vp *= f; own.pitch *= Math.exp(-dt * 0.7); }
    if (aim !== null) { if (drag) aim = null; else { const f = shapes.get("brain2"), to = Math.abs(pos - 1) > 0.6 ? 0 : aim - (f?.yaw ?? 0) - (quiet() ? 0 : (f?.sway ?? 0) * Math.sin(time * 0.2)), off = Math.atan2(Math.sin(to - own.yaw), Math.cos(to - own.yaw)); own.vy = 0; own.yaw += off * (quiet() ? 1 : 1 - Math.exp(-dt * 4)); } } own.pitch = Math.max(-1.1, Math.min(1.1, own.pitch));
    let a, b, t; if (trans) { t = trans.t; t = trans.a === "now" ? t * (2 - t) : t * t * (3 - 2 * t); a = pose(trans.a); b = pose(trans.b); } else { const k = Math.min(LAST, Math.floor(pos)), f = pos - k; t = f; a = pose(k, stages[k].after && k < LAST && stages[k + 1].pin.getBoundingClientRect().top < V ? stages[k + 1] : undefined); b = f > 0 ? pose(k + 1) : a; }
    let fade = dim; if (quiet() && t > 0 && t < 1) { fade = Math.abs(2 * t - 1); t = t < 0.5 ? 0 : 1; }
    const at = !trans && (t === 0 || t === 1) ? (t ? b : a) : null, here = trans ? -1 : Math.round(pos);
    hot = over >= 0 ? over : seek ? 10 : picked; const hotter = hot >= 0 && Math.abs(pos - 1) < 0.5 && !trans ? 1 : 0; if (hot < 0) hot = frame.hot ?? -1; else frame.hot = hot; hotK += (hotter - hotK) * (quiet() ? 1 : 1 - Math.exp(-dt * 8));
    const secs = 60 / bpm; thump = quiet() ? 0 : (thump + dt / secs) % 1;
    { const e = slotOf(stages.findIndex((s) => s.name === "eye")), fresh = ptr.at > now - 6000 || ptr.on, dx = fresh ? ptr.x - e.box[0] - e.box[2] / 2 : Math.sin(time * 0.7) * 160 + Math.sin(time * 1.9) * 60, dy = fresh ? ptr.y - e.box[1] - e.box[3] / 2 : Math.sin(time * 0.53) * 90, lim = (v) => Math.max(-0.4, Math.min(0.4, v * 0.75)); const q = gfx.still || (quiet() && !fresh) ? 0 : quiet() ? 1 : 1 - Math.exp(-dt * 9); look.yaw += (lim(Math.atan2(dx, V * 0.5)) - look.yaw) * q; look.pitch += (lim(Math.atan2(dy, V * 0.5)) - look.pitch) * q; }
    const how = [a, b, t, { time, fade, hot, hotK, stir: 1, pupil: 1, gaze: times(turnY(look.yaw), turnX(look.pitch)), secs, thump: thump * secs }]; if (gfx.still || ++count % (steady > 3 ? 60 : 12) || !weigh(gfx.timed(...how))) gfx.draw(...how); frozen = how;
    const chartOn = at && here === CHARTS; labels(at, !!chartOn && wish === chart); hit = at && here < CHARTS + 1 ? (ptr.moved ? pick(at) : hit) : -1; ptr.moved = false; if (at && !ptr.on) hit = here === 1 && seek ? held : -1; tell(at);
    stats.frames++;
    const move = !quiet() || trans || Math.abs(goal - pos) > 0.0004; if (move) again();
  }
  // On a weak computer: fewer pixels first, then fewer dots. Only the drawing counts, so a browser that is held back keeps its good picture.
  // Says if the picture it was given may stay. After a change the dots have to be drawn once more.
  function weigh(ms) {
    if (ms > 14) steady = 0; costs.push(ms); if (costs.length < 5) return true; const best = Math.min(...costs); costs = []; stats.ms = best;
    // A step up that turned out to be too much is not tried again.
    if (best > 14 && level < 4) { level++; if (rose) least = level; rose = false; } else if (best < 4 && level > least) { level--; rose = true; } else { rose = false; steady++; return true; }
    steady = 0; gfx.level = level; gfx.passes = level < 1 ? 3 : level < 3 ? 2 : 1; gfx.share = level < 4 ? 1 : 0.6; measure(); return false;
  }
  const again = () => { if (!running) { running = true; requestAnimationFrame(frame); } }, wake = () => { if (!running) last = 0; again(); };

  let rested = 0; addEventListener("scroll", () => { rode(); mark(); keep(); if (stack) { speak(); clearTimeout(rested); rested = setTimeout(() => { speak(); wake(); }, 260); } wake(); }, { passive: true });
  // A link to one part lands there also when the page was still being put together.
  const land = () => { if (touched || back || location.hash.length < 2) return; root.style.scrollBehavior = "auto"; document.getElementById(location.hash.slice(1))?.scrollIntoView(); root.style.scrollBehavior = ""; };
  for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, () => { touched = true; }, { once: true, passive: true });
  if (document.readyState === "complete") setTimeout(land); else addEventListener("load", () => setTimeout(land, 60));
  // With the Tab key you can reach words that are not there yet. The page goes to them.
  $("main").addEventListener("focusin", (e) => { const s = stack && stages.find((s) => s.text.contains(e.target)); if (!s || !s.text.classList.contains("away")) return; root.style.scrollBehavior = "auto"; scrollTo(0, s.b + V * 0.05); root.style.scrollBehavior = ""; });
  document.addEventListener("visibilitychange", wake); calm.addEventListener("change", wake);
  let sized = 0; new ResizeObserver(() => { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => { measure(); wake(); }); }).observe(document.body); addEventListener("resize", () => { touched = true; sizedAt = performance.now(); measure(); wake(); });
  addEventListener("pointermove", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); ptr.on = e.target === canvas && (e.pointerType === "mouse" || !!drag); ptr.moved = true; if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.far = true; const k = 3.2 / Math.min(W, V); own.yaw += dx * k; if (e.pointerType === "mouse") own.pitch += dy * k; own.vy = dx * k * 40; own.vp = e.pointerType === "mouse" ? dy * k * 40 : 0; drag.x = e.clientX; drag.y = e.clientY; } if (quiet()) wake(); }, { passive: true });
  canvas.addEventListener("pointerdown", (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; own.vy = own.vp = 0; if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId); ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); ptr.on = true; ptr.moved = true; canvas.classList.add("held"); wake(); });
  const drop = (e) => { if (!drag) return; const far = drag.far; drag = null; canvas.classList.remove("held"); ptr.moved = true; if (e.pointerType !== "mouse") ptr.on = !far && e.type === "pointerup"; wake(); }; addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  document.documentElement.addEventListener("pointerleave", (e) => { if (e.pointerType !== "mouse") return; ptr.on = false; ptr.moved = true; });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); aim = null; if (quiet()) own.yaw += d * 0.25; else own.vy = Math.max(-3, Math.min(3, own.vy + d * 1.1)); wake(); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); projects = null; root.classList.remove("ready"); }); canvas.addEventListener("webglcontextrestored", () => location.reload());

  // Open: the loose dots gather into the brain.
  // motion.js comes last, so the dots never wait for it.
  measure(); const join = () => { window.Motion.take(stages.slice(0, LAST).map((s) => s.text)); measure(); if (stack) speak(true); wake(); land(); }; if (window.Motion) join(); else addEventListener("motion", join, { once: true });
  patient(() => window.Shapes.file("brain")).then((f) => {
    window.Shapes.learn(f.block); projects = new Uint8Array(N); PROJECTS.forEach((p, j) => p.rows.forEach((i) => { projects[i] = j; })); gfx.own(projects); shapes.set("brain", gfx.load(f)); if (word.value) search();
    const at = Math.round(along()); if (at === 0 && !quiet() && performance.now() < 1500) { shapes.set("loose", gfx.load(window.Shapes.loose())); trans = { a: "loose", b: 0, t: 0, long: 2.4, done: () => { gfx.free(shapes.get("loose")); shapes.delete("loose"); } }; }
    document.documentElement.classList.add("ready"); measure(); wake();
  });
})();
