// Privacy network test. Starts from a running production server (BASE env var).
// For several tools it types / loads a unique marker and records EVERY outgoing
// request (URL, headers, body incl. beacons, workers) from the browser context.
// A positive control deliberately sends the marker to prove the harness can see it.
import { chromium } from "playwright";
import { createRequire } from "node:module";

const BASE = process.env.BASE || "http://localhost:3101";
const CHROME = process.env.CHROME_PATH || undefined;
const MARK = "QZMARK" + Math.random().toString(36).slice(2, 10).toUpperCase();
let failures = 0;
const log = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) failures++; };

async function run(name, path, act) {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const ctx = await browser.newContext();
  const seen = [];
  ctx.on("request", (r) => {
    let body = "";
    try { body = r.postData() || ""; } catch {}
    seen.push(r.url() + "\n" + JSON.stringify(r.headers()) + "\n" + body);
  });
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await act(page);
  await page.waitForTimeout(800);
  const leaked = seen.filter((s) => s.includes(MARK));
  await browser.close();
  return { name, leaked, total: seen.length };
}

const tools = [
  ["word-counter", "/tools/word-counter", async (p) => { await p.locator("textarea").first().fill(MARK + " hello world"); }],
  ["json-formatter", "/tools/json-formatter", async (p) => { await p.locator("textarea").first().fill(`{"k":"${MARK}"}`); }],
  ["text-case-converter", "/tools/text-case-converter", async (p) => { await p.locator("textarea").first().fill(MARK); }],
  ["hash-generator", "/tools/hash-generator", async (p) => { await p.locator("textarea").first().fill(MARK); }],
  ["text-diff-checker", "/tools/text-diff-checker", async (p) => { await p.locator("textarea").first().fill(MARK); }],
];

for (const [name, path, act] of tools) {
  const r = await run(name, path, act);
  log(r.leaked.length === 0, `${name}: marker not found in any of ${r.total} outgoing requests`);
}

// Positive control: the same harness MUST catch a deliberate leak.
const ctl = await run("positive-control", "/tools/word-counter", async (p) => {
  await p.evaluate((m) => { navigator.sendBeacon("/__control", m); return fetch("/__control", { method: "POST", body: m }); }, MARK);
});
log(ctl.leaked.length >= 1, `positive control: harness detected the deliberate leak (${ctl.leaked.length} hits)`);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
