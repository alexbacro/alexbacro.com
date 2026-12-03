// The landing scene: a slow day and night over the grove.
//
// A flat red sun rises from behind the parapet on the right, arcs over the sky and sets in front
// of the grove, behind the wall. A stone moon does the same at night. The sky, the trees, the
// parapet and the name all take their colour from the time of day, and the trees are cel-shaded:
// each crown gets a hard-edged shadow on the side away from the light, a thin lit rim on the side
// facing it, and the grove throws a hard shadow onto the far trees and the mist.
//
// The sun and moon are DOM discs moved with transform on every animation frame (sub-pixel, on
// the compositor), so their motion is smooth. Everything else is painted into one <canvas> at
// ~10 updates a second, and faster (up to every frame) when time runs fast enough for the light
// to visibly move between paints. The trees are generated from a fixed seed (same grove on
// every visit), rasterised once per resize into alpha masks, and tinted per paint, so a paint
// is a handful of blits.
//
// The urn on the parapet is a time lever (the easter egg, never named in visible text): tip it
// right and the day runs forward faster, tip it left and it runs backwards; further is faster.
//
// Debug: ?t=0.70 pins the solar time (0 midnight, .25 sunrise, .5 noon, .75 sunset).
//        ?speed=20 runs the clock faster.
(() => {
  "use strict";

  // ---------- time ----------
  const DAY_MS = 5.5 * 60 * 1000; // one full day and night, in real time (fast enough to glide smoothly at 120Hz)
  const START_S = 0.655;        // a first visit opens in late afternoon; the red sky arrives within the minute
  const STILL_S = 0.70;         // reduced motion: a still sunset
  const TICK_MS = 100;          // the light changes slowly; at normal speed 10 paints a second is plenty
  const STILL_PHASES = [0.29, 0.47, 0.70, 0.98]; // reduced motion: the urn and "heaven" step through these

  // The clock runs linearly; warp() maps it to solar time, lingering over the sunset
  // (solar .62 to .785 takes a third of the day, about 2.7 minutes).
  const KNOTS = [[0, 0], [0.13, 0.19], [0.21, 0.27], [0.36, 0.48], [0.46, 0.62], [0.80, 0.785], [0.87, 0.84], [1, 1]];
  const N = KNOTS.length - 1, KC = KNOTS.map(k => k[0]), KS = KNOTS.map(k => k[1]);
  const hh = [], dd = [];
  for (let i = 0; i < N; i++) { hh[i] = KC[i + 1] - KC[i]; dd[i] = (KS[i + 1] - KS[i]) / hh[i]; }
  // monotone cubic (Fritsch-Butland tangents), periodic so midnight has no kink
  const MT = KNOTS.map((_, i) => {
    const a = (i - 1 + N) % N, b = i % N;
    return (3 * (hh[a] + hh[b])) / ((2 * hh[b] + hh[a]) / dd[a] + (hh[b] + 2 * hh[a]) / dd[b]);
  });
  function warp(c) {
    const f = c - Math.floor(c);
    let i = 0;
    while (i < N - 1 && f >= KC[i + 1]) i++;
    const h = hh[i], t = (f - KC[i]) / h, t2 = t * t, t3 = t2 * t;
    return KS[i] * (2 * t3 - 3 * t2 + 1) + h * MT[i] * (t3 - 2 * t2 + t) + KS[i + 1] * (3 * t2 - 2 * t3) + h * MT[i + 1] * (t3 - t2);
  }
  function unwarp(s) {
    s -= Math.floor(s);
    let lo = 0, hi = 1;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (warp(m) < s) lo = m; else hi = m; }
    return lo;
  }

  // ---------- colour (interpolated in OKLab) ----------
  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const gam = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  function toLab(hex) {
    const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function toHex([L, A, B]) {
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    return "#" + rgb.map(v => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, v)))) * 255).toString(16).padStart(2, "0")).join("");
  }
  const mixLab = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // Sky keyframes by solar time. The sky is a diagonal from the top-left (where the name sits,
  // kept dark enough for light type at every hour) down to the bottom-right (where the sun rises).
  // top/upper/glow/haze: sky stops. far: misted far trees. lit/shade: the grove's two cel tones
  // (the shadow is a cool indigo, never black). rim: the colour of the light itself.
  // stone: the parapet. name: the name in the sky.
  const FIELDS = ["top", "upper", "glow", "haze", "far", "lit", "shade", "rim", "stone", "name"];
  const KEYS = [
    // solar   top        upper      glow       haze       far        lit        shade      rim        stone      name
    [0.000, "#0b2023", "#0f2726", "#1d3936", "#284541", "#1f3d39", "#1b3b37", "#0a1a1d", "#b4c4bb", "#c9c8bd", "#cfcbbd"], // night, moon high
    [0.190, "#0d2130", "#16303d", "#3b4250", "#3a4b4e", "#243d42", "#1c3538", "#0c1726", "#b4bcc4", "#c9c8be", "#cfcbbd"], // before dawn
    [0.255, "#26384f", "#4a566c", "#cf9a88", "#b0a29b", "#5d6169", "#2a383f", "#1a2036", "#f3c7a8", "#d3cabe", "#e6dcd0"], // dawn
    [0.330, "#2c5371", "#466b83", "#b9c4be", "#aab5ae", "#6e817b", "#2d4a3e", "#172a3a", "#f1e8cf", "#d5d2c5", "#e2dfd4"], // morning
    [0.500, "#2d5877", "#466b84", "#b3c3c3", "#a8b7b1", "#6a827c", "#2e4c40", "#152738", "#f4f0de", "#d7d4c7", "#e4e1d6"], // noon
    [0.600, "#364a6c", "#7d6670", "#e6ae6c", "#e8c48c", "#7a6f66", "#40492f", "#1c2238", "#f7d39c", "#dad0bf", "#ecdcc6"], // golden hour
    [0.665, "#5e1f28", "#a3321f", "#ec7f28", "#f0b05a", "#5c2c28", "#64331f", "#22163a", "#ffb257", "#dbc6b3", "#f2dcc8"], // sunset: the painting
    [0.720, "#511b27", "#982a21", "#e6631f", "#ec9a4c", "#4c2427", "#582c1d", "#1e1433", "#ff9b48", "#d8c0ad", "#f2d6c2"], // sun in the crowns
    [0.755, "#3b1729", "#7a2427", "#cb4a20", "#cf7843", "#3d2024", "#3a221f", "#1b1430", "#ff8a40", "#d2bbaa", "#efd3c3"], // sun at the wall
    [0.785, "#221f39", "#43233a", "#973923", "#6c4a40", "#2c2a30", "#1f2a2c", "#141828", "#d88a6a", "#ccc0b3", "#e3d6cc"], // afterglow
    [0.820, "#10282c", "#0f2726", "#6b2c1c", "#33504b", "#24443f", "#1b3b37", "#0d1f22", "#a6b4ac", "#cac8bc", "#cfcbbd"], // dusk: the ember behind the trees
    [0.900, "#0c2224", "#0f2726", "#2e3029", "#2a4641", "#213f3b", "#1b3b37", "#0a1a1c", "#b0c2b9", "#c9c8bd", "#cfcbbd"], // night
  ].map(([s, ...hexes]) => ({ s, lab: hexes.map(toLab) }));

  function palette(s) {
    let i = KEYS.length - 1;
    while (i > 0 && KEYS[i].s > s) i--;
    const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length];
    const span = (b.s - a.s + 1) % 1 || 1;
    const t = ((s - a.s + 1) % 1) / span;
    const out = {};
    FIELDS.forEach((f, k) => (out[f] = toHex(mixLab(a.lab[k], b.lab[k], t))));
    out._lab = FIELDS.map((_, k) => mixLab(a.lab[k], b.lab[k], t));
    return out;
  }
  const labOf = (p, f) => p._lab[FIELDS.indexOf(f)];
  const mixHex = (p, f, g, t) => toHex(mixLab(labOf(p, f), labOf(p, g), t));
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- the grove (same seed and order as ever, so the trees don't change) ----------
  const W = 1600, H = 1000; // design units; the bottom edge sits behind the parapet
  function rng(seed) { // mulberry32
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function grow(r, trees, specks, trunkW) {
    // each crown is a cloud of overlapping discs (a lumpy painted silhouette), with a sprinkle
    // of lighter leaves on the upper side, the way Magritte picks out individual leaves
    return trees.map(t => {
      const out = { ...t, trunkLines: [], discs: [], specks: [] };
      for (let i = 0; i < t.trunks; i++) {
        const x = t.x + (r() - 0.5) * t.rx * 0.7, lean = (r() - 0.5) * 14;
        out.trunkLines.push([x + lean, t.y, x, H, trunkW * (0.7 + r() * 0.6)]);
      }
      for (let i = 0; i < t.discCount; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r());
        out.discs.push([t.x + Math.cos(a) * d * t.rx, t.y + Math.sin(a) * d * t.ry, t.leaf * (1.15 - d * 0.55) * (0.6 + r() * 0.6)]);
      }
      for (let i = 0; i < specks; i++) {
        const a = Math.PI * (1.05 + r() * 0.9), d = 0.35 + r() * 0.65;
        out.specks.push([t.x + Math.cos(a) * d * t.rx * 1.05, t.y + Math.sin(a) * d * t.ry * 1.05, 1.2 + r() * 2.2, 0.25 + r() * 0.45]);
      }
      return out;
    });
  }
  const r = rng(1954);
  const farSpec = [];
  for (let x = -40; x < W + 80; x += 70 + r() * 50) {
    if (x > 380 && x < 1240) continue; // the near cluster owns the middle
    farSpec.push({ x, y: 730 + r() * 30, rx: 50 + r() * 26, ry: 80 + r() * 30, leaf: 18, discCount: 120, trunks: 1 });
  }
  const FAR = grow(r, farSpec, 40, 4);
  const NEAR = grow(r, [
    { x: 470, y: 640, rx: 88, ry: 150 }, { x: 585, y: 585, rx: 100, ry: 185 },
    { x: 705, y: 555, rx: 106, ry: 205 }, { x: 830, y: 565, rx: 104, ry: 200 },
    { x: 950, y: 590, rx: 98, ry: 185 }, { x: 1065, y: 625, rx: 90, ry: 165 },
    { x: 1165, y: 680, rx: 70, ry: 120 },
  ].map(t => ({ ...t, leaf: 24, discCount: 340, trunks: 2 })), 160, 7);
  const GROVE = { x: 820, y: 600 };

  // ---------- DOM ----------
  const root = document.documentElement;
  const scene = document.querySelector(".scene");
  const cv = document.getElementById("sky");
  const ctx = cv.getContext("2d");
  const sun = document.getElementById("sun");
  const moon = document.getElementById("moon");
  const nameEl = document.querySelector(".head"); // the name and the links under it
  const wall = document.querySelector(".wall");
  const lever = document.getElementById("lever");
  const urn = document.getElementById("urn");
  const urnOff = document.getElementById("urn-off");
  const urnShade = document.getElementById("urn-shade");
  const urnGlint = document.getElementById("urn-glint");
  const cast = document.getElementById("urn-cast");
  const scratch = document.createElement("canvas");
  const sctx = scratch.getContext("2d");

  const params = new URLSearchParams(location.search);
  const pinT = params.has("t") ? Math.min(1, Math.max(0, parseFloat(params.get("t")) || 0)) : null;
  const SPEED = Math.max(0, parseFloat(params.get("speed")) || 1);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- layout and baking ----------
  let G = null;       // geometry for the current viewport
  let L = null;       // baked layers, or null while baking
  let bakeId = 0;

  function layout() {
    const vw = innerWidth, wallTop = wall.getBoundingClientRect().top;
    const h = Math.max(260, Math.round(wallTop + 30));
    const s = Math.max(vw / W, h / H);
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const sunD = sun.offsetWidth, moonD = moon.offsetWidth;
    const narrow = vw < 700;
    G = {
      vw, h, wallTop, s, dpr, sunD, moonD,
      ox: (vw - W * s) / 2, oy: h - H * s,
      cw: Math.round(vw * dpr), ch: Math.round(h * dpr),
      // the arc: up from behind the parapet on the right, over the top, down in front of the grove
      xr: vw * (narrow ? 0.8 : 0.84), xs: vw * (narrow ? 0.6 : 0.53), // narrow: set a little right, clear of the links under the name
      yTop: Math.max(innerHeight * 0.09, 24) + sunD / 2,
      yH: wallTop + sunD * 0.58,
    };
    cv.width = G.cw; cv.height = G.ch;
    cv.style.height = h + "px";
    scratch.width = G.cw; scratch.height = G.ch;
    if (getComputedStyle(lever).display !== "none") {
      // the lever box is never rotated (only the urn inside it is), so this is the upright urn
      const ur = lever.getBoundingClientRect(), wr = wall.getBoundingClientRect();
      G.urn = { x: ur.left - wr.left, w: ur.width, h: ur.height, px: ur.left + ur.width / 2, py: ur.bottom, d: ur.height * 0.72 };
    } else G.urn = null;
    clearTimeout(layout.t);
    layout.t = setTimeout(bake, L ? 120 : 0);
    bakeArc(); // the arcs depend on the geometry
    if (L) render();
  }

  const FILTER = `<filter id="r" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6"/></filter>`;
  const f1 = v => v.toFixed(1);
  const discsSvg = list => list.map(([x, y, rr]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}"/>`).join("");
  const trunksSvg = list => list.map(([x1, y1, x2, y2, w]) => `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" stroke-width="${f1(w)}"/>`).join("");
  const specksSvg = list => list.map(([x, y, rr, o]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" opacity="${o.toFixed(2)}"/>`).join("");

  // rasterise an SVG fragment (design units, box bx,by,bw,bh) into a canvas at device pixels
  function raster(body, bx, by, bw, bh, rough = true) {
    const pw = Math.max(1, Math.ceil(bw * G.s * G.dpr)), ph = Math.max(1, Math.ceil(bh * G.s * G.dpr));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${bx} ${by} ${bw} ${bh}" preserveAspectRatio="none"><defs>${FILTER}</defs><g fill="#fff" stroke="#fff" stroke-linecap="round"${rough ? ' filter="url(#r)"' : ""}>${body}</g></svg>`;
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    return img.decode().then(() => {
      const c = document.createElement("canvas");
      c.width = pw; c.height = ph;
      c.getContext("2d").drawImage(img, 0, 0, pw, ph);
      return { cv: c, x: (G.ox + bx * G.s) * G.dpr, y: (G.oy + by * G.s) * G.dpr };
    });
  }

  async function bake() {
    const id = ++bakeId;
    const vx = -G.ox / G.s, vy = -G.oy / G.s, vwU = G.vw / G.s, vhU = G.h / G.s; // visible box, design units
    const crownBox = t => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y, rr] of t.discs) { x0 = Math.min(x0, x - rr); y0 = Math.min(y0, y - rr); x1 = Math.max(x1, x + rr); y1 = Math.max(y1, y + rr); }
      const p = 14;
      return [Math.floor(x0 - p), Math.floor(y0 - p), Math.ceil(x1 - x0 + 2 * p), Math.ceil(y1 - y0 + 2 * p)];
    };
    const jobs = [
      raster(FAR.map(t => discsSvg(t.discs) + `<g fill="none">${trunksSvg(t.trunkLines)}</g>`).join(""), vx, vy, vwU, vhU),
      raster(`<g fill="none">${NEAR.map(t => trunksSvg(t.trunkLines)).join("")}</g>`, vx, vy, vwU, vhU),
      ...NEAR.map(t => raster(discsSvg(t.discs), ...crownBox(t))),
      ...NEAR.map(t => raster(`<g stroke="none">${specksSvg(t.specks)}</g>`, ...crownBox(t), false)),
    ];
    let res;
    try { res = await Promise.all(jobs); } catch (e) { return; }
    if (id !== bakeId) return;
    const [far, trunks, ...rest] = res;
    const crowns = rest.slice(0, NEAR.length), specks = rest.slice(NEAR.length);
    const full = () => { const c = document.createElement("canvas"); c.width = G.cw; c.height = G.ch; return c; };
    // the near crowns as one caster; their shadow lands on the far trees
    const caster = full(), cc = caster.getContext("2d");
    crowns.forEach(c => cc.drawImage(c.cv, c.x, c.y));
    L = {
      far, trunks, caster,
      crowns: crowns.map((c, i) => {
        const t = NEAR[i];
        return { ...c, specks: specks[i].cv, cx: (G.ox + t.x * G.s) * G.dpr, cy: (G.oy + t.y * G.s) * G.dpr, rx: t.rx * G.s * G.dpr, ry: t.ry * G.s * G.dpr };
      }),
    };
    render();
    scene.classList.add("ready");
  }

  // ---------- painting ----------
  // tint an alpha mask with a flat colour, onto the main canvas
  function tint(src, x, y, w, h, color, alpha) {
    sctx.globalCompositeOperation = "source-over";
    sctx.clearRect(0, 0, w, h);
    sctx.drawImage(src, 0, 0);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = color;
    sctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = alpha;
    ctx.drawImage(scratch, 0, 0, w, h, x, y, w, h);
    ctx.globalAlpha = 1;
  }
  // the part of mask `src` NOT covered by itself shifted by (dx, dy): a crescent on the far side
  function crescent(src, x, y, w, h, dx, dy, color, alpha) {
    if (alpha < 0.01) return;
    sctx.globalCompositeOperation = "source-over";
    sctx.clearRect(0, 0, w, h);
    sctx.drawImage(src, 0, 0);
    sctx.globalCompositeOperation = "destination-out";
    sctx.drawImage(src, dx, dy);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = color;
    sctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = alpha;
    ctx.drawImage(scratch, 0, 0, w, h, x, y, w, h);
    ctx.globalAlpha = 1;
  }

  function arc(u) {
    u = Math.min(1.12, Math.max(-0.12, u));
    return { x: G.xr + (G.xs - G.xr) * u, y: G.yH - (G.yH - G.yTop) * Math.sin(Math.PI * u), e: Math.sin(Math.PI * u) };
  }
  const bodyAt = c => {
    const s = warp(c);
    const sunP = arc((s - 0.25) / 0.5);
    const ms = (s + 0.5) % 1;
    const moonP = arc((ms - 0.25) / 0.5);
    return { s, sunP, moonP };
  };
  // the light: whichever of the sun or moon is up (they cross at the horizon, where both are ~0)
  function lightOf({ sunP, moonP }) {
    const sunI = smooth(-0.03, 0.2, sunP.e), moonI = 0.55 * smooth(-0.03, 0.22, moonP.e);
    const p = sunI >= moonI ? sunP : moonP;
    return { x: p.x, y: p.y, e: Math.max(0, p.e), I: Math.max(sunI, moonI), sunI };
  }

  // the sky, the grove and the light trails: the canvas
  function paintSky(P, Lt) {
    const dpr = G.dpr;
    const lx = Lt.x * dpr, ly = Lt.y * dpr, I = Lt.I, e = Lt.e;

    // sky: a diagonal from the top-left corner to the bottom-right
    const g = ctx.createLinearGradient(0, 0, G.cw, G.ch);
    g.addColorStop(0, P.top); g.addColorStop(0.4, P.upper); g.addColorStop(0.68, P.glow); g.addColorStop(0.92, P.haze); g.addColorStop(1, P.haze);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, G.cw, G.ch);

    tint(L.far.cv, L.far.x, L.far.y, G.cw, G.ch, P.far, 1);

    // the grove's cast shadow, thrown away from the light; long when the light is low
    if (I > 0.02) {
      const gx = (G.ox + GROVE.x * G.s) * dpr, gy = (G.oy + GROVE.y * G.s) * dpr;
      let vx = gx - lx, vy = Math.max(0, gy - ly) * 0.5; // thrown sideways and down, never up the sky
      const len = Math.hypot(vx, vy) || 1;
      const reach = (60 + 260 * (1 - e)) * G.s * dpr;
      vx = (vx / len) * reach; vy = (vy / len) * reach;
      sctx.globalCompositeOperation = "source-over";
      sctx.clearRect(0, 0, G.cw, G.ch);
      sctx.drawImage(L.far.cv, L.far.x, L.far.y);
      sctx.globalCompositeOperation = "source-in";
      sctx.drawImage(L.caster, vx, vy);
      sctx.fillStyle = P.shade;
      sctx.fillRect(0, 0, G.cw, G.ch);
      ctx.globalAlpha = I * 0.62;
      ctx.drawImage(scratch, 0, 0);
      ctx.globalAlpha = 1;
    }

    tint(L.trunks.cv, L.trunks.x, L.trunks.y, G.cw, G.ch, mixHex(P, "lit", "shade", 0.55), 1);

    const leaf = mixHex(P, "lit", "rim", 0.16 + 0.12 * I);
    const shadeA = I * 0.94;
    const k = 0.42 + 0.36 * (1 - e); // how far round the crown the shadow reaches: more when the light is low
    for (const c of L.crowns) {
      const w = c.cv.width, h = c.cv.height;
      // direction to the light, softened when the light sits right in front of the crown
      let vx = lx - c.cx, vy = ly - c.cy;
      const d = Math.max(Math.hypot(vx, vy), c.rx * 1.1);
      vx /= d; vy /= d;
      tint(c.cv, c.x, c.y, w, h, P.lit, 1);
      tint(c.specks, c.x, c.y, w, h, leaf, 0.85);
      crescent(c.cv, c.x, c.y, w, h, vx * c.rx * k, vy * c.ry * k, P.shade, shadeA);
      const rim = c.rx * (0.035 + 0.045 * (1 - e));
      crescent(c.cv, c.x, c.y, w, h, -vx * rim, -vy * rim, P.rim, I);
    }

    // Made in Heaven: the sun and moon smear into flat bands behind them as the days fly by,
    // whichever way time is running
    const lr = Math.log(Math.max(1, Math.abs(rate)));
    if (lr > 3.5) {
      const a = smooth(3.5, 5.5, lr), dir = Math.sign(rate), span = Math.min(0.13, (Math.abs(rate) * 1000 / DAY_MS) * 0.09);
      ctx.lineCap = "round";
      for (const [which, color, D, alpha] of [["sunP", getRed(), G.sunD, a], ["moonP", P.rim, G.moonD, a * 0.8]]) {
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const p = bodyAt(clock - dir * span * (1 - i / 24))[which];
          if (i) ctx.lineTo(p.x * dpr, p.y * dpr); else ctx.moveTo(p.x * dpr, p.y * dpr);
        }
        ctx.strokeStyle = color; ctx.lineWidth = D * dpr * 0.72; ctx.globalAlpha = alpha;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  // the name and the parapet take the light
  let lastName = "", lastStone = "";
  function paintWall(P, Lt) {
    if (P.name !== lastName) { nameEl.style.color = P.name; lastName = P.name; }
    if (P.stone !== lastStone) {
      lastStone = P.stone;
      wall.style.setProperty("--stone", P.stone);
      wall.style.setProperty("--stone-light", mixHex(P, "stone", "rim", 0.1 + 0.22 * Lt.sunI));
      wall.style.setProperty("--stone-shadow", mixHex(P, "stone", "shade", 0.32));
    }
  }

  // the urn: a hard shadow on the side away from the light, a glint on the side facing it,
  // and a cast shadow down the coping. Worked out in the urn's own tilted frame, so the
  // shading stays put on the stone while it tips.
  function paintUrn(P, Lt) {
    if (!G.urn) return;
    const U = G.urn, th = (shownTilt * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th);
    const bx = U.px + U.d * sn, by = U.py - U.d * c; // the bowl's centre, swung about the foot
    let vx = Lt.x - bx, vy = Lt.y - by;
    const len = Math.hypot(vx, vy) || 1;
    vx /= len; vy /= len;
    const ux = c * vx + sn * vy, uy = -sn * vx + c * vy; // the light, seen from the tilted urn
    const e = Lt.e, I = Lt.I;
    const kk = 0.55 + 0.5 * (1 - e);
    urnOff.setAttribute("transform", `translate(${(ux * 22 * kk).toFixed(2)} ${(uy * 15 * kk).toFixed(2)})`);
    urnShade.style.fill = P.shade;
    urnShade.style.opacity = (I * 0.72).toFixed(2);
    urnGlint.setAttribute("transform", `translate(${(40 + ux * 21).toFixed(2)} ${(22 + Math.min(uy, -0.2) * 13).toFixed(2)}) rotate(${(Math.atan2(uy, ux) * 57.3 + 90).toFixed(1)}) scale(1.35)`);
    urnGlint.style.fill = mixHex(P, "rim", "name", 0.5);
    urnGlint.style.opacity = I.toFixed(2);
    // the foot stays where it is; the shadow of the bowl swings with the tilt
    const f = U.w / 80, x0 = U.x + 20 * f, x1 = U.x + 60 * f;
    const lean = -vx * (8 + 46 * (1 - e)) * f + sn * U.h * 0.3, drop = 4 + 16 * (1 - e);
    cast.setAttribute("points", `${f1(x0)},0 ${f1(x1)},0 ${f1(x1 + lean)},14 ${f1(x1 + lean * 1.3)},${f1(14 + drop)} ${f1(x0 + lean * 1.3)},${f1(14 + drop)} ${f1(x0 + lean)},14`);
    cast.style.fill = P.shade;
    cast.style.opacity = (I * 0.3).toFixed(2);
  }

  // ---------- the discs: the arcs baked into compositor animations ----------
  // Each disc runs one Web Animations API animation: a full day of its arc sampled into
  // ARC_KEYS linear keyframes (transform and opacity only), looping forever. The compositor
  // interpolates it at the display's own rate (240Hz included) with no per-frame script. The
  // clock IS that animation's currentTime: speed changes (the lever, "heaven") only change its
  // playbackRate (negative runs the day backwards), and the canvas reads the clock back from
  // it, so the sky never disagrees with the discs. A day of the arc is periodic, so the loop
  // needs no rebuild at midnight; it's rebuilt only when the geometry changes.
  const ARC_KEYS = 480;  // one keyframe per 0.2% of a day (1s at normal speed); chords sag < 0.1px
  const BIG = 1000;      // days of headroom before currentTime 0, for running backwards
  let A = null;          // { sun, moon, day0, rate }
  const discTx = (p, D) => `translate3d(${(p.x - D / 2).toFixed(2)}px, ${(p.y - D / 2).toFixed(2)}px, 0)`;
  function arcFrames(day0, which, D) {
    const pts = [];
    for (let i = 0; i <= ARC_KEYS; i++) pts.push(bodyAt(day0 + i / ARC_KEYS)[which]);
    // fully below the parapet (at this key and both neighbours): transparent, so the
    // overnight slide back to the other horizon happens unseen and costs nothing to draw
    const down = p => p.y - D / 2 >= G.wallTop + 4;
    return pts.map((p, i) => ({
      offset: i / ARC_KEYS,
      transform: discTx(p, D),
      opacity: down(p) && down(pts[Math.max(0, i - 1)]) && down(pts[Math.min(ARC_KEYS, i + 1)]) ? 0 : 1,
    }));
  }
  function bakeArc() {
    if (!G) return;
    const c = A ? readClock() : clock, day0 = Math.floor(c), r = A ? A.rate : still ? 0 : rate;
    const opts = { duration: DAY_MS, iterations: Infinity, easing: "linear" };
    const next = { sun: sun.animate(arcFrames(day0, "sunP", G.sunD), opts), moon: moon.animate(arcFrames(day0, "moonP", G.moonD), opts), day0, rate: r };
    for (const an of [next.sun, next.moon]) {
      an.currentTime = (BIG + c - day0) * DAY_MS;
      an.playbackRate = r;
      if (document.hidden) an.pause();
    }
    next.sun.onfinish = bakeArc; // only after BIG days run backwards
    if (A) { A.sun.cancel(); A.moon.cancel(); }
    A = next;
  }
  function readClock() { return A.day0 - BIG + (A.sun.currentTime ?? 0) / DAY_MS; }
  function seek(c) { // jump the clock (reduced-motion phases, resets)
    clock = c;
    if (A) for (const an of [A.sun, A.moon]) an.currentTime = (BIG + c - A.day0) * DAY_MS;
  }
  function setRate(r) {
    if (!A || r === A.rate) return;
    A.rate = r;
    // updatePlaybackRate keeps the main thread and the compositor on the same currentTime
    for (const an of [A.sun, A.moon]) an.updatePlaybackRate(r);
  }

  // the moon's phase: a flat shadow disc, never quite new. The lit disc, the shadow and the rim
  // are painted together into ONE bitmap that becomes the moon's background, so the compositor
  // slides a single texture: nothing inside the moon (no child, no rounded clip mask) can be
  // rasterised or pixel-snapped separately and shimmer against the rim on high-refresh GPUs.
  // The phase is fixed for a whole night and only steps at solar noon, when the moon is below
  // the horizon, so the bitmap never changes while you can see it.
  let moonKey = "", NOON_C;
  const moonCv = document.createElement("canvas");
  function phase() {
    const night = Math.floor(clock - (NOON_C ??= unwarp(0.5))); // clock is warped; step at solar noon
    const ph = night * 0.13 + 0.3, full = (1 - Math.cos(2 * Math.PI * ph)) / 2;
    const side = Math.sin(2 * Math.PI * ph) >= 0 ? -1 : 1;
    const off = side * (0.2 + 0.9 * full); // shadow offset as a fraction of the diameter
    const px = Math.max(1, devicePixelRatio || 1) * 2; // supersample: crisp at any zoom
    const D = G.moonD, key = `${night}|${D}|${px}`;
    if (key === moonKey) return;
    moonKey = key;
    const n = Math.round(D * px), r = n / 2, cs = getComputedStyle(root);
    moonCv.width = moonCv.height = n;
    const c = moonCv.getContext("2d");
    c.clearRect(0, 0, n, n);
    c.save();
    c.beginPath(); c.arc(r, r, r, 0, 2 * Math.PI); c.clip();
    c.fillStyle = cs.getPropertyValue("--stone").trim() || "#cfcbbd"; c.fillRect(0, 0, n, n);
    c.fillStyle = cs.getPropertyValue("--moon-shade").trim() || "#7c8a82";
    c.beginPath(); c.arc(r + off * n, r, r, 0, 2 * Math.PI); c.fill();
    c.restore();
    c.beginPath(); c.arc(r, r, r - px / 2, 0, 2 * Math.PI); // the faint painted rim
    c.lineWidth = px; c.strokeStyle = "rgba(45, 44, 39, 0.18)"; c.stroke();
    moonCv.toBlob(b => {
      if (!b || moonKey !== key) return;
      const url = URL.createObjectURL(b), prev = moon.dataset.url;
      const img = new Image();
      img.onload = () => { // swap only once decoded, so there's never a blank frame
        moon.style.backgroundImage = `url(${url})`; moon.dataset.url = url;
        if (prev) URL.revokeObjectURL(prev);
      };
      img.src = url;
    });
  }
  let red = "";
  function getRed() { return red || (red = getComputedStyle(root).getPropertyValue("--red").trim() || "#e0381f"); }

  // full: repaint the canvas and the wall too; otherwise just the urn, if it moved
  function frame(full, urnMoved) {
    if (!G) return;
    if (!full && !urnMoved) return;
    const B = bodyAt(clock);
    phase();
    const P = palette(B.s), Lt = lightOf(B);
    if (full) {
      if (L) paintSky(P, Lt);
      paintWall(P, Lt);
    }
    paintUrn(P, Lt);
  }
  const render = () => frame(true, true);

  // ---------- the clock ----------
  let still = reduce.matches;
  let clock;
  try {
    const saved = parseFloat(sessionStorage.getItem("sky-clock"));
    clock = pinT !== null ? unwarp(pinT) : still ? unwarp(STILL_S) : Number.isFinite(saved) ? saved : unwarp(START_S);
  } catch (e) { clock = unwarp(pinT ?? (still ? STILL_S : START_S)); }
  const save = () => { if (A) clock = readClock(); if (pinT === null && !still) try { sessionStorage.setItem("sky-clock", String(clock)); } catch (e) {} };

  // Typing "heaven" gives a full run: time accelerates for 3.6s up to the peak, holds, then
  // eases back. logV is log(time multiplier).
  const LOG_MAX = Math.log(700); // at the peak a day passes in about 0.7s
  let logV = 0, egg = null;
  function stepEgg(dt) {
    if (!egg) return;
    const k = dt / 1000;
    if (egg.mode === "auto") {
      egg.t += k;
      if (egg.t < 3.6) logV = Math.min(LOG_MAX, logV + k * (LOG_MAX / 3.6));
      else if (egg.t > 6) egg.mode = "fall";
    } else {
      logV = Math.max(0, logV - k * 2.4);
      if (logV === 0) egg = null;
    }
  }

  // ---------- the lever ----------
  // The tilt is the one source of truth: time speed is derived from it every frame, so speed
  // eases back to normal exactly as the urn springs upright. While held, the urn follows the
  // pointer 1:1 (rubber-banding past full tilt); on release a spring seeded with the release
  // velocity brings it back, and it can be caught again mid-swing.
  const MAX_TILT = 24;                       // degrees at full speed
  const DEAD = 0.04;                         // the first ~1 degree does nothing
  const OMEGA = (2 * Math.PI) / 0.34, ZETA = 0.55; // ~0.34s spring with a bit more bounce: snaps home
  const KEY_RAMP = MAX_TILT / 1.4;           // keyboard: degrees per second while an arrow is held
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  let tilt = 0, tiltV = 0, shownTilt = 0;    // degrees, degrees/s; shown includes the hover wobble
  let drag = null, keyDir = 0, wob = null, wobbled = false, stillArmed = true;

  function leverRate() {
    const u = Math.max(-1, Math.min(1, tilt / MAX_TILT));
    const a = Math.max(0, Math.abs(u) - DEAD) / (1 - DEAD);
    return a ? Math.sign(u) * (Math.exp(a * LOG_MAX) - 1) : 0;
  }
  function baseRate() { return logV > 0 ? Math.exp(logV) : pinT !== null ? 0 : SPEED; }
  let rate = baseRate();

  const band = raw => { // rubber-band past full tilt: a fifth of the motion, never more than 8 degrees over
    const a = Math.abs(raw), over = a - MAX_TILT;
    return over <= 0 ? raw : Math.sign(raw) * (MAX_TILT + 8 * (1 - 1 / (1 + over * 0.025)));
  };
  const leverBusy = () => !!(drag || keyDir || wob || tilt || tiltV);

  function stepLever(dt) {
    const k = dt / 1000, before = shownTilt;
    if (drag) {
      // tilt was set by the pointer
    } else if (keyDir) {
      tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt + keyDir * KEY_RAMP * k));
      tiltV = 0;
    } else if (tilt || tiltV) {
      // the spring home; reduced motion gets a quick critically damped settle, no bounce
      const w = still ? 16 : OMEGA, z = still ? 1 : ZETA;
      const n = Math.max(1, Math.ceil(k / 0.004)), h = k / n;
      for (let i = 0; i < n; i++) { tiltV += (-w * w * tilt - 2 * z * w * tiltV) * h; tilt += tiltV * h; }
      if (Math.abs(tilt) < 0.02 && Math.abs(tiltV) < 0.5) tilt = tiltV = 0;
    }
    let wv = 0;
    if (wob) {
      wob.t += k;
      if (wob.t > 1.1) wob = null;
      else wv = 1.6 * Math.sin((2 * Math.PI * wob.t) / 0.36) * Math.exp(-wob.t / 0.26);
    }
    shownTilt = tilt + wv;
    if (shownTilt === before) return false;
    urn.style.transform = shownTilt ? `rotate(${shownTilt.toFixed(3)}deg)` : "";
    if (still) stillStep();
    return true;
  }

  // reduced motion: no fast time; each tip past halfway steps one phase of the day that way
  function stillStep() {
    const u = tilt / MAX_TILT;
    if (stillArmed && Math.abs(u) >= 0.5) { stillArmed = false; nextStill(Math.sign(u)); }
    else if (Math.abs(u) < 0.2) stillArmed = true;
  }
  function nextStill(dir) { // no strobing, just the next (or previous) phase of the day
    const s = warp(clock), n = STILL_PHASES.length;
    let i = 0, best = 2;
    STILL_PHASES.forEach((p, j) => { const d = Math.min(Math.abs(p - s), 1 - Math.abs(p - s)); if (d < best) { best = d; i = j; } });
    seek(unwarp(STILL_PHASES[(i + dir + n) % n]));
    render();
  }

  let ariaText = "";
  function updateAria() {
    const now = Math.round((tilt / MAX_TILT) * 100);
    let text;
    if (still) text = now > 20 ? "stepping the day forward" : now < -20 ? "stepping the day back" : "time still";
    else {
      const r = rate, m = Math.abs(r);
      text = !leverRate() ? "time running normally"
        : m < 1 ? "time nearly stopped"
        : (r > 0 ? "time running forward" : "time running backwards") + (m < 4 ? ", slowly" : m < 60 ? ", fast" : ", very fast");
    }
    lever.setAttribute("aria-valuenow", String(Math.max(-100, Math.min(100, now))));
    if (text !== ariaText) { lever.setAttribute("aria-valuetext", text); ariaText = text; }
  }

  function grab(e) {
    if (e.button || drag) return;
    e.preventDefault();
    try { lever.setPointerCapture(e.pointerId); } catch (_) {}
    // catch it wherever it is, mid-spring or mid-wobble
    tilt = shownTilt; tiltV = 0; wob = null; keyDir = 0;
    const R = Math.max(G.urn ? G.urn.py - e.clientY : 0, (G.urn ? G.urn.h : 60) * 0.55);
    drag = { id: e.pointerId, x0: e.clientX, t0: tilt, R, samples: [[e.timeStamp, tilt]] };
    root.classList.add("grabbing");
    wake();
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    // the point you grabbed moves sideways with the pointer: angle about the foot, 1:1
    tilt = band(drag.t0 + (Math.atan2(e.clientX - drag.x0, drag.R) * 180) / Math.PI);
    const s = drag.samples;
    s.push([e.timeStamp, tilt]);
    while (s.length > 2 && e.timeStamp - s[0][0] > 90) s.shift();
  }
  function letGo(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const s = drag.samples, a = s[0], b = s[s.length - 1];
    const fresh = e && e.type === "pointerup" && e.timeStamp - b[0] < 60 && b[0] > a[0];
    tiltV = !still && fresh ? Math.max(-480, Math.min(480, ((b[1] - a[1]) / (b[0] - a[0])) * 1000)) : 0;
    drag = null;
    root.classList.remove("grabbing");
    wake();
  }
  lever.addEventListener("pointerdown", grab);
  lever.addEventListener("pointermove", move);
  lever.addEventListener("pointerup", letGo);
  lever.addEventListener("pointercancel", letGo);
  lever.addEventListener("lostpointercapture", letGo);
  lever.addEventListener("contextmenu", e => e.preventDefault());
  lever.addEventListener("dragstart", e => e.preventDefault());
  lever.addEventListener("pointerenter", e => {
    // the first time a mouse finds the urn, it rocks a degree or two on its foot
    if (wobbled || drag || still || e.pointerType !== "mouse" || !fine.matches) return;
    wobbled = true;
    wob = { t: 0 };
    wake();
  });
  lever.addEventListener("keydown", e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    if (drag) return;
    keyDir = e.key === "ArrowRight" ? 1 : -1;
    wob = null;
    wake();
  });
  lever.addEventListener("keyup", e => {
    if ((e.key === "ArrowLeft" && keyDir === -1) || (e.key === "ArrowRight" && keyDir === 1)) { keyDir = 0; wake(); }
  });
  lever.addEventListener("blur", () => { if (keyDir) { keyDir = 0; wake(); } });

  // ---------- the loop ----------
  // The discs need no loop (see bakeArc). This loop sets the time speed and repaints the
  // canvas. Calm (normal speed, urn at rest): a 10Hz timer. Otherwise (the urn moving,
  // "heaven", fast debug speeds): every animation frame, with the canvas repainting on its
  // own cadence (paintEvery) and the urn's shading following its tilt.
  let last = 0, lastPaint = -Infinity, raf = 0, timer = 0;
  const isCalm = () => !still && !egg && !leverBusy() && Math.abs(baseRate()) <= 1.5;
  // how often the canvas repaints in the fast loop: faster as time speeds up (the light moves
  // visibly between paints), capped at 30 a second until the discs smear into trails (~33x),
  // which are painted on the canvas and must keep up with the discs every frame
  const paintEvery = m => (m > 33 ? 0 : Math.max(33, TICK_MS / Math.max(1, m)));

  function step(now) {
    raf = timer = 0;
    const dt = Math.min(250, Math.max(0, now - last));
    last = now;
    stepEgg(dt);
    const urnMoved = stepLever(dt);
    rate = baseRate() + leverRate();
    setRate(still ? 0 : rate);
    if (A) clock = readClock();
    else if (!still) clock += (dt * rate) / DAY_MS;
    const full = !still && (isCalm() || now - lastPaint >= paintEvery(Math.abs(rate)) - 4);
    if (full) lastPaint = now;
    frame(full, urnMoved);
    if (urnMoved || full) updateAria();
    next();
  }
  function next() {
    if (!needsLoop()) return;
    if (isCalm()) timer = setTimeout(() => step(performance.now()), TICK_MS);
    else raf = requestAnimationFrame(step);
  }
  function needsLoop() {
    if (document.hidden) return false;
    if (leverBusy()) return true;
    return !still && (pinT === null || !!egg);
  }
  function wake() { // (re)start the loop from an event; switch a calm timer to frames at once
    if (raf || !needsLoop()) return;
    if (timer) {
      if (isCalm()) return;
      clearTimeout(timer); timer = 0;      // keep `last`: dt runs from the previous tick
    } else last = performance.now();
    next();
  }
  function sleep() { cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; }

  let typed = "";
  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-6);
    if (typed !== "heaven") return;
    typed = "";
    if (still) return nextStill(1);
    egg = { mode: "auto", t: 0 };
    wake();
  });

  document.addEventListener("visibilitychange", () => {
    // the clock stops while the tab is hidden, as it always has
    if (document.hidden) { if (A) { clock = readClock(); A.sun.pause(); A.moon.pause(); } save(); sleep(); }
    else { if (A) { A.sun.play(); A.moon.play(); } wake(); }
  });
  addEventListener("pagehide", save);
  reduce.addEventListener("change", () => {
    still = reduce.matches;
    egg = null; logV = 0; wob = null;
    if (still && pinT === null) seek(unwarp(STILL_S));
    rate = baseRate() + leverRate();
    render();
    sleep(); wake();
  });

  new ResizeObserver(layout).observe(wall);
  addEventListener("resize", layout);
  layout();
  wake();
})();
