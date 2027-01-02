// How things arrive, with GSAP. Only extra: without this file, without GSAP or with less motion asked for, the page stands there complete.
(() => {
  const g = window.gsap, T = window.ScrollTrigger, Split = window.SplitText, $ = (q, at = document) => at.querySelector(q), $$ = (q, at = document) => [...at.querySelectorAll(q)];
  if (!g || !T || !Split || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  g.registerPlugin(T, Split); g.defaults({ overwrite: "auto" }); g.config({ nullTargetWarn: false });
  const root = document.documentElement, mm = g.matchMedia(), upright = matchMedia("(max-width: 760px) and (orientation: portrait)").matches, fonts = Promise.race([document.fonts.ready, new Promise((go) => setTimeout(go, 1500))]);
  root.classList.add("moves");

  // "builds itself" does just that, letter by letter. The style sheet shows the words after a second in any case, so a late start leaves them alone.
  const self = $(".self"); let building = false;
  const build = () => {
    if (getComputedStyle(self).visibility !== "hidden" || scrollY > innerHeight / 2) return; building = true; self.style.visibility = "visible"; self.style.animation = "none";
    // Apart from each other letters lose the fine spacing between them, so each one is put where it stood.
    const node = self.firstChild, at = [], range = document.createRange(); for (let i = 0; i < node.length; i++) { range.setStart(node, i); range.setEnd(node, i + 1); if (node.data[i] !== " ") at.push(range.getBoundingClientRect().left); }
    const s = Split.create(self, { type: "words,chars", wordsClass: "slit", aria: "none" }); s.chars.forEach((c, i) => g.set(c, { x: at[i] - c.getBoundingClientRect().left }));
    g.from(s.chars, { yPercent: 130, duration: 0.55, ease: "power3.out", stagger: { each: 0.05, from: "random" }, onComplete: () => { s.revert(); building = false; } });
  };
  Promise.race([document.fonts.ready, new Promise((go) => setTimeout(go, 400))]).then(build);

  // The words beside the shapes: lines come up from behind an edge, the rest follows. They leave before the next ones come.
  const texts = []; let stacked = false;
  const cut = (t) => { if (t.split || (t === texts[0] && building)) return; t.split = Split.create(t.head, { type: "lines", mask: "lines", linesClass: "ln", autoSplit: true, onSplit: (s) => { t.lines = s.lines; if (!t.on) g.set(t.lines, { yPercent: 130 }); } }); };
  const take = (list) => list.forEach((text, i) => { const head = $("h1, h2", text); texts[i] = { text, head, rest: [...text.children].filter((e) => e !== head), lines: null, on: true }; });
  const halt = (t) => { for (const one of t.going ?? []) one.kill(); t.going = null; };
  function words(i, on, down, now) {
    const t = texts[i]; if (!t || t.on === on) return; t.on = on; if (stacked) cut(t); t.text.classList.toggle("away", !on); const lines = t.lines ?? t.head, from = down ? 1 : -1;
    halt(t); if (now) { g.set(lines, { yPercent: on ? 0 : 130, opacity: t.lines || on ? 1 : 0 }); g.set(t.rest, { opacity: on ? 1 : 0, y: 0 }); return; }
    if (on) {
      if (+g.getProperty(t.rest[0], "opacity") < 0.05) { g.set(lines, { yPercent: 130 * from, opacity: 1 }); g.set(t.rest, { y: 26 * from, opacity: 0 }); }
      t.going = [g.to(lines, { yPercent: 0, opacity: 1, duration: 0.65, ease: "power3.out", stagger: 0.07 }), g.to(t.rest, { y: 0, opacity: 1, duration: 0.55, ease: "power3.out", stagger: 0.05, delay: 0.12 })];
    } else t.going = [g.to(lines, { yPercent: -130 * from, opacity: t.lines ? 1 : 0, duration: 0.3, ease: "power2.in", stagger: 0.03 }), g.to(t.rest, { y: -18 * from, opacity: 0, duration: 0.25, ease: "power2.in" })];
  }
  function stack(on) {
    stacked = on; if (on) { void fonts.then(() => { if (stacked) texts.forEach(cut); }); return; }
    texts.forEach((t) => { halt(t); t.split?.revert(); t.split = t.lines = null; t.on = true; t.text.classList.remove("away"); g.set([t.head, ...t.rest], { clearProps: "transform,opacity" }); });
  }

  // Headings of the other parts come the same way, once. What is already on the screen stays as it is.
  const below = (e) => e.getBoundingClientRect().top > innerHeight * 0.9;
  void fonts.then(() => {
    $$(".solid-part .head").filter(below).forEach((h) => {
      const s = Split.create($("h2", h), { type: "lines", mask: "lines", linesClass: "ln" }), p = $("p", h), tl = g.timeline({ scrollTrigger: { trigger: h, start: "top 86%", once: true }, onComplete: () => s.revert() });
      tl.from(s.lines, { yPercent: 130, duration: 0.7, ease: "power3.out", stagger: 0.08 }); if (p) tl.from(p, { y: 24, opacity: 0, duration: 0.55, ease: "power3.out", clearProps: "all" }, 0.15);
    });
    const rows = $$(".daily dl > div, .films .film").filter(below); g.set(rows, { y: 44, opacity: 0 });
    T.batch(rows, { start: "top 92%", once: true, onEnter: (some) => g.to(some, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.08, clearProps: "all" }) });
  });

  // The app puts itself together: first the dots, then its menu, its chat and its bars slide in from their own sides. The pieces are cut from the first picture of the film, which then starts.
  const PARTS = upright ? [[0, 76, 412, 649, 0, 0], [0, 0, 412, 76, 0, -1], [0, 725, 412, 111, 1, 0], [0, 836, 412, 56, 0, 1]] : [[208, 64, 699, 673, 0, 0], [208, 0, 699, 64, 0, -1], [208, 737, 699, 63, 0, 1], [0, 0, 208, 800, -1, 0], [907, 0, 373, 800, 1, 0]];
  const film = $("video[data-steps]"), frame = film.parentElement, open = `assets/media/${upright ? "ask-phone" : "ask"}-open.webp`; film.dataset.poster += "-open"; if (film.poster) film.poster = open;
  T.create({ trigger: frame, start: "top 300%", once: true, onEnter: () => {
    const img = new Image(); img.src = open; img.decode().then(() => {
      if (frame.getBoundingClientRect().top < innerHeight * 0.85) return; const [W, H] = upright ? [412, 892] : [1280, 800], box = document.createElement("div"); box.className = "pieces"; box.setAttribute("aria-hidden", "true"); film.dataset.wait = "1";
      const tl = g.timeline({ scrollTrigger: { trigger: frame, start: "top 88%", end: "top 32%", scrub: 0.35 }, onComplete: () => { box.hidden = true; delete film.dataset.wait; if (!film.dataset.held) film.play().catch(() => {}); }, onUpdate: () => { if (tl.progress() < 0.8 && box.hidden) { box.hidden = false; film.dataset.wait = "1"; film.pause(); film.currentTime = 0; } } });
      PARTS.forEach(([x, y, w, h, sx, sy], i) => {
        const e = document.createElement("i"); Object.assign(e.style, { left: `${(100 * x) / W}%`, top: `${(100 * y) / H}%`, width: `${(100 * w) / W}%`, height: `${(100 * h) / H}%`, backgroundImage: `url(${open})`, backgroundSize: `${(100 * W) / w}% ${(100 * H) / h}%`, backgroundPosition: `${w === W ? 0 : (100 * x) / (W - w)}% ${h === H ? 0 : (100 * y) / (H - h)}%` }); box.append(e);
        if (i) tl.from(e, { xPercent: 101 * sx, yPercent: 101 * sy, duration: 1, ease: "power2.out" }, 0.25 * (i - 1)); else tl.from(e, { opacity: 0, duration: 0.5, ease: "none" }, 0);
      });
      frame.append(box);
    }).catch(() => {});
  } });

  // Three everyday things in one frame: the page moves on, the picture changes, the red line goes down the list.
  mm.add("(min-width: 1101px) and (min-height: 700px)", () => {
    const trio = $(".trio"), figs = $$("figure", trio), panes = figs.map((f) => f.firstElementChild), pics = panes.map((p) => $("img", p)), says = figs.map((f) => $("figcaption", f)), line = document.createElement("i"); line.className = "at"; $(".hold", trio).append(line); trio.classList.add("one"); let at = -1;
    const show = (k, now) => {
      if (k === at) return; at = k; panes.forEach((p, i) => { const up = i <= k; g.to(p, { clipPath: up ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)", duration: now ? 0 : 0.7, ease: "power3.inOut" }); g.to(pics[i], { yPercent: up ? 0 : 22, duration: now ? 0 : 0.7, ease: "power3.inOut" }); });
      says.forEach((s, i) => g.to(s, { opacity: i === k ? 1 : 0.5, duration: now ? 0 : 0.35 })); g.to(line, { y: says[k].offsetTop, height: says[k].offsetHeight, duration: now ? 0 : 0.5, ease: "power3.inOut" });
    };
    const which = (s) => Math.min(2, Math.floor(s.progress * 3));
    const st = T.create({ trigger: trio, start: () => `top ${$(".top").offsetHeight}px`, end: "bottom bottom", onUpdate: (s) => show(which(s)), onRefresh: (s) => { at = -1; show(which(s), true); } });
    says.forEach((s, i) => { s.onclick = () => scrollTo({ top: st.start + ((st.end - st.start) * (i + 0.5)) / 3, behavior: "smooth" }); });
    return () => { trio.classList.remove("one"); line.remove(); says.forEach((s) => { s.onclick = null; }); g.set([...panes, ...pics, ...says], { clearProps: "all" }); };
  });

  // The phones line up as they come.
  mm.add("(min-width: 761px)", () => { $$(".phones figure").forEach((f, i) => g.from(f, { y: [110, 40, 160, 80][i], ease: "none", scrollTrigger: { trigger: ".phones", start: "top bottom", end: "top 42%", scrub: 0.4 } })); });

  document.addEventListener("toggle", () => T.refresh(), true); // an opened question moves what is below it
  window.Motion = { take, words, stack, refresh: () => T.refresh(), off() { stack(false); mm.revert(); T.getAll().forEach((t) => { t.animation?.progress(1); t.kill(); }); $(".pieces")?.remove(); delete film.dataset.wait; root.classList.remove("moves"); window.Motion = null; } };
  dispatchEvent(new Event("motion"));
})();
