// The turntable's own sounds, all synthesized with Web Audio so there's nothing to license:
// the needle-drop thump, a short skid (scratch), surface crackle, the lift tick, and the
// locked groove at the end of a side. Music from the library source also runs through here
// (the music bus) so it can be faded in under the crackle.

const REV = 60 / (100 / 3) // one revolution at 33 1/3 rpm = 1.8 s

export class DeckAudio {
  ctx: AudioContext | null = null
  private master!: GainNode
  music!: GainNode
  private sfx!: GainNode
  private noise!: AudioBuffer
  private scratchFwd!: AudioBuffer
  private scratchBack!: AudioBuffer
  private crackleBuf!: AudioBuffer
  private crackle: { src: AudioBufferSourceNode; gain: GainNode } | null = null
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
    this.crackleBuf = makeCrackle(ctx)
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

  /** Needle meets vinyl: a woofer thump, the stylus tick, then a short skid before it settles. */
  drop() {
    const ctx = this.unlock()
    const t = ctx.currentTime + 0.01
    this.thud(t, 92, 36, 0.85, 0.07)
    this.noiseBurst(t, 0.12, { type: 'lowpass', frequency: 170, Q: 0.9 }, 0.9, 0.035) // the body of the bump
    this.noiseBurst(t, 0.03, { type: 'bandpass', frequency: 2600, Q: 0.8 }, 0.35, 0.004) // stylus contact
    this.scratch(t + 0.045)
    this.startCrackle(t + 0.03)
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

  private startCrackle(t: number) {
    const ctx = this.ctx!
    if (this.crackle) this.stopCrackle(0.02)
    const src = new AudioBufferSourceNode(ctx, { buffer: this.crackleBuf, loop: true })
    const hp = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 260, Q: 0.7 })
    const lp = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 9000, Q: 0.5 })
    const gain = new GainNode(ctx, { gain: 0 })
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.9, t + 0.06)
    src.connect(hp).connect(lp).connect(gain).connect(this.sfx)
    src.start(t, Math.random() * 3)
    this.crackle = { src, gain }
  }

  /** Once the music is in, the crackle sits back to a bed under it. */
  settleCrackle(level = 0.42, seconds = 2.5) {
    if (!this.ctx || !this.crackle) return
    const g = this.crackle.gain.gain, t = this.ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(level, t + seconds)
  }

  private stopCrackle(fade: number) {
    if (!this.ctx || !this.crackle) return
    const { src, gain } = this.crackle, t = this.ctx.currentTime
    gain.gain.cancelScheduledValues(t)
    gain.gain.setValueAtTime(gain.gain.value, t)
    gain.gain.linearRampToValueAtTime(0, t + fade)
    src.stop(t + fade + 0.05)
    this.crackle = null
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

  /** Stylus leaves the groove: a small tick, the crackle stops. */
  lift() {
    if (!this.ctx) return
    const t = this.ctx.currentTime + 0.005
    this.stopLockedGroove()
    this.stopCrackle(0.03)
    this.noiseBurst(t, 0.03, { type: 'bandpass', frequency: 3200, Q: 1 }, 0.16, 0.003)
    this.noiseBurst(t, 0.06, { type: 'lowpass', frequency: 140 }, 0.3, 0.015)
  }

  /** End of the side: the stylus rides the locked groove, a soft thump every revolution. */
  lockedGroove() {
    if (!this.ctx || this.lockTimer) return
    this.settleCrackle(0.75, 1.5)
    const beat = () => {
      const t = this.ctx!.currentTime + 0.02
      this.thud(t, 70, 40, 0.28, 0.05)
      this.noiseBurst(t, 0.04, { type: 'bandpass', frequency: 1800, Q: 0.9 }, 0.12, 0.006)
    }
    beat()
    this.lockTimer = window.setInterval(beat, REV * 1000)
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

/** Three revolutions of surface noise: hiss that breathes with the rotation, ticks, pops, one recurring blemish. */
function makeCrackle(ctx: AudioContext) {
  const sr = ctx.sampleRate, len = Math.floor(sr * REV * 3)
  const buf = ctx.createBuffer(2, len, sr)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let pink = 0
    for (let i = 0; i < len; i++) {
      const t = i / sr
      pink = 0.97 * pink + 0.03 * (Math.random() * 2 - 1)
      d[i] = pink * 0.045 * (1 + 0.3 * Math.sin((2 * Math.PI * t) / REV))
    }
    const impulse = (at: number, amp: number, width: number, ring: number) => {
      const i0 = Math.floor(at * sr), sign = Math.random() < 0.5 ? -1 : 1
      for (let k = 0; k < width + ring && i0 + k < len; k++) {
        const v = k < width ? 1 - k / width : Math.exp(-(k - width) / (ring / 4)) * Math.sin(k * 1.9) * 0.4
        d[i0 + k] += sign * amp * v
      }
    }
    // fine ticks, mostly tiny, occasionally sharp
    for (let t = 0; t < len / sr; t += -Math.log(Math.random()) / 55) impulse(t, 0.02 + 0.2 * Math.random() ** 4, 1 + Math.floor(Math.random() * 3), 12)
    // softer, rounder pops
    for (let t = 0; t < len / sr; t += -Math.log(Math.random()) / 1.4) impulse(t, 0.12 + 0.22 * Math.random(), 6 + Math.floor(Math.random() * 14), 60)
    // one scuff on the disc, heard once per revolution, slightly louder on the left
    for (let r = 0; r < 3; r++) impulse(0.41 + r * REV, ch === 0 ? 0.3 : 0.22, 9, 80)
  }
  return buf
}
