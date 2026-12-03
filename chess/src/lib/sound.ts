import { useSyncExternalStore } from 'react'
import { SAMPLES, SOUND_RECIPES, type SampleName, type SoundEvent } from './soundSelect'

// Web Audio sound player.
// - Samples are fetched and decoded at startup with an OfflineAudioContext, which
//   needs no user gesture and logs no autoplay warning, so they're ready before the first move.
// - The real AudioContext is created on the first pointer/key interaction (autoplay unlock),
//   so playback is a buffer-source start with no decode or network latency.
// - Mute is persisted in localStorage.

const MUTE_KEY = 'chess:muted'
const SOUND_DIR = `${import.meta.env.BASE_URL}sound/`
const hasAudio = typeof window !== 'undefined' && 'AudioContext' in window

let ctx: AudioContext | null = null
let master: GainNode | null = null
const buffers = new Map<SampleName, AudioBuffer>()
let loading: Promise<void> | null = null

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}
let muted = typeof window !== 'undefined' ? readMuted() : false
const listeners = new Set<() => void>()

export function preloadSounds(): Promise<void> {
  if (!hasAudio) return Promise.resolve()
  if (loading) return loading
  const decoder = new OfflineAudioContext(1, 1, 44100)
  loading = Promise.all(
    SAMPLES.map(async (name) => {
      try {
        const res = await fetch(`${SOUND_DIR}${name}.mp3`)
        if (!res.ok) return
        const buf = await decoder.decodeAudioData(await res.arrayBuffer())
        buffers.set(name, buf)
      } catch {
        // A missing sound should never break the board.
      }
    }),
  ).then(() => undefined)
  return loading
}

function unlock() {
  if (!hasAudio) return
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

let installed = false
/** Call once at startup: preloads samples and arms the autoplay unlock. */
export function installSound() {
  if (installed || !hasAudio) return
  installed = true
  void preloadSounds()
  const opts = { capture: true, passive: true } as const
  window.addEventListener('pointerdown', unlock, opts)
  window.addEventListener('keydown', unlock, opts)
  window.addEventListener('touchend', unlock, opts) // iOS unlocks on touchend
}

export function playSound(event: SoundEvent) {
  if (muted) return
  // observable hook for tests and debugging (cheap: no listeners in normal use)
  window.dispatchEvent(new CustomEvent('chess:sound', { detail: event }))
  if (!ctx || !master) return
  if (ctx.state === 'suspended') void ctx.resume()
  const now = ctx.currentTime
  for (const layer of SOUND_RECIPES[event]) {
    const buf = buffers.get(layer.file)
    if (!buf) continue
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.playbackRate.value = layer.rate ?? 1
    let node: AudioNode = src
    if (layer.gain !== undefined && layer.gain !== 1) {
      const g = ctx.createGain()
      g.gain.value = layer.gain
      src.connect(g)
      node = g
    }
    node.connect(master)
    src.start(now + (layer.delay ?? 0))
  }
}

export function isMuted() {
  return muted
}

export function setMuted(value: boolean) {
  muted = value
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0')
  } catch {
    // private mode etc.
  }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useMuted(): boolean {
  return useSyncExternalStore(subscribe, isMuted, () => false)
}
