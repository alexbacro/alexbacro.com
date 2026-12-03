// Renders the demo library: three short original tracks and their sleeves.
//   public/library/demo/*.mp3, *.svg, manifest.json
// Everything here is synthesized from scratch (FM electric piano, Karplus-Strong strings,
// mallets, drums from shaped noise), so the demo has no licensing questions.
// usage: npm run demo   (the output is committed; you only need this to change the demo)
import fs from "node:fs";
import path from "node:path";
import { Mp3Encoder } from "@breezystack/lamejs";

const SR = 44100;
const OUT = path.resolve(import.meta.dirname, "../public/library/demo");
fs.mkdirSync(OUT, { recursive: true });

// ---------- small DSP kit ----------
function rng(seed) { // mulberry32, so renders are reproducible
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NOTE = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };
const hz = (name) => {
  const m = /^([A-G][b#]?)(-?\d)$/.exec(name);
  return 440 * 2 ** ((NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12);
};

class Biquad { // RBJ cookbook
  constructor(type, f, q = 0.707, gainDb = 0) { this.set(type, f, q, gainDb); this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  set(type, f, q, gainDb = 0) {
    const w = (2 * Math.PI * f) / SR, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q), A = 10 ** (gainDb / 40);
    let b0, b1, b2, a0, a1, a2;
    if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
    else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
    else if (type === "bp") { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
    else { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a1 = -2 * c; a2 = 1 - a / A; } // peak
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

class Mix {
  constructor(seconds) { this.n = Math.ceil(seconds * SR); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.send = new Float32Array(this.n); }
  // add a mono voice at time t (s); fn(i, tSec) returns a sample. pan -1..1, wet = reverb send
  voice(t, dur, fn, { gain = 1, pan = 0, wet = 0.2 } = {}) {
    const start = Math.round(t * SR), len = Math.round(dur * SR);
    const gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < len && start + i < this.n; i++) {
      if (start + i < 0) continue;
      const v = fn(i, i / SR);
      this.L[start + i] += v * gl; this.R[start + i] += v * gr; this.send[start + i] += v * gain * wet;
    }
  }
}

// Freeverb-ish room: 4 combs per side plus 2 allpasses, enough for a soft wooden room
function reverb(mix, { size = 0.8, damp = 0.35, level = 1 } = {}) {
  const combsL = [1116, 1188, 1277, 1356], combsR = combsL.map((d) => d + 23), aps = [556, 441];
  const run = (delays, out) => {
    const bufs = delays.map((d) => ({ b: new Float32Array(d), i: 0, f: 0 }));
    const apb = aps.map((d) => ({ b: new Float32Array(d), i: 0 }));
    for (let n = 0; n < mix.n; n++) {
      const x = mix.send[n] * 0.12; let y = 0;
      for (const c of bufs) {
        const o = c.b[c.i]; c.f = o * (1 - damp) + c.f * damp; c.b[c.i] = x + c.f * size; c.i = (c.i + 1) % c.b.length; y += o;
      }
      for (const a of apb) { const o = a.b[a.i]; const v = -y + o; a.b[a.i] = y + o * 0.5; a.i = (a.i + 1) % a.b.length; y = v; }
      out[n] += y * level;
    }
  };
  run(combsL, mix.L); run(combsR, mix.R);
}

// ---------- instruments ----------
// FM electric piano: a sine modulated at the same ratio, index falling as the note rings, plus a tine "ping"
function epiano(f, vel = 1) {
  const decay = 1.4 + 220 / f;
  return (i, t) => {
    const env = Math.min(1, t / 0.004) * Math.exp(-t / decay);
    const idx = 0.4 + 2.2 * Math.exp(-t / 0.25) * vel;
    const mod = Math.sin(2 * Math.PI * f * t) * idx;
    const tine = Math.sin(2 * Math.PI * f * 7.1 * t) * Math.exp(-t / 0.03) * 0.18 * vel;
    const trem = 1 + 0.12 * Math.sin(2 * Math.PI * 4.6 * t);
    return (Math.sin(2 * Math.PI * f * t + mod) * env * trem + tine * env) * 0.22 * vel;
  };
}
// Karplus-Strong plucked string (nylon-ish when the loop filter is soft)
function pluck(f, r, { bright = 0.5, sustain = 0.996 } = {}) {
  const N = Math.round(SR / f), buf = new Float32Array(N);
  for (let k = 0; k < N; k++) buf[k] = (r() * 2 - 1);
  const pre = new Biquad("lp", 900 + bright * 3500, 0.6);
  for (let k = 0; k < N; k++) buf[k] = pre.run(buf[k]);
  let p = 0, last = 0;
  return (i) => {
    const cur = buf[p], nx = buf[(p + 1) % N];
    const v = sustain * (0.5 * (cur + nx) * (0.5 + bright * 0.45) + last * (0.5 - bright * 0.45));
    last = v; buf[p] = v; p = (p + 1) % N;
    return cur * Math.min(1, i / 40) * 0.5;
  };
}
// wooden mallet: fundamental plus the bar's inharmonic 3.9x and 9.9x partials, which die fast
function mallet(f, vel = 1) {
  return (i, t) => {
    const a = Math.min(1, t / 0.002);
    return a * vel * 0.3 * (
      Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.7) +
      Math.sin(2 * Math.PI * f * 3.93 * t) * Math.exp(-t / 0.09) * 0.35 +
      Math.sin(2 * Math.PI * f * 9.9 * t) * Math.exp(-t / 0.02) * 0.15);
  };
}
// warm pad: detuned saws (band-limited enough at these pitches) through a slow lowpass
function pad(f, dur, r) {
  const lp = new Biquad("lp", 900, 0.5), dets = [0.995, 1, 1.006], ph = dets.map(() => r());
  return (i, t) => {
    let s = 0;
    for (let k = 0; k < 3; k++) { const x = (ph[k] + f * dets[k] * t) % 1; s += 2 * x - 1; }
    const env = Math.min(1, t / 0.9) * Math.min(1, (dur - t) / 0.8);
    return lp.run(s / 3) * env * 0.16;
  };
}
function bass(f, dur, { round = 0.25 } = {}) {
  return (i, t) => {
    const env = Math.min(1, t / 0.006) * Math.exp(-t / 0.9) * Math.min(1, Math.max(0, (dur - t) / 0.04));
    return (Math.sin(2 * Math.PI * f * t) + round * Math.sin(4 * Math.PI * f * t) * Math.exp(-t / 0.2)) * env * 0.42;
  };
}
function kick(vel = 1) {
  let ph = 0;
  return (i, t) => {
    const f = 46 + 80 * Math.exp(-t / 0.035);
    ph += (2 * Math.PI * f) / SR;
    return Math.sin(ph) * Math.exp(-t / 0.28) * vel * 0.75;
  };
}
function noiseHit(r, { type = "bp", f = 2500, q = 0.8, decay = 0.12, vel = 1, attack = 0.001 } = {}) {
  const flt = new Biquad(type, f, q);
  return (i, t) => flt.run(r() * 2 - 1) * Math.min(1, t / attack) * Math.exp(-t / decay) * vel;
}

// ---------- master ----------
function master(mix, { lp = 11000, drive = 1.2, fadeIn = 0.02, fadeOut = 2.5 } = {}) {
  reverb(mix, { size: 0.82, damp: 0.4, level: 1 });
  const fl = [new Biquad("lp", lp, 0.6), new Biquad("lp", lp, 0.6)], hpf = [new Biquad("hp", 30, 0.7), new Biquad("hp", 30, 0.7)];
  let peak = 0;
  for (const [k, ch] of [mix.L, mix.R].entries()) {
    for (let n = 0; n < mix.n; n++) {
      const t = n / SR, end = mix.n / SR;
      const g = Math.min(1, t / fadeIn) * Math.min(1, (end - t) / fadeOut);
      ch[n] = Math.tanh(fl[k].run(hpf[k].run(ch[n])) * drive) * g;
      peak = Math.max(peak, Math.abs(ch[n]));
    }
  }
  const norm = 0.89 / peak; // about -1 dBFS
  for (const ch of [mix.L, mix.R]) for (let n = 0; n < mix.n; n++) ch[n] *= norm;
  return mix;
}

function encodeMp3(mix, file) {
  const enc = new Mp3Encoder(2, SR, 160);
  const toI16 = (f) => Int16Array.from(f, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))));
  const L = toI16(mix.L), R = toI16(mix.R), chunks = [];
  for (let i = 0; i < L.length; i += 1152) chunks.push(enc.encodeBuffer(L.subarray(i, i + 1152), R.subarray(i, i + 1152)));
  chunks.push(enc.flush());
  fs.writeFileSync(file, Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.length))));
}

