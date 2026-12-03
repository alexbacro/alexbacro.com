# Spotify setup

Spotify mode is fully written but stays off until a client ID is set. Without one, the page never mentions Spotify and plays from the crate (`public/library/`).

Everything below was checked against Spotify's developer docs in December 2026. Links are at the bottom.

## What you need

- **Spotify Premium on the account that owns the app.** Since February 2026, a development-mode app stops working if the owner's Premium lapses. Playing in the browser (the Web Playback SDK) also needs Premium on the listening account. Mobile-only Premium plans don't count.
- About 10 minutes.

## Steps

1. **Create the app.** Go to <https://developer.spotify.com/dashboard>, log in with your Premium account, and choose **Create app**.
   - App name and description: anything, for example "alexbacro.com records".
   - **Redirect URIs.** Add both of these exactly, including the trailing slash:
     - `http://127.0.0.1:5174/records/` for local dev
     - `https://alexbacro.com/records/` for the live site
   
     Spotify rejects `localhost` redirect URIs. Use the loopback IP (`127.0.0.1`), which is why the Vite dev server here is pinned to `127.0.0.1:5174`. Plain `http` is only allowed on loopback. Everything else must be `https`. The URI has to match character for character.
   - **APIs used:** tick **Web API** and **Web Playback SDK**.
   - Accept the terms and save.
2. **Copy the client ID** from the app's **Settings** page. You don't need the client secret. This app uses PKCE, so nothing secret ever reaches the browser or the repo.
3. **Add yourself under User Management.** In the app's **Settings → User Management**, add the name and email of the Spotify account you'll listen with (yours). A development-mode app allows **at most 5 users**, and anyone not on that list can sign in but gets `403` from every API call. The page shows that as "Spotify refused. Is your account added under User Management, and is it Premium?"
4. **Put the client ID in `records/.env.local`** (gitignored by the root `*.local` rule):
   ```bash
   cp records/.env.example records/.env.local
   # then edit it:
   VITE_SPOTIFY_CLIENT_ID=your_client_id_here
   ```
5. **Run it:**
   ```bash
   npm --prefix records run dev
   # open http://127.0.0.1:5174/records/   (not localhost, or the redirect won't match)
   ```
   Click **Use your Spotify likes**, approve the scopes, and you land back on the page in Spotify mode. Lower the needle.
6. **For the live site,** set `VITE_SPOTIFY_CLIENT_ID` where the build runs. Vite inlines it at build time. Use Netlify → Site configuration → Environment variables for Netlify builds, or `records/.env.local` for `npm run deploy` from your machine. A client ID is public by design, so having it in the bundle is fine.

## How it works (for the code review)

- **Sign-in:** Authorization Code with PKCE, entirely in the browser (`src/sources/spotifyAuth.ts`). The verifier and state are kept in `sessionStorage`. Tokens live in `localStorage` under `records.spotify` and are refreshed a minute before they expire. Spotify may or may not rotate the refresh token, so the old one is kept if no new one comes back.
- **Scopes:** `user-library-read streaming user-read-email user-read-private user-modify-playback-state user-read-playback-state`. The SDK needs `streaming`, `user-read-email` and `user-read-private`, even though development-mode apps no longer receive `email` or `product` from `GET /me`.
- **A random liked song** (`src/sources/spotify.ts`): `GET /v1/me/tracks?limit=1` reads `total`. Each drop then fetches `GET /v1/me/tracks?limit=1&offset=<random>`. That's two small calls per drop at most, with no paging through the whole library. Local files in your Spotify library are skipped because they can't stream.
- **Playback:** the Web Playback SDK makes this tab a Spotify Connect device called "Record player on alexbacro.com". A drop calls `PUT /v1/me/player/play?device_id=…` with `{ uris: [track], position_ms }`, so dropping the needle mid-record starts mid-song. The SDK's audio doesn't go through the page's Web Audio graph, so the fade-in is stepped `setVolume` calls. The needle-drop thump, skid and crackle are still the page's own synthesized sounds, layered on top.
- **Album art:** the smallest image in `track.album.images` that's at least 320px wide. It's decoded before the label irises open.
- **End of song:** detected from `player_state_changed` (stopped at 0, or Spotify moved on to an autoplay track, which gets paused). The arm then rides the locked groove until you lift it.

## What changed recently (and what this code avoids)

