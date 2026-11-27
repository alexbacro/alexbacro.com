"""Step 1: download wikitext of every page using {{Stand Infobox}} from jojowiki.com.
usage: python3 scripts/fetch_wiki.py data/raw/wikitext.json"""
import json, sys, time, urllib.request, urllib.parse
out = sys.argv[1]
UA = {"User-Agent": "standle-fan-project/0.1 (research; low volume)"}
def get(params):
    params = {**params, "format": "json"}
    url = "https://jojowiki.com/api.php?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r:
        return json.load(r)
emb = get({"action": "query", "list": "embeddedin", "eititle": "Template:Stand_Infobox", "eilimit": 500, "einamespace": 0})
titles = [x["title"] for x in emb["query"]["embeddedin"]]
titles = [t for t in titles if "/" not in t]  # drop translations
pages = {}
for i in range(0, len(titles), 50):
    d = get({"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main",
             "titles": "|".join(titles[i:i+50])})
    for p in d["query"]["pages"].values():
        pages[p["title"]] = p["revisions"][0]["slots"]["main"]["*"]
    time.sleep(1)
json.dump(pages, open(out, "w"))
print(len(pages))
