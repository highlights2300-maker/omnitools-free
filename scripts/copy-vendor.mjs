// Copies the PDF.js worker out of node_modules so it is served from our own origin
// (same version as the installed pdfjs-dist, no unpkg request, works behind a strict CSP).
import fs from "node:fs";
const src = "node_modules/pdfjs-dist/build/pdf.worker.min.mjs";
const dst = "public/vendor/pdfjs/pdf.worker.min.mjs";
if (!fs.existsSync(src)) { console.error("[vendor] missing " + src + " - run npm install"); process.exit(1); }
fs.mkdirSync("public/vendor/pdfjs", { recursive: true });
fs.copyFileSync(src, dst);
console.log("[vendor] copied PDF.js worker (" + fs.statSync(dst).size + " bytes)");

// gif.js 0.2.0 (MIT): encoder + worker served from our own origin, version pinned by package.json.
fs.mkdirSync("public/vendor/gifjs", { recursive: true });
for (const f of ["gif.js", "gif.worker.js"]) {
  const from = "node_modules/gif.js/dist/" + f;
  if (!fs.existsSync(from)) { console.error("[vendor] missing " + from); process.exit(1); }
  fs.copyFileSync(from, "public/vendor/gifjs/" + f);
}
console.log("[vendor] copied gif.js + gif.worker.js");

// Generate public/sw.js from the template with a per-build id (package version + build time).
import { readFileSync, writeFileSync } from "node:fs";
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const buildId = pkg.version + "-" + Date.now().toString(36);
writeFileSync("public/sw.js", readFileSync("scripts/sw.template.js", "utf8").replace("__BUILD_ID__", buildId));
console.log("[vendor] wrote public/sw.js build " + buildId);
