/* MOVI reel — endless 3D cover drum, embedded in a page section.
   Markup: <section class="reel"><div class="reel__pin"> … <div class="reel__stage" data-sheet="…"></div></div></section>
   The section is pinned while the page scrolls; scroll turns the drum once around (12 covers).
   Mouse or pen drag turns it freely on top of that. Load this file BEFORE site.js. */
(() => {
  "use strict";
  const pin = document.querySelector(".reel__pin"), stage = document.querySelector(".reel__stage");
  if (!pin || !stage) return;

  const SHEET = stage.dataset.sheet, SW = 2880, SH = 2160, TILE = 720, INSET = 6;
  const ORDER = [2, 1, 4, 3, 5, 6, 7, 8, 9, 10, 11, 12];             /* cover i -> tile on the sheet */
  const TITLES = ["Use scene", "MOVI", "Felt ear", "Charging dock", "Treat reward", "Visor", "Package", "Docked", "Side view", "Tail", "MOVI App", "Mood"];
  const uvOf = t => { const c = (t - 1) % 4, r = (t - 1) / 4 | 0;
    return [(c * TILE + INSET) / SW, (r * TILE + INSET) / SH, ((c + 1) * TILE - INSET) / SW, ((r + 1) * TILE - INSET) / SH]; };

  const N = 12, STEP = 30, SIZE = 282, RADIUS = 698, PERSP = 1510, SPACING = 329, REST = 34.35, OMEGA = 8.5, D2R = Math.PI / 180;
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BG = [0xF2 / 255, 0xF1 / 255, 0xEC / 255];

  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) {                                                          /* no WebGL2: show the sheet as a plain picture */
    const im = new Image(); im.src = SHEET; im.alt = ""; im.className = "reel__flat"; stage.appendChild(im); return;
  }
  stage.appendChild(cv);

  /* ---------- state ---------- */
  let angle = RM ? REST : REST - 60, vel = 0, scrollDeg = 0, dragDeg = 0, entered = RM;
  let k = 1, cx = 0, cy = 0, W = 0, H = 0, dpr = 1, dirty = true, visible = false, raf = 0, last = 0, drag = null;
  const target = () => entered ? REST + scrollDeg + dragDeg : angle;
  const degPerPx = () => STEP / (SPACING * k);

  /* ---------- GL ---------- */
  const vs = `#version 300 es
    in vec2 a;
    uniform vec2 uRes, uC; uniform vec4 uRect, uUV; uniform float uTheta, uR, uP, uFlip;
    out vec2 v;
    void main(){
      vec2 l = mix(uRect.xy, uRect.zw, a);
      float c = cos(uTheta), s = sin(uTheta);
      float Y = l.y * c - uR * s;
      float Z = l.y * s + uR * c - uR;
      float w = (uP - Z) / uP;
      vec2 sc = uC + vec2(l.x, Y) / w;
      vec2 ndc = vec2(sc.x / uRes.x * 2. - 1., 1. - sc.y / uRes.y * 2.);
      gl_Position = vec4(ndc * w, (-Z - uR) / (uR * 1.6) * w, w);
      v = mix(uUV.xy, uUV.zw, vec2(a.x, mix(a.y, 1. - a.y, uFlip)));
    }`;
  const fs = `#version 300 es
    precision highp float;
    in vec2 v; uniform sampler2D uTex; uniform float uMode; uniform vec3 uFlat;
    out vec4 o;
    void main(){
      if (uMode < .5) o = vec4(uFlat, 1.);
      else if (uMode < 1.5) o = vec4(texture(uTex, v).rgb, 1.);
      else o = texture(uTex, v);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); cv.remove(); return; }
  gl.useProgram(prog);
  const U = {}; ["uRes", "uC", "uRect", "uUV", "uTheta", "uR", "uP", "uFlip", "uTex", "uMode", "uFlat"].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(BG[0], BG[1], BG[2], 1);
  gl.uniform3f(U.uFlat, .725, .682, .635); gl.uniform1i(U.uTex, 0);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const texParams = () => {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  let sheetTex = null;
  const img = new Image(); img.decoding = "async";
  img.onload = () => {
    sheetTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sheetTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); texParams();
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    dirty = true; kick();
  };
  img.src = SHEET;

  /* captions: one atlas, one row per cover, drawn at 4x */
  let capTex = null, capK = 0, capW = 0, capRow = 0, fontsReady = false;
  function buildCaptions() {
    if (!fontsReady || !k) return;
    const S = 4, fpx = 9.3 * k * S, row = Math.ceil(fpx * 1.5), c = document.createElement("canvas"), g = c.getContext("2d");
    const font = `400 ${fpx}px Manrope, "Noto Sans KR", system-ui, sans-serif`;
    const labels = ORDER.map(t => `${TITLES[t - 1]} — 2026`);
    g.font = font;
    c.width = Math.min(4096, Math.ceil(Math.max(...labels.map(l => g.measureText(l).width)) + fpx)); c.height = row * N;
    g.font = font; g.fillStyle = "#5F6A63"; g.textBaseline = "alphabetic";
    labels.forEach((l, i) => g.fillText(l, 0, i * row + fpx * .865));
    if (!capTex) capTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, capTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    texParams();
    capK = k; capW = c.width / S; capRow = row / S; dirty = true; kick();
  }
  const fontDone = () => { if (fontsReady) return; fontsReady = true; buildCaptions(); };
  if (document.fonts && document.fonts.load) document.fonts.load("400 12px Manrope").then(fontDone, fontDone); else fontDone();
  setTimeout(fontDone, 2500);

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    const portrait = W < 820 && H > W;
    k = portrait ? Math.min(H / 900, W * .64 / SIZE) : Math.min(H / 900, W * .30 / SIZE);
    cx = W * (portrait ? .5 : .7076); cy = H * .5;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
    if (capK !== k) buildCaptions();
    dirty = true; kick();
  }

  function draw(a) {
    const Rk = RADIUS * k, half = SIZE * k / 2;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uC, cx, cy); gl.uniform1f(U.uR, Rk); gl.uniform1f(U.uP, PERSP * k);
    gl.disable(gl.BLEND); gl.depthMask(true);
    gl.activeTexture(gl.TEXTURE0); if (sheetTex) gl.bindTexture(gl.TEXTURE_2D, sheetTex);
    gl.uniform1f(U.uMode, sheetTex ? 1 : 0);
    gl.uniform4f(U.uRect, -half, -half, half, half);
    const front = [];
    for (let i = 0; i < N; i++) {
      const th = (a - STEP * i) * D2R, back = Math.cos(th) * (PERSP + RADIUS) <= RADIUS;
      front.push(!back);
      const uv = uvOf(ORDER[i]);
      gl.uniform4f(U.uUV, uv[0], uv[1], uv[2], uv[3]);
      gl.uniform1f(U.uTheta, th); gl.uniform1f(U.uFlip, back ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!capTex) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindTexture(gl.TEXTURE_2D, capTex);
    gl.uniform1f(U.uMode, 2); gl.uniform1f(U.uFlip, 0);
    const x0 = -half - 11 * k, y0 = half + 9 * k;
    gl.uniform4f(U.uRect, x0, y0, x0 + capW, y0 + capRow);
    for (let i = 0; i < N; i++) {
      if (!front[i]) continue;
      gl.uniform4f(U.uUV, 0, i / N, 1, (i + 1) / N);
      gl.uniform1f(U.uTheta, (a - STEP * i) * D2R);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  /* ---------- loop: runs only while something moves and the section is on screen ---------- */
  function frame(t) {
    raf = 0;
    let dt = Math.min(64, t - (last || t)) / 1000; last = t;
    const tg = target();
    let moving = false;
    if (!drag && (angle !== tg || vel !== 0)) {
      if (RM) { angle = tg; vel = 0; }
      else {
        while (dt > 0) { const h = Math.min(.004, dt); dt -= h;
          vel += (OMEGA * OMEGA * (tg - angle) - 2 * OMEGA * vel) * h; angle += vel * h; }
        if (Math.abs(tg - angle) < .0005 && Math.abs(vel) < .01) { angle = tg; vel = 0; } else moving = true;
      }
      dirty = true;
    }
    if (dirty) { dirty = false; draw(angle); }
    if (moving || drag) kick();
  }
  function kick() { if (!raf && visible) { if (!raf) raf = requestAnimationFrame(frame); } }

  new IntersectionObserver(es => { visible = es[0].isIntersecting;
    if (visible) { if (!entered && es[0].intersectionRatio > .25) entered = true; last = 0; dirty = true; kick(); }
  }, { threshold: [0, .25, .5] }).observe(stage);
  new ResizeObserver(layout).observe(stage);

  /* ---------- scroll: pin the section and turn the drum once around ---------- */
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.create({
      trigger: pin, start: "top top", end: () => "+=" + Math.round(N * SPACING * Math.max(k, .4)),
      pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: s => { scrollDeg = s.progress * 360; entered = true; kick(); }
    });
  }

  /* ---------- drag (mouse / pen; touch keeps scrolling the page) ---------- */
  stage.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    drag = { id: e.pointerId, y: e.clientY, t: performance.now(), v: 0 }; vel = 0; entered = true;
    stage.setPointerCapture(e.pointerId); stage.classList.add("is-drag"); kick();
  });
  stage.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now(), dd = -(e.clientY - drag.y) * degPerPx(), dt = Math.max(1, now - drag.t) / 1000;
    angle += dd; dirty = true; drag.v = .7 * (dd / dt) + .3 * drag.v; drag.y = e.clientY; drag.t = now; kick();
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    let tg = angle;
    if (!RM && performance.now() - drag.t < 90) { vel = drag.v; tg = angle + vel * 2 / OMEGA; } else vel = 0;
    dragDeg = tg - REST - scrollDeg; drag = null; stage.classList.remove("is-drag"); kick();
  };
  stage.addEventListener("pointerup", release); stage.addEventListener("pointercancel", release);

  layout();
  window.__reel = { get angle() { return angle; }, get target() { return target(); }, get k() { return k; } };
})();
