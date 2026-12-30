// One command for every release check that can run in a clean checkout:
//   npm run release:check
// Needs: `npm ci`, Chromium (set CHROME_PATH or run `npx playwright install chromium`), ffmpeg/ffprobe, Python 3 + Pillow,
// and poppler's pdftotext for a couple of independent output checks. Fails (exit 1) when any step fails.
// Steps that cannot run are reported as FAIL (never silently skipped).
import { spawnSync, spawn } from "node:child_process";
import fs from "node:fs";

const PORT = process.env.PORT || "3101";
const AD_PORT = process.env.AD_PORT || "3104";
const BASE = `http://localhost:${PORT}`;
const results = [];
const logDir = "test-logs";
fs.mkdirSync(logDir, { recursive: true });
const run = (name, cmd, args, env = {}) => {
  console.log(`\n=== ${name} ===`);
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...env } });
  results.push([name, r.status === 0]);
  return r.status === 0;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

run("lint (0 errors required)", "npx", ["eslint", ".", "--max-warnings", "100"]);
run("unit tests (csv/json, money, calc, ads policy, events + worker, card, tts, sw, engine integrity, ffmpeg-run, csp, zip names, organiser, i18n, notices)", "npm", ["run", "test:unit"]);
run("FFmpeg trust file matches the shipped engine", "node", ["scripts/gen-engine-trust.mjs", "--check"]);
run("cloudflare/_headers matches the CSP source", "node", ["scripts/gen-headers.mjs", "--check"]);
run("clean production build", "npm", ["run", "build"]);
run("ads-enabled TEST build (stub endpoints only)", "npx", ["next", "build"], { NEXT_PUBLIC_QZ_ADS: "1", NEXT_DIST_DIR: ".next-adtest" });
run("dependency audit (production, fails on any advisory)", "npm", ["audit", "--omit=dev"]);

const servers = [
  spawn("npx", ["next", "start", "-p", PORT], { stdio: "ignore", shell: process.platform === "win32" }),
  spawn("npx", ["next", "start", "-p", AD_PORT], { stdio: "ignore", shell: process.platform === "win32", env: { ...process.env, NEXT_DIST_DIR: ".next-adtest", NEXT_PUBLIC_QZ_ADS: "1" } }),
];
await sleep(8000);
try {
  const e2e = (name, file, extra = {}) => run(name, "node", [file], { BASE, ...extra });
  run("static, header, SEO, sitemap and ads-off checks", "node", ["tests/static-checks.mjs"], { BASE });
  e2e("privacy network test (with positive control)", "tests/privacy.e2e.mjs");
  e2e("45 tools x phone/desktop + axe accessibility scan", "tests/matrix.e2e.mjs");
  e2e("PDF merger + compressor", "tests/pdf.e2e.mjs");
  e2e("text, developer and calculator tools", "tests/tools-text.e2e.mjs");
  e2e("file, image, PDF, QR, password and colour tools", "tests/tools-files.e2e.mjs");
  e2e("CSV/JSON converter through the page", "tests/csv-ui.e2e.mjs");
  e2e("invoice / quote / receipt / proposal / contract", "tests/docs.e2e.mjs");
  e2e("business card bleed, safe area, QR and print PDF", "tests/card.e2e.mjs");
  e2e("GIF maker", "tests/gif.e2e.mjs");
  e2e("service worker offline / update / cleanup", "tests/sw.e2e.mjs");
  e2e("text to speech (SIMULATED speech engine)", "tests/tts.e2e.mjs");
  e2e("video trimmer with real ffmpeg.wasm + tamper tests", "tests/video.e2e.mjs");
  e2e("usage events carry no private data", "tests/events.e2e.mjs");
  run("ads consent, allow-list and kill switch (stub ad endpoints)", "node", ["tests/ads.e2e.mjs"], { SHIPPED: BASE, ADTEST: `http://localhost:${AD_PORT}` });
  e2e("FFmpeg engine integrity in the browser (tamper, retry)", "tests/engine.e2e.mjs");
  e2e("calculators: exact money, errors, hydration", "tests/calc.e2e.mjs");
  e2e("14 media/functional tools (real outputs, ffprobe-checked)", "tests/media.e2e.mjs");
  e2e("search, related tools, /your-data", "tests/site.e2e.mjs");
  e2e("adversarial: hostile SVG/images/PDFs, exhaustion, CSP", "tests/adversarial.e2e.mjs");
  e2e("PDF organiser", "tests/organizer.e2e.mjs");
  e2e("French localisation (EN/FR routes, switching, axe)", "tests/i18n.e2e.mjs");
} finally {
  servers.forEach((s) => s.kill());
}
run("Cloudflare static build + asset limit check", "npm", ["run", "build:cloudflare"]);

console.log("\n=== SUMMARY ===");
for (const [n, ok] of results) console.log((ok ? "PASS  " : "FAIL  ") + n);
const failed = results.filter(([, ok]) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} steps passed`);
process.exit(failed ? 1 : 0);
