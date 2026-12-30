// FFmpeg engine integrity in a real browser: every tampering scenario must end with a clear error, no download, and
// no unverified engine byte executed. Service workers are blocked so Playwright can intercept requests.
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0;
const log = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const setRange = (page, idx, val) => page.locator("input[type=range]").nth(idx).evaluate((el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, String(v)); el.dispatchEvent(new Event("input", { bubbles: true })); }, val);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

async function attempt(name, installRoutes, { expectError, expectOk = false }) {
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  const page = await ctx.newPage();
  const counters = { part: {}, wasmCompiled: 0 };
  page.on("request", (r) => { const m = /ffmpeg-core\.wasm\.part\d/.exec(r.url()); if (m) counters.part[m[0]] = (counters.part[m[0]] || 0) + 1; });
  await installRoutes(page, counters);
  await page.goto(BASE + "/tools/video-trimmer", { waitUntil: "networkidle" });
  await page.locator("input[type=file]").setInputFiles("tests/fixtures/clip6s.mp4");
  await page.locator("video").waitFor();
  await page.waitForFunction(() => document.querySelectorAll("input[type=range]").length >= 2);
  await setRange(page, 0, 1); await setRange(page, 1, 3);
  await page.getByRole("button", { name: /trim/i }).last().click();
  if (expectOk) {
    await page.getByRole("button", { name: /download/i }).waitFor({ timeout: 180000 });
    log(true, `${name}: engine accepted`);
  } else {
    await page.locator("p.text-red-400").first().waitFor({ timeout: 120000 });
    const err = await page.locator("p.text-red-400").first().innerText();
    log(expectError.test(err), `${name}: rejected with "${err.slice(0, 110)}"`);
    log((await page.getByRole("button", { name: /download/i }).count()) === 0, `${name}: no download offered`);
  }
  await ctx.close();
}
const fulfillBody = async (route, fn) => { const res = await route.fetch(); const b = Buffer.from(await res.body()); return route.fulfill({ response: res, body: fn(b) }); };
const P = (n) => `**/ffmpeg/wasm/ffmpeg-core.wasm.part${n}`;

