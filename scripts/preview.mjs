// Local preview of dist/ with Netlify-like fallback: /<project>/* -> /<project>/index.html
// usage: npm run preview  (after npm run build), then open http://localhost:8000
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const [root, port] = ["dist", 8000];
const types = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".svg":"image/svg+xml", ".woff2":"font/woff2", ".mp3":"audio/mpeg", ".png":"image/png", ".json":"application/json", ".wav":"audio/wav", ".jpg":"image/jpeg", ".webp":"image/webp" };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let f = path.join(root, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { const app = p.split("/")[1]; f = path.join(root, app, "index.html"); }
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(port);
