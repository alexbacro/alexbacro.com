"""Step 2: parse {{Stand Infobox}} stats (incl. tabbed forms like ACTs) out of wikitext.
usage: python3 scripts/parse_infobox.py data/raw/wikitext.json data/raw/parsed.json"""
import json, re, sys, collections
pages = json.load(open(sys.argv[1]))

def infobox(w):
    i = w.find("{{Stand Infobox")
    if i < 0: return None
    depth, j = 0, i
    while j < len(w):
        if w.startswith("{{", j): depth += 1; j += 2; continue
        if w.startswith("}}", j):
            depth -= 1; j += 2
            if depth == 0: return w[i:j]
            continue
        j += 1
    return w[i:]

def param(box, name):
    # top-level param value: from "|name =" to next top-level "\n|" at depth 1
    m = re.search(r"\n\|\s*" + name + r"\s*=", box)
    if not m: return ""
    j, depth, start = m.end(), 0, m.end()
    while j < len(box):
        if box.startswith("{{", j) or box.startswith("[[", j): depth += 1; j += 2; continue
        if box.startswith("}}", j) or box.startswith("]]", j):
            if depth == 0: break
            depth -= 1; j += 2; continue
        if box.startswith("\n|", j) and depth == 0: break
        j += 1
    return box[start:j].strip()

def clean(s):
    s = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\{\{S\|.*?\}\}", "", s)
    s = re.sub(r"<br\s*/?>", " / ", s)
    s = re.sub(r"'''?|\{\{|\}\}", "", s)
    return re.sub(r"\s+", " ", s).strip(" /")

KEYS = ["power", "speed", "range", "stamina", "precision", "potential"]
def grade(v):
    v = v.strip()
    m = re.match(r"(None|∞|Infinite|\?|[A-E](?![a-z]))", v)
    if not m: return "?" if not v else v
    g = m.group(1)
    return "∞" if g == "Infinite" else g

out, colors = [], collections.Counter()
for title, w in pages.items():
    box = infobox(w)
    if not box: continue
    stats_raw = param(box, "stats")
    color = param(box, "colors"); colors[color] += 1
    files = re.findall(r"File:([^|\]]+)", param(box, "image"))
    # split stats into labeled tabs
    forms = []; last_end = 0; parent = ""
    for m in re.finditer(r"\{\{Stats\|", stats_raw):
        j, depth = m.start(), 0
        while j < len(stats_raw):
            if stats_raw.startswith("{{", j): depth += 1; j += 2; continue
            if stats_raw.startswith("}}", j):
                depth -= 1; j += 2
                if depth == 0: break
                continue
            j += 1
        body = stats_raw[m.end():j-2]
        body = re.sub(r"<ref.*?</ref>|<ref[^>]*/>", "", body, flags=re.S)
        body = body.replace("{{Null}}", "None").replace("{{*}}", "*")
        body = re.sub(r"\{\{[^{}]*\}\}", "", body)
        kv = dict(re.findall(r"(\w+)=([^|]*)", body))
        def g(v):
            v = v.strip()
            if v == "*": return "?"
            return grade(v.rstrip("*"))
        st = [g(kv.get(k, "")) for k in KEYS]
        between = re.sub(r"\{\{Stat Info[^}]*\}\}", "", stats_raw[last_end:m.start()])
        labs = [l.strip() for l in re.findall(r"\|([^|=\n{}]+)\|", between)]
        if len(labs) >= 2: parent = labs[-2]
        elif labs and parent and labs[-1].startswith("Part") and not between.count("}}"): pass
        label = " ".join(([parent] if parent and len(labs) < 2 and labs and labs[-1].startswith("Part") else []) + labs[-2:]) if labs else ""
        forms.append({"label": label, "stats": st}); last_end = j
    if not forms and param(box, "destpower"):
        forms = [{"label": "", "stats": [grade(param(box, k)) for k in ["destpower","speed","range","stamina","precision","potential"]]}]
    seen = set(); uniq = []
    for f in forms:
        t = tuple(f["stats"])
        if t in seen: continue
        seen.add(t); uniq.append(f)
    out.append({"page": title, "user": clean(param(box, "user")), "colors": color,
                "jp": clean(param(box, "ja_kanji")), "files": files, "forms": uniq,
                "nforms_raw": len(forms)})
json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
print(len(out), "pages;", sum(len(o["forms"]) for o in out), "forms")
print(colors.most_common())
print("no stats:", [o["page"] for o in out if not o["forms"]])
