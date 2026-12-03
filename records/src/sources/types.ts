export interface Track {
  id: string
  title: string
  artist: string
  /** Album art URL, already decoded so the label reveal never shows a half-loaded image. */
  art?: string
  durationMs?: number
}

/**
 * Where the songs come from. The turntable only talks to this, so the demo crate,
 * a folder of your own files, and Spotify are interchangeable.
 */
export interface MusicSource {
  readonly kind: 'library' | 'spotify'
  /** Called synchronously inside the gesture that lifts the arm (unlocks autoplay on iOS). */
  prime(): void
  /** Pick a random song and get it ready to play. */
  next(): Promise<Track>
  /**
   * Start `track` at `at` (0..1 of its length), silent for `delayMs` (while the needle sound
   * plays), then fading in over `fadeInMs`.
   */
  play(track: Track, opts: { at: number; fadeInMs: number; delayMs?: number }): Promise<void>
  stop(opts?: { fadeOutMs?: number }): void
  /** 0..1 through the current song, or null when nothing is playing. */
  progress(): number | null
  /** Fires once when the current song plays to its end. */
  onEnded: (() => void) | null
}

export class SourceError extends Error {}
