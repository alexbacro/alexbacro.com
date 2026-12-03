# Attribution

Third-party assets bundled in the chess app, with exact sources and licenses.
The pieces were fetched from lichess-org/lila at commit
[`5d8a1ba`](https://github.com/lichess-org/lila/tree/5d8a1bab01d99ea89ac8221c0c7d5a403ddfd2d7) (December 2026).
A visible credit sits at the foot of the free board's sidebar (`src/routes/FreePlay.tsx`).

## Pieces: cburnett

- Files: `src/assets/pieces/{w,b}{K,Q,R,B,N,P}.svg` (also `public/favicon.svg`, a copy of `wN.svg`)
- Author: [Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett) (Wikimedia user Cburnett)
- Downloaded from: <https://github.com/lichess-org/lila/tree/5d8a1bab01d99ea89ac8221c0c7d5a403ddfd2d7/public/piece/cburnett>
  (Lichess's optimised copies of the same artwork as on Wikimedia Commons)
- Original: <https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces>, e.g.
  <https://commons.wikimedia.org/wiki/File:Chess_klt45.svg>
- License: on Wikimedia Commons the author offers the set under any of **GFDL 1.2+**,
  **CC BY-SA 3.0 Unported**, **BSD (3-clause)** or **GPL 2+**. We use it under
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). (Lila's COPYING.md lists its
  copy as GPLv2+, one of the same options.)
- Changes: none (files copied as-is from lila).

## Sounds: "chess pieces.wav" by simone_ds

- Files: `public/sound/{move,capture,check,checkmate,end,promote,place}.mp3` (castling plays `move` twice)
- Author: [simone_ds](https://freesound.org/people/simone_ds/) on Freesound
- Original: <https://freesound.org/people/simone_ds/sounds/366065/> (uploaded 31 Oct 2016, 23.3 s,
  "Chess pieces being moved on a board - the pieces being put down with varying levels of hardness")
- License: **Creative Commons 0** (public domain dedication) on Freesound:
  <https://creativecommons.org/publicdomain/zero/1.0/>. No attribution is required; it is credited anyway.
- Downloaded from: Pixabay's mirror of the same recording, uploaded by the `freesound_community` account
  and credited there to "simone_ds (Freesound)": <https://pixabay.com/sound-effects/chess-pieces-60890/>.
  Pixabay lists its copy under the [Pixabay Content License](https://pixabay.com/service/license-summary/),
  which also allows use inside a site like this one; the CC0 dedication on the original is the more
  permissive of the two and is what we rely on.
- Changes: each file is one hit cut from the recording with ffmpeg (6 ms pre-roll, fade-out,
  peak-normalised to about -3 dBFS, mono, 64 kbps MP3). The full recording is not redistributed.

  | File | Hit (onset in the recording) |
  |---|---|
  | `move.mp3` | #2 (2.62 s) |
  | `capture.mp3` | #10 (21.31 s) |
  | `check.mp3` | #9 (18.77 s) |
  | `checkmate.mp3` | #4 (8.17 s) |
  | `end.mp3` (stalemate, draws) | #6 (12.25 s) |
  | `promote.mp3` | #1 (1.20 s) |
  | `place.mp3` (chill board, drag) | #8 (16.36 s) |

## Code

- [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause) for move rules, as an npm dependency.
- The board, arrows, drag and sound code is original to this project. No chess.com code or
  assets (pieces, sounds, images) are used; the look only follows chess.com's general layout conventions.
