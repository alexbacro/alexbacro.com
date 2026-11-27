"""How does Araki name Stands? Writes docs/NAMES.md.
usage: python3 scripts/names_analysis.py data/raw/wikitext.json docs/NAMES.md

Scope: named Stands from the main manga, Parts 3-9 (spin-offs, novels, games and
unnamed "X's Stand" pages excluded). Names are Araki's originals as officially
romanized ("Crazy Diamond", not the localized "Shining Diamond").

Each Stand gets a hand-checked source and the edits that turn the source into
the Stand's name, cross-checked against the wiki's `namesake` field.
  sources:    tarot, egypt, band, song, album, artist, callback (evolves an earlier Stand), original
  edits:      exact     identical up to case, punctuation and spacing
              styled    respaced / recapitalised / punctuated ("Kraftwerk" -> "Kraft Work", "Superfly" -> "Super Fly")
              trim      words dropped from the source ("Shine On You Crazy Diamond" -> "Crazy Diamond")
              number    plural <-> singular ("The Beach Boys" -> "Beach Boy")
              pun       sound-alike respelling ("Jailhouse Rock" -> "Jail House Lock")
              add       word or suffix added ("Gold Experience" + "Requiem")
              translate source rendered in another language
              tarot+    tarot card + a descriptive word ("Hierophant" + "Green")

Spoilers: docs/NAMES.md is public, and Parts 7+ are still airing or not yet animated.
Every Stand counts toward the statistics, but only Parts 3-SAFE_MAX_PART are named in the
open. Later Stands appear only inside collapsed <details> blocks (GitHub's click-to-reveal).
The table S below necessarily includes them.
"""
import collections, json, re, sys

