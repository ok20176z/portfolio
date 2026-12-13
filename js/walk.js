/* Walk-through: MOVI stays on the horizon while the work frames travel past underneath.
   Scroll = walk. Opening a frame stops MOVI (it turns to face you) and the frame pops out as a card
   with its story; pressing the card again sends it back to its place and the walk goes on.
   Markup: <section class="walk" id="walk"> … (built from FRAMES below). Load BEFORE reel.js / site.js. */
(() => {
  "use strict";
  const sec = document.getElementById("walk"); if (!sec || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IMG = "../assets/img/";
  const $ = (s, r = sec) => r.querySelector(s), $$ = (s, r = sec) => [...r.querySelectorAll(s)];

  /* every text below is taken from the chapters of this page */
  const FRAMES = [
    { k: "Overview", to: "#overview", img: "s_concept.jpg", alt: "MOVI walking beside a corgi in a living room",
      h: "The joy of following becomes a healthy routine.",
      en: "MOVI is a self-driving exercise robot for overweight dogs. It reads the dog's walking pace and response, then adjusts intensity, rest and routine by itself, so the dog keeps moving even when the owner is away.",
      kr: "과체중 반려견의 보행 속도와 활동 반응에 맞춰 운동 강도와 휴식, 체중별 운동 루틴을 자동 조절하는 맞춤형 자율주행 운동관리 로봇입니다." },
    { k: "Background", to: "#background", img: "prob_alone.jpg", alt: "A dog lying alone by the door",
      h: "Dogs that are losing their movement.",
      en: "Extra weight lowers stamina and loads the joints, so a dog tires quickly and stops wanting to move. With nothing at home that keeps its interest, the owner has to play and lead every time.",
      kr: "반려동물의 과체중은 체력이 떨어지고 관절 부담이 커져 스스로 움직이려는 의욕도 낮아집니다.",
      rows: [["15.3%", "of the time alone spent physically active"], ["5h 40m", "left indoors without the owner, per day"], ["56%", "of pets at risk of being overweight"]] },
    { k: "Concept", to: "#product", img: "movi_34.jpg", alt: "MOVI, three-quarter view",
      h: "Companion, Follow, Reward.",
      en: "Lasting movement does not come from forced exercise. It comes from a full instinct cycle: explore by scent, chase with the body, and earn a reward. MOVI is a friendly partner the dog wants to follow.",
      kr: "지속 가능한 움직임은 탐색(후각) – 추적(신체) – 성취(보상)로 이어지는 본능 사이클에서 자발적으로 발생합니다." },
    { k: "Material", to: "#product", img: "cu_ear.jpg", alt: "Close-up of MOVI's felt ear",
      h: "Soft neutral, warm minimalism.",
      en: "A soft outer skin over a solid inner structure makes MOVI feel friendly and work reliably.",
      kr: "부드러운 외장과 견고한 내부 구조를 결합해 친근함과 기능성을 동시에 확보했습니다.",
      rows: [["Body · Head · Tail", "Polyester fabric"], ["Legs · Paws", "Matte ABS plastic"], ["Joints · Neck", "ABS plastic and metal"], ["Face visor", "Glossy black PC"], ["Inside", "Plastic frame and EVA foam"]] },
    { k: "Use scene", to: "#scene", img: "s_treat.jpg", alt: "MOVI giving a treat to a corgi",
      h: "Call, follow, finish, reward.",
      en: "MOVI calls the dog, leads it at a pace it can keep, and ends each session with a treat. The program adapts in five steps as the dog gets fitter.",
      kr: "MOVI가 반려견을 부르고, 따라올 수 있는 속도로 이끌고, 간식 보상으로 마무리합니다. 5단계 프로그램이 반려견의 상태에 맞춰 조절됩니다." },
    { k: "Charging dock", to: "#dock", img: "dock_movi_lying.jpg", alt: "MOVI lying on its charging dock",
      h: "Rest here, move again.",
      en: "When the battery runs low, MOVI returns to the dock by itself and lies down on the felt mat. A single contact in the centre starts charging.",
      kr: "배터리가 부족하면 MOVI가 스스로 독으로 돌아와 펠트 매트 위에 눕습니다. 중앙의 접점 하나로 충전이 시작됩니다.",
      rows: [["Felt mat", "A soft place for MOVI to lie down"], ["Guide sensor", "The back wall guides MOVI to the centre"], ["Centre contact", "One contact under the belly starts charging"], ["Power", "Figure-8 inlet on the back"]] },
    { k: "Brand", to: "#brand", img: "logo_still.jpg", alt: "The movi logo",
      h: "Move + Buddy = MOVI.",
      en: "The name joins Move and Buddy: a friendly exercise partner that draws out a dog's own movement. The logo, colour and package follow the product's soft, calm form.",
      kr: "움직임을 뜻하는 Move와 친구를 의미하는 Buddy를 결합한 이름입니다." },
    { k: "Package", to: "#brand", img: "pkg_open.jpg", alt: "The opened MOVI package with MOVI lying on its dock",
      h: "Opened like meeting a new friend.",
      en: "MOVI rests inside the box on its dock, with the cable and guide beside it.",
      kr: "박스를 열면 MOVI가 독 위에 누운 모습으로 케이블, 가이드와 함께 담겨 있습니다." },
    { k: "MOVI App", to: "#app", img: "app_scene.jpg", alt: "An owner using the MOVI app while MOVI rests on its dock",
      h: "MOVI, connected to the owner.",
      en: "The app keeps the owner close while they are away: this morning's body scan, the program running now, weight change over the weeks, the battery on the dock and the photos MOVI took along the way.",
      kr: "보호자가 집을 비운 사이에도 MOVI 앱으로 반려견의 하루를 함께합니다." },
  ];
  const STATS = [
    { v: 15.3, dec: 1, suf: "%", fill: .153, t: "of its time alone, a dog is physically active" },
    { v: 340, clock: true, fill: 340 / 1440, t: "a day left indoors without the owner" },
    { v: 56, dec: 0, suf: "%", fill: .56, t: "of pets at risk of being overweight" },
  ];
  const pad = n => String(n).padStart(2, "0");

  /* ---------- build ---------- */
  const track = $(".walk__track");
  const card = (f, i) => `<button class="walk__card" type="button" data-i="${i}" data-cursor="Open" style="--t:${[-1.6, 1.2, -.8, 1.8, -1.2, .9, -1.7, 1.3, -.7][i % 9]}deg;--y:${[0, 14, -6, 10, -10, 6, 12, -8, 4][i % 9]}px" aria-haspopup="dialog">
      <span class="walk__pic"><img src="${IMG + f.img}" alt="${f.alt}" loading="lazy" draggable="false"></span>
      <span class="walk__cap"><b>${pad(i + 1)}</b><span>${f.k}</span><i aria-hidden="true">＋</i></span>
    </button>`;
  const stats = `<div class="walk__stats" aria-label="Background in numbers">
      <p class="walk__sl">Why MOVI</p>
      ${STATS.map((s, i) => `<div class="walk__stat" style="--f:${s.fill}"><b data-n="${i}">${s.clock ? "0h 00m" : "0" + s.suf}</b><span class="walk__bar"><i></i></span><p>${s.t}</p></div>`).join("")}
    </div>`;
  track.innerHTML =
    `<div class="walk__intro"><h3>Nine frames,<br><em>one walk.</em></h3><p>Scroll and MOVI walks past its own work. Open any frame to read its story.</p><p class="walk__key" aria-hidden="true"><span>Scroll</span><span>→</span><span>Open ＋</span></p></div>` +
    FRAMES.map((f, i) => card(f, i) + (i === 1 ? stats : "")).join("") +
    `<div class="walk__end"><h3>That was the walk.<br><em>Now the full story.</em></h3><p>Keep scrolling for every chapter in detail.</p><span aria-hidden="true">↓</span></div>`;

  const pin = $(".walk__pin"), movi = $(".walk__movi"), far = $(".walk__far"), marq = $(".walk__marq span"), bar = $(".walk__prog i");
  const vFront = $(".is-front", movi), v34 = $(".is-34", movi), vSide = $(".is-side", movi), bob = $(".walk__bob", movi);
  const statsEl = $(".walk__stats"), count = $(".walk__count b");

  /* ---------- MOVI turns: 0 = facing you, 1 = side on (walking) ---------- */
  const face = { t: 0 };
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function turn() { const t = face.t;
    vFront.style.opacity = 1 - sm(.05, .45, t); v34.style.opacity = sm(.1, .45, t) * (1 - sm(.6, .95, t)); vSide.style.opacity = sm(.55, .95, t); }
  turn();

  /* ---------- scroll = walk ---------- */
  let E = 0, D = 0, open = null, st = null, counted = false, scrollT = 0;
  function measure() { E = innerHeight * .7; D = Math.max(0, track.scrollWidth - innerWidth); }
  function render(p) {
    const s = p * (E + D), x = Math.max(0, s - E);
    scrollT = Math.min(1, s / E);
    if (!open) { face.t = scrollT; turn(); }
    track.style.transform = `translate3d(${-x}px,0,0)`;
    far.style.transform = `translate3d(${-x * .22}px,0,0)`;
    marq.style.transform = `translate3d(${-(x * 1.35) % (marq.scrollWidth / 2 || 1)}px,0,0)`;
    bar.style.transform = `scaleX(${D ? x / D : 0})`;
    if (!RM) { const ph = x / Math.max(120, innerWidth * .085) * Math.PI;             /* one step every ~8.5vw */
      bob.style.transform = `translate3d(0,${-Math.abs(Math.sin(ph)) * 7 * scrollT}px,0) rotate(${Math.sin(ph) * .7 * scrollT}deg)`; }
    /* which frame is MOVI passing */
    const cx = innerWidth / 2; let near = 0, nd = 1e9;
    cards.forEach((c, i) => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - cx); if (d < nd) { nd = d; near = i; } c.classList.toggle("is-near", d < r.width * .62); });
    count.textContent = pad(near + 1);
    if (!counted && statsEl.getBoundingClientRect().left < innerWidth * .82) { counted = true; countUp(); }
  }
  function countUp() { statsEl.classList.add("is-in");
    STATS.forEach((s, i) => { const el = $(`[data-n="${i}"]`, statsEl), o = { v: 0 };
      const show = () => el.textContent = s.clock ? `${Math.floor(o.v / 60)}h ${pad(Math.round(o.v % 60))}m` : o.v.toFixed(s.dec) + s.suf;
      if (RM) { o.v = s.v; return show(); }
      gsap.to(o, { v: s.v, duration: 1.6, delay: i * .15, ease: "power3.out", onUpdate: show, onComplete: () => { o.v = s.v; show(); } }); });
  }
  const cards = $$(".walk__card");
  measure();
  st = ScrollTrigger.create({ trigger: sec, pin: pin, start: "top top", end: () => "+=" + Math.round(E + D), scrub: true, invalidateOnRefresh: true,
    onRefresh: self => { measure(); render(self.progress); }, onUpdate: self => render(self.progress) });
  addEventListener("load", () => ScrollTrigger.refresh());

  /* ---------- open a frame: the card pops out; again: it goes home ---------- */
  const lock = e => { if (open && !(e.target.closest && e.target.closest(".wkd__txt"))) e.preventDefault(); };
  addEventListener("wheel", lock, { passive: false }); addEventListener("touchmove", lock, { passive: false });
  const target = () => { const w = Math.min(1120, innerWidth * .9), wide = innerWidth > 820, h = wide ? Math.min(640, innerHeight * .78) : Math.min(innerHeight * .86, 760);
    return { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2 + (wide ? 10 : 0), width: w, height: h }; };

  function show(c) {
    if (open) return; const i = +c.dataset.i, f = FRAMES[i], r = c.getBoundingClientRect();
    const o = document.createElement("div"); o.className = "wkd"; o.innerHTML =
      `<div class="wkd__dim"></div>
       <div class="wkd__card" role="dialog" aria-modal="true" aria-labelledby="wkd-h" tabindex="-1" data-cursor="Close">
         <div class="wkd__pic"><img src="${IMG + f.img}" alt="${f.alt}"></div>
         <div class="wkd__txt">
           <p class="wkd__k"><b>${pad(i + 1)}</b><span>${f.k}</span></p>
           <h3 id="wkd-h">${f.h}</h3>
           <p class="wkd__en">${f.en}</p><p class="wkd__kr" lang="ko">${f.kr}</p>
           ${f.rows ? `<ul class="wkd__rows">${f.rows.map(x => `<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join("")}</ul>` : ""}
           <p class="wkd__foot"><a href="${f.to}" data-cursor="Read">Read this chapter ↓</a><button type="button" class="wkd__x">Put the card back</button></p>
         </div>
       </div>`;
    document.body.appendChild(o);
    const cd = o.querySelector(".wkd__card"), dim = o.querySelector(".wkd__dim"), bits = [...o.querySelectorAll(".wkd__txt > *")];
    open = { c, o, cd, dim, bits }; c.classList.add("is-out"); sec.classList.add("is-open");
    window.__lenis && window.__lenis.stop();
    const t = target(), tilt = parseFloat(getComputedStyle(c).getPropertyValue("--t")) || 0;
    gsap.to(face, { t: 0, duration: RM ? 0 : .7, ease: "power2.inOut", onUpdate: turn });               /* MOVI turns to look */
    if (RM) { gsap.set(cd, t); gsap.fromTo(o, { opacity: 0 }, { opacity: 1, duration: .2 }); }
    else {
      gsap.set(cd, { left: r.left, top: r.top, width: r.width, height: r.height, rotation: tilt, "--pic": "100%" });
      gsap.fromTo(dim, { opacity: 0 }, { opacity: 1, duration: .5, ease: "power2.out" });
      gsap.timeline()
        .to(cd, { top: r.top - 46, rotation: -tilt * 1.6, duration: .22, ease: "power2.out" })              /* lifts off the rail */
        .to(cd, { left: t.left, top: t.top, width: t.width, height: t.height, rotation: 0, duration: .78, ease: "back.out(1.25)" })
        .to(cd, { "--pic": innerWidth > 820 ? "54%" : "42%", duration: .6, ease: "power3.inOut" }, "-=.62")
        .fromTo(bits, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: "power3.out", stagger: .055 }, "-=.38");
    }
    cd.focus({ preventScroll: true });
    cd.addEventListener("click", e => { const a = e.target.closest("a"); if (a) { e.preventDefault(); return hide(a.getAttribute("href")); } hide(); });
    dim.addEventListener("click", () => hide());
  }
  function hide(go) {
    if (!open || open.closing) return; open.closing = true; const { c, o, cd, dim, bits } = open, r = c.getBoundingClientRect();
    const done = () => { o.remove(); c.classList.remove("is-out"); sec.classList.remove("is-open"); open = null;
      window.__lenis && window.__lenis.start(); c.focus({ preventScroll: true });
      if (go) { const el = document.querySelector(go); el && (window.__lenis ? window.__lenis.scrollTo(el, { duration: 1.6 }) : el.scrollIntoView({ behavior: "smooth" })); } };
    gsap.to(face, { t: scrollT, duration: RM ? 0 : .7, delay: RM ? 0 : .2, ease: "power2.inOut", onUpdate: turn });   /* and walks on */
    if (RM) return gsap.to(o, { opacity: 0, duration: .15, onComplete: done });
    const tilt = parseFloat(getComputedStyle(c).getPropertyValue("--t")) || 0;
    gsap.timeline({ onComplete: done })
      .to(bits, { opacity: 0, y: 10, duration: .18, stagger: .015 })
      .to(cd, { "--pic": "100%", duration: .3, ease: "power2.inOut" }, 0)
      .to(dim, { opacity: 0, duration: .5 }, .1)
      .to(cd, { left: r.left, top: r.top, width: r.width, height: r.height, rotation: tilt, duration: .62, ease: "power3.inOut" }, .12);
  }
  let down = null;                                                   /* a press, not a scroll-drag */
  track.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; });
  track.addEventListener("click", e => { const c = e.target.closest(".walk__card"); if (!c) return;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 && e.detail) return; show(c); });
  addEventListener("keydown", e => { if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); return hide(); }
    if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) && !e.target.closest("a,button")) e.preventDefault();
    if (e.key === "Tab") { const f = [...open.o.querySelectorAll("a,button")], a = document.activeElement; if (!f.length) return;       /* keep focus in the card */
      if (e.shiftKey && (a === f[0] || a === open.cd)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } });
  addEventListener("resize", () => { if (open && !open.closing) gsap.set(open.cd, { ...target(), "--pic": innerWidth > 820 ? "54%" : "42%" }); });
  /* a card reached with the keyboard is brought under MOVI */
  cards.forEach(c => c.addEventListener("focus", () => { if (open || !st || !c.matches(":focus-visible")) return;
    const r = c.getBoundingClientRect(), dx = r.left + r.width / 2 - innerWidth / 2, y = scrollY + dx;
    if (Math.abs(dx) > innerWidth * .3) (window.__lenis ? window.__lenis.scrollTo(Math.max(st.start + E, Math.min(st.end, y)), { duration: .8 }) : scrollTo(0, y)); }));
  window.__walk = { get open() { return !!open; }, show: i => show(cards[i]), hide, face };
})();
