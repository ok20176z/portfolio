/* About page gate: the five letters of the name float around freely.
   They dodge the cursor, bump into each other and can be thrown.
   Put them in the slots as J E I  A N (drag, tap or type) and the page unlocks;
   after that the name stays a springy toy (it leans away from the cursor, letters hop on click).
   Markup: <section class="gate" id="gate" data-name="JEI AN"> … <div class="gate__stage"></div> … </section>
   Load BEFORE site.js so the scroll lock is in place first. */
(() => {
  "use strict";
  const gate = document.getElementById("gate"); if (!gate) return;
  const stage = gate.querySelector(".gate__stage"), slotsEl = gate.querySelector(".gate__slots");
  const status = gate.querySelector(".gate__status");
  const NAME = (gate.dataset.name || "JEI AN").toUpperCase();
  const WORDS = NAME.split(" "), TARGET = NAME.replace(/ /g, "");
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const html = document.documentElement;
  let solved = false, W = 0, H = 0, L = 0;

  /* ---------- scroll lock until solved ---------- */
  const block = e => { if (solved) return; e.preventDefault(); e.stopImmediatePropagation(); };
  const KEYS = new Set([" ", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"]);
  html.classList.add("is-locked");
  addEventListener("wheel", block, { passive: false, capture: true });
  addEventListener("touchmove", block, { passive: false, capture: true });
  addEventListener("scroll", () => { if (!solved && (scrollY || scrollX)) scrollTo(0, 0); }, { passive: true });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  addEventListener("click", e => {                                   /* in-page jumps wait for the name */
    if (solved) return; const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation(); nudge();
  }, true);
  const holdLenis = setInterval(() => { if (solved) return clearInterval(holdLenis); window.__lenis && window.__lenis.stop(); }, 200);

  /* ---------- slots ---------- */
  const slots = [];
  WORDS.forEach(w => { const g = document.createElement("span"); g.className = "gate__word";
    [...w].forEach(() => { const s = document.createElement("i"); s.className = "gate__slot"; g.appendChild(s); slots.push({ el: s, letter: null, x: 0, y: 0 }); });
    slotsEl.appendChild(g); });

  /* ---------- letters ---------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const LOOKS = ["", "is-line", "is-hot", "is-line", ""];           /* each loose letter wears its own look */
  const letters = [...TARGET].map((ch, i) => { const el = document.createElement("button");
    el.type = "button"; el.className = "gate__ch is-in " + LOOKS[i % LOOKS.length]; el.textContent = ch; el.setAttribute("aria-label", "Letter " + ch);
    stage.appendChild(el);
    return { i, ch, el, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, sc: 1, vs: 0, state: "slot", slot: slots[i], w: 0, h: 0 }; });
  letters.forEach((l, i) => slots[i].letter = l);

  function measure() {
    const r = stage.getBoundingClientRect(); W = r.width; H = r.height;
    L = parseFloat(getComputedStyle(letters[0].el).fontSize);
    letters.forEach(l => { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
    slots.forEach(s => { const b = s.el.getBoundingClientRect(); s.x = b.left - r.left + b.width / 2; s.y = b.top - r.top + b.height / 2; });
  }
  const put = l => { l.el.style.transform = `translate(${l.x - l.w / 2}px,${l.y - l.h / 2}px) rotate(${l.rot}deg) scale(${l.sc})`; };

  function free(l, kick) {
    if (l.slot) { l.slot.letter = null; l.slot.el.classList.remove("is-full"); l.slot = null; }
    l.state = "free"; l.el.classList.remove("is-in");
    if (kick) { const a = rnd(0, 6.283), sp = RM ? 0 : rnd(620, 1100); l.vx = Math.cos(a) * sp; l.vy = Math.sin(a) * sp - (RM ? 0 : 200); l.vr = RM ? 0 : rnd(-320, 320); l.vs = RM ? 0 : 4; }
    if (RM && kick) { l.x = rnd(l.w, W - l.w); l.y = Math.random() < .5 ? rnd(H * .14, H * .3) : rnd(H * .72, H * .86); l.rot = rnd(-18, 18); }
  }
  function seat(l, s) {
    if (!s || s.letter) return false;
    if (l.slot) { l.slot.letter = null; l.slot.el.classList.remove("is-full"); }
    l.slot = s; s.letter = l; s.el.classList.add("is-full"); l.state = "slot"; l.el.classList.add("is-in");
    l.rot = ((l.rot + 180) % 360 + 360) % 360 - 180;
    if (!RM) { l.vs = 7; l.vr += (l.i % 2 ? 1 : -1) * 260; }          /* snap in with a pop and a wobble */
    s.el.classList.remove("is-pop"); void s.el.offsetWidth; s.el.classList.add("is-pop");
    check(); return true;
  }
  const firstEmpty = () => slots.find(s => !s.letter);
  const say = t => { if (status) status.textContent = t; };
  function nudge() { gate.classList.remove("is-nudge"); void gate.offsetWidth; gate.classList.add("is-nudge"); }
  function hop(l, k) { if (RM) return; l.vy -= 720 * (k || 1); l.vr += (l.i % 2 ? 1 : -1) * 420 * (k || 1); l.vs += 5 * (k || 1); }

  function check() {
    if (slots.some(s => !s.letter)) return;
    const word = slots.map(s => s.letter.ch).join("");
    if (word === TARGET) return win();
    nudge(); say("Not quite — try another order.");
    setTimeout(() => { if (solved) return; slots.forEach((s, i) => { if (s.letter && s.letter.ch !== TARGET[i]) free(s.letter, true); }); }, 520);
  }
  function win() {
    solved = true; html.classList.remove("is-locked"); gate.classList.add("is-solved");
    letters.forEach((l, i) => setTimeout(() => hop(l), 140 + i * 95));   /* a wave runs through the name */
    say("Jei An. Nice to meet you — scroll down.");
    window.__lenis && window.__lenis.start();
    window.ScrollTrigger && ScrollTrigger.refresh();
  }

  /* ---------- pointer: the cursor pushes letters; drag, throw, tap ---------- */
  let drag = null, px = -9999, py = -9999;
  gate.addEventListener("pointermove", e => { const r = stage.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
  gate.addEventListener("pointerleave", () => { px = py = -9999; });
  letters.forEach(l => {
    l.el.addEventListener("pointerdown", e => { if (!started || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (solved) { hop(l); const n = letters[l.i - 1], m = letters[l.i + 1]; n && setTimeout(() => hop(n, .45), 70); m && setTimeout(() => hop(m, .45), 70); return; }
      e.preventDefault(); try { l.el.setPointerCapture(e.pointerId); } catch (_) { }
      drag = { l, id: e.pointerId, ox: e.clientX - l.x, oy: e.clientY - l.y, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false, vx: 0, vy: 0 };
    });
    l.el.addEventListener("pointermove", e => { if (!drag || drag.l !== l || e.pointerId !== drag.id) return;
      if (!drag.moved) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return; drag.moved = true; free(l, false); l.state = "drag"; l.el.classList.add("is-drag"); }
      const now = performance.now(), dt = Math.max(1, now - drag.t) / 1000, nx = e.clientX - drag.ox, ny = e.clientY - drag.oy;
      drag.vx = .7 * ((nx - l.x) / dt) + .3 * drag.vx; drag.vy = .7 * ((ny - l.y) / dt) + .3 * drag.vy; drag.t = now;
      l.x = nx; l.y = ny;
      const near = nearest(l); slots.forEach(s => s.el.classList.toggle("is-near", s === near));
    });
    const up = e => { if (!drag || drag.l !== l || e.pointerId !== drag.id) return; const d = drag; drag = null;
      l.el.classList.remove("is-drag"); slots.forEach(s => s.el.classList.remove("is-near"));
      if (!d.moved) { if (l.slot) free(l, true); else if (!seat(l, firstEmpty())) nudge(); return; }      /* tap */
      const s = nearest(l);
      if (s) seat(l, s); else { l.state = "free"; const fresh = performance.now() - d.t < 90;
        l.vx = fresh ? Math.max(-2200, Math.min(2200, d.vx)) : 0; l.vy = fresh ? Math.max(-2200, Math.min(2200, d.vy)) : 0; l.vr = RM ? 0 : l.vx * .14; }
    };
    l.el.addEventListener("pointerup", up); l.el.addEventListener("pointercancel", up);
    l.el.addEventListener("click", e => { if (e.detail !== 0 || !started) return;                          /* keyboard activate */
      if (solved) return hop(l); if (l.slot) free(l, true); else if (!seat(l, firstEmpty())) nudge(); });
  });
  function nearest(l) { let best = null, bd = L * .62;
    slots.forEach(s => { if (s.letter) return; const d = Math.hypot(s.x - l.x, s.y - l.y); if (d < bd) { bd = d; best = s; } }); return best; }

  /* ---------- keyboard: type the name, Backspace takes the last letter out ---------- */
  addEventListener("keydown", e => {
    if (solved) return;
    if (KEYS.has(e.key) && !(e.key === " " && e.target.closest && e.target.closest("button,a"))) { e.preventDefault(); if (e.key !== " ") nudge(); return; }
    if (!started || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Backspace") { const s = [...slots].reverse().find(s => s.letter); if (s) { free(s.letter, true); e.preventDefault(); } return; }
    const k = e.key.length === 1 ? e.key.toUpperCase() : ""; if (!k) return;
    const l = letters.find(l => l.ch === k && !l.slot); if (l) seat(l, firstEmpty());
  }, true);

  /* ---------- loop ---------- */
  let last = 0, started = false, vis = true, running = false;
  function step(dt) {
    const R = L * .95;
    letters.forEach(l => {
      /* scale is always a spring, so every pop overshoots and settles */
      const st = l.state === "drag" ? 1.1 : 1;
      l.vs += ((st - l.sc) * 320 - l.vs * 15) * dt; l.sc += l.vs * dt;
      if (l.state === "free") {
        const dx = l.x - px, dy = l.y - py, d = Math.hypot(dx, dy);
        if (d < R && d > .01) { const f = 2600 * (1 - d / R); l.vx += dx / d * f * dt; l.vy += dy / d * f * dt; l.vr += (dx > 0 ? 1 : -1) * 240 * dt; }   /* dodge the cursor */
        const sp = Math.hypot(l.vx, l.vy), drift = 30;
        if (sp > drift) { const f = Math.pow(.2, dt); l.vx *= f; l.vy *= f; }
        else if (sp < drift * .6) { const a = sp > .01 ? Math.atan2(l.vy, l.vx) : rnd(0, 6.283); l.vx += Math.cos(a) * 34 * dt; l.vy += Math.sin(a) * 34 * dt; }
        l.vr *= Math.pow(.3, dt); if (Math.abs(l.vr) < 6) l.vr += (l.vr < 0 ? -1 : 1) * 5 * dt;
        l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt;
        const mx = l.w * .5, top = Math.max(64, l.h * .38), bot = H - l.h * .38;
        if (l.x < mx) { l.x = mx; l.vx = Math.abs(l.vx); l.vs += 2; } else if (l.x > W - mx) { l.x = W - mx; l.vx = -Math.abs(l.vx); l.vs += 2; }
        if (l.y < top) { l.y = top; l.vy = Math.abs(l.vy); l.vs += 2; } else if (l.y > bot) { l.y = bot; l.vy = -Math.abs(l.vy); l.vs += 2; }
      } else if (l.state === "slot" && l.slot) {
        let fx = (l.slot.x - l.x) * 190 - l.vx * 15, fy = (l.slot.y - l.y) * 190 - l.vy * 15;      /* bouncy spring home */
        if (solved) { const dx = l.x - px, dy = l.y - py, d = Math.hypot(dx, dy); if (d < R && d > .01) { const f = 5200 * (1 - d / R); fx += dx / d * f; fy += dy / d * f; l.vr += (dx > 0 ? 1 : -1) * 500 * dt; } }
        l.vx += fx * dt; l.vy += fy * dt; l.x += l.vx * dt; l.y += l.vy * dt;
        l.vr += (-l.rot * 150 - l.vr * 11) * dt; l.rot += l.vr * dt;
      }
    });
    /* loose letters bump into each other */
    for (let a = 0; a < letters.length; a++) for (let b = a + 1; b < letters.length; b++) {
      const p = letters[a], q = letters[b]; if (p.state !== "free" || q.state !== "free") continue;
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), min = L * .62; if (d >= min || d < .01) continue;
      const nx = dx / d, ny = dy / d, o = (min - d) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
      const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (rv < 0) { p.vx += nx * rv; p.vy += ny * rv; q.vx -= nx * rv; q.vy -= ny * rv; p.vr -= rv * .4; q.vr += rv * .4; p.vs += 1.5; q.vs += 1.5; }
    }
  }
  function frame(t) {
    if (!vis) { running = false; last = 0; return; }
    let dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    if (RM) letters.forEach(l => { if (l.state === "slot" && l.slot) { l.x = l.slot.x; l.y = l.slot.y; l.rot = 0; l.sc = 1; } });
    else for (let n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; n--;) step(h);
    letters.forEach(put);
    requestAnimationFrame(frame);
  }
  const run = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; vis && run(); }).observe(gate);

  function init() {
    measure(); letters.forEach(l => { l.x = l.slot.x; l.y = l.slot.y; put(l); });
    gate.classList.add("is-ready"); run();
    setTimeout(() => {                                               /* show the name once, then let it burst apart */
      if (solved) return; started = true; gate.classList.add("is-open");
      letters.forEach(l => free(l, true)); say("Put the letters back to spell the name.");
    }, RM ? 500 : 1300);
    setTimeout(() => { if (!solved) gate.classList.add("is-hint"); }, 16000);
  }
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { measure(); letters.forEach(l => { if (l.state === "free") { l.x = Math.min(W - l.w / 2, Math.max(l.w / 2, l.x)); l.y = Math.min(H - l.h / 2, Math.max(l.h / 2, l.y)); } }); }, 120); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(init, init);
  window.__gate = { get solved() { return solved; }, letters, slots };
})();
