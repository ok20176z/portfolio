/* The few moving moments on the site. Rule: nothing moves on its own while reading,
   except a number that counts up once. Everything else answers the visitor.
   1. [data-viewer]  MOVI angle viewer: drag the image, press a button or use the arrow keys.
   2. [data-preview] home tiles: hover plays a short silent clip, leaving stops it (mouse only).
   3. [data-count]   stat numbers count up once when they first come into view. */
(() => {
  "use strict";
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 1. angle viewer ---------- */
  document.querySelectorAll("[data-viewer]").forEach(v => {
    const stage = v.querySelector(".viewer__stage");
    const imgs = [...stage.querySelectorAll("img")];
    const btns = [...v.querySelectorAll(".viewer__btns button")];
    const turn = imgs.filter(i => i.dataset.turn !== "no");        /* views reached by dragging */
    let cur = 0;
    const show = i => {
      cur = (i + imgs.length) % imgs.length;
      imgs.forEach((im, k) => im.classList.toggle("is-on", k === cur));
      btns.forEach((b, k) => b.setAttribute("aria-pressed", k === cur ? "true" : "false"));
      stage.setAttribute("aria-label", "MOVI, " + imgs[cur].alt);
    };
    btns.forEach((b, k) => b.addEventListener("click", () => show(k)));
    stage.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    const step = d => {
      let t = turn.indexOf(imgs[cur]); if (t < 0) t = 0;
      show(imgs.indexOf(turn[(t + d + turn.length) % turn.length]));
    };
    /* drag: every 70px of horizontal travel turns one view */
    let x0 = null, moved = 0;
    stage.addEventListener("pointerdown", e => { x0 = e.clientX; moved = 0; stage.setPointerCapture(e.pointerId); stage.classList.add("is-drag"); });
    stage.addEventListener("pointermove", e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) >= 70) { step(dx < 0 ? 1 : -1); x0 = e.clientX; moved++; }
    });
    const end = () => { x0 = null; stage.classList.remove("is-drag"); };
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
    show(0);
  });

  /* ---------- 2. hover preview on tiles ---------- */
  if (FINE && !RM) document.querySelectorAll("[data-preview]").forEach(t => {
    const ph = t.querySelector(".ph"); let vid = null;
    t.addEventListener("pointerenter", () => {
      if (!vid) {
        vid = document.createElement("video");
        Object.assign(vid, { muted: true, loop: true, playsInline: true, preload: "auto", src: t.dataset.preview });
        vid.setAttribute("aria-hidden", "true"); vid.className = "ph__clip"; ph.appendChild(vid);
      }
      ph.classList.add("is-playing"); vid.currentTime = 0; vid.play().catch(() => {});
    });
    t.addEventListener("pointerleave", () => { if (!vid) return; ph.classList.remove("is-playing"); vid.pause(); });
  });

  /* ---------- 3. count up once ---------- */
  const counts = document.querySelectorAll("[data-count]");
  if (!RM && counts.length && "IntersectionObserver" in window) {
    const fmt = (el, p) => {
      const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), v = to * p;
      if (el.dataset.unit === "hm") { const m = Math.round(v); return Math.floor(m / 60) + "h " + (m % 60) + "m"; }
      return v.toFixed(dec) + (el.dataset.unit || "");
    };
    const run = el => {
      const final = el.textContent, t0 = performance.now(), D = 1400;
      el.style.minWidth = el.offsetWidth + "px";
      const tick = now => {
        const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
        el.textContent = p < 1 ? fmt(el, e) : final;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { threshold: .6 });
    counts.forEach(c => io.observe(c));
  }
})();

/* 4. [data-tabs] click-to-switch panels: closer-look numbers and app views.
   Every button with the same data-tab index shows the panel with that data-panel index. */
(() => {
  "use strict";
  document.querySelectorAll("[data-tabs]").forEach(box => {
    const btns = [...box.querySelectorAll("[data-tab]")];
    const panels = [...box.querySelectorAll("[data-panel]")];
    const show = i => {
      btns.forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === String(i) ? "true" : "false"));
      panels.forEach(p => { p.hidden = p.dataset.panel !== String(i); });
    };
    btns.forEach(b => b.addEventListener("click", () => show(b.dataset.tab)));
    show(0);
  });
})();

/* 5. Reveal once: each block rises into place the first time it scrolls into view, then stays.
   Nothing is tied to the scroll position, nothing loops. Off for reduced motion (no .motion class). */