- **`preview_url` is deprecated** on track objects, and Spotify's terms don't allow offering 30-second previews as a standalone player. Previews are not used here, so a non-Premium "previews only" mode isn't an option.
- **February 2026 development-mode changes:** owner Premium required, 5 users per app, and several endpoints removed (batch `GET /tracks`, `GET /artists/{id}/top-tracks`, browse/new releases, `GET /users/{id}`, and others). Some fields were also stripped, including `popularity`, `available_markets`, and `email`/`product`/`country` on `GET /me`. Library writes moved to `PUT/DELETE /me/library`. `GET /me/tracks` (reading liked songs) and `PUT /me/player/play` are **not** on the removal list, and this app only uses those two.
- **July 2026:** up to 25 client IDs per developer, but development-mode quotas are now counted per developer account. A quota hit returns `429` with reason `QUOTA_EXCEEDED`. The page says "Spotify is rate-limiting this app. Give it a minute."
- **Extended quota mode** (no allowlist, so any visitor could sign in) has been organizations-only since May 2025: a registered business, a launched service, and at least 250k monthly active users. A personal site can't get it.

**What that means:** in Spotify mode, the page plays **the signed-in listener's own likes**, and only for up to 5 Premium accounts you've allowlisted. The parapet copy "Drop the needle on a random song from my likes" can only be literally true for you, on your own account. A visitor can't hear your likes through Spotify.

## Options

| | Spotify SDK playback | Local files (`npm run library`) | Export + local audio |
|---|---|---|---|
| What plays | The signed-in listener's liked songs, full length | MP3/M4A/FLAC files you put in `public/library/` | Your liked songs list (for example an [Exportify](https://exportify.app) CSV) matched to audio files you own |
| Who can hear it | You, plus up to 4 more allowlisted Premium accounts | Anyone, if you publish the files | Anyone, if you publish the files |
| Visitors hear *your* likes | No, they'd hear their own (and can't sign in unless allowlisted) | Yes | Yes |
| Accounts needed | Premium for owner and listener, a Spotify developer app | None | None (Exportify needs a one-time Spotify login) |
| Album art | From Spotify, always right | Embedded tags or `cover.jpg`. The label stays the red sun when there's none | From the CSV's album info, or the files' tags |
| Licensing | Clean: Spotify streams it, you host nothing | **Publishing commercial music you don't own the rights to is redistribution.** Fine for local listening. On the public site, only for music you have rights to | Same as local files. The metadata is fine, the audio is the problem |
| Moving parts | OAuth, token refresh, SDK quirks (iOS needs a tap to start audio, ad blockers can block the SDK), Spotify policy churn (three changes in two years) | None. Static files | A script to join the CSV to files. Goes stale when you like new songs until you re-export |
| Works offline / forever | No | Yes | Yes |
| Built here | Yes, inactive until configured | Yes (`npm run library`) | Not yet. It would be a small addition to `scripts/library.mjs`: read the CSV, match by artist and title, keep the like order |

My read: Spotify is the only one that's both legal and full-length for real commercial songs, but it turns the page into your private player, not something visitors share. Local files are the nicest experience and the simplest code, but they're only publishable for music you have rights to (your own recordings, CC-licensed or royalty-free tracks). A middle path is to keep the public page on a crate of licensable tracks, and enable Spotify for yourself on the same page. The code already supports switching between the two.

## Sources

- Get user's saved tracks: <https://developer.spotify.com/documentation/web-api/reference/get-users-saved-tracks>
- Start/resume playback: <https://developer.spotify.com/documentation/web-api/reference/start-a-users-playback>
- PKCE flow: <https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow>
- Refreshing tokens: <https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens>
- Redirect URI rules: <https://developer.spotify.com/documentation/web-api/concepts/redirect_uri>
- Quota modes (5 users, Premium owner, extended criteria): <https://developer.spotify.com/documentation/web-api/concepts/quota-modes>
- February 2026 migration guide: <https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide>
- July 2026 changelog: <https://developer.spotify.com/documentation/web-api/references/changes/july-2026>
- Extended access criteria (April 2025): <https://developer.spotify.com/blog/2025-04-15-updating-the-criteria-for-web-api-extended-access>
- Web Playback SDK overview and getting started: <https://developer.spotify.com/documentation/web-playback-sdk>, <https://developer.spotify.com/documentation/web-playback-sdk/tutorials/getting-started>
