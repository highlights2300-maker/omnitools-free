import { chromium } from "playwright";
import http from "node:http";
const TARGET = process.env.BASE || "http://localhost:3101";
// A tiny pass-through proxy lets the test serve a changed sw.js (a "new release") from the same origin.
let upgrade = false;
const proxy = http.createServer(async (req, res) => {
  const r = await fetch(TARGET + req.url, { headers: { accept: req.headers.accept || "*/*" } });
  let body = Buffer.from(await r.arrayBuffer());
  if (req.url.startsWith("/sw.js") && upgrade) body = Buffer.from(body.toString().replace(/const BUILD_ID = "[^"]+"/, 'const BUILD_ID = "upgrade-test"'));
  const headers = {}; r.headers.forEach((v, k) => { if (!["content-encoding", "content-length", "transfer-encoding"].includes(k)) headers[k] = v; });
  res.writeHead(r.status, headers); res.end(body);
}).listen(3102);
const BASE = "http://localhost:3102";
// Poll from Node with pauses. (Polling caches.keys() in a tight in-page loop starves the service
// worker's own cache calls in headless Chromium and makes activation look stuck - found while debugging.)
const until = async (page, pred, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await page.evaluate(pred)) return true; await new Promise((r) => setTimeout(r, 400)); } return false; };
let failures = 0;
const log = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ serviceWorkers: "allow" });
const page = await ctx.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
// make a foreign cache and an old quickzeta cache BEFORE the update
await page.evaluate(async () => { await (await caches.open("transformers-cache")).put("/m", new Response("model")); await (await caches.open("quickzeta-old-build")).put("/x", new Response("x")); });
// reload so the page is controlled, visit two pages online
await page.reload({ waitUntil: "networkidle" });
await page.goto(BASE + "/tools/word-counter", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
const info = await page.evaluate(async () => {
  const names = await caches.keys();
  const own = names.find((n) => n.startsWith("quickzeta-") && n !== "quickzeta-old-build");
  const reqs = own ? (await (await caches.open(own)).keys()).map((r) => new URL(r.url).pathname + new URL(r.url).search + "|" + new URL(r.url).origin) : [];
  return { names, own, reqs };
});
log(!!info.own, `SW created its cache ${info.own}`);
log(info.reqs.some((r) => r.startsWith("/tools/word-counter|")), "visited page stored in cache");
log(info.reqs.every((r) => r.endsWith(new URL(BASE).origin)), "only same-origin entries in cache");
log(!info.reqs.some((r) => r.includes("_vercel")), "no analytics requests cached");
log(info.names.includes("transformers-cache"), "foreign cache survives (not deleted)");

// offline: cached page loads, uncached page falls back to offline.html
await ctx.setOffline(true);
await page.goto(BASE + "/tools/word-counter", { waitUntil: "domcontentloaded" });
log(/word counter/i.test(await page.title()), "offline: cached page loads");
await page.reload({ waitUntil: "domcontentloaded" });
log(/word counter/i.test(await page.title()), "offline: reload of cached page works");
await page.goto(BASE + "/tools/hash-generator", { waitUntil: "domcontentloaded" });
log(/offline/i.test(await page.title()), "offline: uncached page shows the offline page");
await ctx.setOffline(false);
await page.goto(BASE + "/tools/hash-generator", { waitUntil: "networkidle" });
log(/hash/i.test(await page.title()), "back online: page loads normally again");

// upgrade: the proxy now serves a changed sw.js; old quickzeta cache must go, foreign cache must stay
upgrade = true;
await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
await until(page, async () => (await caches.keys()).includes("quickzeta-upgrade-test"));
// activation (which deletes old caches) happens just after install: wait for it instead of racing it
await until(page, async () => !(await caches.keys()).includes("quickzeta-old-build"));
const after = await page.evaluate(async () => caches.keys());
log(after.includes("quickzeta-upgrade-test"), "update installed a new build cache");
log(!after.includes("quickzeta-old-build") && !after.some((n) => n === info.own), "old quickzeta caches removed after update");
log(after.includes("transformers-cache"), "foreign cache still present after update");
await browser.close();
proxy.close();
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
