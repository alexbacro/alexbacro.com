# Overnight run: 2026-12-03

Everything is on the branch `redesign/overnight`. Nothing was pushed or deployed, and the live site is unchanged.
Screenshots are in `review/` (gitignored).

## Preview it

```bash
cd ~/Developer/alexbacro.com
git checkout redesign/overnight
npm --prefix standle ci && npm --prefix chess ci && npm --prefix records ci
npm run build
npm run preview     # http://localhost:8000, with the same /chess/* routing as Netlify
```

Then open `/`, `/chess/`, `/chess/vienna`, `/chess/chill` and `/records/`. Turn the sound on.

## What's there

1. **Home page** (`site/`): a grove after *The Banquet* that we drew ourselves, and a flat red sun in front of it that slowly trails your mouse. The projects are carved into a stone parapet. On the first visit in a tab, the page opens in dusk and hard-cuts to night after about 1.4s, like the reel. To see it again, use a new tab.
2. **CLAUDE.md**: the design language (palette, type, motion, which tells to avoid), how to add a project, licensing rules, and the no-deploy-without-asking rule.
3. **Design skills** (`.claude/skills/`): `frontend-design` from Anthropic, plus `animate`, `choreograph` and `gestures` from Emil Kowalski. All are pure markdown and were reviewed before install. Skipped: impeccable (it downloads a binary) and taste-skill (it runs a Stop hook automatically).
4. **Chess** (`chess/`):
   - The board uses chess.com-like proportions and is crisp at any device pixel ratio. You can drag or click to move, draw arrows, promote, flip the board, and use the keyboard.
   - **Vienna course:** 21 lines across the Vienna Gambit, 2...Nc6 with Bc4, 2...Bc5, rare replies and traps. Learn mode explains each move; Drill mode uses spaced repetition. Every line is checked for legality by the tests, and Stockfish spot-checks found no White blunders.
   - **Chill:** a king-only sandbox with move sounds.
5. **Records** (`records/`): drag the tonearm onto the record and you get a thump, a scratch, then crackle, and the song fades in. The red-sun label irises open into the album art. It plays 3 original demo tracks.

## Needs your decision or ear

- **Chess sounds.** Lichess's classic wooden "standard" sounds are **not openly licensed** (lila's COPYING.md lists them as non-free), so the board uses Lichess's **SFX** set (AGPLv3+). Have a listen. The options are to keep it, try another open set, or have custom wooden sounds made. Swapping is one folder plus `SOUND_DIR` in `chess/src/lib/sound.ts`.
- **Records sounds** are synthesized and nobody has heard them yet. Have a listen.
- **Spotify** (read `records/SPOTIFY_SETUP.md`). It works only for you, and up to 5 allowlisted Premium accounts, because Spotify's 2025–26 rules restrict development-mode apps. Visitors can't hear *your* likes through Spotify. Your options:
  - (a) Spotify, just for you;
  - (b) your own MP3s via `npm run library`, which aren't published by default, and publishing them needs the rights to the music;
  - (c) a hybrid.
  - Manual step for (a): create the app at developer.spotify.com and put the client ID in `records/.env.local`.
- **Design questions:**
  - Is the sun's cursor-follow too subtle or too much?
  - Should the hard cut stay?
  - Is the urn on the parapet good, or should it go?
  - The tonearm casts a flat painted shadow. Is that OK with the "no drop shadows" rule?

## Shipping, when you're happy

Merge into `main`, then `npm run deploy`. The Netlify build command already installs all three projects.
