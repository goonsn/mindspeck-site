(() => {
  const S = window.SITE, $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];

  // Names and links come from config.js.
  $$("[data-name]").forEach((e) => { e.textContent = S.name; });
  $$("[data-link]").forEach((e) => { if (S[e.dataset.link]) e.href = S[e.dataset.link] + (e.dataset.more ?? ""); });
  if (!S.oldName) $$("[data-old]").forEach((e) => e.remove()); else $$("[data-old-name]").forEach((e) => { e.textContent = S.oldName; });
  if (S.macReady && S.mac) { $$("[data-mac-soon]").forEach((e) => e.remove()); $$("[data-mac]").forEach((e) => { e.hidden = false; }); }
  const android = /Android/i.test(navigator.userAgent); document.documentElement.classList.toggle("on-android", android);

  // Films play only while you can see them.
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const seen = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => { if (!isIntersecting) v.pause(); else if (!calm.matches && !v.dataset.held) v.play().catch(() => {}); }), { threshold: 0.25 });
  $$("video").forEach((v) => {
    seen.observe(v); const b = v.parentElement.querySelector("button"); if (!b) return;
    const say = () => { b.textContent = v.paused ? "Play" : "Pause"; b.setAttribute("aria-label", `${v.paused ? "Play" : "Pause"} the film: ${v.getAttribute("aria-label")}`); };
    b.hidden = false; b.onclick = () => { if (v.paused) { delete v.dataset.held; v.play(); } else { v.dataset.held = 1; v.pause(); } }; v.addEventListener("play", say); v.addEventListener("pause", say); say();
  });

  // You are here.
  const rail = $(".rail"), spots = $$("[data-label]"), ticks = spots.map((s) => { const a = document.createElement("a"); a.href = `#${s.id}`; a.innerHTML = `<span>${s.dataset.label}</span><i></i>`; rail.append(a); return a; });
  const mark = () => { const y = innerHeight * 0.5; let k = 0; spots.forEach((s, i) => { if (s.getBoundingClientRect().top <= y) k = i; }); ticks.forEach((a, i) => (i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); };

  const canvas = $("#dots"), { PROJECTS, N } = window.Shapes, { turnX, turnY, times, apply } = window.Dots;
  let gfx; try { if (/[?&]still\b/.test(location.search)) throw 0; gfx = new window.Dots.Dots(canvas); } catch { gfx = new window.Dots.Still(canvas); }
  const quiet = () => calm.matches || gfx.still;

  const stages = $$(".stage").map((el) => ({ el, pin: $(".pin", el), text: $(".text", el), slot: $(".slot", el), name: el.dataset.shape, id: el.id, top: 0, high: 0, box: [0, 0, 1, 1] }));
  const CHARTS = stages.findIndex((s) => s.name === "chart"), LAST = stages.length - 1, shapes = new Map(), under = new Map();
  let V = 1, W = 1, ratio = 1, level = 0, dirty = true, projects = null, chart = "timeline", old = null;

  const measure = () => {
    V = stages[0].pin.offsetHeight; W = document.documentElement.clientWidth;
    ratio = Math.min(devicePixelRatio || 1, level === 0 ? 2 : level === 1 ? 1.5 : 1); gfx.size(W, V, ratio);
    for (const s of stages) { s.top = s.el.getBoundingClientRect().top + scrollY; s.high = s.el.offsetHeight; const p = s.pin.getBoundingClientRect(), b = s.slot.getBoundingClientRect(); s.box = [b.left - p.left, b.top - p.top, b.width, b.height]; }
    for (const [k, f] of shapes) if (f.wide && stale(f)) void makeChart(k);
    dirty = true; mark();
  };
  const stale = (f) => Math.abs(f.wide - wide()) > 0.01 || f.px !== stages[CHARTS].box[2];
  const wide = () => { const b = stages[CHARTS].box; return Math.min(3.6, b[2] / b[3]); };

  // Shapes are fetched one after the other, shortly before they are needed.
  const wanted = new Set();
  const fail = (e) => { console.warn(e.message); };
  async function want(name) {
    if (wanted.has(name)) return; wanted.add(name);
    try {
      if (name === "chart") { await makeChart(chart); return; }
      if (name === "brain2") { shapes.set(name, { ...shapes.get("brain"), yaw: 0.8, pitch: 0.42, sway: 0.35 }); return; }
      const f = name === "logo" ? await window.Shapes.build("logo") : await window.Shapes.file(name); shapes.set(name, gfx.load(f)); wake();
    } catch (e) { wanted.delete(name); fail(e); }
  }
  // A chart fits the window. After a resize the old one stays until the new one is there.
  async function makeChart(name) {
    if (name === "tree") { await want("tree"); return; }
    const now = shapes.get(name); if (now && !stale(now)) return;
    const b = stages[CHARTS].box, w = wide(), f = await window.Shapes.build(name, w, [b[2], b[3]]); f.wide = w; f.px = b[2];
    if (stale(f)) return makeChart(name); const before = shapes.get(name); shapes.set(name, gfx.load(f)); if (before) gfx.free(before); wake();
  }

  // Which way things are turned. Dragging adds to it.
  let time = 0, drag = null; const own = { yaw: 0, pitch: 0, vy: 0, vp: 0 }, ptr = { x: 0, y: 0, on: false, at: -1e9 }, look = { yaw: 0, pitch: 0 };
  const shapeAt = (k) => k === "loose" ? shapes.get("loose") : k === "old" ? shapes.get(old) : shapes.get(stages[k].name === "chart" ? chart : stages[k].name);
  const slotOf = (k) => stages[k === "loose" ? 0 : k === "old" ? CHARTS : k];
  function pose(k, slot = slotOf(k)) {
    const f = shapeAt(k), [x, y, w, h] = slot.box, hs = h / V, ws = w / V, scale = f.flat && f.wide ? hs : Math.min(hs / f.half[1], ws / f.half[0]) * 0.965, still = quiet();
    let m; if (f.flat) m = [scale, 0, 0, 0, scale, 0, 0, 0, scale];
    else { const yaw = (f.yaw ?? 0) + (still ? 0 : (f.spin ?? 0) * time + (f.sway ?? 0) * Math.sin(time * 0.2)) + (f.eye ? own.yaw * 0.6 : own.yaw), pitch = (f.pitch ?? 0) + own.pitch; m = times(turnX(pitch), turnY(yaw)).map((v) => v * scale); }
    const r = slot.pin.getBoundingClientRect().top, hang = (slot === stages[CHARTS] && r < 0) || (slot === stages[LAST] && r > 0) || slot === stages[LAST] ? r : 0;
    const lift = f.lift ?? [0, 0]; return { shape: f, m, scale, off: [(x + w / 2 - W / 2) / (V / 2) - lift[0] * scale, (V / 2 - y - h / 2 - hang) / (V / 2) - lift[1] * scale] };
  }

  // Where the page is, as a number: 2.4 is almost halfway from the third shape to the fourth.
  const along = () => { const y = scrollY; let k = 0; while (k < LAST && y >= stages[k + 1].top - 1) k++; const f = k < LAST ? Math.max(0, Math.min(1, (y - (stages[k + 1].top - V)) / V)) : 0; return k + f; };
  const firm = (f) => Math.max(0, Math.min(1, (f - 0.08) / 0.84));
  let pos = 0, trans = null; // trans: a morph that runs on its own clock
  const ready = (k) => { const n = stages[k].name; return shapes.has(n === "chart" ? chart : n); };

  function step(dt) {
    const at = along(), k = Math.floor(at), goal = k + firm(at - k);
    for (let j = 0; j <= Math.min(LAST, k + 1); j++) if (j >= k - 1) void want(stages[j].name);
    if (trans) { trans.t += dt / trans.long * (trans.next ? 2.2 : 1); if (trans.t >= 1) { const { b, done } = trans; if (typeof b === "number") pos = b; trans = null; done?.(); } return goal; }
    const near = Math.round(pos);
    if (Math.abs(goal - pos) > 1.25) { const to = Math.round(goal); if (ready(to) && to !== near) { trans = { a: near, b: to, t: 0, long: 1.3 }; return goal; } if (!ready(to)) return goal; }
    let next = pos + (goal - pos) * (quiet() ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(goal - next) < 0.0004) next = goal;
    if (next > pos && Math.ceil(next) <= LAST && !ready(Math.ceil(next))) next = Math.min(next, Math.floor(pos)); if (next < pos && !ready(Math.floor(next))) next = pos; pos = next; return goal;
  }

  // Words fade before the next shape arrives, so they never lie on it.
  function words() { stages.forEach((s, i) => { const r = s.pin.getBoundingClientRect().top / V, o = r > 0 ? 1 - (r - 0.06) / 0.4 : 1 + (r + 0.04) / 0.3; const v = Math.max(0, Math.min(1, i === LAST || (i === CHARTS && r < 0) ? 1 : o)).toFixed(3); if (s.shown !== v) { s.shown = v; s.pin.style.setProperty("--in", v); } }); }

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
    ring.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; const l = x + 18 + tag.w > W - 16 ? x - 18 - tag.w : x + 18; tag.style.transform = `translate(${Math.round(Math.max(8, l))}px, ${Math.round(Math.max(72, Math.min(V - tag.h - 12, y - 14)))}px)`;
  }

  // Projects you can light up.
  let hot = -1, picked = -1, over = -1, hotK = 0; const list = $(".projects");
  PROJECTS.slice(0, 9).forEach((p, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.innerHTML = `<i style="background:rgb(${p.a.map((c) => Math.min(255, c * 1.15 | 0))})"></i>${p.name}`; b.onclick = () => { picked = picked === i ? -1 : i; $$("button", list).forEach((e, k) => e.setAttribute("aria-pressed", k === picked)); dirty = true; }; b.onpointerenter = (e) => { if (e.pointerType === "mouse") { over = i; dirty = true; } }; b.onpointerleave = () => { over = -1; dirty = true; }; list.append(b); });

  // The heart: 62 beats on an ordinary day, up to 1.7 times as many on a full one.
  const day = $("#day"), beat = $("#beat"), said = $("#written"); let bpm = 62, thump = 0;
  const pace = () => { const n = +day.value, x = n / 12; bpm = 62 * (x < 1 ? 0.9 + 0.1 * x : 1 + 0.7 * (1 - Math.exp(-(x - 1) / 2))); said.textContent = n === 1 ? "1 entry" : `${n} entries`; beat.textContent = `${Math.round(bpm)} beats a minute`; day.style.setProperty("--at", `${n / day.max * 100}%`); }; day.oninput = pace; pace();

  // Charts.
  const kinds = $$(".kinds button"); kinds.forEach((b) => { b.onclick = () => choose(b.dataset.kind); });
  function choose(name) {
    if (name === chart && !trans?.next) return; kinds.forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === name)); $("#kind-says").textContent = $(`[data-kind="${name}"]`).dataset.says; measure();
    const go = async () => { await makeChart(name); if (!shapes.has(name)) return; old = chart; chart = name; if (Math.round(pos) === CHARTS && !quiet()) trans = { a: "old", b: CHARTS, t: 0, long: 1.6 }; dirty = true; };
    if (trans) { trans.next = true; trans.done = go; } else void go();
  }

  // The eye blinks by itself.
  let blink = 2.6, lid = 0; const wink = (dt) => { blink -= dt; if (blink < -0.3) blink = Math.random() < 0.14 ? 0.13 : 2.6 + 4.8 * Math.random(); const t = -blink / 0.3; lid = t <= 0 ? 0 : t < 0.38 ? t / 0.38 : t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5); lid = lid * lid * (3 - 2 * lid); };

  let last = 0, slow = 0, count = 0, running = false; const stats = (window.__dots = { frames: 0, get level() { return level; }, get pos() { return pos; }, get ratio() { return ratio; } });
  const visible = () => stages.some((s) => scrollY + V > s.top && scrollY < s.top + s.high);
  function frame(now) {
    running = false; if (document.hidden || !projects) return; const see = visible(); canvas.style.visibility = see ? "visible" : "hidden"; if (!see) { tell(null); return; }
    const gone = (now - last) / 1000, dt = Math.min(0.05, last ? gone : 0.016); last = now; if (!quiet()) time += dt;
    const goal = step(dt); words();
    if (!drag) { own.yaw += own.vy * dt; own.pitch += own.vp * dt; const f = Math.exp(-dt * 2.6); own.vy *= f; own.vp *= f; own.pitch *= Math.exp(-dt * 0.7); } own.pitch = Math.max(-1.1, Math.min(1.1, own.pitch));
    let a, b, t; if (trans) { t = trans.t; t = t * t * (3 - 2 * t); a = pose(trans.a); b = pose(trans.b); } else { const k = Math.min(LAST, Math.floor(pos)), f = pos - k; t = f; const into = k === LAST - 1 && f > 0; a = pose(k, into ? stages[LAST] : undefined); b = f > 0 ? pose(k + 1) : a; }
    let fade = 1; if (quiet() && t > 0 && t < 1) { fade = Math.abs(2 * t - 1); t = t < 0.5 ? 0 : 1; }
    const at = !trans && (t === 0 || t === 1) ? (t ? b : a) : null, here = trans ? -1 : Math.round(pos);
    hot = over >= 0 ? over : picked; const hotter = hot >= 0 && Math.abs(pos - 1) < 0.5 && !trans ? 1 : 0; if (hot < 0) hot = frame.hot ?? -1; else frame.hot = hot; hotK += (hotter - hotK) * (quiet() ? 1 : 1 - Math.exp(-dt * 8));
    const secs = 60 / bpm; thump = quiet() ? 0 : (thump + dt / secs) % 1; wink(dt);
    { const e = slotOf(stages.findIndex((s) => s.name === "eye")), fresh = ptr.at > now - 6000 || ptr.on, dx = fresh ? ptr.x - e.box[0] - e.box[2] / 2 : Math.sin(time * 0.7) * 160 + Math.sin(time * 1.9) * 60, dy = fresh ? ptr.y - e.box[1] - e.box[3] / 2 : Math.sin(time * 0.53) * 90, lim = (v) => Math.max(-0.4, Math.min(0.4, v * 0.75)); const q = quiet() ? 0 : 1 - Math.exp(-dt * 9); look.yaw += (lim(Math.atan2(dx, V * 0.5)) - look.yaw) * q; look.pitch += (lim(Math.atan2(dy, V * 0.5)) - look.pitch) * q; }
    gfx.draw(a, b, t, { time, fade, hot, hotK, stir: 1, lid: [quiet() ? 0 : lid, 1], gaze: times(turnY(look.yaw), turnX(look.pitch)), secs, thump: thump * secs });
    const chartOn = at && here === CHARTS; labels(at, !!chartOn); hit = at && here < CHARTS + 1 ? (ptr.moved ? pick(at) : hit) : -1; ptr.moved = false; if (at && !ptr.on) hit = -1; tell(at);
    stats.frames++;
    // On a weak computer: fewer pixels first, then fewer dots.
    if (!quiet() && gone < 0.25) { slow += gone; if (++count === 50) { const ms = slow / 50 * 1000; stats.ms = ms; count = slow = 0; if (ms > 23 && level < 4) { level++; if (level === 1 || level === 2) measure(); if (level === 1) gfx.passes = 2; if (level === 3) gfx.passes = 1; if (level === 4) gfx.share = 0.6; } } }
    dirty = false; const move = !quiet() || trans || Math.abs(goal - pos) > 0.0004; if (move) again();
  }
  const again = () => { if (!running) { running = true; requestAnimationFrame(frame); } }, wake = () => { if (!running) last = 0; dirty = true; again(); };

  addEventListener("scroll", () => { mark(); wake(); }, { passive: true }); document.addEventListener("visibilitychange", wake); calm.addEventListener("change", wake);
  let sized = 0; new ResizeObserver(() => { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => { measure(); wake(); }); }).observe(document.body); addEventListener("resize", () => { measure(); wake(); });
  addEventListener("pointermove", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); ptr.on = e.target === canvas && (e.pointerType === "mouse" || !!drag); ptr.moved = true; if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.far = true; const k = 3.2 / Math.min(W, V); own.yaw += dx * k; if (e.pointerType === "mouse") own.pitch += dy * k; own.vy = dx * k * 40; own.vp = e.pointerType === "mouse" ? dy * k * 40 : 0; drag.x = e.clientX; drag.y = e.clientY; } if (quiet()) wake(); }, { passive: true });
  canvas.addEventListener("pointerdown", (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; own.vy = own.vp = 0; if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId); ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); ptr.on = true; ptr.moved = true; canvas.classList.add("held"); wake(); });
  const drop = (e) => { if (!drag) return; const far = drag.far; drag = null; canvas.classList.remove("held"); ptr.moved = true; if (e.pointerType !== "mouse") ptr.on = !far && e.type === "pointerup"; wake(); }; addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  document.documentElement.addEventListener("pointerleave", () => { ptr.on = false; ptr.moved = true; });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); if (quiet()) own.yaw += d * 0.25; else own.vy = Math.max(-3, Math.min(3, own.vy + d * 1.1)); wake(); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); projects = null; }); canvas.addEventListener("webglcontextrestored", () => location.reload());

  // Open: the loose dots gather into the brain.
  measure();
  window.Shapes.file("brain").then((f) => {
    window.Shapes.learn(f.block); projects = new Uint8Array(N); PROJECTS.forEach((p, j) => p.rows.forEach((i) => { projects[i] = j; })); gfx.own(projects); shapes.set("brain", gfx.load(f)); wanted.add("brain");
    const at = Math.round(along()); if (at === 0 && !quiet()) { shapes.set("loose", gfx.load(window.Shapes.loose())); trans = { a: "loose", b: 0, t: 0, long: 2.4, done: () => { gfx.free(shapes.get("loose")); shapes.delete("loose"); } }; }
    document.documentElement.classList.add("ready"); measure(); wake();
  }).catch(fail);
})();
