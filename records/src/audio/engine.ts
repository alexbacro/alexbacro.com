// The turntable's own sounds, all synthesized with Web Audio so there's nothing to license:
// the needle-drop, the lift tick, and the locked groove at the end of a side. Music from the
// library source also runs through here (the music bus), so it can be gated on the same clock:
// the needle sound plays first, and the song comes in only once it has finished.

import { REV_S } from '../geometry'

/** How long the needle-drop sound lasts. The music starts when it ends, never under it. */
export const DROP_S = 0.3

export class DeckAudio {
  ctx: AudioContext | null = null
  private master!: GainNode
  music!: GainNode
  private sfx!: GainNode
  private noise!: AudioBuffer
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
    // a gentle bus compressor so loud masters don't clip on the way out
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
  }

  /** Filtered noise with a soft (not clicky) attack and an exponential decay. */
  private noiseBurst(t: number, dur: number, filters: BiquadFilterOptions[], peak: number, attack: number, decay: number) {
    const ctx = this.ctx!
    const src = new AudioBufferSourceNode(ctx, { buffer: this.noise })
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.setTargetAtTime(0, t + attack, decay)
    let node: AudioNode = src
    for (const f of filters) node = node.connect(new BiquadFilterNode(ctx, f))
    node.connect(g).connect(this.sfx)
    src.start(t, Math.random() * 1.5)
    src.stop(t + dur)
  }

  /** A low sine that falls in pitch as it dies away: the arm's weight settling onto the record. */
  private thud(t: number, from: number, to: number, peak: number, attack: number, decay: number) {
    const ctx = this.ctx!
    const o = new OscillatorNode(ctx, { type: 'sine', frequency: from })
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(to, t + 0.1)
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.setTargetAtTime(0, t + attack, decay)
    o.connect(g).connect(this.sfx)
    o.start(t)
    o.stop(t + attack + decay * 8)
  }

  /**
   * Needle meets vinyl: a soft low "thup" as the stylus settles, one muffled groove tick, and a
   * short, quiet lead-in hush. Nothing above a few hundred hertz is loud. Returns the context time
   * the sound ends, which is when the music may start.
   */
  drop() {
    const ctx = this.unlock()
    const t = ctx.currentTime + 0.01
    this.thud(t, 190, 70, 0.3, 0.006, 0.038)
    this.noiseBurst(t, 0.14, [{ type: 'lowpass', frequency: 260, Q: 0.7 }], 0.38, 0.005, 0.028) // the body of the bump
    this.noiseBurst(t + 0.03, 0.04, [{ type: 'lowpass', frequency: 900, Q: 0.5 }], 0.05, 0.002, 0.005) // one soft groove tick
    // the lead-in groove: a faint, dark hush that swells and is gone before the song
    const src = new AudioBufferSourceNode(ctx, { buffer: this.noise })
    const hp = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 180, Q: 0.5 })
    const lp = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1100, Q: 0.5 })
    const g = new GainNode(ctx, { gain: 0 })
    const end = t + DROP_S - 0.01
    g.gain.setValueAtTime(0, t + 0.02)
    g.gain.linearRampToValueAtTime(0.022, t + 0.09)
    g.gain.setValueAtTime(0.022, t + 0.17)
    g.gain.linearRampToValueAtTime(0, end)
    src.connect(hp).connect(lp).connect(g).connect(this.sfx)
    src.start(t, Math.random() * 1.5)
    src.stop(end + 0.01)
    return t + DROP_S
  }

  /** Milliseconds from now until a context time (0 if it has passed, or there's no context). */
  msUntil(at: number) {
    return this.ctx ? Math.max(0, (at - this.ctx.currentTime) * 1000) : 0
  }

  /** Hold the music bus silent until context time `at`, then fade it in over `seconds`. */
  musicIn(at: number, seconds: number) {
    if (!this.ctx) return
    const g = this.music.gain, now = this.ctx.currentTime, from = Math.max(now, at)
    g.cancelScheduledValues(now)
    g.setValueAtTime(0, now)
    g.setValueAtTime(0, from)
    // an exponential-ish rise sounds more like a fade than a straight ramp
    g.setTargetAtTime(1, from, seconds / 3)
  }

  /** Fade the library music bus out (or cut it to 0 with `seconds` = 0). */
  fadeMusic(to: number, seconds: number) {
    if (!this.ctx) return
    const g = this.music.gain, t = this.ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(to, t + seconds)
  }

  /** Stylus leaves the groove: a small, soft lift. */
  lift() {
    if (!this.ctx) return
    const t = this.ctx.currentTime + 0.005
    this.stopLockedGroove()
    this.noiseBurst(t, 0.08, [{ type: 'lowpass', frequency: 170, Q: 0.7 }], 0.22, 0.004, 0.016)
    this.noiseBurst(t, 0.03, [{ type: 'lowpass', frequency: 900, Q: 0.5 }], 0.035, 0.002, 0.004)
  }

  /** End of the side: the stylus rides the locked groove, a quiet thump every revolution. */
  lockedGroove() {
    if (!this.ctx || this.lockTimer) return
    const beat = () => {
      const t = this.ctx!.currentTime + 0.02
      this.thud(t, 80, 42, 0.14, 0.005, 0.04)
      this.noiseBurst(t, 0.04, [{ type: 'lowpass', frequency: 900, Q: 0.5 }], 0.03, 0.002, 0.005)
    }
    beat()
    this.lockTimer = window.setInterval(beat, REV_S * 1000)
  }

  stopLockedGroove() {
    clearInterval(this.lockTimer)
    this.lockTimer = 0
  }
}