S = {  # name: (part, source, edits, original reference)
    # ---- Part 3: tarot (+ a word) ----
    "Star Platinum": (3, "tarot", "tarot+", "The Star"), "Magician's Red": (3, "tarot", "tarot+", "The Magician"),
    "Hermit Purple": (3, "tarot", "tarot+", "The Hermit"), "Hierophant Green": (3, "tarot", "tarot+", "The Hierophant"),
    "Silver Chariot": (3, "tarot", "tarot+", "The Chariot"), "The Fool": (3, "tarot", "exact", "The Fool"),
    "The World": (3, "tarot", "exact", "The World"), "Tower of Gray": (3, "tarot", "tarot+", "The Tower"),
    "Dark Blue Moon": (3, "tarot", "tarot+", "The Moon"), "Strength": (3, "tarot", "exact", "Strength"),
    "Ebony Devil": (3, "tarot", "tarot+", "The Devil"), "Yellow Temperance": (3, "tarot", "tarot+", "Temperance"),
    "Hanged Man": (3, "tarot", "trim", "The Hanged Man"), "Emperor": (3, "tarot", "trim", "The Emperor"),
    "Empress": (3, "tarot", "trim", "The Empress"), "Wheel of Fortune": (3, "tarot", "exact", "Wheel of Fortune"),
    "Justice": (3, "tarot", "exact", "Justice"), "Lovers": (3, "tarot", "trim", "The Lovers"),
    "Sun": (3, "tarot", "trim", "The Sun"), "Death Thirteen": (3, "tarot", "add", "Death (XIII)"),
    "Judgement": (3, "tarot", "exact", "Judgement"), "High Priestess": (3, "tarot", "trim", "The High Priestess"),
    # ---- Part 3: Egyptian gods ----
    "Anubis": (3, "egypt", "exact", "Anubis"), "Atum": (3, "egypt", "exact", "Atum"), "Bastet": (3, "egypt", "exact", "Bastet"),
    "Geb": (3, "egypt", "exact", "Geb"), "Horus": (3, "egypt", "exact", "Horus"), "Khnum": (3, "egypt", "exact", "Khnum"),
    "Osiris": (3, "egypt", "exact", "Osiris"), "Sethan": (3, "egypt", "exact", "Set"), "Tohth": (3, "egypt", "exact", "Thoth"),
    # ---- Part 3: the first music names ----
    "Cream": (3, "band", "exact", "Cream"), "Tenore Sax": (3, "original", "", "tenor sax (instrument)"),
    # ---- Part 4 ----
    "Crazy Diamond": (4, "song", "trim", "Shine On You Crazy Diamond — Pink Floyd"),
    "Aqua Necklace": (4, "original", "", ""), "Bad Company": (4, "band", "exact", "Bad Company"),
    "Red Hot Chili Pepper": (4, "band", "number", "Red Hot Chili Peppers"), "The Hand": (4, "band", "pun", "The Band"),
    "Echoes": (4, "song", "exact", "Echoes — Pink Floyd"), "The Lock": (4, "song", "pun", "The Rock — The Who"),
    "Surface": (4, "band", "exact", "Surface"), "Love Deluxe": (4, "album", "exact", "Love Deluxe — Sade"),
    "Pearl Jam": (4, "band", "exact", "Pearl Jam"), "Heaven's Door": (4, "song", "trim", "Knockin' on Heaven's Door — Bob Dylan"),
    "Killer Queen": (4, "song", "exact", "Killer Queen — Queen"), "Sheer Heart Attack": (4, "album", "exact", "Sheer Heart Attack — Queen"),
    "Bites the Dust": (4, "song", "trim", "Another One Bites the Dust — Queen"), "Harvest": (4, "album", "exact", "Harvest — Neil Young"),
    "Achtung Baby": (4, "album", "exact", "Achtung Baby — U2"), "Ratt": (4, "band", "exact", "Ratt"),
    "Highway Star": (4, "song", "exact", "Highway Star — Deep Purple"), "Stray Cat": (4, "band", "number", "Stray Cats"),
    "Super Fly": (4, "album", "styled", "Superfly — Curtis Mayfield"), "Enigma": (4, "band", "exact", "Enigma"),
    "Cinderella": (4, "band", "exact", "Cinderella"), "Boy II Man": (4, "band", "pun number", "Boyz II Men"),
    "Earth Wind and Fire": (4, "band", "styled", "Earth, Wind & Fire"), "Atom Heart Father": (4, "album", "pun", "Atom Heart Mother — Pink Floyd"),
    "Cheap Trick": (4, "band", "exact", "Cheap Trick"), "Sleep Trance": (4, "song", "trim", "a lyric of Synchronicity I — The Police"),
    "Smallfaces": (4, "band", "styled", "Small Faces"),
    # ---- Part 5 ----
    "Gold Experience": (5, "album", "trim", "The Gold Experience — Prince"), "Sticky Fingers": (5, "album", "exact", "Sticky Fingers — The Rolling Stones"),
    "Moody Blues": (5, "band", "trim", "The Moody Blues"), "Sex Pistols": (5, "band", "exact", "Sex Pistols"),
    "Aerosmith": (5, "band", "exact", "Aerosmith"), "Purple Haze": (5, "song", "exact", "Purple Haze — Jimi Hendrix"),
    "Spice Girl": (5, "band", "number", "Spice Girls"), "Black Sabbath": (5, "band", "exact", "Black Sabbath"),
    "Soft Machine": (5, "band", "exact", "Soft Machine"), "Kraft Work": (5, "band", "styled pun", "Kraftwerk"),
    "Little Feet": (5, "band", "pun", "Little Feat"), "Man in the Mirror": (5, "song", "exact", "Man in the Mirror — Michael Jackson"),
    "Mr.President": (5, "band", "styled", "Mr. President"), "Beach Boy": (5, "band", "trim number", "The Beach Boys"),
    "The Grateful Dead": (5, "band", "exact", "The Grateful Dead"), "Baby Face": (5, "artist", "styled", "Babyface"),
    "White Album": (5, "album", "exact", "the White Album — The Beatles"), "Clash": (5, "band", "trim", "The Clash"),
    "Talking Head": (5, "band", "number", "Talking Heads"), "Notorious B.I.G": (5, "artist", "styled", "The Notorious B.I.G."),
    "Metallica": (5, "band", "exact", "Metallica"), "Green Day": (5, "band", "exact", "Green Day"),
    "Oasis": (5, "band", "exact", "Oasis"), "Rolling Stones": (5, "band", "trim", "The Rolling Stones"),
    "King Crimson": (5, "band", "exact", "King Crimson"), "The Shelter": (5, "album", "trim", "Leon Russell and the Shelter People"),
    "Gold Experience Requiem": (5, "callback", "add", "Gold Experience + Requiem"), "Chariot Requiem": (5, "callback", "add", "Silver Chariot + Requiem"),
    # ---- Part 6 ----
    "Stone Free": (6, "song", "exact", "Stone Free — Jimi Hendrix"), "Kiss": (6, "band", "exact", "Kiss"),
    "Goo Goo Dolls": (6, "band", "exact", "Goo Goo Dolls"), "Manhattan Transfer": (6, "band", "trim", "The Manhattan Transfer"),
    "Whitesnake": (6, "band", "exact", "Whitesnake"), "Foo Fighters": (6, "band", "exact", "Foo Fighters"),
    "Highway to Hell": (6, "song", "exact", "Highway to Hell — AC/DC"), "Marilyn Manson": (6, "band", "exact", "Marilyn Manson"),
    "Weather Report": (6, "band", "exact", "Weather Report"), "Jumpin' Jack Flash": (6, "song", "exact", "Jumpin' Jack Flash — The Rolling Stones"),
    "Burning Down the House": (6, "song", "exact", "Burning Down the House — Talking Heads"), "Limp Bizkit": (6, "band", "exact", "Limp Bizkit"),
    "Survivor": (6, "band", "exact", "Survivor"), "Diver Down": (6, "album", "exact", "Diver Down — Van Halen"),
    "Planet Waves": (6, "album", "exact", "Planet Waves — Bob Dylan"), "Dragon's Dream": (6, "original", "", "Dragon's Dream (Roger Dean's art press)"),
    "Yo-Yo Ma": (6, "artist", "exact", "Yo-Yo Ma"), "Green, Green Grass of Home": (6, "song", "exact", "Green, Green Grass of Home — Porter Wagoner"),
    "Jail House Lock": (6, "song", "styled pun", "Jailhouse Rock — Elvis Presley"), "C-MOON": (6, "song", "styled", "C Moon — Wings"),
    "Bohemian Rhapsody": (6, "song", "exact", "Bohemian Rhapsody — Queen"), "Sky High": (6, "song", "exact", "Sky High — Jigsaw"),
    "Under World": (6, "band", "styled", "Underworld"), "Made in Heaven": (6, "album", "exact", "Made in Heaven — Queen"),
    # ---- Part 7 ----
    "Tusk": (7, "song", "exact", "Tusk — Fleetwood Mac"), "Scary Monsters": (7, "album", "trim", "Scary Monsters (and Super Creeps) — David Bowie"),
    "Oh! Lonesome Me": (7, "song", "styled", "Oh Lonesome Me — Don Gibson"), "Boku no Rhythm wo Kiitekure": (7, "song", "translate", "Oye Como Va — Tito Puente / Santana (its Japanese title)"),
    "Hey Ya!": (7, "song", "exact", "Hey Ya! — Outkast"), "Tomb of the Boom 1 2 3": (7, "song", "add", "Tomb of the Boom — Outkast"),
    "Mandom": (7, "original", "", "Mandom (cosmetics brand)"), "Catch the Rainbow": (7, "song", "exact", "Catch the Rainbow — Rainbow"),
    "Cream Starter": (7, "original", "", ""), "Wired": (7, "album", "exact", "Wired — Jeff Beck"),
    "Dirty Deeds Done Dirt Cheap": (7, "song", "exact", "Dirty Deeds Done Dirt Cheap — AC/DC"), "Civil War": (7, "song", "exact", "Civil War — Guns N' Roses"),
    "20th Century BOY": (7, "song", "styled", "20th Century Boy — T. Rex"), "In a Silent Way": (7, "album", "exact", "In a Silent Way — Miles Davis"),
    "Tubular Bells": (7, "album", "exact", "Tubular Bells — Mike Oldfield"), "Sugar Mountain": (7, "song", "exact", "Sugar Mountain — Neil Young"),
    "TATOO YOU!": (7, "album", "styled", "Tattoo You — The Rolling Stones"), "Ticket to Ride": (7, "song", "exact", "Ticket to Ride — The Beatles"),
    "Chocolate Disco": (7, "song", "exact", "Chocolate Disco — Perfume"), "Ball Breaker": (7, "album", "styled", "Ballbreaker — AC/DC"),
    "Sea of Heart Break": (7, "song", "styled", "Sea of Heartbreak — Don Gibson"), "Lazy Write-Down P": (7, "original", "", ""),
    "D4C Love Train": (7, "callback", "add", "D4C + Love Train — The O'Jays"), "The World (Steel Ball Run)": (7, "callback", "exact", "The World"),
    # ---- Part 8 ----
    "Soft & Wet": (8, "song", "styled", "Soft and Wet — Prince"), "Paper Moon King": (8, "song", "trim add", "It's Only a Paper Moon + King"),
    "Killer Queen (JoJolion)": (8, "callback", "exact", "Killer Queen"), "Paisley Park": (8, "song", "exact", "Paisley Park — Prince"),
    "Nut King Call": (8, "artist", "pun", "Nat King Cole"), "Fun Fun Fun": (8, "song", "styled", "Fun, Fun, Fun — The Beach Boys"),
    "California King Bed": (8, "song", "exact", "California King Bed — Rihanna"), "Born This Way": (8, "album", "exact", "Born This Way — Lady Gaga"),
    "Blue Hawaii": (8, "album", "exact", "Blue Hawaii — Elvis Presley"), "Les Feuilles": (8, "song", "translate", "Autumn Leaves (Les Feuilles mortes)"),
    "Speed King": (8, "song", "exact", "Speed King — Deep Purple"), "King Nothing": (8, "song", "exact", "King Nothing — Metallica"),
    "Doggy Style": (8, "album", "styled", "Doggystyle — Snoop Dogg"), "Vitamin C": (8, "song", "exact", "Vitamin C — Can"),
    "Brain Storm": (8, "song", "styled", "Brainstorm — Hawkwind"), "Love Love Deluxe": (8, "callback", "add", "Love Deluxe + rabu rabu"),
    "Schott Key No.1": (8, "song", "trim add", "Schottkey 7th Path — Aphex Twin"), "Schott Key No.2": (8, "song", "trim add", "Schottkey 7th Path — Aphex Twin"),
    "Ozon Baby": (8, "song", "pun", "Ozone Baby — Led Zeppelin"), "Doctor Wu": (8, "song", "exact", "Doctor Wu — Steely Dan"),
    "I Am a Rock": (8, "song", "exact", "I Am a Rock — Simon & Garfunkel"), "Milagroman": (8, "album", "add", "Milagro — Santana (+ man)"),
    "Space Trucking": (8, "song", "styled", "Space Truckin' — Deep Purple"), "Doobie Wah!": (8, "song", "styled", "Doobie Wah — Peter Frampton"),
    "Awaking III Leaves": (8, "original", "", "King family + clubs"), "Walking Heart": (8, "original", "", "King family + hearts"),
    "Wonder of U": (8, "song", "trim pun", "The Wonder of You — Elvis Presley"),
    # ---- Part 9 ----
    "November Rain": (9, "song", "exact", "November Rain — Guns N' Roses"), "Smooth Operators": (9, "song", "number", "Smooth Operator — Sade"),
    "THE MATTEKUDASAI": (9, "song", "styled add", "Matte Kudasai — King Crimson"), "Bags' Groove": (9, "album", "exact", "Bags' Groove — Miles Davis"),
    "Big Mouth Strikes Again": (9, "song", "styled", "Bigmouth Strikes Again — The Smiths"), "Cat Size": (9, "song", "exact", "Cat Size — Suzi Quatro"),
    "Eclipse Eight": (9, "song", "add", "Eclipse — Pink Floyd (+ Eight)"), "Glory Days": (9, "song", "exact", "Glory Days — Bruce Springsteen"),
    "Lyin' Eyes": (9, "song", "exact", "Lyin' Eyes — Eagles"), "Point Blank Seal": (9, "song", "add", "Point Blank — Bruce Springsteen (+ Seal)"),
    "The Hustle": (9, "song", "exact", "The Hustle — Van McCoy"), "West End Girl": (9, "song", "number", "West End Girls — Pet Shop Boys"),
    "200 Balloons": (9, "song", "exact", "200 Balloons — Prince"), "Heaven's Door (The JOJOLands)": (9, "callback", "exact", "Heaven's Door"),
}


