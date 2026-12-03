import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { DeckAudio } from './audio/engine'
import { LibrarySource } from './sources/library'
import { SpotifySource } from './sources/spotify'
import { CLIENT_ID, completeSignIn, isSignedIn, signIn } from './sources/spotifyAuth'
import type { MusicSource, Track } from './sources/types'
import { Turntable, type TurntableHandle } from './Turntable'

const SOURCE_KEY = 'records.source'
// The needle sound plays first (DROP_S, ~300ms) and the song comes in right after it ends,
// never under it. A short rise only keeps it from clicking in; anything longer reads as a wait.
const FADE_IN_MS = 120
const RUNOUT_MS = 40_000 // an unattended locked groove gives up after this

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
const useReducedMotion = () =>
  useSyncExternalStore((cb) => { motionQuery.addEventListener('change', cb); return () => motionQuery.removeEventListener('change', cb) }, () => motionQuery.matches)

export function App() {
  const deck = useMemo(() => new DeckAudio(), [])
  const sources = useMemo(() => ({ library: new LibrarySource(deck), spotify: CLIENT_ID ? new SpotifySource() : null }), [deck])
  const [mode, setMode] = useState<'library' | 'spotify'>(() =>
    sources.spotify && isSignedIn() && localStorage.getItem(SOURCE_KEY) === 'spotify' ? 'spotify' : 'library')
  const source: MusicSource = (mode === 'spotify' && sources.spotify) || sources.library

  const [shown, setShown] = useState<Track | null>(null)
  const [artShown, setArtShown] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const reduceMotion = useReducedMotion()
  const table = useRef<TurntableHandle>(null)
  const c = useRef({ pending: null as Promise<Track> | null, drop: 0, track: null as Track | null, ended: false, runout: 0 }).current

  // back from Spotify's consent page?
  useEffect(() => {
    if (!sources.spotify) return
    void completeSignIn().then((err) => {
      if (err) setNote(err)
      else if (isSignedIn() && localStorage.getItem(SOURCE_KEY) === 'spotify') setMode('spotify')
    })
  }, [sources])

  const prefetch = (s: MusicSource) => {
    c.pending = s.next()
    c.pending.catch(() => {}) // surfaced on the drop that uses it
  }

  const onLeaveRest = () => {
    source.prime()
    if (!c.pending) prefetch(source)
  }

  const onNeedleDown = async (fraction: number) => {
    const drop = ++c.drop
    const musicAt = deck.drop() // AudioContext time the needle sound ends
    setNote(null)
    const pending = c.pending ?? source.next()
    c.pending = null
    let track: Track
    try { track = await pending } catch (e) {
      if (drop === c.drop) setNote((e as Error).message) // the needle stays in the groove, silent
      return
    }
    if (drop !== c.drop) { c.pending ??= Promise.resolve(track); return } // lifted before it loaded; keep it for next time
    source.onEnded = () => {
      if (drop !== c.drop) return
      c.ended = true
      deck.lockedGroove()
      c.runout = window.setTimeout(() => table.current?.returnToRest(), RUNOUT_MS)
    }
    try { await source.play(track, { at: fraction, fadeInMs: FADE_IN_MS, delayMs: deck.msUntil(musicAt) }) } catch (e) {
      if (drop === c.drop) setNote((e as Error).message)
      return
    }
    if (drop !== c.drop) return source.stop()
    c.track = track
    c.ended = false
    setShown(track)
    setArtShown(false)
    requestAnimationFrame(() => requestAnimationFrame(() => setArtShown(true))) // let the closed iris paint first
  }

  const onNeedleUp = () => {
    c.drop++
    clearTimeout(c.runout)
    deck.lift()
    source.stop({ fadeOutMs: 70 })
    c.track = null
    c.ended = false
    setArtShown(false)
    if (!c.pending) prefetch(source) // the next drop is a new record, ready before the arm gets there
  }

  const getProgress = () => {
    if (!c.track) return null
    if (c.ended) return { f: 1, ended: true }
    const f = source.progress()
    return f === null ? null : { f, ended: false }
  }

  const switchTo = (next: 'library' | 'spotify') => {
    if (next === 'spotify' && !isSignedIn()) { localStorage.setItem(SOURCE_KEY, 'spotify'); void signIn(); return }
    table.current?.returnToRest()
    c.pending = null
    localStorage.setItem(SOURCE_KEY, next)
    setNote(null)
    setMode(next)
  }

  const playing = artShown && shown
  return (
    <>
      <div className="home"><home-name></home-name></div>
      <main className="room">
        <Turntable
          ref={table}
          art={shown?.art}
          artShown={artShown}
          reduceMotion={reduceMotion}
          onLeaveRest={onLeaveRest}
          onNeedleDown={(f) => void onNeedleDown(f)}
          onNeedleUp={onNeedleUp}
          getProgress={getProgress}
        />
        <section className="card" aria-live="polite">
          <h1>Records</h1>
          {playing ? (
            <div className="now" key={shown.id}>
              <p className="title">{shown.title}</p>
              <p className="artist">{shown.artist}</p>
              <p className="hint">Lift the arm to stop.</p>
            </div>
          ) : (
            <p className="hint idle">Pick up the arm and set it on the record. Every drop is a random song.</p>
          )}
          {note && <p className="note">{note}</p>}
          {sources.spotify && (
            <p className="source">
              {mode === 'spotify' ? 'From your Spotify likes. ' : 'From the crate. '}
              <button type="button" onClick={() => switchTo(mode === 'spotify' ? 'library' : 'spotify')}>
                {mode === 'spotify' ? 'Back to the crate' : 'Use your Spotify likes'}
              </button>
            </p>
          )}
        </section>
      </main>
      <svg className="grain" aria-hidden="true" width="100%" height="100%">
        <filter id="grain-f"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 -0.35" /></filter>
        <rect width="100%" height="100%" filter="url(#grain-f)" />
      </svg>
    </>
  )
}