await attempt("baseline (no tampering)", async () => {}, { expectOk: true });
await attempt("parts 0 and 1 swapped (each individually 'valid' parts of the real file)", async (page) => {
  const bodies = {};
  for (const n of [0, 1]) await page.route(P(n), async (route) => { const other = await fetch(BASE + `/ffmpeg/wasm/ffmpeg-core.wasm.part${1 - n}`); return route.fulfill({ status: 200, body: Buffer.from(await other.arrayBuffer()), headers: { "content-type": "application/octet-stream" } }); });
}, { expectError: /integrity check/i });
await attempt("auditor attack: parts 0 and 1 swapped AND manifest rewritten to match (self-consistent per-part hashes)", async (page) => {
  for (const n of [0, 1]) await page.route(P(n), async (route) => { const other = await fetch(BASE + `/ffmpeg/wasm/ffmpeg-core.wasm.part${1 - n}`); return route.fulfill({ status: 200, body: Buffer.from(await other.arrayBuffer()) }); });
  await page.route("**/ffmpeg/wasm/manifest.json", async (r) => { const res = await r.fetch(); const m = await res.json(); const [a, b] = [m.parts[0], m.parts[1]]; m.parts[0] = { ...b, name: a.name }; m.parts[1] = { ...a, name: b.name }; return r.fulfill({ response: res, body: JSON.stringify(m) }); });
}, { expectError: /manifest rejected/i });
await attempt("part 2 served as a duplicate of part 1", async (page) => {
  await page.route(P(2), async (route) => { const o = await fetch(BASE + "/ffmpeg/wasm/ffmpeg-core.wasm.part1"); return route.fulfill({ status: 200, body: Buffer.from(await o.arrayBuffer()) }); });
}, { expectError: /integrity check/i });
await attempt("part 1 missing (404)", async (page) => { await page.route(P(1), (r) => r.fulfill({ status: 404, body: "no" })); }, { expectError: /download failed|could not|integrity/i });
await attempt("part 3 truncated", async (page) => { await page.route(P(3), (r) => fulfillBody(r, (b) => b.subarray(0, b.length - 5))); }, { expectError: /integrity check/i });
await attempt("part 0 oversized (+1 MiB)", async (page) => { await page.route(P(0), (r) => fulfillBody(r, (b) => Buffer.concat([b, Buffer.alloc(1048576)]))); }, { expectError: /larger than expected|integrity/i });
await attempt("part 2 corrupted (1 byte)", async (page) => { await page.route(P(2), (r) => fulfillBody(r, (b) => { b[5000] ^= 1; return b; })); }, { expectError: /integrity check/i });
await attempt("manifest malformed JSON", async (page) => { await page.route("**/ffmpeg/wasm/manifest.json", (r) => r.fulfill({ status: 200, body: "{not json", contentType: "application/json" })); }, { expectError: /manifest rejected/i });
await attempt("manifest with reordered parts", async (page) => {
  await page.route("**/ffmpeg/wasm/manifest.json", async (r) => { const res = await r.fetch(); const m = await res.json(); [m.parts[0], m.parts[1]] = [m.parts[1], m.parts[0]]; return r.fulfill({ response: res, body: JSON.stringify(m) }); });
}, { expectError: /manifest rejected/i });
await attempt("manifest naming an outside URL", async (page) => {
  await page.route("**/ffmpeg/wasm/manifest.json", async (r) => { const res = await r.fetch(); const m = await res.json(); m.parts[1].name = "https://evil.example/x"; return r.fulfill({ response: res, body: JSON.stringify(m) }); });
}, { expectError: /manifest rejected/i });
await attempt("executable core script tampered (same length, 1 byte changed)", async (page) => {
  await page.route("**/ffmpeg/ffmpeg-core.js", (r) => fulfillBody(r, (b) => { b[200] ^= 1; return b; }));
}, { expectError: /integrity check/i });
await attempt("executable core script with appended code (size cap)", async (page) => {
  await page.route("**/ffmpeg/ffmpeg-core.js", (r) => fulfillBody(r, (b) => Buffer.concat([b, Buffer.from("\nwindow.__pwned=1;")])));
}, { expectError: /larger than expected/i });
await attempt("wrapper script tampered (same length)", async (page) => {
  await page.route("**/ffmpeg/ffmpeg.js", (r) => fulfillBody(r, (b) => { b[300] ^= 1; return b; }));
}, { expectError: /integrity check/i });
await attempt("worker chunk tampered (same length)", async (page) => {
  await page.route("**/ffmpeg/814.ffmpeg.js", (r) => fulfillBody(r, (b) => { b[100] ^= 1; return b; }));
}, { expectError: /integrity check/i });


// Cancellation: abort while the engine is downloading (part 1 is held back for 6 s), then retry successfully.
{
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  const page = await ctx.newPage();
  let hold = true; let held = 0;
  await page.route(P(1), async (route) => { if (hold) { held++; await new Promise((r) => setTimeout(r, 6000)); } return route.continue().catch(() => {}); });
  await page.goto(BASE + "/tools/video-trimmer", { waitUntil: "networkidle" });
  await page.locator("input[type=file]").setInputFiles("tests/fixtures/clip6s.mp4");
  await page.locator("video").waitFor();
  await page.waitForFunction(() => document.querySelectorAll("input[type=range]").length >= 2);
  await setRange(page, 0, 1); await setRange(page, 1, 3);
  await page.getByRole("button", { name: /trim/i }).last().click();
  await page.getByRole("button", { name: "Cancel" }).waitFor({ timeout: 30000 });
  await page.waitForFunction(() => /Downloading video engine/.test(document.body.innerText), null, { timeout: 30000 });
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.locator("p.text-red-400").filter({ hasText: /Cancelled/ }).waitFor({ timeout: 10000 });
  log(held >= 1, "cancel: clicked while part 1 was still downloading (held " + held + "x)");
  log((await page.getByRole("button", { name: /download/i }).count()) === 0, "cancel: no download offered");
  log(await page.getByRole("button", { name: /^Trim video$/ }).isEnabled(), "cancel: tool is usable again (Trim button enabled)");
  hold = false;
  await page.getByRole("button", { name: /^Trim video$/ }).click();
  await page.getByRole("button", { name: /download/i }).waitFor({ timeout: 180000 });
  log(true, "cancel: a retry after cancelling succeeds with the full verified engine");
  await ctx.close();
}
await browser.close();
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
