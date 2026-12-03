// Runs after `vite build`. Vite copies all of public/ into dist/, which would include any
// music you dropped into public/library/ for local listening. Publishing those files would
// mean redistributing them, so the build keeps only the demo unless you opt in:
//   RECORDS_PUBLISH_LIBRARY=1 npm run build
import fs from "node:fs";
import path from "node:path";

const lib = path.resolve(import.meta.dirname, "../dist/library");
if (process.env.RECORDS_PUBLISH_LIBRARY === "1" || !fs.existsSync(lib)) process.exit(0);
const removed = [];
for (const name of fs.readdirSync(lib)) {
  if (name === "demo") continue;
  fs.rmSync(path.join(lib, name), { recursive: true, force: true });
  removed.push(name);
}
// the site's crate is the demo; give it a manifest.json so the page doesn't 404 looking for yours
fs.copyFileSync(path.join(lib, "demo/manifest.json"), path.join(lib, "manifest.json"));
if (removed.length) console.log(`records: kept your library out of dist/ (${removed.join(", ")}); the site serves the demo`);
