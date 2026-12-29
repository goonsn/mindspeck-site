// Draws the dots. One set of them, and two shapes at a time: the one they come from and the one they go to.
(() => {
  const { N, STEP, PROJECTS } = window.Shapes;
  const VERT = `
  precision highp float;
  attribute vec3 aPos, bPos, aFace, bFace; attribute float aMark, bMark, aLight, bLight; attribute vec4 own;
  uniform mat3 uRa, uRb; uniform vec3 uOffA, uOffB; uniform float uUnitA, uUnitB, uSizeA, uSizeB, uJitA, uJitB, uWhiteA, uWhiteB, uGainA, uGainB, uFlatA, uFlatB, uWoodA, uWoodB;
  uniform float uT, uTime, uAspect, uPx, uPass, uFade, uHot, uHotK, uStir; uniform vec3 uCa[10], uCb[10];
  uniform vec2 uEye, uHeart; uniform float uPupil; uniform vec3 uThump; uniform mat3 uGaze;
  varying vec3 vCol; varying float vPx;
  const vec3 LIGHT = vec3(-.42, .62, .66);
  float hump(float x, float a, float b, float c, float d) { return smoothstep(a, b, x) * (1. - smoothstep(c, d, x)); }
  // A heartbeat: the upper chambers first, then the lower ones wring themselves out from the tip.
  vec3 pump(vec3 l, out float glow) {
    const vec3 M = vec3(-.18, -.18, .05), A = vec3(.6, -.698, .39);
    vec3 m = l - M; float x = uThump.z / min(1., uThump.y / .95), s = dot(m, A), sn = clamp(s, 0., 1.), low = smoothstep(-.08, .2, s), up = smoothstep(.2, .5, l.y) * (1. - low), mid = (1. - low) * (1. - up);
    float k = hump(x - .045 * (1. - sn), .15, .34, .4, .6), full = hump(x, .02, .13, .15, .26) + .75 * hump(x, .55, .68, .7, .94), a = hump(x, 0., .1, .12, .26);
    vec3 r = m - A * s; float by = -.2 * k * sn * low, c = cos(by), n = sin(by);
    vec3 d = (r * c + cross(A, r) * n) * (1. + (.05 * full - .11 * k) * low) - r; d += A * (.065 * k - .02 * full) * (s > 0. ? 1. - sn : 1. - smoothstep(0., .95, -s));
    d += (l - vec3(-.3, -.05, -.15)) * (.05 * full - .09 * a) * mid + vec3(l.x, 0., l.z) * .05 * up * hump(x - .08 * l.y, .2, .32, .36, .6);
    glow = mid * a + low * hump(x - .1 * length(m), .13, .22, .24, .5) + .8 * up * hump(x - .08 * l.y, .2, .3, .33, .6);
    return l + d;
  }
  // The pupil opens and closes.
  vec3 iris(vec3 p) {
    vec3 c = vec3(.00224, 0., .62525), d = p - c; float l = length(d), r = length(d.xy); if (d.z <= 0.) return p;
    if (l < .83) { if (r < .492) { float w = r < .186 ? r * uPupil : mix(.186 * uPupil, .492, (r - .186) / .306); p.xy = c.xy + d.xy * w / max(r, .0001); } return p; }
    return p;
  }
  vec3 gaze(vec3 p) { vec3 c = vec3(.00224, 0., .62525); return c + uGaze * (iris(p) - c); }
  void main() {
    vec3 a = aPos * uUnitA, b = bPos * uUnitB, na = aFace, nb = bFace; float glow = 0., g;
    if (uHeart.x > .5) { a = pump(a, g); glow += g * (1. - uT); } if (uHeart.y > .5) { b = pump(b, g); glow += g * uT; }
    if (uEye.x > .5 && aMark > .5) { a = gaze(a); na = uGaze * na; } if (uEye.y > .5 && bMark > .5) { b = gaze(b); nb = uGaze * nb; }
    vec3 round = vec3(0.);
    // More specks round every dot, on the skin of the shape.
    if (uPass > .5) {
      float q = own.y * .0246 + uPass * 2.3999, far = .72 + .62 * fract(own.z * .0039 + uPass * .618); round = vec3(cos(q), sin(q), sin(q * 3.)) * far;
      vec3 sa = abs(na.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), sb = abs(nb.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.); float la = dot(na, na), lb = dot(nb, nb);
      if (la > .1) { vec3 u = normalize(cross(sa, na)); a += (u * round.x + cross(na, u) * round.y) * uJitA; } else a += (uFlatA > .5 ? vec3(round.xy, 0.) : round) * uJitA;
      if (lb > .1) { vec3 u = normalize(cross(sb, nb)); b += (u * round.x + cross(nb, u) * round.y) * uJitB; } else b += (uFlatB > .5 ? vec3(round.xy, 0.) : round) * uJitB;
    }
    vec3 va = uRa * a, vb = uRb * b;
    // They do not all leave at once: a wave runs through them.
    float turn = clamp(.5 + .5 * (va.y * .8 + va.x * .45) / 1.1, 0., 1.) * .72 + own.w * .0011, e = clamp(uT * 1.75 - turn * .75, 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
    vec3 v = mix(va, vb, e); float way = sin(3.14159 * e), much = way * uStir * min(1.2, .3 + distance(va, vb));
    v += much * vec3(sin(v.y * 3.1 + v.z * 2. + uTime * .5 + 1.), sin(v.x * 2.7 - v.z * 1.7 + 4.), sin(v.x * 2.3 + v.y * 2.9 + 2.)) * .2;
    v.xy += round.yx * way * mix(uJitA, uJitB, e) * .8;
    vec3 off = mix(uOffA, uOffB, e); float w = 1. - v.z / 5.2;
    gl_Position = vec4((v.x + off.x * w) / uAspect, v.y + off.y * w, clamp(-v.z * .3, -.98, .98) * w, w);
    vec3 fa = normalize(uRa * na + vec3(0., 0., 1e-4)), fb = normalize(uRb * nb + vec3(0., 0., 1e-4)); float ha = step(.1, dot(na, na)), hb = step(.1, dot(nb, nb));
    float lita = mix(1., (.62 + .5 * max(dot(fa, LIGHT), 0.) + .22 * pow(max(1. - abs(fa.z), 0.), 2.5)) * mix(.1, 1., smoothstep(-.3, .12, fa.z)), ha), litb = mix(1., (.62 + .5 * max(dot(fb, LIGHT), 0.) + .22 * pow(max(1. - abs(fb.z), 0.), 2.5)) * mix(.1, 1., smoothstep(-.3, .12, fb.z)), hb);
    float lit = mix(aLight * lita * uGainA, bLight * litb * uGainB, e); lit = max(lit, way * .42) * mix(1., clamp(1.05 + v.z * .28, .5, 1.25), mix(1. - uFlatA, 1. - uFlatB, e));
    // Ten is added to the project of a dot that was searched for.
    float mine = mod(own.x + .5, 10.) - .5; int p = int(mine + .5); vec3 c1 = vec3(1.), c2 = vec3(1.); for (int i = 0; i < 10; i++) if (i == p) { c1 = uCa[i]; c2 = uCb[i]; }
    float tide = .5 + .5 * sin(uTime * .21 + v.x * 1.7 + v.y * 1.2 + mine * .8);
    vec3 col = mix(c1, c2, tide); float some = step(247., own.z) * step(uPass, .5); col = mix(col, vec3(.86, .95, 1.), some * .55);
    // Wood and ground have no project.
    float wood = mix(aMark * uWoodA, bMark * uWoodB, e); col = mix(col, vec3(.58, .62, .66), wood * .8);
    float sat = uPass > .5 ? .55 : 1.2; float hot = uHot < -.5 ? 1. : ((uHot > 9.5 ? own.x > 9.5 : abs(mine - uHot) < .5) ? 1.45 : .13); lit *= mix(1., hot, uHotK);
    col = col * lit * sat * 1.18 + glow * .16 * lit * vec3(.7, .9, 1.); float white = mix(uWhiteA, uWhiteB, e); col = mix(col, vec3(1.), white);
    vCol = col * uFade;
    float size = mix(uSizeA, uSizeB, e) * mix(uPass > .5 ? .62 : 1., 1., white) * (1. + some * .22 * (1. - white)); vPx = max(1.25, size * uPx / w); gl_PointSize = vPx + 1.;
  }`;
  const FRAG = `
  precision mediump float; varying vec3 vCol; varying float vPx;
  void main() { float d = length(gl_PointCoord - .5) * (vPx + 1.), a = clamp(vPx * .5 + .5 - d, 0., 1.); if (a < .08) discard; gl_FragColor = vec4(vCol * a, a); }`;

  const turnY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, turnX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
  // Column by column, as WebGL wants it.
  const times = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]); return o; };
  const apply = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

  class Dots {
    constructor(canvas) {
      this.canvas = canvas; const gl = this.gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: true, powerPreference: "low-power", preserveDrawingBuffer: false });
      if (!gl) throw new Error("no WebGL");
      const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const p = this.program = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG));
      ["own", "aPos", "aMark", "aFace", "aLight", "bPos", "bMark", "bFace", "bLight"].forEach((n, i) => { gl.bindAttribLocation(p, i, n); gl.enableVertexAttribArray(i); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
      this.u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; this.u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 1);
      gl.uniform3fv(this.u.uCa, PROJECTS.flatMap((q) => q.a.map((v) => v / 255))); gl.uniform3fv(this.u.uCb, PROJECTS.flatMap((q) => q.b.map((v) => v / 255)));
      this.passes = 3; this.share = 1; this.bound = [];
    }
    own(projects) {
      const gl = this.gl, r = window.Shapes.random(12), b = this.mine = new Uint8Array(N * 4); for (let i = 0; i < N; i++) b.set([projects[i], r() * 256, r() * 256, r() * 256], i * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.ownBuffer = gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_BYTE, false, 4, 0);
    }
    /** `lit` says for every dot if it was searched for. */
    find(lit) { const gl = this.gl, b = this.mine; for (let i = 0; i < N; i++) b[i * 4] = b[i * 4] % 10 + (lit[i] ? 10 : 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.ownBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b); }
    load(shape) { const gl = this.gl; shape.buffer ??= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer); gl.bufferData(gl.ARRAY_BUFFER, shape.block.buffer, gl.STATIC_DRAW); this.bound = []; return shape; }
    free(shape) { if (shape?.buffer) this.gl.deleteBuffer(shape.buffer); }
    bind(shape, side) {
      if (this.bound[side] === shape) return; this.bound[side] = shape; const gl = this.gl, at = 1 + side * 4; gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer);
      gl.vertexAttribPointer(at, 3, gl.SHORT, false, STEP, 0); gl.vertexAttribPointer(at + 1, 1, gl.SHORT, false, STEP, 6); gl.vertexAttribPointer(at + 2, 3, gl.BYTE, true, STEP, 8); gl.vertexAttribPointer(at + 3, 1, gl.BYTE, true, STEP, 11);
    }
    size(w, h, ratio) { const W = Math.round(w * ratio), H = Math.round(h * ratio); this.w = w; this.h = h; this.ratio = ratio; if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; this.gl.viewport(0, 0, W, H); } }
    /** `a` and `b`: { shape, m (turn and size), off, scale }. `t` runs from 0 to 1. */
    draw(a, b, t, o) {
      const gl = this.gl, u = this.u; this.bind(a.shape, 0); this.bind(b.shape, 1);
      [["A", "uRa", a, "x"], ["B", "uRb", b, "y"]].forEach(([k, m, s]) => {
        const f = s.shape; gl.uniformMatrix3fv(u[m], false, s.m); gl.uniform3f(u["uOff" + k], s.off[0], s.off[1], 0); gl.uniform1f(u["uUnit" + k], f.block.unit / 16000);
        const gap = (f.size ?? f.gap) * s.scale; gl.uniform1f(u["uSize" + k], f.size ? gap : Math.max(0.0032, Math.min(0.0078, gap * 0.4))); gl.uniform1f(u["uJit" + k], (f.gap ?? 0) * f.jitter * 0.62); gl.uniform1f(u["uWhite" + k], f.white ?? 0); gl.uniform1f(u["uGain" + k], f.gain ?? 1); gl.uniform1f(u["uFlat" + k], f.flat ? 1 : 0); gl.uniform1f(u["uWood" + k], f.wood ? 1 / 8000 : 0);
      });
      gl.uniform2f(u.uEye, a.shape.eye ? 1 : 0, b.shape.eye ? 1 : 0); gl.uniform2f(u.uHeart, a.shape.heart && o.thump ? 1 : 0, b.shape.heart && o.thump ? 1 : 0);
      gl.uniform1f(u.uPupil, o.pupil); gl.uniformMatrix3fv(u.uGaze, false, o.gaze); gl.uniform3f(u.uThump, 1, o.secs, o.thump);
      gl.uniform1f(u.uT, t); gl.uniform1f(u.uTime, o.time); gl.uniform1f(u.uAspect, this.w / this.h); gl.uniform1f(u.uPx, this.canvas.height / 2); gl.uniform1f(u.uFade, o.fade); gl.uniform1f(u.uHot, o.hot); gl.uniform1f(u.uHotK, o.hotK); gl.uniform1f(u.uStir, o.stir);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const n = Math.floor(N * this.share), bare = !(a.shape.jitter || b.shape.jitter);
      for (let i = 0; i < (bare ? 1 : this.passes); i++) { gl.uniform1f(u.uPass, i); gl.drawArrays(gl.POINTS, 0, n); }
    }
    /** How long the drawing itself takes. Reading one point back waits until it is done. */
    timed(...how) { const gl = this.gl, one = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); wait(); const t = performance.now(); this.draw(...how); wait(); return performance.now() - t; }
  }

  // Without WebGL each shape is drawn once, by hand, and kept. After that it only has to be copied.
  class Still {
    constructor(canvas) { this.canvas = canvas; this.c = canvas.getContext("2d"); this.still = true; this.kept = new Map(); this.lit = []; }
    own(p) { this.p = p; } find(lit) { this.lit = lit; this.kept.clear(); } load(s) { return s; } free(s) { this.kept.delete(s); }
    size(w, h, ratio) { const W = Math.round(w * ratio), H = Math.round(h * ratio); this.w = w; this.h = h; this.ratio = ratio; if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; this.kept.clear(); } }
    draw(a, b, t, o) {
      const s = t < 0.5 ? a : b, hot = o.hotK > 0.5 ? o.hot : -1, key = `${hot} ${s.m}`, c = this.c, H = this.canvas.height / 2; let k = this.kept.get(s.shape);
      if (k?.key !== key) { k = this.sketch(s, hot); k.key = key; this.kept.delete(s.shape); this.kept.set(s.shape, k); if (this.kept.size > 3) this.kept.delete(this.kept.keys().next().value); }
      c.globalAlpha = 1; c.fillStyle = "#000"; c.fillRect(0, 0, this.canvas.width, this.canvas.height); c.globalAlpha = o.fade; c.drawImage(k, Math.round(s.off[0] * H), Math.round(-s.off[1] * H));
    }
    sketch(s, hot) {
      const page = document.createElement("canvas"); page.width = this.canvas.width; page.height = this.canvas.height;
      const f = s.shape, k = f.block, c = page.getContext("2d"), H = page.height / 2, W = page.width / 2, rows = Array.from({ length: N }, (_, i) => i), z = new Float32Array(N), out = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const v = apply(s.m, k.at(i, 0) * k.unit, k.at(i, 1) * k.unit, k.at(i, 2) * k.unit), nx = k.b[i * 12 + 8] / 127, ny = k.b[i * 12 + 9] / 127, nz = k.b[i * 12 + 10] / 127; let l = k.b[i * 12 + 11] / 127; if (nx || ny || nz) { const n = apply(s.m, nx, ny, nz).map((q) => q / s.scale); l *= n[2] < 0 ? 0.12 : 0.25 + 0.9 * Math.max(0, -0.42 * n[0] + 0.62 * n[1] + 0.66 * n[2]); } const w = 1 - v[2] / 5.2; z[i] = v[2]; out.set([W + v[0] / w * H, H - v[1] / w * H, l], i * 3); }
      rows.sort((x, y) => z[x] - z[y]); const px = Math.max(1.5, (f.size ? f.size * s.scale : 0.006) * H);
      for (const i of rows) { const lit = hot < 0 ? 1 : (hot > 9 ? this.lit[i] : this.p[i] === hot) ? 1.4 : 0.15, l = out[i * 3 + 2] * 1.25 * lit, q = f.white ? [255, 255, 255] : PROJECTS[this.p[i]].a.map((v) => Math.min(255, v * l) | 0); c.fillStyle = `rgb(${q})`; c.fillRect(out[i * 3], out[i * 3 + 1], px, px); }
      return page;
    }
  }
  window.Dots = { Dots, Still, turnX, turnY, times, apply };
})();
