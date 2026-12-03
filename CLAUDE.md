# alexbacro.com

Alex Bacro's personal site: a landing page plus independent projects, assembled into one static site on Netlify.
`README.md` is the public overview. This file covers how to work on the site.

## Layout

| Path | What | Served at | Stack |
|---|---|---|---|
| `site/` | Landing page, shared theme, fonts | `/` | Plain HTML/CSS/JS, no build |
| `site/theme.css` | **Shared design tokens**, linked by every project | `/theme.css` | |
| `standle/` | Standle, the daily JoJo Stand roll | `/standle/` | React 19 + TS + Vite, Vitest, Python data pipeline |
| `chess/` | Board, Vienna course (`/chess/vienna`), king sandbox (`/chess/chill`) | `/chess/` | React 19 + TS + Vite, chess.js, Vitest |
| `records/` | Record player | `/records/` | see its README |
| `scripts/assemble_site.mjs` | Copies `site/` to `dist/` and each `<project>/dist` to `dist/<project>/` | | |
| `.claude/skills/` | Vendored design skills (see "Design skills") | | |

## Commands

```bash
npm run build                      # builds every project, then assembles dist/
npm run preview                    # serve dist/ at :8000 with Netlify-like /<project>/* fallback
python3 -m http.server -d site 8000  # quick look at the landing page alone
npm --prefix <project> run dev     # a project's Vite dev server
npm --prefix <project> test        # Vitest
npm run deploy                     # build + deploy to production
```

**Deploying publishes the live site. Never run `npm run deploy` or push without the user asking in that moment.**

## Adding a project

1. Make a top-level folder `<name>/` with its own `package.json`, building to `<name>/dist` with Vite `base: '/<name>/'`. Plain HTML projects can skip the build and be copied as-is.
2. Add `npm --prefix <name> run build` to the root `build` script, `npm --prefix <name> ci` to `netlify.toml`'s build command, and a copy step to `scripts/assemble_site.mjs`.
3. Pull in the shared theme. Vite apps should `import '../../site/theme.css'` from `src/main.tsx` so tokens bundle in. Plain pages should `<link rel="stylesheet" href="/theme.css">`. Font URLs are absolute (`/fonts/...`). They resolve in `dist/` previews and production, but fall back to system fonts on a project's own dev server. That's expected.
4. Every project page gets a quiet way home: the name "Alex Bacro" or a small link to `/`, set in `--display`. No hamburger menus, no global nav bar.
5. Add the project as an inscription on the parapet in `site/index.html` (`.works`): a name in Gloock plus one plain sentence about what you do there.
6. Add a row to the README table. If the project uses third-party assets, add `<name>/ATTRIBUTION.md` (see "Assets and licenses").
7. Long-cache hashed assets in `netlify.toml`, like the existing `/standle/assets/*` rule.

## Design language

The look comes from two sources: René Magritte's *The Banquet* (a flat red sun painted *in front of* a dark grove, with a stone parapet and urn in the foreground) and a night-edit phone clip (teal-black buildings, one saturated red, a hard cut from plain daylight to the stylized night). The surreal rule: **one thing is in the wrong place, and everything around it is calm and believable.**

### Palette (tokens in `site/theme.css`)

| Token | Hex | Use |
|---|---|---|
| `--night` | `#0f2726` | Page and sky background. Not black, not `#111`. |
| `--foliage` / `--foliage-far` | `#1b3b37` / `#24443f` | Silhouettes, dark surfaces |
| `--ember` | `#6b2c1c` | Only as the low glow behind the trees. The one gradient. |
| `--haze` | `#33504b` | Mist, recessed panels |
| `--red` | `#e0381f` | **The sun.** One red element per view. Never on body text. |
| `--red-deep` | `#b52612` | Red on stone (hover, focus) |
| `--stone` | `#cfcbbd` | The parapet surface, and light text on night |
| `--wall-ink` / `--wall-ink-soft` | `#2d2c27` / `#5b5850` | Text on stone |

