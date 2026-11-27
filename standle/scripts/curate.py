"""Step 3: keep canon Parts 3-9 forms with >=4 graded stats, pick art, resolve image URLs.
usage: python3 scripts/curate.py data/raw/parsed.json data/stands.raw.json"""
import json, re, sys, time, urllib.request, urllib.parse
parsed = json.load(open(sys.argv[1]))
PART = {"StardustCrusaders": 3, "DiamondIsUnbreakable": 4, "ThusSpokeKishibeRohan": 4, "VentoAureo": 5,
        "StoneOcean": 6, "SteelBallRun": 7, "JoJolion": 8, "TheJOJOLands": 9}
EXCLUDE = {"Smallfaces"}
GRADED = {"A", "B", "C", "D", "E", "None", "∞"}
TAG = {3: "SC", 4: "DU", 5: "VA", 6: "SO", 7: "SBR", 8: "JJL", 9: "TJL"}

def pick_image(files, label, part):
    def score(f):
        s = 0
        toks = [t for t in re.split(r"[ /()]", label) if t]
        for t in toks:
            if t.startswith("ACT") and t in f: s += 10
            if t in ("Original", "Current") and t in f: s += 5
        if "Part 5" in label and " VA " in f: s += 6
        if "Part 4" in label and " DU " in f: s += 6
        if " SO " in f and "Part 6" in label: s += 6
        if TAG[part] in f.split(): s += 2
        if "Infobox" in f: s += 3
        if "Anime" in f: s += 2
        elif "Manga" in f: s += 1
        return s
    return max(files, key=score) if files else None

JP_OVERRIDE = {"Dirty Deeds Done Dirt Cheap": "いともたやすく行われるえげつない行為",
               "Bites the Dust": "バイツァ・ダスト", "King Crimson": "キング・クリムゾン"}

def clean_jp(page, jp):
    if page in JP_OVERRIDE: return JP_OVERRIDE[page]
    jp = re.sub(r"(?i)ruby\|[^|]*\|([^|\s]+?)(?=$|[\s・ー-]|ruby)", r"\1", jp)
    jp = re.sub(r"IntroSwitch\|([^|]*)\|.*", r"\1", jp)
    jp = jp.split(" / ")[0]
    jp = re.sub(r"（[^）]*）|\s*\([^)]*\)", "", jp)
    return jp.strip()

stands = []
for s in parsed:
    part = PART.get(s["colors"])
    if not part or s["page"] in EXCLUDE: continue
    forms = [f for f in s["forms"] if sum(x in GRADED for x in f["stats"]) >= 4]
    # drop forms that are a strict "?"-subset of another form
    forms = [f for f in forms if not any(g is not f and all(a == "?" or a == b for a, b in zip(f["stats"], g["stats"])) for g in forms)]
    name = re.sub(r" \((Stand|JoJolion)\)$", "", s["page"])
    for f in forms:
        lab = f["label"]
        disp = name
        if lab.startswith("ACT"): disp = f"{name} {lab.split()[0]}"
        elif lab in ("Original",): disp = f"{name} (Original)"
        elif lab and len(forms) > 1 and lab not in ("Current", "Manga", "GO!GO!"): disp = f"{name} ({lab})"
        if "Part 5" in lab and lab.startswith("ACT"): disp = f"{name} {lab.split()[0]} (Part 5)"
        fpart = 5 if "Part 5" in lab else (6 if "Part 6" in lab else part)
        stands.append({"id": re.sub(r"[^a-z0-9]+", "-", disp.lower()).strip("-"), "name": disp, "page": s["page"],
                       "user": s["user"].split(" / ")[0], "part": fpart,
                       "jp": clean_jp(s["page"], s["jp"]) + (f" {lab.split()[0]}" if lab.startswith("ACT") else ""), "stats": f["stats"],
                       "file": pick_image(s["files"], lab, fpart)})
# fix the odd one: Star Platinum P6 Vol.17 is the post-Whitesnake form
for st in stands:
    if st["name"].startswith("Star Platinum (Part 3"): st["file"] = "Star Platinum SC Infobox Anime.png"
    if st["name"].startswith("Star Platinum (Part 6"): st["name"] = "Star Platinum (Stone Ocean)"; st["id"] = "star-platinum-stone-ocean"
    if st["name"].startswith("Star Platinum (Part 3"): st["name"] = "Star Platinum"; st["id"] = "star-platinum"

# resolve image urls
UA = {"User-Agent": "standle-fan-project/0.1 (research; low volume)"}
files = sorted({s["file"] for s in stands if s["file"]})
urls = {}
for i in range(0, len(files), 40):
    q = urllib.parse.urlencode({"action": "query", "prop": "imageinfo", "iiprop": "url", "iiurlwidth": 700,
                                "titles": "|".join("File:" + f for f in files[i:i+40]), "format": "json"})
    d = json.load(urllib.request.urlopen(urllib.request.Request("https://jojowiki.com/api.php?" + q, headers=UA)))
    norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
    for p in d["query"]["pages"].values():
        if "imageinfo" in p:
            t = norm.get(p["title"], p["title"])[5:]
            urls[t] = p["imageinfo"][0].get("thumburl") or p["imageinfo"][0]["url"]
    time.sleep(1)
for s in stands:
    s["imageUrl"] = urls.get(s["file"])
json.dump(stands, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
print(len(stands), "forms; missing images:", [s["name"] for s in stands if not s["imageUrl"]])
import collections; print(collections.Counter(s["part"] for s in stands))
