/* Jei An portfolio — motion */
(function () {
  const d = document, html = d.documentElement;
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const ROOT = d.body.dataset.root || "";
  const $ = (s, c) => (c || d).querySelector(s), $$ = (s, c) => [...(c || d).querySelectorAll(s)];
  if (!window.gsap) { html.classList.remove("js"); return; }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- render project rows from data ---------- */
  const list = $("#projects-list");
  if (list && window.WORKS) {
    let n = 0;
    const m = (src, cls) => {
      if (src.startsWith("vid:")) { const [v, p] = src.slice(4).split("|");
        return `<div class="media prj__m ${cls}"><video muted loop playsinline preload="none" poster="${ROOT + p}" data-src="${ROOT + v}"></video></div>`; }
      return `<div class="media prj__m ${cls}"><img src="${ROOT + src}" alt="" loading="lazy"></div>`;
    };
    list.innerHTML = WORKS.map(w => w.chapters.map(c => { n++;
      return `<a class="prj" href="${ROOT + w.href + c.anchor}" data-cursor="View project">
        <div class="prj__track">${m(c.media[0], "prj__m--side")}${m(c.media[1], "prj__m--main")}${m(c.media[2], "prj__m--side")}</div>
        <div class="grid prj__meta">
          <span class="n">${n}</span>
          <p class="t"><b>${c.title}</b> <span class="mut">(${c.type})</span><br><span class="lnk prj__go">Project link ↗</span></p>
          <span class="y">${w.year}</span>
          <p class="r">${w.team}<br><br><span class="mut">Role</span><br>${c.role}</p>
        </div></a>`; }).join("")).join("");
  }

  /* ---------- split text ---------- */
  function split(el) {
    const mode = el.dataset.split;
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = d.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(d.createTextNode(" ")); return; }
            const w = d.createElement("span"); w.className = "w";
            if (mode === "chars") { [...tok].forEach(c => { const s = d.createElement("span"); s.className = "ch"; s.textContent = c; w.appendChild(s); }); }
            else { const i = d.createElement("span"); i.className = "wi"; i.textContent = tok; w.appendChild(i); }
            frag.appendChild(w);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== "BR") walk(ch);
      });
    };
    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    walk(el); el.classList.add("is-split");
    return $$(mode === "chars" ? ".ch" : ".wi", el);
  }

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !RM) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update); window.__lenis = lenis;
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- cursor bubble ---------- */
  const cur = $(".cursor"), curL = cur && $("i", cur);
  if (cur && FINE) {
    const qx = gsap.quickTo(cur, "x", { duration: .5, ease: "power3.out" }), qy = gsap.quickTo(cur, "y", { duration: .5, ease: "power3.out" });
    addEventListener("pointermove", e => { qx(e.clientX); qy(e.clientY); });
    d.addEventListener("pointerover", e => {
      const t = e.target.closest("[data-cursor]");
      if (t) { curL.textContent = t.dataset.cursor; gsap.to(curL, { scale: 1, duration: .6, ease: "power4.out", overwrite: true }); }
      else gsap.to(curL, { scale: 0, duration: .35, ease: "power3.out", overwrite: true });
    });
  }

  /* ---------- page transition ---------- */
  const curtain = $(".curtain");
  d.addEventListener("click", e => {
    const a = e.target.closest("a[href]"); if (!a || RM || !curtain) return;
    const u = new URL(a.href, location.href);
    if (a.target === "_blank" || u.origin !== location.origin || e.metaKey || e.ctrlKey || u.protocol === "mailto:") return;
    if (u.pathname === location.pathname) { if (u.hash) { e.preventDefault(); const t = $(u.hash); t && (lenis ? lenis.scrollTo(t, { duration: 1.6 }) : t.scrollIntoView()); } return; }
    e.preventDefault();
    gsap.fromTo(curtain, { yPercent: 100 }, { yPercent: 0, duration: .7, ease: "power3.inOut", onComplete: () => location.href = a.href });
  });
  addEventListener("pageshow", e => { if (e.persisted && curtain) gsap.set(curtain, { yPercent: 100 }); });

  /* ---------- reveals ---------- */
  function reveals() {
    $$("[data-split]").forEach(el => {
      const parts = split(el); if (RM) return;
      const chars = el.dataset.split === "chars";
      gsap.set(parts, { yPercent: 115 });
      const play = () => gsap.to(parts, { yPercent: 0, duration: chars ? 1.1 : 1, ease: "expo.out", stagger: chars ? .028 : .018, delay: +el.dataset.delay || 0 });
      if (el.closest("[data-intro]")) intro.push(play);
      else ScrollTrigger.create({ trigger: el, start: "top 92%", once: true, onEnter: play });
    });
    if (RM) return;
    $$("[data-reveal]").forEach(el => {
      const inner = el.firstElementChild;
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", once: true } });
      tl.to(el, { clipPath: "inset(0% 0 0 0)", duration: 1.3, ease: "expo.out" })
        .from(inner, { scale: 1.35, duration: 1.7, ease: "expo.out" }, 0);
    });
    $$("[data-parallax]").forEach(el => {
      const k = +el.dataset.parallax;
      gsap.fromTo(el, { yPercent: -k * 100 }, { yPercent: k * 100, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
    $$("[data-fade]").forEach(el => gsap.from(el, { autoAlpha: 0, y: 24, duration: 1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } }));
    /* giant word lines slide sideways with scroll */
    $$(".words__l").forEach((el, i) => gsap.fromTo(el, { xPercent: i % 2 ? 7 : -7 }, { xPercent: i % 2 ? -7 : 7, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: .6 } }));
    /* project rows: track drifts, side images counter-move */
    $$(".prj").forEach((p, i) => {
      const tr = $(".prj__track", p);
      const c = () => (innerWidth - tr.scrollWidth) / 2, k = () => innerWidth * .06 * (i % 2 ? -1 : 1);
      gsap.fromTo(tr, { x: () => c() + k() }, { x: () => c() - k(), ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: .5, invalidateOnRefresh: true } });
      $$(".prj__m img, .prj__m video", p).forEach(im => gsap.fromTo(im, { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "center center", scrub: true } }));
      /* drag the row sideways (mouse, pen or touch); a drag never opens the link */
      { let off = 0, d = null, moved = false, coast = null;
        const lim = () => Math.max(0, (tr.scrollWidth - innerWidth) / 2) + innerWidth * .04;
        const set = v => { off = Math.max(-lim(), Math.min(lim(), v)); tr.style.left = off + "px"; };
        tr.style.position = "relative";
        $$("img, video", tr).forEach(m => m.draggable = false);
        p.addEventListener("dragstart", e => e.preventDefault());
        tr.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button !== 0) return;
          coast && coast.kill(); d = { id: e.pointerId, x: e.clientX, y: e.clientY, o: off, t: performance.now(), v: 0, lock: false }; moved = false; });
        addEventListener("pointermove", e => { if (!d || e.pointerId !== d.id) return;
          const dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (!d.lock) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return; d.lock = moved = true; p.classList.add("is-drag"); try { tr.setPointerCapture(d.id); } catch (_) { } }
          const now = performance.now(), prev = off; set(d.o + dx);
          d.v = .7 * ((off - prev) / Math.max(1, now - d.t) * 1000) + .3 * d.v; d.t = now; });
        const up = e => { if (!d || e.pointerId !== d.id) return;
          if (d.lock && !RM && performance.now() - d.t < 90) { const o = { v: off }; coast = gsap.to(o, { v: off + d.v * .35, duration: .9, ease: "power3.out", onUpdate: () => set(o.v) }); }
          d = null; p.classList.remove("is-drag"); };
        addEventListener("pointerup", up); addEventListener("pointercancel", up);
        p.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; } }, true);
      }
      gsap.from($$(".prj__meta > *", p), { autoAlpha: 0, y: 18, duration: .9, ease: "expo.out", stagger: .06, scrollTrigger: { trigger: $(".prj__meta", p), start: "top 96%", once: true } });
    });
    /* banner ghost text trails */
    $$(".banner").forEach(b => {
      $$(".ghost", b).forEach((g, i) => gsap.fromTo(g, { yPercent: (i + 1) * 46, opacity: .0 }, { yPercent: 0, opacity: .6, ease: "none", scrollTrigger: { trigger: b, start: "top bottom", end: "center center", scrub: true } }));
      gsap.fromTo($(".banner__txt", b), { xPercent: 6 }, { xPercent: -6, ease: "none", scrollTrigger: { trigger: b, start: "top bottom", end: "bottom top", scrub: true } });
    });
    /* rows enter */
    $$(".rows").forEach(r => gsap.from($$(".row", r), { autoAlpha: 0, y: 26, duration: .9, ease: "expo.out", stagger: .05, scrollTrigger: { trigger: r, start: "top 88%", once: true } }));
    /* marquee */
    $$(".marq__in").forEach((m, i) => { m.innerHTML += m.innerHTML;
      gsap.fromTo(m, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, ease: "none", duration: 38, repeat: -1 });
      gsap.to(m, { x: i % 2 ? 160 : -160, ease: "none", scrollTrigger: { trigger: m, start: "top bottom", end: "bottom top", scrub: .8 } }); });
  }

  /* ---------- videos play only in view ---------- */
  function videos() {
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target;
      if (e.isIntersecting) { if (v.dataset.src && !v.src) v.src = v.dataset.src; if (!RM) v.play().catch(() => { }); } else v.pause(); }), { rootMargin: "100px" });
    $$("video[muted]").forEach(v => io.observe(v));
  }

  /* ---------- accordion rows ---------- */
  $$(".row__btn").forEach(b => b.addEventListener("click", () => {
    const row = b.parentElement, body = $(".row__body", row), open = row.classList.toggle("is-open");
    b.setAttribute("aria-expanded", open);
    gsap.to(body, { height: open ? "auto" : 0, duration: RM ? 0 : .8, ease: "expo.out", onComplete: () => ScrollTrigger.refresh() });
    if (open && !RM) gsap.from($$("p", body), { y: 20, autoAlpha: 0, duration: .8, ease: "expo.out", stagger: .06 });
  }));

  /* ---------- hero ---------- */
  const intro = [];
  function hero() {
    const h = $(".hero"); if (!h || RM) return;
    const layers = $$("[data-depth]", h);
    const q = layers.map(l => [gsap.quickTo(l, "x", { duration: 1.2, ease: "power3.out" }), gsap.quickTo(l, "y", { duration: 1.2, ease: "power3.out" }), +l.dataset.depth]);
    if (FINE) h.addEventListener("pointermove", e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; q.forEach(([a, b, k]) => { a(-x * k * 44); b(-y * k * 28); }); });
    const img = $(".hero__poster img");
    gsap.to(img, { y: -10, duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: "top top", end: "bottom bottom", scrub: .4 } });
    tl.to(".hero__scale", { scale: 1.22, yPercent: -6, ease: "none" }, 0)
      .to(".hero__txt, .hero__scroll", { autoAlpha: 0, y: -40, ease: "none", duration: .35 }, 0);
    gsap.set(".hero__poster", { yPercent: 6, scale: 1.06, autoAlpha: 0 });
    intro.push(() => gsap.to(".hero__poster", { yPercent: 0, scale: 1, autoAlpha: 1, duration: 2, ease: "expo.out" }));
  }

  /* ---------- mascot follows cursor, chases treats ---------- */
  function mascot() {
    const zone = $(".words[data-mascot]"), m = zone && $(".mascot", zone); if (!m || !FINE || RM) { m && (m.style.display = "none"); return; }
    const img = $("img", m); let tx = innerWidth * .5, ty = 200, x = tx, y = ty, treats = [], last = 0;
    zone.addEventListener("pointermove", e => { const r = zone.getBoundingClientRect(); if (!treats.length) { tx = e.clientX - r.left; ty = e.clientY - r.top; } });
    zone.addEventListener("click", e => { const r = zone.getBoundingClientRect(); const t = d.createElement("i"); t.className = "treat"; zone.appendChild(t);
      const o = { x: e.clientX - r.left, y: e.clientY - r.top, el: t }; gsap.set(t, { x: o.x - 7, y: o.y - 7 }); gsap.from(t, { scale: 0, duration: .5, ease: "back.out(3)" }); treats.push(o); });
    gsap.ticker.add(() => {
      if (treats.length) { tx = treats[0].x; ty = treats[0].y; }
      const k = treats.length ? .09 : .06, dx = tx - x, dy = ty - y; x += dx * k; y += dy * k;
      const w = m.offsetWidth; gsap.set(m, { x: x - w / 2, y: y - w * 1.05 });
      const sp = Math.hypot(dx, dy); last += (Math.min(sp, 120) / 120 - last) * .1;
      gsap.set(img, { scaleX: dx < -2 ? 1 : dx > 2 ? -1 : gsap.getProperty(img, "scaleX"), rotation: Math.sin(performance.now() / 90) * 7 * last, y: -Math.abs(Math.sin(performance.now() / 110)) * 9 * last });
      if (treats.length && sp < 14) { const t = treats.shift(); gsap.to(t.el, { scale: 0, duration: .25, onComplete: () => t.el.remove() }); gsap.fromTo(img, { scaleY: .8 }, { scaleY: 1, duration: .6, ease: "elastic.out(1,.4)" }); }
    });
  }

  /* ---------- magnetic links ---------- */
  function magnetic() { if (!FINE || RM) return;
    $$("[data-magnet]").forEach(el => { const qx = gsap.quickTo(el, "x", { duration: .6, ease: "power3.out" }), qy = gsap.quickTo(el, "y", { duration: .6, ease: "power3.out" });
      el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .35); qy((e.clientY - r.top - r.height / 2) * .35); });
      el.addEventListener("pointerleave", () => { qx(0); qy(0); }); }); }

  /* ---------- boot ---------- */
  hero(); reveals(); videos(); mascot(); magnetic();
  const loader = $(".loader"), seen = sessionStorage.getItem("ja-seen");
  const start = () => { intro.forEach(f => f()); gsap.from(".nav > *", { yPercent: -160, autoAlpha: 0, duration: 1, ease: "expo.out", stagger: .06 }); };
  if (RM) { loader && loader.remove(); }
  else if (!loader || seen) {
    loader && loader.remove();
    if (curtain) gsap.fromTo(curtain, { yPercent: 0 }, { yPercent: -100, duration: .9, ease: "power3.inOut", onStart: start, onComplete: () => gsap.set(curtain, { yPercent: 100 }) });
    else start();
  } else {
    sessionStorage.setItem("ja-seen", 1);
    lenis && lenis.stop(); const num = $("b", loader), o = { v: 0 };
    gsap.timeline()
      .to(o, { v: 100, duration: 2.1, ease: "power2.inOut", onUpdate: () => num.textContent = String(Math.round(o.v)).padStart(3, "0") })
      .to(loader.children, { yPercent: -120, duration: .7, ease: "power3.in", stagger: .05 }, "+=.15")
      .to(loader, { yPercent: -100, duration: .9, ease: "power3.inOut", onStart: () => { start(); lenis && lenis.start(); }, onComplete: () => loader.remove() }, "-=.25");
  }
  addEventListener("load", () => ScrollTrigger.refresh());
  if (location.hash && $(location.hash)) setTimeout(() => lenis ? lenis.scrollTo($(location.hash), { immediate: true }) : $(location.hash).scrollIntoView(), 300);
})();