// ---------- the three tracks ----------
function lowGrove() { // 76 bpm, a slow electric-piano loop in D minor
  const r = rng(11), b = 60 / 76, bar = 4 * b, bars = 8, mix = new Mix(bars * bar + 3.5);
  const chords = [["F3", "A3", "C4", "E4"], ["F3", "B3", "E4", "A4"], ["E3", "G3", "B3", "D4"], ["G3", "C#4", "F4", "A4"]];
  const roots = [["D2", "A2"], ["G2", "D2"], ["C2", "G2"], ["A1", "E2"]];
  const swing = (x) => x + (Math.floor(x * 2) % 2 ? b * 0.08 : 0);
  for (let k = 0; k < bars; k++) {
    const t0 = k * bar, c = chords[k % 4], last = k === bars - 1;
    // chord on 1, a softer re-strike on the and-of-2, strummed by a few ms
    c.forEach((n, j) => mix.voice(t0 + j * 0.012, last ? 4 : bar, epiano(hz(n), 0.9), { pan: -0.3 + j * 0.2, wet: 0.35 }));
    if (!last) c.forEach((n, j) => mix.voice(t0 + 1.5 * b + j * 0.01, bar - 1.5 * b, epiano(hz(n), 0.45), { pan: -0.3 + j * 0.2, wet: 0.35, gain: 0.8 }));
    const [r1, r2] = roots[k % 4];
    mix.voice(t0, 2 * b, bass(hz(r1), 2 * b * 0.95));
    if (!last) mix.voice(t0 + 2.5 * b, 1.5 * b, bass(hz(r2), 1.4 * b, { round: 0.15 }), { gain: 0.8 });
    if (k > 0 && !last) { // drums from bar 2, a little lazy
      for (const at of [0, 1.5, 2.75]) mix.voice(t0 + at * b, 0.6, kick(at ? 0.7 : 1), { wet: 0.05 });
      for (const at of [1, 3]) mix.voice(t0 + at * b + 0.012, 0.4, noiseHit(r, { f: 1800, q: 0.6, decay: 0.16, vel: 0.32 }), { wet: 0.3, pan: 0.1 });
      for (let e = 0; e < 8; e++) mix.voice(t0 + swing(e * b / 2), 0.1, noiseHit(r, { type: "hp", f: 7000, decay: 0.025, vel: e % 2 ? 0.07 : 0.12 }), { pan: 0.35, wet: 0.1 });
    }
  }
  // a quiet melody over the second half
  const mel = [["A4", 0], ["C5", 1.5], ["D5", 2], ["F5", 6], ["E5", 7.5], ["D5", 8], ["C5", 11.5], ["A4", 12], ["G4", 13.5], ["A4", 14]];
  for (const [n, at] of mel) mix.voice(4 * bar + at * b, 2.5, epiano(hz(n), 0.7), { pan: 0.25, wet: 0.45, gain: 0.85 });
  return master(mix, { lp: 7000, drive: 1.3 });
}

