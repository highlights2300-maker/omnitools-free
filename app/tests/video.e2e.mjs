// Video Trimmer end-to-end with the real FFmpeg WebAssembly engine served from our own origin
// (4 verified parts). Output is inspected with native ffprobe (independent of the app).
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0;
const log = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const setRange = (page, idx, val) => page.locator('input[type=range]').nth(idx).evaluate((el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, String(v)); el.dispatchEvent(new Event("input", { bubbles: true })); }, val);

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block" });
const page = await ctx.newPage();
const external = []; const partReq = [];
page.on("request", (r) => { if (/^https?:/.test(r.url())) { if (new URL(r.url()).hostname !== "localhost") external.push(r.url()); if (r.url().includes("ffmpeg-core.wasm.part")) partReq.push(r.url().split("/").pop()); } });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));

// Service workers are blocked so Playwright can intercept the part downloads.
// 1a. one corrupted download of part1 is detected (hash) and recovered automatically by a clean re-download
let mode = "once"; let part1Hits = 0;
await page.route("**/ffmpeg/wasm/ffmpeg-core.wasm.part1", async (route) => {
  part1Hits++;
  if (mode === "always" || (mode === "once" && part1Hits === 1)) { const res = await route.fetch(); const b = await res.body(); b[1000] ^= 0xff; return route.fulfill({ response: res, body: b }); }
  return route.continue();
});
await page.goto(BASE + "/tools/video-trimmer", { waitUntil: "networkidle" });
await page.locator('input[type=file]').setInputFiles("tests/fixtures/clip6s.mp4");
await page.locator("video").waitFor();
await page.waitForFunction(() => document.querySelectorAll("input[type=range]").length >= 2);
await setRange(page, 0, 1); await setRange(page, 1, 3);
const trimBtn = page.getByRole("button", { name: /trim/i }).last();
await trimBtn.click();
await page.getByRole("button", { name: /download/i }).waitFor({ timeout: 180000 });
log(part1Hits === 2, `1a: corrupted part detected and re-downloaded once (part1 requested ${part1Hits}x) and the trim then succeeded`);

// 1b. permanently corrupted part -> clear integrity error, nothing offered for download; then it recovers
await page.reload({ waitUntil: "networkidle" });
mode = "always"; part1Hits = 0;
await page.locator('input[type=file]').setInputFiles("tests/fixtures/clip6s.mp4");
await page.locator("video").waitFor();
await page.waitForFunction(() => document.querySelectorAll("input[type=range]").length >= 2);
await setRange(page, 0, 1); await setRange(page, 1, 3);
await page.getByRole("button", { name: /trim/i }).last().click();
await page.locator("p.text-red-400").first().waitFor({ timeout: 90000 });
const err1 = await page.locator("p.text-red-400").first().innerText();
log(/integrity check/i.test(err1), `1b: permanent corruption shows "${err1.slice(0, 80)}"`);
log((await page.getByRole("button", { name: /download/i }).count()) === 0, "1b: no download offered after the failure");
mode = "clean";
await page.reload({ waitUntil: "networkidle" });
await page.locator('input[type=file]').setInputFiles("tests/fixtures/clip6s.mp4");
await page.locator("video").waitFor();
await page.waitForFunction(() => document.querySelectorAll("input[type=range]").length >= 2);
await setRange(page, 0, 1); await setRange(page, 1, 3);
await page.getByRole("button", { name: /trim/i }).last().click();
const dlBtn = page.getByRole("button", { name: /download/i });
await dlBtn.waitFor({ timeout: 180000 });
const [dl] = await Promise.all([page.waitForEvent("download"), dlBtn.click()]);
await dl.saveAs("tests/fixtures/trimmed-out.mp4");
const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height", "-of", "json", "tests/fixtures/trimmed-out.mp4"]).toString());
const dur = parseFloat(probe.format.duration);
const v = probe.streams.find((s) => s.codec_type === "video"); const a = probe.streams.find((s) => s.codec_type === "audio");
log(Math.abs(dur - 2) < 0.35, `trimmed duration ~2.0s (ffprobe says ${dur.toFixed(2)}s)`);
log(v && v.codec_name === "h264" && v.width === 320 && v.height === 240, `video stream h264 320x240 (${v && v.codec_name} ${v && v.width}x${v && v.height})`);
log(!!a && a.codec_name === "aac", `audio stream present (${a && a.codec_name})`);
log(new Set(partReq).size === 4, `all 4 engine parts fetched from our own origin (${[...new Set(partReq)].join(", ")})`);
log(external.length === 0, `no third-party requests (${external.join(", ").slice(0, 120)})`);
log(errors.length === 0, `no uncaught page errors ${errors.join("|").slice(0, 120)}`);
await browser.close();
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
