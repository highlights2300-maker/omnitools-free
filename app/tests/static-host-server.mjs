// EMULATION of Cloudflare static asset hosting for local testing (it is NOT Cloudflare itself):
//  - extensionless URL -> file.html, folder -> index.html, unknown -> 404.html with status 404
//  - applies cloudflare/_headers rules, MIME types by extension (.wasm = application/wasm)
// Usage: node tests/static-host-server.mjs out 3103
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const dir = path.resolve(process.argv[2] || "out");
const port = Number(process.argv[3] || 3103);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".wasm": "application/wasm", ".webmanifest": "application/manifest+json", ".xml": "application/xml" };
const rules = [];
let cur = null;
for (const line of fs.readFileSync(path.join(dir, "_headers"), "utf8").split("\n")) {
  if (!line.trim() || line.trim().startsWith("#")) continue;
  if (!line.startsWith(" ")) { cur = { re: new RegExp("^" + line.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$"), h: {} }; rules.push(cur); }
  else { const i = line.indexOf(":"); cur.h[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
}
function resolve(p) {
  const rel = decodeURIComponent(p).replace(/^\/+/, "");
  for (const c of [rel, rel + ".html", path.join(rel, "index.html")]) {
    const f = path.join(dir, c);
    if (f.startsWith(dir) && fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}
http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  let file = resolve(url.pathname === "/" ? "index.html" : url.pathname);
  let status = 200;
  if (!file) { file = path.join(dir, "404.html"); status = 404; }
  const headers = { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" };
  for (const r of rules) if (r.re.test(url.pathname)) Object.assign(headers, r.h);
  const data = fs.readFileSync(file);
  res.writeHead(status, { ...headers, "Content-Length": data.length });
  res.end(data);
}).listen(port, () => console.log("static host emulation on :" + port));
