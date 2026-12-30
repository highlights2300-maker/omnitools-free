// Splits ffmpeg-core.wasm into 8 MiB parts (Cloudflare Pages/Workers allow 25 MiB max per file)
// and writes a manifest with SHA-256 of every part and of the whole file.
// Usage: node scripts/split-wasm.mjs assets-src/ffmpeg-core.wasm
import fs from "node:fs";
import crypto from "node:crypto";
const src = process.argv[2] || "assets-src/ffmpeg-core.wasm";
const outDir = "public/ffmpeg/wasm";
const PART = 8 * 1024 * 1024;
const buf = fs.readFileSync(src);
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) fs.rmSync(outDir + "/" + f);
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const parts = [];
for (let i = 0, n = 0; i < buf.length; i += PART, n++) {
  const chunk = buf.subarray(i, Math.min(buf.length, i + PART));
  const name = `ffmpeg-core.wasm.part${n}`;
  fs.writeFileSync(`${outDir}/${name}`, chunk);
  parts.push({ name, size: chunk.length, sha256: sha(chunk) });
}
const manifest = { file: "ffmpeg-core.wasm", size: buf.length, sha256: sha(buf), source: "@ffmpeg/core 0.12.x single-thread build (GPL-2.0-or-later)", parts };
fs.writeFileSync(`${outDir}/manifest.json`, JSON.stringify(manifest, null, 2));
console.log(`split ${buf.length} bytes into ${parts.length} parts; whole-file sha256 ${manifest.sha256}`);
