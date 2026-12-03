// Spotify sign-in with Authorization Code + PKCE, entirely in the browser (no client secret,
// no server). Flow and parameters per
// https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow and
// https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens

export const CLIENT_ID: string | undefined = import.meta.env.VITE_SPOTIFY_CLIENT_ID || undefined
export const SCOPES = [
  'user-library-read',
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-modify-playback-state',
  'user-read-playback-state',
]

const AUTH_URL = 'https://accounts.spotify.com/authorize'
const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const STORE = 'records.spotify'
const PENDING = 'records.spotify.pending'

interface Tokens { access: string; refresh: string; expiresAt: number }

/** Must match a redirect URI registered on the app exactly (see SPOTIFY_SETUP.md). */
export const redirectUri = () => new URL(import.meta.env.BASE_URL, location.origin).href

function randomString(n: number) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join('')
}
async function challengeFor(verifier: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return btoa(String.fromCharCode(...new Uint8Array(hash))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

function load(): Tokens | null {
  try { return JSON.parse(localStorage.getItem(STORE) ?? 'null') } catch { return null }
}
function save(json: { access_token: string; refresh_token?: string; expires_in: number }, previousRefresh?: string) {
  const t: Tokens = {
    access: json.access_token,
    // the refresh token may or may not rotate; keep the old one if a new one isn't sent
    refresh: json.refresh_token ?? previousRefresh ?? '',
    expiresAt: Date.now() + json.expires_in * 1000,
  }
  localStorage.setItem(STORE, JSON.stringify(t))
  return t
}

export const isSignedIn = () => !!load()?.refresh
export const signOut = () => localStorage.removeItem(STORE)

/** Send the browser to Spotify's consent page. */
export async function signIn() {
  if (!CLIENT_ID) return
  const verifier = randomString(64), state = randomString(16)
  sessionStorage.setItem(PENDING, JSON.stringify({ verifier, state }))
  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri(),
    code_challenge_method: 'S256',
    code_challenge: await challengeFor(verifier),
    scope: SCOPES.join(' '),
    state,
  }).toString()
  location.assign(url)
}

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  })
  if (!res.ok) throw new Error(`Spotify sign-in failed (${res.status}).`)
  return res.json()
}

/**
 * On page load: if Spotify just redirected back with ?code=, trade it for tokens and
 * clean the URL. Returns an error message for the page to show, or null.
 */
export async function completeSignIn(): Promise<string | null> {
  const params = new URLSearchParams(location.search)
  const code = params.get('code'), error = params.get('error'), state = params.get('state')
  if (!code && !error) return null
  history.replaceState(null, '', location.pathname)
  const pending = JSON.parse(sessionStorage.getItem(PENDING) ?? 'null') as { verifier: string; state: string } | null
  sessionStorage.removeItem(PENDING)
  if (error) return error === 'access_denied' ? 'Spotify sign-in was cancelled.' : `Spotify said: ${error}.`
  if (!pending || pending.state !== state || !CLIENT_ID) return 'Spotify sign-in expired. Try again.'
  try {
    save(await tokenRequest({ grant_type: 'authorization_code', code: code!, redirect_uri: redirectUri(), client_id: CLIENT_ID, code_verifier: pending.verifier }))
    return null
  } catch (e) {
    return (e as Error).message
  }
}

let refreshing: Promise<Tokens> | null = null
/** A valid access token, refreshed if it's within a minute of expiring. */
export async function accessToken(force = false): Promise<string> {
  const t = load()
  if (!t || !CLIENT_ID) throw new Error('Not signed in to Spotify.')
  if (!force && t.expiresAt - Date.now() > 60_000) return t.access
  refreshing ??= tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: CLIENT_ID })
    .then((json) => save(json, t.refresh))
    .catch((e) => { signOut(); throw e })
    .finally(() => { refreshing = null })
  return (await refreshing).access
}
