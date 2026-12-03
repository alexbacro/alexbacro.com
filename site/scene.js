// Draws the landing scene (sky, far and near tree lines) into #land and moves the sun.
// The trees are generated from a fixed seed, so they're the same on every visit:
// each crown is a cloud of overlapping discs (a lumpy painted silhouette), with a sprinkle
// of lighter leaves on the upper side, the way Magritte picks out individual leaves.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const W = 1600, H = 1000; // viewBox units; the bottom edge sits behind the parapet
  const land = document.getElementById("land");
  const sun = document.getElementById("sun");
  const wall = document.querySelector(".wall");
  const root = document.documentElement;

  function rng(seed) { // mulberry32
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) {
      const v = String(attrs[k]);
      // presentation attributes don't resolve CSS variables; inline style does
      if (v.startsWith("var(")) n.style.setProperty(k, v); else n.setAttribute(k, v);
    }
    if (parent) parent.appendChild(n);
    return n;
  };

  land.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const defs = el("defs", {}, land);
  const night = el("linearGradient", { id: "sky-night", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  // night above, a low ember glow seen through the crowns, pale haze where the trunks stand
  el("stop", { offset: "0", "stop-color": "var(--night)" }, night);
  el("stop", { offset: "0.34", "stop-color": "var(--night)" }, night);
  el("stop", { offset: "0.56", "stop-color": "var(--ember)" }, night);
  el("stop", { offset: "0.66", "stop-color": "var(--ember)" }, night);
  el("stop", { offset: "0.78", "stop-color": "var(--haze)" }, night);
  el("stop", { offset: "1", "stop-color": "var(--haze)" }, night);
  const dusk = el("linearGradient", { id: "sky-dusk", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el("stop", { offset: "0", "stop-color": "var(--dusk-sky-top)" }, dusk);
  el("stop", { offset: "1", "stop-color": "var(--dusk-sky-low)" }, dusk);
  // roughen silhouette edges slightly so they read as painted, not vector
  const rough = el("filter", { id: "rough", x: "-5%", y: "-5%", width: "110%", height: "110%" }, defs);
  el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.035", numOctaves: "2", seed: "7", result: "n" }, rough);
  el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: "6" }, rough);

  el("rect", { class: "night-only", width: W, height: H, fill: "url(#sky-night)" }, land);
  el("rect", { class: "dusk-only", width: W, height: H, fill: "url(#sky-dusk)" }, land);

  function treeLine(r, { trees, color, speck, specks, trunkW, mist }) {
    const g = el("g", { filter: "url(#rough)" }, land);
    const trunks = el("g", { class: "trunks", stroke: color, "stroke-linecap": "round", fill: "none" }, g);
    const crowns = el("g", { class: "crowns", fill: color }, g);
    const leaves = el("g", { class: "night-only", fill: speck }, g);
    for (const t of trees) {
      // trunk(s): thin, slightly leaning, running down behind the wall
      const n = t.trunks ?? 1 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const x = t.x + (r() - 0.5) * t.rx * 0.7;
        const lean = (r() - 0.5) * 14;
        el("path", { d: `M${x + lean} ${t.y} L${x} ${H}`, "stroke-width": trunkW * (0.7 + r() * 0.6) }, trunks);
      }
      // crown: discs scattered inside an ellipse, bigger toward the middle
      for (let i = 0; i < t.discs; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r());
        const cx = t.x + Math.cos(a) * d * t.rx;
        const cy = t.y + Math.sin(a) * d * t.ry;
        el("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: (t.leaf * (1.15 - d * 0.55) * (0.6 + r() * 0.6)).toFixed(1) }, crowns);
      }
      for (let i = 0; i < specks; i++) {
        const a = Math.PI * (1.05 + r() * 0.9), d = 0.35 + r() * 0.65; // upper half
        el("circle", {
          cx: (t.x + Math.cos(a) * d * t.rx * 1.05).toFixed(1),
          cy: (t.y + Math.sin(a) * d * t.ry * 1.05).toFixed(1),
          r: (1.2 + r() * 2.2).toFixed(1), opacity: (0.25 + r() * 0.45).toFixed(2),
        }, leaves);
      }
    }
  }

  const r = rng(1954);
  // far, misted trees: a long low band on either side
  const far = [];
  for (let x = -40; x < W + 80; x += 70 + r() * 50) {
    if (x > 380 && x < 1240) continue; // the near cluster owns the middle
    far.push({ x, y: 730 + r() * 30, rx: 50 + r() * 26, ry: 80 + r() * 30, leaf: 18, discs: 120, trunks: 1 });
  }
  treeLine(r, { trees: far, color: "var(--foliage-far)", speck: "#3b5d57", specks: 40, trunkW: 4, mist: true });

  // the near cluster: tall, close-packed crowns like the painting's grove
  const near = [
    { x: 470, y: 640, rx: 88, ry: 150 }, { x: 585, y: 585, rx: 100, ry: 185 },
    { x: 705, y: 555, rx: 106, ry: 205 }, { x: 830, y: 565, rx: 104, ry: 200 },
    { x: 950, y: 590, rx: 98, ry: 185 }, { x: 1065, y: 625, rx: 90, ry: 165 },
    { x: 1165, y: 680, rx: 70, ry: 120 },
  ].map(t => ({ ...t, leaf: 24, discs: 340, trunks: 2 }));
  treeLine(r, { trees: near, color: "var(--foliage)", speck: "#36605a", specks: 160, trunkW: 7, mist: false });

  // ---- layout: the landscape ends at the top of the wall ----
  let sunBase = { x: 0, y: 0 }, sunD = 0;
  function layout() {
    const wallTop = wall.getBoundingClientRect().top;
    const h = Math.max(260, wallTop + 30);
    land.style.height = h + "px";
    const vw = innerWidth;
    const s = Math.max(vw / W, h / H);
    const ox = (vw - W * s) / 2, oy = h - H * s;
    sunD = sun.offsetWidth;
    // the sun sits in front of the grove, a little right of center and low in the crowns
    let x = ox + 820 * s, y = oy + 610 * s;
    y = Math.min(y, wallTop - sunD * 0.75); // never hidden behind the wall
    sunBase = { x, y };
    place();
  }

  // ---- the sun's motion ----
  // Purpose: delight, on a rare-visit page. It trails the pointer with heavy lag (a damped
  // follow, max ~3% of the viewport) and otherwise breathes on a very slow drift.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let target = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, t0 = performance.now(), raf = 0;
  function place() {
    sun.style.transform = `translate(${(sunBase.x + cur.x - sunD / 2).toFixed(2)}px, ${(sunBase.y + cur.y - sunD / 2).toFixed(2)}px)`;
  }
  function frame(now) {
    const t = (now - t0) / 1000;
    const drift = { x: Math.sin(t / 9) * 5, y: Math.sin(t / 13) * 4 };
    cur.x += (target.x + drift.x - cur.x) * 0.025;
    cur.y += (target.y + drift.y - cur.y) * 0.025;
    place();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !reduce.matches && !document.hidden) raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const k = Math.min(innerWidth, innerHeight) * 0.03;
    target.x = ((e.clientX - sunBase.x) / innerWidth) * 2 * k;
    target.y = ((e.clientY - sunBase.y) / innerHeight) * 2 * k;
  }, { passive: true });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  reduce.addEventListener("change", () => { stop(); cur = { x: 0, y: 0 }; place(); start(); });

  new ResizeObserver(layout).observe(wall);
  addEventListener("resize", layout);
  layout();
  start();

  // ---- the hard cut: dusk, then night, once per session ----
  if (root.classList.contains("first-visit")) {
    setTimeout(() => {
      root.classList.remove("first-visit");
      try { sessionStorage.setItem("cut", "1"); } catch (e) {}
    }, 1400);
  }
})();
