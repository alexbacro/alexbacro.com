# Attribution

Third-party assets bundled in the chess app, with exact sources and licenses.
Assets were fetched from lichess-org/lila at commit
[`5d8a1ba`](https://github.com/lichess-org/lila/tree/5d8a1bab01d99ea89ac8221c0c7d5a403ddfd2d7) (December 2026).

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

## Sounds: Lichess "SFX" sound theme

- Files: `public/sound/sfx/{Move,Capture,Check,GenericNotify}.mp3`
- Author: [Enigmahack](https://github.com/Enigmahack) (added to lila in July 2015)
- Downloaded from: <https://github.com/lichess-org/lila/tree/5d8a1bab01d99ea89ac8221c0c7d5a403ddfd2d7/public/sound/sfx>
- License: **GNU AGPL v3 or later**, per lila's
  [COPYING.md](https://github.com/lichess-org/lila/blob/5d8a1bab01d99ea89ac8221c0c7d5a403ddfd2d7/COPYING.md)
  ("public/sounds/sfx | Enigmahack | AGPLv3+"). Full text:
  <https://www.gnu.org/licenses/agpl-3.0.html>. The MP3s are their own source form and are
  redistributed unmodified; they are mixed at play time (pitch/gain/layering) in `src/lib/soundSelect.ts`.

### Why not Lichess's default ("standard") sounds

Lila's COPYING.md lists **"The other sounds in public/sound"** under *Exceptions (non-free)*.
Only the futuristic, nes, piano and sfx sets (AGPLv3+, Enigmahack) and lisp (CC BY-NC-SA 4.0)
are given a license. `public/sound/standard/` (the familiar wooden Move/Capture sounds) has no
stated license, so it is **not** used here.

## Code

- [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause) for move rules, as an npm dependency.
- The board, arrows, drag and sound code is original to this project. No chess.com code or
  assets (pieces, sounds, images) are used; the look only follows chess.com's general layout conventions.
