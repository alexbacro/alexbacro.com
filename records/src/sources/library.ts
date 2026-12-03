import type { DeckAudio } from '../audio/engine'
import { SourceError, type MusicSource, type Track } from './types'

interface Entry { title: string; artist: string; src: string; art?: string; duration?: number }

const BASE = `${import.meta.env.BASE_URL}library/`

/** Load an image fully before it's shown on the label. Failure just means no art. */
export async function decodeArt(url: string | undefined) {
  if (!url) return undefined
  const img = new Image()
  img.src = url
  try { await img.decode(); return url } catch { return undefined }
}

/**
 * Songs from public/library/: your own files if you've run `npm run library`,
 * otherwise the three demo tracks. Audio runs through the deck's music bus.
 */
// a few milliseconds of silence, played inside the first gesture so iOS lets this element play later
const SILENCE = 'data:audio/wav;base64,UklGRuwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YcgAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='

export class LibrarySource implements MusicSource {
  readonly kind = 'library'
  onEnded: (() => void) | null = null
  private entries: Entry[] | null = null
  private last = -1
  // one element for the whole session, wired once into the deck's music bus
  private el: HTMLAudioElement | null = null
  private loaded: string | null = null
  private playing = false
  private seq = 0 // bumped by every play/stop, so a stale play() gives up
  private deck: DeckAudio

  constructor(deck: DeckAudio) { this.deck = deck }

  private async manifest() {
    if (this.entries) return this.entries
    for (const file of ['manifest.json', 'demo/manifest.json']) {
      try {
        const res = await fetch(BASE + file, { cache: 'no-cache' })
        if (!res.ok) continue
        const tracks = ((await res.json()) as { tracks: Entry[] }).tracks
        if (tracks?.length) return (this.entries = tracks)
      } catch { /* try the next one */ }
    }
    throw new SourceError('The record crate is empty. Run npm run library in records/.')
  }

  private element() {
    if (this.el) return this.el
    const el = new Audio()
    el.crossOrigin = 'anonymous'
    el.preload = 'auto'
    el.addEventListener('ended', () => { if (this.playing) { this.playing = false; this.onEnded?.() } })
    const ctx = this.deck.unlock()
    ctx.createMediaElementSource(el).connect(this.deck.music)
    return (this.el = el)
  }

  prime() {
    const el = this.element()
    if (!this.loaded && el.paused) { el.src = SILENCE; el.play().then(() => el.pause(), () => {}) }
  }

  private load(src: string) {
    const el = this.element()
    if (this.loaded === src && el.readyState >= 3) return Promise.resolve(el)
    this.loaded = src
    el.src = src
    el.load()
    return new Promise<HTMLAudioElement>((res, rej) => {
      const ok = () => { off(); res(el) }
      const bad = () => { off(); rej(new SourceError("Couldn't load that song. Drop the needle again.")) }
      const off = () => { el.removeEventListener('canplay', ok); el.removeEventListener('error', bad) }
      el.addEventListener('canplay', ok)
      el.addEventListener('error', bad)
    })
  }

  async next(): Promise<Track> {
    const list = await this.manifest()
    let i = Math.floor(Math.random() * list.length)
    if (list.length > 1 && i === this.last) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length
    this.last = i
    const e = list[i]
    const [el, art] = await Promise.all([this.load(BASE + e.src), decodeArt(e.art ? BASE + e.art : undefined)])
    return { id: BASE + e.src, title: e.title, artist: e.artist, art, durationMs: (e.duration ?? el.duration) * 1000 }
  }

  async play(track: Track, { at, fadeInMs, delayMs = 0 }: { at: number; fadeInMs: number; delayMs?: number }) {
    const seq = ++this.seq
    const ctx = this.deck.unlock()
    // The gate runs on the AudioContext clock: the bus stays at 0 until the needle sound has
    // ended, then fades in. The element itself starts early, silently, so that its playhead
    // reaches the drop point right as the gate opens.
    const startAt = ctx.currentTime + delayMs / 1000
    this.deck.musicIn(startAt, fadeInMs / 1000)
    const el = await this.load(track.id)
    if (seq !== this.seq) return
    const target = Number.isFinite(el.duration) ? at * el.duration : 0
    const lead = Math.max(0, startAt - ctx.currentTime)
    if (target >= lead) el.currentTime = target - lead
    else {
      // dropped at the very start: there's nothing before 0 to pre-roll, so wait out the rest
      el.currentTime = 0
      await new Promise((r) => setTimeout(r, (lead - target) * 1000))
      if (seq !== this.seq) return
    }
    await el.play()
    if (seq !== this.seq) return
    this.playing = true
  }

  stop({ fadeOutMs = 60 } = {}) {
    this.seq++
    const el = this.el
    if (!el) return
    this.deck.fadeMusic(0, fadeOutMs / 1000)
    if (!this.playing && el.paused) return
    this.playing = false
    setTimeout(() => { if (!this.playing) el.pause() }, fadeOutMs + 20)
  }

  progress() {
    const el = this.el
    if (!el || !this.playing || !Number.isFinite(el.duration) || el.duration === 0) return null
    return el.currentTime / el.duration
  }
}
