// The parts of the Web Playback SDK this app uses.
// https://developer.spotify.com/documentation/web-playback-sdk/reference
export {}

declare global {
  namespace Spotify {
    interface PlayerInit { name: string; getOAuthToken: (cb: (token: string) => void) => void; volume?: number }
    interface WebPlaybackTrack { uri: string; id: string | null; name: string }
    interface PlaybackState {
      paused: boolean
      position: number
      duration: number
      timestamp: number
      track_window: { current_track: WebPlaybackTrack | null }
    }
    interface WebPlaybackError { message: string }
    class Player {
      constructor(init: PlayerInit)
      connect(): Promise<boolean>
      disconnect(): void
      activateElement(): Promise<void>
      pause(): Promise<void>
      resume(): Promise<void>
      setVolume(v: number): Promise<void>
      getCurrentState(): Promise<PlaybackState | null>
      addListener(e: 'ready' | 'not_ready', cb: (d: { device_id: string }) => void): boolean
      addListener(e: 'player_state_changed', cb: (s: PlaybackState | null) => void): boolean
      addListener(e: 'initialization_error' | 'authentication_error' | 'account_error' | 'playback_error' | 'autoplay_failed', cb: (e: WebPlaybackError) => void): boolean
    }
  }
  interface Window { onSpotifyWebPlaybackSDKReady?: () => void; Spotify?: typeof Spotify }
}
