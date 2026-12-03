// Songs from your Spotify liked songs, played in this tab through the Web Playback SDK.
// Requires Spotify Premium. Only active when VITE_SPOTIFY_CLIENT_ID is set (see SPOTIFY_SETUP.md).
//
// Endpoints (checked against developer.spotify.com, December 2026):
//   GET /v1/me/tracks?limit=1&offset=n  one saved track; `total` gives the size of the library
//   PUT /v1/me/player/play?device_id=   start a track on this tab's SDK device
// Not used: `preview_url` (deprecated, and previews can't be offered as a standalone player).
import { decodeArt } from './library'
import { accessToken } from './spotifyAuth'
import { SourceError, type MusicSource, type Track } from './types'

const API = 'https://api.spotify.com/v1'
const SDK_URL = 'https://sdk.scdn.co/spotify-player.js'
const VOLUME = 0.85

interface SavedTrack {
  track: {
    uri: string
    name: string
    duration_ms: number
    is_local?: boolean
    artists: { name: string }[]
    album: { images: { url: string; width: number | null }[] }
  } | null
}

async function api<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${await accessToken(retried)}`, 'Content-Type': 'application/json', ...init.headers },
  })
  if (res.status === 401 && !retried) return api(path, init, true)
  if (res.status === 429) throw new SourceError('Spotify is rate-limiting this app. Give it a minute.')
  if (res.status === 403) throw new SourceError('Spotify refused. Is your account added under User Management, and is it Premium?')
  if (res.status === 404 && path.startsWith('/me/player')) throw new SourceError('Spotify lost this tab as a player. Reload and try again.')
  if (!res.ok) throw new SourceError(`Spotify returned ${res.status}.`)
  return res.status === 204 ? (undefined as T) : res.json()
}

/** The smallest cover that's still at least 320px wide (images come widest first). */
function pickArt(images: { url: string; width: number | null }[]) {
  const big = images.filter((i) => (i.width ?? 640) >= 320)
  return (big[big.length - 1] ?? images[0])?.url
}

let sdkLoaded: Promise<void> | null = null
function loadSdk() {
  sdkLoaded ??= new Promise((res, rej) => {
    if (window.Spotify) return res()
    window.onSpotifyWebPlaybackSDKReady = () => res()
    const s = document.createElement('script')
    s.src = SDK_URL
    s.async = true
    s.onerror = () => rej(new SourceError("Couldn't load Spotify's player."))
    document.head.append(s)
  })
  return sdkLoaded
}

export class SpotifySource implements MusicSource {
  readonly kind = 'spotify'
  onEnded: (() => void) | null = null
  private player: Spotify.Player | null = null
  private device: Promise<string> | null = null
  private total: number | null = null
  private current: { uri: string; startedAt: number } | null = null
  private state: Spotify.PlaybackState | null = null
  private stateAt = 0
  private fadeTimer = 0
  private startTimer = 0

  /** Connect this tab as a Spotify Connect device. Resolves with its device id. */
  private connect() {
    this.device ??= (async () => {
      await loadSdk()
      const player = new window.Spotify!.Player({
        name: 'Record player on alexbacro.com',
        getOAuthToken: (cb) => { accessToken().then(cb, () => cb('')) },
        volume: 0,
      })
      this.player = player
      player.addListener('player_state_changed', (s) => this.onState(s))
      const id = await new Promise<string>((res, rej) => {
        player.addListener('ready', ({ device_id }) => res(device_id))
        player.addListener('initialization_error', ({ message }) => rej(new SourceError(`Spotify's player couldn't start here: ${message}`)))
        player.addListener('authentication_error', () => rej(new SourceError('Spotify sign-in expired. Connect again.')))
        player.addListener('account_error', () => rej(new SourceError('Playing in the browser needs Spotify Premium.')))
        void player.connect().then((ok) => { if (!ok) rej(new SourceError("Spotify's player couldn't connect.")) })
      })
      return id
    })()
    this.device.catch(() => { this.device = null })
    return this.device
  }

  private onState(s: Spotify.PlaybackState | null) {
    this.state = s
    this.stateAt = performance.now()
    const cur = this.current
    if (!s || !cur || Date.now() - cur.startedAt < 2000) return
    // ended: Spotify stops at 0, or moves on to something else (autoplay, a queue)
    const moved = s.track_window.current_track && s.track_window.current_track.uri !== cur.uri
    if (moved || (s.paused && s.position === 0)) {
      this.current = null
      if (moved) void this.player?.pause()
      this.onEnded?.()
    }
  }

  prime() {
    // iOS/Safari treat SDK playback as autoplay unless the element is activated in a gesture
    void this.player?.activateElement()
    void this.connect()
  }

  async next(): Promise<Track> {
    if (this.total === null) this.total = (await api<{ total: number }>('/me/tracks?limit=1')).total
    if (!this.total) throw new SourceError('Your Spotify liked songs are empty. Like a few songs and try again.')
    for (let tries = 0; tries < 3; tries++) {
      const offset = Math.floor(Math.random() * this.total)
      const page = await api<{ total: number; items: SavedTrack[] }>(`/me/tracks?limit=1&offset=${offset}`)
      this.total = page.total
      const t = page.items[0]?.track
      if (!t || t.is_local) continue // local files in your Spotify library can't stream
      return {
        id: t.uri,
        title: t.name,
        artist: t.artists.map((a) => a.name).join(', '),
        art: await decodeArt(pickArt(t.album.images)),
        durationMs: t.duration_ms,
      }
    }
    throw new SourceError("Couldn't find a playable song in your likes.")
  }

  async play(track: Track, { at, fadeInMs, delayMs = 0 }: { at: number; fadeInMs: number; delayMs?: number }) {
    const begin = performance.now()
    const device = await this.connect()
    await this.player!.setVolume(0)
    await api(`/me/player/play?device_id=${encodeURIComponent(device)}`, {
      method: 'PUT',
      body: JSON.stringify({ uris: [track.id], position_ms: Math.floor(at * (track.durationMs ?? 0)) }),
    })
    this.current = { uri: track.id, startedAt: Date.now() }
    // the SDK isn't on our AudioContext, so the needle sound's length is waited out on a timer
    clearTimeout(this.startTimer)
    this.startTimer = window.setTimeout(() => this.ramp(0, VOLUME, fadeInMs), Math.max(0, delayMs - (performance.now() - begin)))
  }

  /** The SDK plays outside our AudioContext, so fades are stepped volume changes. */
  private ramp(from: number, to: number, ms: number, done?: () => void) {
    clearInterval(this.fadeTimer)
    const t0 = performance.now()
    this.fadeTimer = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms)
      void this.player?.setVolume(from + (to - from) * k * k)
      if (k === 1) { clearInterval(this.fadeTimer); done?.() }
    }, 50)
  }

  stop({ fadeOutMs = 60 } = {}) {
    clearTimeout(this.startTimer)
    if (!this.player) return
    this.current = null
    this.state = null
    this.ramp(VOLUME, 0, fadeOutMs, () => void this.player?.pause())
  }

  progress() {
    const s = this.state
    if (!s || !this.current || !s.duration) return null
    const pos = s.paused ? s.position : s.position + (performance.now() - this.stateAt)
    return Math.min(1, pos / s.duration)
  }
}
