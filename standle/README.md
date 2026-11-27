# STANDLE: Daily Stand Awakening

A daily one-roll game in the spirit of [RNGdle](https://www.rngdle.com/), themed on *JoJo's Bizarre Adventure*.
Each player gets one roll per day on the six-stat Stand wheel from the anime's eyecatches.
The game scores the roll on (very scientific) criteria, then does an eyecatch-style silhouette reveal of
the **closest canon Stand**, along with the minimal edits that turn your roll into it.

```bash
npm install
npm run dev        # play at http://localhost:5173  (add ?seed=anything for a practice/challenge roll)
npm test           # engine unit tests
npm run analyze    # regenerate docs/ANALYSIS.md (exact balance numbers)
npm run data       # re-scrape jojowiki → src/data/stands.json + public/stands/*.webp
```

Part of [alexbacro.com](../README.md). Run the commands below from this folder; deploy from the repo root. See the **[dev log](DEVLOG.md)** for how it was built.

## How it works

| Step | What happens | Code |
|---|---|---|
| Roll | `standle:<player-id>:YYYY-MM-DD` seeds a PRNG. The player id is a random per-browser id, so reloading can't reroll, but friends get different Stands. Each stat is drawn from canon grade frequencies, with a 2% chance of a bizarre grade (None/∞). | `src/engine/roll.ts`, `daily.ts` |
| Score | Base "menace" from the grades, a Stand Type (30 archetypes from best stat × worst stat), ~12 combat reads on how stat pairs play together, plus ~20 joke criteria (Close-Range Power Type, Glass Cannon, NIGERUNDAYO, D'Arby poker hands, stats that spell words…). The percentile is exact over all 7⁶ stat lines. | `src/engine/score.ts` |
| Match | Grade-step distance (E→C = 2). An unrevealed `?` canon stat costs 1.5. Ties go to fewer changed stats, then a per-day hash. | `src/engine/match.ts` |
| Reveal | Black silhouette of the art → white flash → full color, with the user, the JP/EN name, the canon wheel overlaid on yours, and the edit list. | `src/components/Reveal.tsx` |

**Spoiler filter:** the Part chips (title screen or top-right) limit which Stands can be revealed. The daily roll and
your score never change with it, so share text stays comparable between friends. Share text never names the canon Stand.

## Data

145 Stand forms from Parts 3–8 that have official stat wheels (at least 4 of 6 stats known), parsed from the
`{{Stand Infobox}}` template on [jojowiki.com](https://jojowiki.com) through the MediaWiki API. Multi-form Stands
(Echoes ACTs, Tusk ACTs, Stone Ocean Star Platinum) count as separate entries.
Part 9 has no official stat wheels yet. Pipeline: `scripts/fetch_wiki.py` → `parse_infobox.py` → `curate.py` → `build_assets.mjs`.

See **[docs/ANALYSIS.md](docs/ANALYSIS.md)** for why the roll is weighted and how close rolls land to canon.

## Legal

Fan project. Stand stats and names come from [JoJo's Bizarre Encyclopedia](https://jojowiki.com) (credit to its editors). *JoJo's Bizarre Adventure* is © Hirohiko Araki & LUCKY LAND COMMUNICATIONS / SHUEISHA. **The Stand art is not included in this repository.** `npm run data` downloads it locally into `public/stands/` (gitignored).

## Anime-only filter

`src/engine/anime.ts` decides which Stands have been shown on screen, using each jojowiki page's `animedebut` field. "Ability only", "Voice only" and similar partial appearances don't count, and an episode is never trusted before its Netflix release date. Each player's browser re-reads the wiki for Steel Ball Run Stands at most every 6 hours (`src/lib/anime.ts`), so new episodes show up without a redeploy. This runs in the browser because jojowiki blocks requests from cloud servers. When Netflix announces more episodes, extend `SCHEDULE` in `anime.ts`.

## Stand names

`docs/NAMES.md` breaks down how Araki names Stands (`npm run names` regenerates it and the song bank). The generator (`src/engine/names.ts`) copies those proportions, using a bank of well-known songs, albums and bands from Wikidata. To use your own Spotify library, export it with https://exportify.net, drop the CSVs in `data/spotify/` and run `npm run names`.
