# Standle dev log

Notes on how Standle was built and why it works the way it does. Most of it was built in one long day (Oct 20, 2026), with a fix in November after a spoiler got through.

## Oct 20, 2026: from idea to live site

**The idea.** I wanted a JoJo version of [RNGdle](https://www.rngdle.com/): one random roll a day, scored on joke criteria. The roll is the six-stat Stand wheel from the anime's eyecatches. The game then reveals the canon Stand closest to your roll, eyecatch style, and lists the edits that would turn your roll into it.

**Spoilers came up right away.** A few minutes in, I added a Part filter so people can cut off later Parts. It changes only *which Stands can be revealed*. Your roll and score stay the same, so friends' share text is still comparable, and the share text never names the canon Stand.

**Data pipeline.** A Python pipeline reads every jojowiki page that uses the `{{Stand Infobox}}` template through the MediaWiki API, then fetches, parses, and curates them and builds the art assets. It keeps the 145 Stand forms from Parts 3–8 that have at least 4 of 6 official stats. Multi-form Stands (like Echoes ACT1–3) count as separate entries.

**Should the roll be weighted?** Canon stats are far from uniform: Durability is mostly A and Precision mostly E. A uniform roll often lands on stat lines no canon Stand is close to, and Stands with None or ∞ grades could never be the closest match. So each stat is drawn from the canon grade frequencies, with a 2% chance of a "bizarre" grade. That raises rolls within 2 steps of a canon Stand from 26.5% to 47.8%, keeps every Stand reachable, and keeps variety at about 114 "effective" Stands. All of this is computed exactly over the 117,649 possible stat lines ([ANALYSIS.md](docs/ANALYSIS.md)).

**Matching.** Distance counts grade steps (E→C = 2), an unknown `?` canon stat costs 1.5, and ties go to fewer changed stats, then a per-day hash.

**Everyone shouldn't get the same Stand.** The first version seeded the roll by date only, so everyone got the same Stand each day. The seed is now `standle:<random per-browser id>:<date>`, so reloading can't reroll but friends get different Stands.

**Playtesting fixes.** Readable wheel labels, runner-up "also resembles" cards that show their wheel and differences on hover, your own stat outline visible under the canon wheel, and a way to go back to your score after the reveal.

**Stand names that sound like Araki's.** I studied 178 Stand names in their original romanization ([NAMES.md](docs/NAMES.md)). From Part 4 on, about 90% are music references: 47% song titles, 32% band names, 18% albums. Most are used unchanged. The name generator copies those proportions using a bank of well-known songs, albums, and bands from Wikidata.

**Better score breakdown.** In early versions, 20% of rolls got no bonus at all, so many scores were just the grades added up. I added 30 Stand Types (best stat × worst stat, like Duelist, Scout, Surgeon, Late Bloomer) and about 12 "combat reads" on how stat pairs play together. One rule: flavor text never names a canon Stand, because that would hint at the reveal. I rewrote the copy twice to keep it short and in actual fan lingo.

**Shipped** the same day to Netlify: a landing page at `/` and the game at `/standle/`.

## Anime-only mode

I'm watching Part 7 as the anime airs, so a Part filter wasn't enough. I needed to filter by *what has aired*.

- **Source of truth:** each Stand's jojowiki page has an `animedebut` field, which fans update within hours of an episode airing.
- **Partial appearances don't count.** Entries marked "only", "glimpse", "silhouette", "mention", or "cameo" are ignored, and ACT forms need an entry for that specific ACT.
- **Never ahead of the release date.** Episode release dates are hardcoded in `SCHEDULE` (`src/engine/anime.ts`), and an episode is never trusted before its Netflix release. That stops early wiki edits from spoiling unaired episodes.
- **It updates without redeploys.** jojowiki blocks requests from cloud servers, so a server-side check wasn't possible. Instead each player's browser re-reads the airing Part's pages at most every 6 hours, cached in localStorage (`src/lib/anime.ts`).

## Nov 16, 2026: a spoiler got through

I rolled into a Stand that had just debuted in the latest episode. The anime hadn't revealed who its user was yet, and had even hinted at someone else. But the reveal card showed the user's real name.

**Why it happened:** the filter was all-or-nothing. Once a Stand counted as "shown", the card showed everything about it. The wiki has no "user revealed" field, and the game never read character pages.

**The fix, two rules:**
1. For an airing Part, also read the *user's* character page. Show their name only if that page lists an aired episode with no partial or cameo label, and hide it if the page can't be loaded.
2. While a Stand's debut is still the newest episode, hide the user's name anyway. This covers fakeouts.

Hidden users show as **？？？ "Not yet revealed in the anime"**, and runner-up cards follow the same rules. I changed the cache key (`standle:anime:v2`) so browsers that had already played fetched fresh data instead of showing the leaked name until the 6-hour refresh.

**Lesson:** a Stand having appeared doesn't mean everything about it has been revealed. The filter now checks each field it shows on its own.
