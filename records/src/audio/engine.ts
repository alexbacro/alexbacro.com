// The turntable's own sounds, all synthesized with Web Audio so there's nothing to license:
// the needle-drop thump, a short skid (scratch), the lift tick, and the locked groove at the
// end of a side. Music from the library source also runs through here (the music bus), so it
// can come in under the tail of the drop.

import { REV_S } from '../geometry'

export class DeckAudio {
  ctx: AudioContext | null = null
  private master!: GainNode
  music!: GainNode
  private sfx!: GainNode
  private noise!: AudioBuffer
  private scratchFwd!: AudioBuffer
  private scratchBack!: AudioBuffer
  private lockTimer = 0

  /** Create/resume the context. Call from inside a user gesture. */
  unlock() {
    if (!this.ctx) this.build()
    if (this.ctx!.state === 'suspended') void this.ctx!.resume()
    return this.ctx!
  }

  private build() {
    const ctx = new AudioContext({ latencyHint: 'interactive' })
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0.9
    // a gentle bus compressor keeps the thump from jumping out over the music
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 3
    comp.attack.value = 0.004
    comp.release.value = 0.2
    this.master.connect(comp).connect(ctx.destination)
    this.music = ctx.createGain()
    this.music.gain.value = 0
    this.music.connect(this.master)
    this.sfx = ctx.createGain()
    this.sfx.connect(this.master)

    const sr = ctx.sampleRate
    this.noise = ctx.createBuffer(1, sr * 2, sr)
    const n = this.noise.getChannelData(0)
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
    ;[this.scratchFwd, this.scratchBack] = makeScratchBuffers(ctx)
  }

  private noiseBurst(t: number, dur: number, filter: BiquadFilterOptions, peak: number, decay: number, dest: AudioNode = this.sfx) {
    const ctx = this.ctx!
    const src = new AudioBufferSourceNode(ctx, { buffer: this.noise })
    const f = new BiquadFilterNode(ctx, filter)
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.002)
    g.gain.setTargetAtTime(0, t + 0.002, decay)
    src.connect(f).connect(g).connect(dest)
    src.start(t, Math.random() * 1.5)
    src.stop(t + dur)
  }

  private thud(t: number, from: number, to: number, peak: number, decay: number) {
    const ctx = this.ctx!
    const o = new OscillatorNode(ctx, { type: 'sine', frequency: from })
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(to, t + 0.12)
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.004)
    g.gain.setTargetAtTime(0, t + 0.004, decay)
    o.connect(g).connect(this.sfx)
    o.start(t)
    o.stop(t + decay * 8)
  }

  /** Needle meets vinyl: a woofer thump, the stylus tick, then a short skid. The music starts under it. */
  drop() {
    const ctx = this.unlock()
    const t = ctx.currentTime + 0.01
    this.thud(t, 92, 36, 0.85, 0.07)
    this.noiseBurst(t, 0.12, { type: 'lowpass', frequency: 170, Q: 0.9 }, 0.9, 0.035) // the body of the bump
    this.noiseBurst(t, 0.03, { type: 'bandpass', frequency: 2600, Q: 0.8 }, 0.35, 0.004) // stylus contact
    this.scratch(t + 0.045)
  }

  /** A short two-stroke skid: tonal noise pushed forward fast then dragged back, through a vinyl-ish band. */
  private scratch(t: number) {
    const ctx = this.ctx!
    const band = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 1100, Q: 0.7 })
    const body = new BiquadFilterNode(ctx, { type: 'peaking', frequency: 520, Q: 1.2, gain: 6 })
    const out = new GainNode(ctx, { gain: 0.55 })
    band.connect(body).connect(out).connect(this.sfx)
    const stroke = (buf: AudioBuffer, at: number, dur: number, rates: number[], peak: number) => {
      const src = new AudioBufferSourceNode(ctx, { buffer: buf })
      src.playbackRate.setValueCurveAtTime(Float32Array.from(rates), at, dur)
      const g = new GainNode(ctx, { gain: 0 })
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(peak, at + 0.012)
      g.gain.setValueAtTime(peak, at + dur * 0.6)
      g.gain.linearRampToValueAtTime(0, at + dur)
      src.connect(g).connect(band)
      src.start(at, Math.random() * 0.3)
      src.stop(at + dur + 0.02)
    }
    stroke(this.scratchFwd, t, 0.13, [0.35, 1.2, 1.9, 1.6, 0.9, 0.4], 0.8)
    stroke(this.scratchBack, t + 0.15, 0.09, [0.3, 1.1, 1.3, 0.5, 0.2], 0.45)
  }

  /** Fade the library music bus in or out. */
  fadeMusic(to: number, seconds: number) {
    if (!this.ctx) return
    const g = this.music.gain, t = this.ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    // an exponential-ish rise sounds more like a fade than a straight ramp
    if (to > g.value) g.setTargetAtTime(to, t, seconds / 3)
    else g.linearRampToValueAtTime(to, t + seconds)
  }

  /** Stylus leaves the groove: a small tick. */
  lift() {
    if (!this.ctx) return
    const t = this.ctx.currentTime + 0.005
    this.stopLockedGroove()
    this.noiseBurst(t, 0.03, { type: 'bandpass', frequency: 3200, Q: 1 }, 0.16, 0.003)
    this.noiseBurst(t, 0.06, { type: 'lowpass', frequency: 140 }, 0.3, 0.015)
  }

  /** End of the side: the stylus rides the locked groove, a quiet thump every revolution. */
  lockedGroove() {
    if (!this.ctx || this.lockTimer) return
    const beat = () => {
      const t = this.ctx!.currentTime + 0.02
      this.thud(t, 70, 40, 0.16, 0.05)
      this.noiseBurst(t, 0.04, { type: 'bandpass', frequency: 1800, Q: 0.9 }, 0.06, 0.006)
    }
    beat()
    this.lockTimer = window.setInterval(beat, REV_S * 1000)
  }

  stopLockedGroove() {
    clearInterval(this.lockTimer)
    this.lockTimer = 0
  }
}

// ---- buffers ----

/** Tonal noise for the scratch: a little sawtooth chord under formant-filtered noise, like a smear of music. */
function makeScratchBuffers(ctx: AudioContext): [AudioBuffer, AudioBuffer] {
  const sr = ctx.sampleRate, len = Math.floor(sr * 0.8)
  const fwd = ctx.createBuffer(1, len, sr), back = ctx.createBuffer(1, len, sr)
  const a = fwd.getChannelData(0), b = back.getChannelData(0)
  const f1 = onePoleBandpass(sr, 650), f2 = onePoleBandpass(sr, 1500)
  for (let i = 0; i < len; i++) {
    const t = i / sr
    const saw = (x: number) => 2 * (x - Math.floor(x + 0.5))
    const tone = 0.35 * saw(110 * t) + 0.25 * saw(164.8 * t) + 0.2 * saw(220 * t)
    const w = Math.random() * 2 - 1
    a[i] = 0.6 * f1(w) + 0.4 * f2(w) + tone * 0.5
  }
  for (let i = 0; i < len; i++) b[i] = a[len - 1 - i]
  return [fwd, back]
}

function onePoleBandpass(sr: number, f: number) {
  // two one-pole stages: a highpass then a lowpass around f
  const k = Math.exp((-2 * Math.PI * f) / sr)
  let lp = 0, hpPrev = 0, hpOut = 0
  return (x: number) => {
    hpOut = k * (hpOut + x - hpPrev)
    hpPrev = x
    lp = (1 - k) * hpOut + k * lp
    return lp * 3
  }
}
