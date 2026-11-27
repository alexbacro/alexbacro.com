"""Build the bank of songs, albums and bands that generated Stand names come from.
usage: python3 scripts/build_songbank.py            (writes src/data/songbank.json)

Sources:
  - Wikidata: the best-known songs, albums and bands, ranked by how many
    Wikipedia language editions cover them (cached in data/raw/wikidata/).
  - Optional: Spotify exports from https://exportify.net dropped into
    data/spotify/*.csv (e.g. your Liked Songs). If present they're kept in their
    own list, and the name generator draws from them most of the time.

Every entry is cleaned (no "- Remastered 2011", "(feat. ...)", "(Live)"), kept
only if it reads as a plausible English Stand name, and comes with the
dictionary-backed variants Araki likes ("Ballbreaker" -> "Ball Breaker",
"Rock" -> "Lock") worked out ahead of time, so the app needs no dictionary.
"""
import collections, csv, runpy, glob, io, json, os, re, time, urllib.parse, urllib.request

RAW = "data/raw/wikidata"
UA = {"User-Agent": "standle-fan-project/0.1 (alexbacro.com)", "Accept": "text/csv"}
QUERIES = {
    "songs": 'SELECT ?title ?artist (MAX(?l) AS ?links) WHERE { VALUES ?t { wd:Q7366 wd:Q134556 } ?s wdt:P31 ?t; wikibase:sitelinks ?l; wdt:P175 ?a. FILTER(?l >= 8) ?a wdt:P31 ?at. VALUES ?at { wd:Q215380 wd:Q5741069 wd:Q5 } ?s rdfs:label ?title FILTER(lang(?title)="en") ?a rdfs:label ?artist FILTER(lang(?artist)="en") } GROUP BY ?title ?artist ORDER BY DESC(?links) LIMIT 5000',
    "albums": 'SELECT ?title ?artist (MAX(?l) AS ?links) WHERE { ?s wdt:P31 wd:Q482994; wikibase:sitelinks ?l; wdt:P175 ?a. FILTER(?l >= 10) ?s rdfs:label ?title FILTER(lang(?title)="en") ?a rdfs:label ?artist FILTER(lang(?artist)="en") } GROUP BY ?title ?artist ORDER BY DESC(?links) LIMIT 3000',
    "bands": 'SELECT ?title (MAX(?l) AS ?links) WHERE { VALUES ?t { wd:Q215380 wd:Q5741069 } ?s wdt:P31 ?t; wikibase:sitelinks ?l. FILTER(?l >= 25) ?s rdfs:label ?title FILTER(lang(?title)="en") } GROUP BY ?title ORDER BY DESC(?links) LIMIT 3000',
}
CAP = {"songs": 1600, "albums": 900, "bands": 500}

def wikidata(kind):
    path = f"{RAW}/{kind}.csv"
    if not os.path.exists(path):
        os.makedirs(RAW, exist_ok=True)
        url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": QUERIES[kind]})
        open(path, "wb").write(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300).read())
        time.sleep(2)
    return list(csv.DictReader(open(path, encoding="utf-8")))

WORDS = {w.strip().lower() for w in open("/usr/share/dict/words")}
WORDS |= {"i", "you", "your", "me", "my", "we", "it's", "don't", "can't", "i'm", "won't", "ain't", "baby", "rock", "roll",
          "okay", "ok", "yeah", "hey", "oh", "love", "tonight", "radio", "disco", "funk", "groove", "boogie", "jazz", "punk"}

def is_word(w):
    w = w.lower().strip(".,!?'\"()")
    if not w or w.isdigit(): return True
    for cand in (w, w.rstrip("s"), w[:-2] if w.endswith("ed") else w, w[:-3] if w.endswith("ing") else w,
                 w.replace("'s", ""), w.replace("in'", "ing"), w[:-1] if w.endswith("'") else w):
        if cand in WORDS: return True
    return False

JUNK = re.compile(r"(?i)\b(remaster(ed)?|live|demo|version|edit|mix|remix|mono|stereo|deluxe edition|bonus|interlude|intro|outro|skit|untitled|track \d+)\b")
BAD = re.compile(r"(?i)\b(fuck|shit|bitch|nigg|cunt|whore|rape|nazi|hitler|kill yourself)")

def clean(t):
    t = re.split(r"\s+-\s+|\s+–\s+", t)[0]
    t = re.sub(r"\s*[\(\[][^)\]]*[\)\]]", "", t)
    t = re.sub(r"(?i)\s+(feat\.?|ft\.?|featuring)\s.*", "", t)
    return re.sub(r"\s+", " ", t).strip(" .")

def plausible(t, max_words=6):
    if not t or JUNK.search(t) or BAD.search(t): return False
    if not re.fullmatch(r"[A-Za-z0-9 '&!?.,:\-]+", t): return False  # Latin script, no emoji
    ws = t.replace("-", " ").replace("/", " ").split()
    if not (1 <= len(ws) <= max_words) or len(t) > 40: return False
    if len(ws) == 1 and len(t) < 3: return False
    if sum(c.isalpha() for c in t) < 3 or re.match(r"(19|20)\d\d ", t): return False  # "!!!", "2014 Don't"
    # English titles are title case; foreign Wikidata labels are sentence case ("La noia")
    if any(len(w) >= 4 and w[0].islower() for w in ws): return False
    known = sum(is_word(w) for w in ws)
    return known >= max(1, round(len(ws) * 0.7))  # mostly English words, a name or two allowed