function parapet() { // 92 bpm, fingerpicked strings in A minor with upright-ish bass
  const r = rng(23), b = 60 / 92, bar = 4 * b, bars = 9, mix = new Mix(bars * bar + 3.5);
  const shapes = [["A2", "E3", "A3", "C4", "E4"], ["F2", "C3", "A3", "C4", "E4"], ["C3", "G3", "C4", "E4", "G4"], ["G2", "D3", "G3", "B3", "D4"]];
  const pattern = [0, 2, 3, 4, 1, 3, 2, 4]; // eighth-note picking order over a bar
  for (let k = 0; k < bars; k++) {
    const t0 = k * bar, s = shapes[k % 4], last = k === bars - 1;
    if (last) { s.forEach((n, j) => mix.voice(t0 + j * 0.045, 4, pluck(hz(n), r, { bright: 0.45, sustain: 0.998 }), { pan: -0.4 + j * 0.18, wet: 0.35, gain: 0.9 })); continue; }
    pattern.forEach((p, e) => mix.voice(t0 + e * b / 2 + (r() - 0.5) * 0.01, 2.2, pluck(hz(s[p]), r, { bright: 0.35 + r() * 0.2 }), { pan: -0.4 + p * 0.18, wet: 0.3, gain: 0.75 + (e % 4 === 0 ? 0.25 : 0) }));
    mix.voice(t0, 2 * b, bass(hz(s[0]) / 2, 1.9 * b, { round: 0.4 }), { gain: 0.9 });
    mix.voice(t0 + 2 * b, 2 * b, bass(hz(s[1]) / 2, 1.9 * b, { round: 0.4 }), { gain: 0.75 });
    if (k >= 2) {
      for (let e = 0; e < 16; e++) mix.voice(t0 + e * b / 4, 0.08, noiseHit(r, { f: 6500, q: 1.2, decay: 0.03, attack: 0.008, vel: e % 4 === 2 ? 0.16 : 0.07 }), { pan: 0.45, wet: 0.15 });
      for (const at of [0, 2.5]) mix.voice(t0 + at * b, 0.5, kick(0.55), { wet: 0.05 });
    }
  }
  // a whistled-sounding top line from plucks an octave up, bars 5-8
  const mel = [["E5", 0], ["D5", 1.5], ["C5", 2], ["A4", 4], ["C5", 6], ["D5", 6.5], ["E5", 8], ["G5", 10], ["E5", 11], ["D5", 12], ["C5", 14]];
  for (const [n, at] of mel) mix.voice(4 * bar + at * b, 2, pluck(hz(n), r, { bright: 0.7, sustain: 0.997 }), { pan: 0.2, wet: 0.4, gain: 0.85 });
  return master(mix, { lp: 9000, drive: 1.15 });
}