(() => {
  "use strict";
  if (!document.documentElement.classList.contains("motion")) return;
  const SEL = [
    ".intro > *", ".chap-head > *", ".head-row", ".tile", ".split > *", ".step", ".cv > *",
    ".stats > div", ".duo figure", ".duo--even > *", ".look", ".bleed__txt", ".bleed__pic",
    ".card", ".story figure", ".film", ".zig figure", ".dockband__txt", ".dockband__pic",
    ".dockband__row > *", ".brand__wide", ".box > *", ".trio > *", ".apptabs > *", ".specs > *",
    ".next", ".summary__txt > *", ".summary .viewer", ".game > *", ".cover", ".foot__in > *", ".shelf > li"
  ].join(",");
  const els = [...document.querySelectorAll(SEL)];
  els.forEach(el => {
    el.classList.add("rv");
    const sibs = [...el.parentElement.children].filter(c => c.matches(SEL));
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 90 + "ms");
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  els.forEach(el => io.observe(el));
})();

/* 6. About "How I work" drawings: each line draws itself once when the card first shows. */
(() => {
  "use strict";
  if (!document.documentElement.classList.contains("motion")) return;
  document.querySelectorAll(".step svg").forEach(svg => {
    let i = 0;
    svg.querySelectorAll("path, circle, ellipse, rect").forEach(el => {
      if (el.closest(".f") && !(el.tagName === "path")) return;   // filled swatches and dots fade in instead
      if (el.classList.contains("c")) return;                     // dashed guide lines stay as they are
      el.setAttribute("pathLength", "1");
      el.classList.add("draw");
      el.style.setProperty("--i", i++);
    });
  });
})();

/* 7. A blue dot that follows the pointer a little behind, the way a dog follows MOVI.
   Desktop mouse only; it only moves while the pointer moves, and stops when it catches up. */
(() => {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dot = document.createElement("div");
  dot.className = "follow";
  dot.setAttribute("aria-hidden", "true");
  dot.innerHTML = "<span></span>";
  document.body.appendChild(dot);
  const label = dot.firstChild;
  let x = -100, y = -100, tx = -100, ty = -100, raf = 0;
  const step = () => {
    x += (tx - x) * 0.18; y += (ty - y) * 0.18;
    dot.style.transform = `translate(${x}px, ${y}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(step) : 0;
  };
  const say = el => {
    if (!el) return "";
    if (el.dataset.cursor) return el.dataset.cursor;
    if (el.matches("video")) return "Play";
    const h = el.getAttribute("href") || "";
    if (h.startsWith("mailto:")) return "Email";
    if (el.target === "_blank") return "Open";
    if (el.matches(".tile, .item, .cover, .next")) return "View";
    return "";
  };
  addEventListener("pointermove", e => {
    tx = e.clientX; ty = e.clientY;
    dot.classList.add("is-on");
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  document.addEventListener("pointerleave", () => dot.classList.remove("is-on"));
  document.addEventListener("pointerover", e => {
    const t = e.target;
    const big = t.closest("[data-cursor], .tile, .item, .cover, .next, video, a[href^='mailto:'], a[target='_blank']");
    const small = t.closest("a, button, summary, [tabindex]");
    const pic = t.closest(".ph, .item__pic");
    const word = say(big);
    label.textContent = word;
    dot.className = "follow is-on" + (word ? " is-say" : small ? " is-press" : pic ? " is-look" : "");
    if (t.closest(".sec--blue, .next--blue, .foot, .card--blue, .hero")) dot.classList.add("on-dark");
  });
})();

/* 8. Material loupe: over a close-up, a round lens shows the felt and fabric at 2.5x. */
(() => {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.querySelectorAll(".look__panel .ph, .bleed__pic").forEach(ph => {
    const img = ph.querySelector("img");
    const lens = document.createElement("div");
    lens.className = "loupe";
    lens.setAttribute("aria-hidden", "true");
    ph.appendChild(lens);
    ph.classList.add("has-loupe");
    const Z = 2.5;
    ph.addEventListener("pointermove", e => {
      const r = ph.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      // the picture is object-fit: cover, so map the pointer into the drawn picture
      const s = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      const ox = (r.width - w) / 2, oy = (r.height - h) / 2;
      lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      lens.style.backgroundSize = `${w * Z}px ${h * Z}px`;
      lens.style.backgroundPosition = `${-(px - ox) * Z + 80}px ${-(py - oy) * Z + 80}px`;
      lens.style.transform = `translate(${px - 80}px, ${py - 80}px)`;
    });
  });
})();

/* 9. Chapter line: a thin blue line under the in-page menu fills as you read,
   and the chapter you are in turns dark. */
(() => {
  "use strict";
  const toc = document.querySelector(".toc");
  if (!toc) return;
  const bar = document.createElement("span");
  bar.className = "toc__bar";
  bar.setAttribute("aria-hidden", "true");
  toc.appendChild(bar);
  const links = [...toc.querySelectorAll("a[href^='#']")];
  const secs = links.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const first = secs[0], last = document.querySelector("main > :last-child");
  let tick = 0;
  const update = () => {
    tick = 0;
    const start = first.offsetTop - innerHeight * 0.3;
    const end = last.offsetTop + last.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, (scrollY - start) / (end - start)));
    bar.style.transform = `scaleX(${p})`;
    let cur = -1;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = i; });
    links.forEach((a, i) => {
      if (i === cur) { a.setAttribute("aria-current", "location");
        if (toc.scrollWidth > toc.clientWidth) toc.scrollTo({ left: a.offsetLeft - 24, behavior: "smooth" }); }
      else a.removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", () => { if (!tick) tick = requestAnimationFrame(update); }, { passive: true });
  addEventListener("resize", update);
  update();
})();

/* 10. Little MOVI gestures. Each one answers an action once; nothing loops on its own. */
(() => {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  // a) Closer look: when a part is opened, its picture answers the way that part moves
  //    (visor light sweeps, ears perk, back pad is patted, tail wags, leg hops, contact glows).
  if (!calm) document.querySelectorAll(".look__panel").forEach(p => {
    const ph = p.querySelector(".ph");
    if (!ph) return;
    new MutationObserver(() => { if (!p.hidden) replay(ph, "is-react"); })
      .observe(p, { attributes: true, attributeFilter: ["hidden"] });
    ph.addEventListener("animationend", e => { if (e.target === ph || e.pseudoElement) ph.classList.remove("is-react"); });
  });


  // c) Charging dock: the first time the dock photo comes into view, a charge bar fills once.
  document.querySelectorAll(".dockband__pic").forEach(pic => {
    const c = document.createElement("span");
    c.className = "charge";
    c.setAttribute("aria-hidden", "true");
    c.innerHTML = '<span class="charge__lab">Charging</span><span class="charge__bar"><i></i></span><b>0%</b>';
    pic.appendChild(c);
    const lab = c.querySelector(".charge__lab"), num = c.querySelector("b"), bar = c.querySelector("i");
    const done = () => { lab.textContent = "Charged"; num.textContent = "100%"; bar.style.transform = "scaleX(1)"; c.classList.add("is-full"); };
    if (calm || !("IntersectionObserver" in window)) { done(); return; }
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now() + 500, T = 2200;
      const step = now => {
        const k = Math.min(1, Math.max(0, (now - t0) / T));
        const v = 1 - Math.pow(1 - k, 3);
        bar.style.transform = `scaleX(${v})`;
        num.textContent = Math.round(v * 100) + "%";
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    }, { threshold: .5 });
    io.observe(pic);
  });

  // d) Footer name: each letter lifts its head like a dog.
  //    The pointer only has to pass near a letter, and the name says hello once when it first appears,
  //    so nobody walks past it without noticing.
  document.querySelectorAll(".foot__word").forEach(w => {
    w.innerHTML = [...w.textContent].map(ch => ch === " " ? "<span class=\"sp\"> </span>" : `<span class="ltr">${ch}</span>`).join("");
    w.dataset.cursor = "Pet";
    if (calm) return;
    const ltrs = [...w.querySelectorAll(".ltr")];
    const hop = l => { if (!l.classList.contains("is-hop")) l.classList.add("is-hop"); };
    ltrs.forEach(l => {
      l.addEventListener("click", () => hop(l));
      l.addEventListener("animationend", () => l.classList.remove("is-hop"));
    });

    // pass-by: a letter lifts when the pointer comes within reach of it (once per approach)
    const near = new Set();
    const foot = w.closest(".foot") || w;
    foot.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const wr = w.getBoundingClientRect();
      const reachY = wr.height * 0.6;
      ltrs.forEach(l => {
        const r = l.getBoundingClientRect();
        const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
        const dy = Math.max(wr.top - e.clientY, 0, e.clientY - wr.bottom);
        const inReach = dx < r.width * 0.25 && dy < reachY;
        if (inReach && !near.has(l)) { near.add(l); hop(l); }
        else if (!inReach) near.delete(l);
      });
    }, { passive: true });
    foot.addEventListener("pointerleave", () => near.clear());

    // hello: the first time the name scrolls into view, the letters lift one after another
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io.disconnect();
        ltrs.forEach((l, i) => setTimeout(() => hop(l), 350 + i * 110));
      }, { threshold: .6 });
      io.observe(w);
    }
  });
})();