# Words that show up on their own in real titles: a far better guide to "real,
# common word" than the dictionary when splitting or punning.
VOCAB = collections.Counter(w.lower().strip("!?.,'\"()") for k in QUERIES for r in wikidata(k) for w in clean(r["title"]).split())
COMMON = {w for w, n in VOCAB.items() if n >= 2 and len(w) >= 3 and w.isalpha()}

# Araki splits noun compounds (Ball Breaker, Brain Storm, Under World), never
# "Some Body" or "Thin King"
NO_FIRST = {"some", "every", "any", "no", "with", "for", "just", "thin", "ever", "never", "good", "out", "into", "to", "be", "an", "and", "the"}
NO_SECOND = {"self", "selves", "teen", "one", "body", "thing", "where", "time", "times", "out", "ever", "more", "how", "ward", "wards", "ten", "age", "sure", "here", "very"}

def split_variant(t):
    """'Ballbreaker' -> 'Ball Breaker': one compound word split into two real words."""
    out = []
    for w in t.split():
        core = w.strip("!?.,'")
        best = None
        if len(core) >= 7 and core.isalpha() and not re.search(r"(ing|ed|ly|ness)$", core.lower()):
            for i in range(3, len(core) - 2):
                a, b = core[:i], core[i:]
                if a.lower() in COMMON and b.lower() in COMMON and a.lower() not in NO_FIRST and b.lower() not in NO_SECOND:
                    best = f"{a} {b[0].upper()}{b[1:]}"
                    break
        out.append(w.replace(core, best) if best else w)
    s = " ".join(out)
    return s if s != t else None

# the respellings Araki actually uses (Wonder of U, Atom Heart Father, Little Feet)
SWAPS = {"you": "U", "mother": "Father", "father": "Mother", "feat": "Feet", "feet": "Feat"}

def pun_variant(t):
    """Japanese-ear respellings: r -> l where it lands on a common word ('Rock' -> 'Lock'), plus a few classics."""
    ws = t.split()
    order = sorted(range(len(ws)), key=lambda i: -len(ws[i]))  # prefer punning the main word
    for i in order:
        core = ws[i].strip("!?.,")
        lo = core.lower()
        if lo in SWAPS and len(ws) > 1:
            return " ".join(ws[:i] + [ws[i].replace(core, SWAPS[lo])] + ws[i + 1:])
        if len(core) >= 4 and core[0] == "R" and core.isalpha():
            alt = "L" + core[1:]
            if alt.lower() in COMMON:
                return " ".join(ws[:i] + [ws[i].replace(core, alt)] + ws[i + 1:])
    return None

def entry(title, artist=None):
    t = clean(title)
    if not plausible(t): return None
    e = {"t": t}
    if artist: e["a"] = artist.split(",")[0].strip()
    if (s := split_variant(t)): e["s"] = s
    if (p := pun_variant(t)): e["p"] = p
    return e

def dedupe(rows, cap):
    seen, out = set(), []
    for r in rows:
        if r and r["t"].lower() not in seen:
            seen.add(r["t"].lower()); out.append(r)
        if len(out) >= cap: break
    return out

# never hand out a canon Stand's name, or the exact song/band it's named after
_names = runpy.run_path("scripts/names_analysis.py", run_name="names")["S"]
CANON = {n.lower() for n in _names} | {re.split(r" — | \(| \+ ", ref)[0].strip().lower() for (_, _, _, ref) in _names.values()}

def dedupe(rows, cap, _dedupe=dedupe):
    return _dedupe([r for r in rows if r and r["t"].lower() not in CANON and r["t"].lower().removeprefix("the ") not in CANON], cap)

bank = {k: dedupe([entry(r["title"], r.get("artist")) for r in wikidata(k)], CAP[k]) for k in QUERIES}

# Spotify exports (Exportify CSV): Track Name, Album Name, Artist Name(s)
liked_songs, liked_albums, liked_artists = [], [], []
for f in sorted(glob.glob("data/spotify/*.csv")):
    for r in csv.DictReader(io.open(f, encoding="utf-8-sig")):
        artist = (r.get("Artist Name(s)") or r.get("Artist Name") or "").split(",")[0].strip()
        liked_songs.append(entry(r.get("Track Name", ""), artist))
        liked_albums.append(entry(r.get("Album Name", ""), artist))
        liked_artists.append(entry(artist))
if liked_songs:
    bank["mine"] = {"songs": dedupe(liked_songs, 5000), "albums": dedupe(liked_albums, 3000), "bands": dedupe(liked_artists, 2000)}

json.dump(bank, open("src/data/songbank.json", "w"), ensure_ascii=False, separators=(",", ":"))
print({k: len(v) for k, v in bank.items() if k != "mine"}, {k: len(v) for k, v in bank.get("mine", {}).items()},
      f"{os.path.getsize('src/data/songbank.json') / 1024:.0f} KB")