function nightEdit() { // 104 bpm, pads and mallets in E-flat, a soft pulse underneath
  const r = rng(37), b = 60 / 104, bar = 4 * b, bars = 12, mix = new Mix(bars * bar + 3.5);
  const chords = [["Eb3", "G3", "Bb3", "D4"], ["C3", "Eb3", "G3", "Bb3"], ["Ab2", "C3", "Eb3", "G3"], ["Bb2", "D3", "F3", "G3"]];
  const roots = ["Eb2", "C2", "Ab1", "Bb1"];
  const scale = ["Eb5", "F5", "G5", "Bb5", "C6", "Eb6"];
  for (let k = 0; k < bars; k++) {
    const t0 = k * bar, c = chords[k % 4], last = k === bars - 1;
    c.forEach((n, j) => mix.voice(t0, bar + 0.9, pad(hz(n), bar + 0.9, r), { pan: -0.5 + j * 0.33, wet: 0.5, gain: 0.9 }));
    if (last) { mix.voice(t0, 3, mallet(hz("Eb5"), 0.8), { wet: 0.5 }); mix.voice(t0, 3, bass(hz("Eb2"), 3)); continue; }
    for (let e = 0; e < 8; e++) mix.voice(t0 + e * b / 2, b / 2, bass(hz(roots[k % 4]), b * 0.42, { round: 0.3 }), { gain: e % 2 ? 0.5 : 0.7, wet: 0.05 });
    if (k >= 2) {
      for (let q = 0; q < 4; q++) mix.voice(t0 + q * b, 0.5, kick(0.6), { wet: 0.04 });
      for (const at of [1, 3]) mix.voice(t0 + at * b, 0.1, noiseHit(r, { f: 3200, q: 3, decay: 0.03, vel: 0.35 }), { pan: -0.2, wet: 0.25 });
    }
    if (k >= 4) { // mallet line: a seeded walk on the pentatonic scale
      let idx = 2;
      for (let e = 0; e < 8; e++) {
        if (r() < 0.35) continue;
        idx = Math.max(0, Math.min(scale.length - 1, idx + Math.round((r() - 0.5) * 3)));
        mix.voice(t0 + e * b / 2, 1.6, mallet(hz(scale[idx]), 0.6 + r() * 0.3), { pan: 0.3 * Math.sin(e), wet: 0.4 });
      }
    }
  }
  return master(mix, { lp: 10000, drive: 1.2 });
}

