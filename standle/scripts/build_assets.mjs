// Step 4: download art (if missing), convert to webp, and emit src/data/stands.json for the app.
// usage: node scripts/build_assets.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { animeDebutField, parseAnimeDebut } from "../src/engine/anime.ts";

const raw = JSON.parse(fs.readFileSync("data/stands.raw.json", "utf8"));
const WIKI = JSON.parse(fs.readFileSync("data/raw/wikitext.json", "utf8"));
const RAW_DIR = "data/raw/images";
const OUT_DIR = "public/stands";
fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const out = [];
for (const s of raw) {
  const ext = s.imageUrl.split(".").pop();
  const src = path.join(RAW_DIR, `${s.id}.${ext}`);
  if (!fs.existsSync(src)) {
    const res = await fetch(s.imageUrl, { headers: { "User-Agent": "standle-fan-project/0.1" } });
    fs.writeFileSync(src, Buffer.from(await res.arrayBuffer()));
    await new Promise((r) => setTimeout(r, 300));
  }
  const dest = path.join(OUT_DIR, `${s.id}.webp`);
  if (!fs.existsSync(dest)) {
    await sharp(src).resize({ height: 900, width: 700, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toFile(dest);
  }
  const meta = await sharp(src).metadata();
  out.push({
    id: s.id,
    name: s.name,
    jp: s.jp,
    user: s.user,
    part: s.part,
    stats: s.stats,
    img: `stands/${s.id}.webp`,
    // non-transparent art gets a framed treatment instead of a silhouette
    cutout: meta.hasAlpha === true,
    page: s.page,
    // on-screen appearances, for the "anime only" filter (refreshed live in the browser, see src/lib/anime.ts)
    anime: parseAnimeDebut(animeDebutField(WIKI[s.page] ?? "")),
    wiki: `https://jojowiki.com/${encodeURIComponent(s.page.replaceAll(" ", "_"))}`,
  });
}
fs.writeFileSync("src/data/stands.json", JSON.stringify(out, null, 1));
console.log(`${out.length} stands written; ${out.filter((s) => !s.cutout).length} non-cutout`);
