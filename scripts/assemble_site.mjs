// Builds the deployable site in dist/:
//   site/*         -> dist/          (landing page at /)
//   standle/dist/  -> dist/standle/  (the game at /standle/)
//   chess/dist/    -> dist/chess/    (board, chill board, Vienna course at /chess/)
// usage: node scripts/assemble_site.mjs  (run after `npm --prefix standle run build` and `npm --prefix chess run build`)
import fs from "node:fs";

fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist");
for (const f of fs.readdirSync("site")) fs.cpSync(`site/${f}`, `dist/${f}`, { recursive: true });
fs.cpSync("standle/dist", "dist/standle", { recursive: true });
fs.cpSync("chess/dist", "dist/chess", { recursive: true });
console.log("site assembled in dist/");
