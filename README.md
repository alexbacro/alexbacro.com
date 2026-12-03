# alexbacro.com

Source for [alexbacro.com](https://alexbacro.com), my personal site. Each project is its own folder, and one build stitches them into a single static site on Netlify.

| Path | What | Served at |
|---|---|---|
| [`site/`](site/) | Landing page and shared theme (plain HTML/CSS/JS) | `/` |
| [`standle/`](standle/) | **Standle**, a daily JoJo's Bizarre Adventure Stand-roll game (React 19 + TypeScript + Vite, Python data pipeline) | [`/standle/`](https://alexbacro.com/standle/) |
| [`chess/`](chess/) | **Chess**: a free board, an interactive Vienna Game course for White, and a king-only sandbox (React 19 + TypeScript + Vite, chess.js) | [`/chess/`](https://alexbacro.com/chess/) |
| [`records/`](records/) | **Records**, a turntable: lower the needle and it plays a random song (React 19 + TypeScript + Vite, Web Audio) | [`/records/`](https://alexbacro.com/records/) |

## Build and deploy

```bash
npm --prefix standle install
npm run build     # builds standle/, then scripts/assemble_site.mjs puts site/ at dist/ and the game at dist/standle/
npm run deploy    # build + deploy dist/ to Netlify
```

To add a project, give it its own folder, have it build to `<folder>/dist` with the right `base` path, and add a copy step to [`scripts/assemble_site.mjs`](scripts/assemble_site.mjs).

## Standle highlights

- **One roll per day, per player.** A seeded PRNG keyed by a per-browser id and the date means reloading can't reroll, but friends get different Stands.
- **Data scraped from jojowiki** via the MediaWiki API: 145 Stand forms parsed from the `{{Stand Infobox}}` template (fetch → parse → curate → assets).
- **Exact math, not sampling.** The percentile and the balance analysis are computed over all 7⁶ = 117,649 stat lines ([ANALYSIS.md](standle/docs/ANALYSIS.md)).
- **Spoiler-aware.** A Part filter, plus an anime-only mode that follows new episodes as they air without redeploying.
- **Unit-tested engine** (Vitest).

The [dev log](standle/DEVLOG.md) explains how it was built and the problems along the way.

## Spoilers

The READMEs, dev log, and docs are safe for anime watchers. Only Stands from Parts 3–6 are named in the open. Everything from Part 7 on sits inside collapsed **⚠️ Spoilers** sections that stay hidden until you click them. The generators (`standle/scripts/analyze.ts`, `names_analysis.py`) enforce this with `SAFE_MAX_PART`. The game's data files (`standle/src/data/`, `standle/data/`) and the naming table in `standle/scripts/names_analysis.py` necessarily list every Stand. Avoid opening those if you're watching Part 7+ as it airs.
