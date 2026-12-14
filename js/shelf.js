/* Works shelf: a diagonal row of 3D hardcover books. One book per project in window.WORKS wears that
   project's cover and opens it; every other book is a blank waiting for the next project.
   To add a project: add it to js/works.js with `book` (a 2:3 cover image) and `spine` (a colour).
   It takes the next free place in SLOTS below. Nothing else here needs to change. */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const root = document.getElementById("shelf");
const canvas = root && root.querySelector("canvas");
const WORKS = (window.WORKS || []).filter(w => w.book);
const ROOT = document.body.dataset.root || "";
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COARSE = matchMedia("(pointer: coarse)").matches;

const N = 32;                                     /* books in the row, 0 = front, bottom right */
const SLOTS = [6, 11, 3, 15, 8, 19, 13, 5, 22, 10, 17, 2, 25, 7, 20, 14, 4, 27, 12, 23, 9, 18, 1, 29, 16, 21, 24, 26, 28, 30, 0, 31];
const BLANKS = ["#2c4237", "#34493e", "#26392f", "#3b5146", "#2f463a", "#41564a", "#293d33", "#384d42"];   /* unprinted cloth */
const REST = .6, LIFT = .78, LIFT_FILLED = 1.02, K = 70, C = 12.5;   /* a filled book stands a little out of the row */

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { renderer = null; }
if (!renderer) root.classList.add("no-gl");
else start();