MUSIC = {"band", "song", "album", "artist"}
SAFE_MAX_PART = 6  # never name Stands from later Parts in the generated doc (see docstring)


def examples(pred, k=5, spoilers=False):
    """Up to k Stand names matching pred(part, src, edits): Parts 3-SAFE_MAX_PART, or later Parts if spoilers."""
    ok = (lambda p: p > SAFE_MAX_PART) if spoilers else (lambda p: p <= SAFE_MAX_PART)
    names = [n for n, v in sorted(S.items(), key=lambda kv: (kv[1][0], kv[0])) if ok(v[0]) and pred(*v[:3])]
    return ", ".join(f"*{n}*" for n in names[:k])


SPOILER = f"⚠️ Spoilers (Part {SAFE_MAX_PART + 1}+)"


def spoiler_block(title, lines):
    """Collapsed click-to-reveal block. The blank line after </summary> lets markdown render inside."""
    return [f"<details>\n<summary>{SPOILER}: {title}</summary>\n", *lines, "\n</details>\n"]


def spoiler_inline(text):
    """One-line collapsed block, usable inside a table cell."""
    return f"<details><summary>{SPOILER}</summary>{text}</details>" if text else ""


def main():
    wiki = json.load(open(sys.argv[1]))
    def field(t, name):
        m = re.search(r"^\|\s*" + name + r"\s*=(.*?)(?=^\||^\}\})", t, re.S | re.M)
        return m.group(1).strip() if m else ""
    def page_for(name):
        for cand in (name, name + " (Stand)", name.replace(" (JoJolion)", " (JoJolion)")):
            if cand in wiki: return cand
        return None
    eng = {}
    for name in S:
        p = page_for(name)
        e = re.sub(r"\{\{S\|.*?\}\}|<br\s*/?>.*|\{\{IntroSwitch\|([^|]*)\|.*", r"\1", field(wiki[p], "engname"), flags=re.S).strip() if p else ""
        if e and e.lower() != name.lower(): eng[name] = e
    missing = [n for n in S if not page_for(n)]

    by_part = collections.defaultdict(collections.Counter)
    for n, (part, src, ed, ref) in S.items():
        by_part[part]["music" if src in MUSIC else src] += 1
    music = {n: v for n, v in S.items() if v[1] in MUSIC}
    src_n = collections.Counter(v[1] for v in music.values())
    edits = collections.Counter(e for v in music.values() for e in (v[2].split() or ["exact"]))
    untouched = sum(v[2] == "exact" for v in music.values())
    words = collections.Counter(min(len(n.replace("-", " ").split()), 5) for n in music)
    post3 = {n: v for n, v in S.items() if v[0] >= 4}
    post3_music = sum(v[1] in MUSIC for v in post3.values())

    def pct(a, b): return f"{100 * a / b:.0f}%"
    L = []
    w = L.append
    w("# How Araki names Stands\n")
    w("_Generated by `scripts/names_analysis.py` from the jojowiki `namesake` fields, hand-checked._\n")
    w(f"Scope: **{len(S)} named Stands** from the main manga, Parts 3–9 (spin-offs, novels, games and unnamed Stands left out). "
      "Names are Araki's originals in their official romanization (*Crazy Diamond*, not the localized *Shining Diamond*).\n")
    w("## Where the names come from\n")
    w("| Part | Music | Tarot | Egyptian god | Callback | Original | Total |\n|---|---|---|---|---|---|---|")
    for p in sorted(by_part):
        c = by_part[p]; t = sum(c.values())
        w(f"| {p} | {c['music']} ({pct(c['music'], t)}) | {c['tarot']} | {c['egypt']} | {c['callback']} | {c['original']} | {t} |")
    tot = collections.Counter(); [tot.update(c) for c in by_part.values()]
    T = sum(tot.values())
    w(f"| **All** | **{tot['music']} ({pct(tot['music'], T)})** | {tot['tarot']} | {tot['egypt']} | {tot['callback']} | {tot['original']} | {T} |\n")
    n_cb = sum(v[1] == 'callback' for v in post3.values()); n_or = sum(v[1] == 'original' for v in post3.values())
    w(f"After Part 3 the rule is almost absolute: **{post3_music} of {len(post3)} ({pct(post3_music, len(post3))})** Stand names from Part 4 on are music references. "
      f"The rest are callbacks to earlier Stands ({n_cb}, e.g. {examples(lambda p, src, ed: p >= 4 and src == 'callback', 2)}) "
      f"and a handful of originals ({n_or}, e.g. {examples(lambda p, src, ed: p >= 4 and src == 'original', 3)}). "
      "Even Part 3 already slips one in: Vanilla Ice's *Cream*.\n")
    L.extend(spoiler_block("later callbacks and originals", [
        f"- Callbacks: {examples(lambda p, src, ed: src == 'callback', 20, spoilers=True)}",
        f"- Originals: {examples(lambda p, src, ed: src == 'original', 20, spoilers=True)}"]))
    w("## What the music references point at\n")
    w("| Source | Stands | Share |\n|---|---|---|")
    for k, lab in (("song", "Song title"), ("band", "Band name"), ("album", "Album title"), ("artist", "Solo artist")):
        w(f"| {lab} | {src_n[k]} | {pct(src_n[k], len(music))} |")
    w(f"\nThe split changes over time. Parts 4–6 lean on **band names** (*Aerosmith*, *Metallica*, *Kiss*, *Whitesnake*); "
      "Parts 7–9 use **no band names at all**, only song and album titles.\n")
    L.extend(spoiler_block("examples from Parts 7–9", [examples(lambda p, src, ed: src in MUSIC, 8, spoilers=True)]))
    w("## How much Araki edits the reference\n")
    w(f"**{untouched} of {len(music)} ({pct(untouched, len(music))})** music names are lifted unchanged. The rest get one or more of these edits:\n")
    w("| Edit | Stands | Examples | Later Parts |\n|---|---|---|---|")
    for k in ("styled", "trim", "number", "pun", "add", "translate"):
        safe = examples(lambda p, src, ed, k=k: src in MUSIC and k in ed.split()) or "— (only in later Parts)"
        later = examples(lambda p, src, ed, k=k: src in MUSIC and k in ed.split(), 4, spoilers=True)
        w(f"| {k} | {edits[k]} | {safe} | {spoiler_inline(later)} |")
    w("\nThe puns mostly follow Japanese pronunciation: *r* and *l* swap (Rock → Lock), and \"You\" shrinks to \"U\".\n")
    w("| Words in the name | Stands |\n|---|---|")
    for k in sorted(words): w(f"| {k}{'+' if k == 5 else ''} | {words[k]} |")
    w("")
    w("## The English localization\n")
    renamed_music = sum(n in eng for n in music); renamed_other = sum(n in eng for n in S if n not in music)
    w(f"Official English releases (VIZ, Netflix, the games) renamed **{renamed_music} of {len(music)} ({pct(renamed_music, len(music))})** music-named Stands to dodge trademarks, "
      f"against {renamed_other} of {len(S) - len(music)} of the others. A sample:\n")
    w("| Original | Localized |\n|---|---|")
    for n in ["Crazy Diamond", "Killer Queen", "Gold Experience", "King Crimson", "Sticky Fingers", "Stone Free", "Dirty Deeds Done Dirt Cheap", "Soft & Wet", "The World", "Star Platinum"]:
        if n in eng and S[n][0] <= SAFE_MAX_PART: w(f"| {n} | {eng[n]} |")
    later_loc = [f"| {n} | {eng[n]} |" for n, v in sorted(S.items(), key=lambda kv: (kv[1][0], kv[0]))
                 if v[0] > SAFE_MAX_PART and n in eng][:8]
    if later_loc: w(""); L.extend(spoiler_block("localizations from later Parts", ["| Original | Localized |", "|---|---|", *later_loc]))
    w("\nStandle uses Araki's names everywhere, and generated names copy his originals, not the localizations.\n")
    w("## The full list\n")
    w("| Part | Stand | Source | Edits | Reference |\n|---|---|---|---|---|")
    later = sum(v[0] > SAFE_MAX_PART for v in S.values())
    for n, (p, src, ed, ref) in sorted(S.items(), key=lambda kv: (kv[1][0], kv[0])):
        if p <= SAFE_MAX_PART: w(f"| {p} | {n} | {src} | {ed or '—'} | {ref or '—'} |")
    w("")
    L.extend(spoiler_block(f"the {later} Stands from Parts {SAFE_MAX_PART + 1}–9", [
        "| Part | Stand | Source | Edits | Reference |", "|---|---|---|---|---|",
        *[f"| {p} | {n} | {src} | {ed or '—'} | {ref or '—'} |"
          for n, (p, src, ed, ref) in sorted(S.items(), key=lambda kv: (kv[1][0], kv[0])) if p > SAFE_MAX_PART]]))
    open(sys.argv[2], "w").write("\n".join(L) + "\n")
    print("music", len(music), "of", len(S), dict(src_n), dict(edits), "untouched", untouched, "renamed", renamed_music, renamed_other, "no page:", missing)


if __name__ == "__main__":
    main()
