// Verifies a deploy folder against the hosting limits and verifies the FFmpeg parts reassemble.
// Usage: node scripts/check-assets.mjs out
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const dir = process.argv[2] || "out";
const MAX_FILE = 25 * 1024 * 1024; // Cloudflare: 25 MiB per static asset
const MAX_FILES = 20000; // Workers free plan
let failures = 0;
const check = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) failures++; };
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push([p, fs.statSync(p).size]); } })(dir);
const biggest = files.sort((a, b) => b[1] - a[1])[0];
check(files.length <= MAX_FILES, `${files.length} files (limit ${MAX_FILES})`);
check(biggest[1] <= MAX_FILE, `largest file ${biggest[0]} = ${(biggest[1] / 1048576).toFixed(2)} MiB (limit 25 MiB)`);
const total = files.reduce((n, f) => n + f[1], 0);
console.log(`     total ${(total / 1048576).toFixed(1)} MiB in ${files.length} files`);
const mpath = path.join(dir, "ffmpeg/wasm/manifest.json");
if (fs.existsSync(mpath)) {
  const m = JSON.parse(fs.readFileSync(mpath, "utf8"));
  const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
  let ok = true; const bufs = [];
  for (const p of m.parts) { const b = fs.readFileSync(path.join(dir, "ffmpeg/wasm", p.name)); if (b.length !== p.size || sha(b) !== p.sha256) ok = false; bufs.push(b); }
  const whole = Buffer.concat(bufs);
  check(ok && whole.length === m.size && sha(whole) === m.sha256, `FFmpeg parts reassemble to ${m.size} bytes with sha256 ${m.sha256.slice(0, 12)}…`);
  check(!files.some(([p]) => p.endsWith("ffmpeg-core.wasm")), "no unsplit ffmpeg-core.wasm in the deploy folder");
}
for (const f of ["_headers", "ads.txt", "sitemap.xml", "robots.txt", "404.html", "index.html"]) check(fs.existsSync(path.join(dir, f)), `${f} present`);
process.exit(failures ? 1 : 0);