function start() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const key = new THREE.DirectionalLight("#fff3e4", 2.4); key.position.set(-4, 6, 6);
  const rim = new THREE.DirectionalLight("#bfd2ff", 1.1); rim.position.set(6, 3, -4);
  scene.add(key, rim, new THREE.AmbientLight("#ffffff", .12));

  const cam = new THREE.PerspectiveCamera(19.5, 1, .1, 60);
  cam.position.set(3.6, 2.15, 7.4); cam.lookAt(-1.4, .05, -.6);

  /* paper edges */
  const pages = horizontal => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    g.fillStyle = "#efe7d6"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 2) { g.fillStyle = `rgba(92,64,38,${.05 + Math.random() * .12})`; horizontal ? g.fillRect(0, i, 256, 1) : g.fillRect(i, 0, 1, 256); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const edgeH = new THREE.MeshStandardMaterial({ map: pages(true), roughness: .9 });
  const edgeV = new THREE.MeshStandardMaterial({ map: pages(false), roughness: .9 });

  const geo = new THREE.BoxGeometry(1, 1.5, .2);
  const loader = new THREE.TextureLoader();
  const workAt = new Map(WORKS.slice(0, N).map((w, n) => [SLOTS[n], w]));
  const books = [];
  for (let i = 0; i < N; i++) {
    const w = workAt.get(i);
    const tone = new THREE.Color(w ? (w.spine || "#F0672A") : BLANKS[(i * 5 + 3) % BLANKS.length]);
    let cover;
    if (w) { const tex = loader.load(ROOT + w.book); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      cover = new THREE.MeshPhysicalMaterial({ map: tex, roughness: .42, clearcoat: .55, clearcoatRoughness: .35 }); }
    else cover = new THREE.MeshPhysicalMaterial({ color: tone, roughness: .82, clearcoat: .12, clearcoatRoughness: .7 });
    const side = tone.clone().multiplyScalar(w ? .92 : .7);
    const mesh = new THREE.Mesh(geo, [edgeH,
      new THREE.MeshPhysicalMaterial({ color: side, roughness: .55, clearcoat: .3 }), edgeV, edgeV, cover,
      new THREE.MeshStandardMaterial({ color: side, roughness: .6 })]);
    const g = new THREE.Group(); g.position.set(1.55 - i * .5, -1.12, .9 - i * .2); g.rotation.y = .32; g.add(mesh); scene.add(g);
    mesh.position.y = RM ? 0 : -3;
    books.push({ i, w, mesh, y: mesh.position.y, v: 0, z: 0, vz: 0, sx: 0, sy: 0, t0: .25 + (N - i) * .035, tag: null });
  }

  /* a tab on every filled book: the real link, also for keyboards and screen readers */
  const tags = root.querySelector(".shelf__tags");
  books.filter(b => b.w).forEach(b => { const a = document.createElement("a"); a.className = "shelf__tag"; a.href = ROOT + b.w.href;
    a.innerHTML = `<b></b><span></span>`; a.firstChild.textContent = b.w.title; a.lastChild.textContent = b.w.year;
    a.setAttribute("aria-label", `Open ${b.w.title}, ${b.w.type}, ${b.w.year}`);
    a.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (!leaving && !RM) { e.preventDefault(); e.stopPropagation(); open(b); } });
    a.addEventListener("focus", () => { focused = b; }); a.addEventListener("blur", () => { if (focused === b) focused = null; });
    tags.appendChild(a); b.tag = a; });

  /* pointer */
  const ptr = { x: -1e5, y: -1e5, on: false, last: -1e9 };
  let hover = null, focused = null, leaving = null, pressed = null;
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
  const bubble = document.querySelector(".cursor i");
  const pick = (x, y) => { v2.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam);
    const hit = ray.intersectObjects(books.map(b => b.mesh), false)[0]; return hit ? books.find(b => b.mesh === hit.object) : null; };
  const setHover = b => { if (b === hover) return; hover = b;
    canvas.style.cursor = b && b.w ? "pointer" : "";
    if (bubble && window.gsap) { if (b && b.w) bubble.textContent = "Open " + b.w.title;
      gsap.to(bubble, { scale: b && b.w ? 1 : 0, duration: b && b.w ? .6 : .35, ease: "power3.out", overwrite: true }); } };
  addEventListener("pointermove", e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; ptr.last = performance.now();
    setHover(e.target === canvas && !leaving ? pick(e.clientX, e.clientY) : null); });
  document.documentElement.addEventListener("pointerleave", () => { ptr.on = false; setHover(null); });
  addEventListener("blur", () => { ptr.on = false; });
  canvas.addEventListener("pointerdown", e => { pressed = { b: pick(e.clientX, e.clientY), x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("click", e => { const b = pick(e.clientX, e.clientY);
    if (b && b.w && !leaving && pressed && pressed.b === b && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 12) open(b); });

  /* opening a book: it rises, the rest of the row sinks, then the page turns */
  function open(b) { leaving = { b, t: clock }; setHover(null); root.classList.add("is-leaving");
    const go = () => { location.href = b.tag.href; };
    if (RM) return go();
    setTimeout(() => { const cur = document.querySelector(".curtain");
      if (cur && window.gsap && getComputedStyle(cur).display !== "none") gsap.fromTo(cur, { yPercent: 100 }, { yPercent: 0, duration: .7, ease: "power3.inOut", onComplete: go }); else go(); }, 620); }
  addEventListener("pageshow", e => { if (e.persisted) { leaving = null; root.classList.remove("is-leaving"); } });

  /* size */
  function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 40 : 19.5; cam.updateProjectionMatrix(); }
  size(); addEventListener("resize", size);

  /* loop */
  let clock = 0, prev = performance.now(), seen = true;
  document.addEventListener("visibilitychange", () => { seen = !document.hidden; prev = performance.now(); });
  const project = (b, lx, ly, lz) => { v3.set(lx, ly, lz); b.mesh.localToWorld(v3); v3.project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
  function frame(now) {
    requestAnimationFrame(frame); if (!seen) return;
    const dt = Math.min(.05, (now - prev) / 1000); prev = now; clock += dt;
    scene.updateMatrixWorld();
    books.forEach(b => { [b.sx, b.sy] = project(b, 0, .1, 0); });
    /* the cursor, or a slow sweep along the row when there is none */
    let px = ptr.x, py = ptr.y, on = ptr.on;
    if (!RM && (COARSE || now - ptr.last > 4000) && !(COARSE && now - ptr.last < 1600)) { const u = (Math.sin(clock * .45) + 1) / 2, a = books[Math.min(29, N - 1)], z = books[1];
      px = a.sx + (z.sx - a.sx) * u; py = a.sy + (z.sy - a.sy) * u; on = true; }
    const s = Math.max(innerWidth, innerHeight) * .085, h = dt / 4;
    books.forEach(b => {
      const rest = b.w ? REST : 0;
      let inf = on ? Math.exp(-((b.sx - px) ** 2 + ((b.sy - py) * .55) ** 2) / (s * s)) : 0;
      if (focused === b) inf = 1;
      let ty = rest + ((b.w ? LIFT_FILLED : LIFT) - rest) * inf, tz = ty * .35;
      if (clock < b.t0 && !RM) { ty = -3; tz = 0; }
      if (leaving) { if (leaving.b === b) { ty = 1.05; tz = .7; } else { ty = clock - leaving.t > Math.abs(b.i - leaving.b.i) * .018 ? -3.4 : ty; tz = 0; } }
      if (RM) { b.y = ty; b.z = tz; b.v = b.vz = 0; }
      else for (let k = 0; k < 4; k++) { b.v += ((ty - b.y) * K - b.v * C) * h; b.y += b.v * h; b.vz += ((tz - b.z) * K - b.vz * C) * h; b.z += b.vz * h; }
      b.mesh.position.y = b.y; b.mesh.position.z = b.z; b.mesh.rotation.x = -b.v * .012;
      if (b.tag) { b.mesh.updateMatrixWorld(); const [x, y] = project(b, -.5, .75, .1);
        b.tag.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; b.tag.style.opacity = clock > b.t0 + .5 || RM ? 1 : 0; }
    });
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);

  /* the wordmark and the line under it arrive once */
  if (!RM) { const ez = "cubic-bezier(.2,.8,.2,1)";
    root.querySelector(".shelf__word").animate([{ opacity: 0, transform: "translateY(4vh)", filter: "blur(14px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 1400, delay: 150, easing: ez, fill: "backwards" });
    root.querySelector(".shelf__note").animate([{ opacity: 0, transform: "translateY(1.2vh)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 850, easing: ez, fill: "backwards" }); }
  window.__shelf = { books, cam, open, get leaving() { return leaving; } };
}