Red is scarce on purpose. If a view has the sun, it gets no other red except interaction feedback. Projects without the sun can use red for exactly one thing (Standle aside, which keeps its own palette).

### Type

- **Gloock** (`--display`): the name, project titles, headings. Large, tight leading (~0.86 for the name), slight negative tracking. Never all caps.
- **Hanken Grotesk** (`--body`): everything else, at 400/500. Sentence case, 15–17px, lines under 70ch.
- No third face, no monospace labels, no eyebrow labels above headings, no italic single-word accents.

### Composition

- **Landing page:** a full-viewport scene. Sky with the name top-left, the grove, the sun in front, and the parapet along the bottom holding the projects as carved inscriptions. Left-aligned. The page doesn't scroll.
- **Inner pages:** a `--night` field, the work centered or held at a fixed width, and stone only where something is "built" (panels, controls). Flat fills, no drop shadows except the carved-text highlight on stone. Corners are square on stone and round only where the object is round (discs, records, the sun).
- The surface is matte. A faint multiply grain (see `.grain` in `site/index.html`) may sit on top. No glassmorphism, glows, or neon.

### Motion

**One moving element per page.** On the landing page it's the sun: it trails the mouse with heavy damping (~3% of the viewport at most) and drifts very slowly on its own. The only other motion is the **hard cut**, once per tab session: the scene opens in muted dusk, then snaps to night, with no fade. Both are skipped under `prefers-reduced-motion`.

On other pages, motion answers the user (a piece landing, a needle dropping). Ambient motion is limited to one element. Follow the vendored `animate` skill: only `transform`/`opacity`, the `--ease-out`/`--ease-in-out` tokens, hover motion gated behind `(hover: hover) and (pointer: fine)`, and reduced motion always handled. No fade-up-on-scroll and no hover lift on cards.

### Tells to avoid (from `frontend-design`)

Cream-and-terracotta palettes, SaaS card grids with identical radii and grey shadows, ALL-CAPS tracked labels, `A · B · C` meta strings, `→` appended to links, 01/02/03 numbering on things that aren't sequences, and gradient washes. The near-black-plus-one-loud-accent trait is the brief here, so it stays, but the black is teal and the red is a painted disc, not a glow.

### Copy

Plain and specific, first person where it's Alex talking, second person for instructions. Name what you do there ("Drop the needle on a random song from my likes"), not what it is technically.

## Design skills

Vendored in `.claude/skills/` (sources and licenses in `SOURCES.md`). Use them for any UI work:

- `frontend-design`: run its plan → review → build → critique loop for new pages. The brief above wins wherever it pins something down.
- `animate`, `choreograph`, `gestures`: motion rules (dragging chess pieces, the tonearm, the sun).

**Check visually before calling UI done.** Screenshot at 1440×900 and 390×844 with Playwright, look at the result, and fix what's off. The landing page's hard cut means you need a screenshot at ~300ms (dusk) and one after ~2s (night).

## Assets and licenses

- Don't embed copyrighted artwork. *The Banquet* is still under copyright (Magritte, until 2037), so it's a reference only. Draw our own scene, as `site/scene.js` does.
- Don't use chess.com assets (pieces, sounds, board art). The chess app's sounds are cut from simone_ds's CC0 "chess pieces" recording on Freesound (Alex's pick; Lichess's "standard" set is non-free, so don't use it), and the pieces are cburnett (CC BY-SA 3.0). Licenses are in `chess/ATTRIBUTION.md`, and the site needs a visible credit.
- Standle's Stand art isn't redistributed (it's gitignored, and `npm run data` fetches it).
- Fonts are self-hosted in `site/fonts/` (OFL, latin subset).

## Spoilers

Alex watches JoJo anime-only. Public docs (READMEs, dev logs, copy) name Stands from Parts 3–6 only. Anything later goes inside collapsed spoiler sections (see README "Spoilers"). Keep flavor copy short and Stand-name-free.
