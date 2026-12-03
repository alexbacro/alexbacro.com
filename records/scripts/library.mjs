// Builds public/library/manifest.json from the audio files you drop into public/library/.
// Reads title/artist from the tags (ID3, MP4, Vorbis, FLAC) and pulls out embedded cover art.
// If a file has no embedded art, a sidecar image with the same name (song.jpg next to song.mp3)
// or a cover.jpg / folder.jpg in the same folder is used. Songs without art keep the red label.
//
// usage: npm run library               your files only (falls back to the demo if there are none)
//        npm run library -- --with-demo  your files plus the three demo tracks
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { parseFile, selectCover } from "music-metadata";

const LIB = path.resolve(import.meta.dirname, "../public/library");
const AUDIO = new Set([".mp3", ".m4a", ".aac", ".flac", ".ogg", ".opus", ".wav"]);
const IMG = [".jpg", ".jpeg", ".png", ".webp"];
const withDemo = process.argv.includes("--with-demo");
const rel = (p) => path.relative(LIB, p).split(path.sep).map(encodeURIComponent).join("/");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "demo" || d.name === "art" ? [] : walk(p);
    return AUDIO.has(path.extname(d.name).toLowerCase()) ? [p] : [];
  });
}
function sidecarArt(file) {
  const dir = path.dirname(file), base = path.basename(file, path.extname(file));
  for (const name of [base, "cover", "folder", "Cover", "Folder"])
    for (const ext of IMG) { const p = path.join(dir, name + ext); if (fs.existsSync(p)) return p; }
  return null;
}

const tracks = [];
for (const file of walk(LIB).sort()) {
  let common = {}, format = {};
  try { ({ common, format } = await parseFile(file, { duration: true })); }
  catch (e) { console.warn(`skipped ${path.relative(LIB, file)}: ${e.message}`); continue; }
  let art = null;
  const pic = selectCover(common.picture);
  if (pic) {
    const ext = pic.format.includes("png") ? "png" : pic.format.includes("webp") ? "webp" : "jpg";
    const name = crypto.createHash("sha1").update(pic.data).digest("hex").slice(0, 12) + "." + ext;
    const out = path.join(LIB, "art", name);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (!fs.existsSync(out)) fs.writeFileSync(out, pic.data);
    art = rel(out);
  } else {
    const side = sidecarArt(file);
    if (side) art = rel(side);
  }
  tracks.push({
    title: common.title || path.basename(file, path.extname(file)),
    artist: common.artist || common.albumartist || "Unknown artist",
    album: common.album || undefined,
    src: rel(file),
    art: art || undefined,
    duration: format.duration ? +format.duration.toFixed(2) : undefined,
  });
}

const demo = JSON.parse(fs.readFileSync(path.join(LIB, "demo/manifest.json"), "utf8")).tracks;
const all = tracks.length === 0 ? demo : withDemo ? [...tracks, ...demo] : tracks;
fs.writeFileSync(path.join(LIB, "manifest.json"), JSON.stringify({ tracks: all }, null, 2) + "\n");
console.log(`${tracks.length} of your songs${tracks.length === 0 || withDemo ? ` + ${demo.length} demo` : ""} -> public/library/manifest.json`);