// ---------- sleeves (flat shapes in the site palette, no red: the label already has the sun) ----------
const P = { night: "#0f2726", deep: "#0a1c1b", foliage: "#1b3b37", far: "#24443f", ember: "#6b2c1c", haze: "#33504b", stone: "#cfcbbd", stoneL: "#dcd8cb", stoneS: "#a9a596", ink: "#2d2c27" };
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${body}</svg>\n`;

function sleeveGrove() {
  const r = rng(5); let discs = "";
  for (const t of [{ x: 230, y: 300, rx: 120, ry: 170 }, { x: 370, y: 280, rx: 130, ry: 190 }]) {
    for (let i = 0; i < 260; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      discs += `<circle cx="${(t.x + Math.cos(a) * d * t.rx).toFixed(1)}" cy="${(t.y + Math.sin(a) * d * t.ry).toFixed(1)}" r="${(26 * (1.15 - d * 0.55) * (0.6 + r() * 0.6)).toFixed(1)}"/>`;
    }
  }
  return svg(`<rect width="600" height="600" fill="${P.night}"/><rect y="330" width="600" height="80" fill="${P.ember}"/><rect y="410" width="600" height="190" fill="${P.haze}"/>
<g stroke="${P.foliage}" stroke-width="9" stroke-linecap="round"><path d="M212 330 L206 600"/><path d="M262 340 L268 600"/><path d="M380 330 L376 600"/></g>
<g fill="${P.foliage}">${discs}</g>`);
}
function sleeveParapet() {
  let joints = "";
  for (let y = 390; y < 600; y += 52) joints += `<rect x="0" y="${y}" width="600" height="2" fill="${P.stoneS}" opacity="0.5"/>`;
  for (let row = 0, y = 338; y < 600; y += 52, row++) for (let x = row % 2 ? 60 : 130; x < 600; x += 150) joints += `<rect x="${x}" y="${y}" width="2" height="52" fill="${P.stoneS}" opacity="0.4"/>`;
  return svg(`<rect width="600" height="600" fill="${P.far}"/><rect y="300" width="600" height="300" fill="${P.stone}"/><rect y="300" width="600" height="22" fill="${P.stoneL}"/><rect y="322" width="600" height="4" fill="${P.stoneS}"/>${joints}
<path transform="translate(196 92) scale(2.6)" fill="${P.stone}" d="M6 8h68v5c0 18-14 30-24 33v4h6v6H24v-6h6v-4C20 43 6 31 6 13z M28 56h24l3 30h7v10H18V86h7z"/>`);
}
function sleeveNight() {
  const r = rng(9); let blocks = "", windows = "";
  for (let x = -10; x < 600;) {
    const w = 60 + r() * 70, h = 160 + r() * 240, y = 600 - h;
    blocks += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${r() < 0.5 ? P.foliage : P.far}"/>`;
    for (let wy = y + 22; wy < 590; wy += 30) for (let wx = x + 12; wx < x + w - 14; wx += 22) if (r() < 0.12) windows += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="9" height="13" fill="${P.stone}" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`;
    x += w + 4;
  }
  return svg(`<rect width="600" height="600" fill="${P.deep}"/><circle cx="430" cy="140" r="54" fill="${P.stoneL}"/>${blocks}${windows}`);
}

const tracks = [
  { slug: "low-grove", title: "Low Grove", artist: "The Parapet Trio", render: lowGrove, sleeve: sleeveGrove },
  { slug: "parapet", title: "Stone Steps", artist: "The Parapet Trio", render: parapet, sleeve: sleeveParapet },
  { slug: "night-edit", title: "Night Edit", artist: "Teal Hour", render: nightEdit, sleeve: sleeveNight },
];
const manifest = [];
for (const t of tracks) {
  const mix = t.render();
  encodeMp3(mix, path.join(OUT, `${t.slug}.mp3`));
  fs.writeFileSync(path.join(OUT, `${t.slug}.svg`), t.sleeve());
  manifest.push({ title: t.title, artist: t.artist, src: `demo/${t.slug}.mp3`, art: `demo/${t.slug}.svg`, duration: +(mix.n / SR).toFixed(2) });
  console.log(`${t.slug}: ${(mix.n / SR).toFixed(1)}s`);
}
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ tracks: manifest }, null, 2) + "\n");
console.log(`wrote ${OUT}`);
