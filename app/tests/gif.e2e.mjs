import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0;
const log = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
const external = []; page.on("request", (r) => { const u = new URL(r.url()); if (/^https?:/.test(r.url()) && u.hostname !== "localhost") external.push(r.url()); });
await page.goto(BASE + "/tools/gif-maker", { waitUntil: "networkidle" });
const input = page.locator('input[type=file]');

// 1. corrupt image must produce an error and must not hang
await input.setInputFiles(["tests/fixtures/corrupt.png", "tests/fixtures/red.png"]);
await page.getByRole("button", { name: /build gif/i }).click();
const alert = page.locator("p[role=alert]");
await alert.waitFor({ timeout: 20000 }).then(() => log(true, "corrupt image: error shown")).catch(() => log(false, "corrupt image: no error (hang)"));
log(/corrupt\.png/.test(await alert.innerText().catch(() => "")), "corrupt image: error names the file");
log(await page.getByRole("button", { name: /build gif/i }).isEnabled(), "corrupt image: Build button usable again (no stuck busy state)");

// 2. reload clean, build with reordered valid images
await page.reload({ waitUntil: "networkidle" });
await page.locator('input[type=file]').setInputFiles(["tests/fixtures/red.png", "tests/fixtures/green.png", "tests/fixtures/blue.png"]);
await page.getByRole("button", { name: "Move down" }).first().click(); // order becomes green, red, blue
await page.locator('input[type=range]').evaluate((el) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, "300"); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); });
await page.getByRole("button", { name: /build gif/i }).click();
await page.getByRole("button", { name: /download animation\.gif/i }).waitFor({ timeout: 60000 });
const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /download animation\.gif/i }).click()]);
await dl.saveAs("tests/fixtures/out.gif");
const v = JSON.parse(execFileSync("python3", ["-I", "tests/verify_gif.py", "tests/fixtures/out.gif", "300"]).toString());
log(v.format === "GIF" && v.frames === 3, `GIF has 3 frames (got ${v.frames})`);
log(JSON.stringify(v.colors) === '["green","red","blue"]', `frame order follows the on-screen order ${JSON.stringify(v.colors)}`);
log(v.delays_ok, `frame delay 300 ms (got ${JSON.stringify(v.delays)})`);
log(v.loop === 0, `loops forever (loop=${v.loop})`);
log(v.size[0] === 480 && v.size[1] === 480, `480x480 (got ${v.size})`);

// 3. stale result is dropped when settings change
await page.locator('input[type=range]').evaluate((el) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, "700"); el.dispatchEvent(new Event("input", { bubbles: true })); });
await page.waitForTimeout(300);
log((await page.getByRole("button", { name: /download animation\.gif/i }).count()) === 0, "changing delay invalidates the old result");

// 4. cancel produces no result. CPU throttling makes the build slow enough that Cancel is reliably reachable, so this check cannot pass by accident.
const cdp = await ctx.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 25 });
await page.getByRole("button", { name: /build gif/i }).click();
const cancelBtn = page.getByRole("button", { name: /^cancel$/i });
await cancelBtn.waitFor({ timeout: 10000 });
log(true, "cancel: the Cancel button is offered while a build is running");
await cancelBtn.dispatchEvent("click"); // the button re-renders on every progress tick under throttling, so a normal actionability-checked click can race it
await page.locator("p[role=alert]").filter({ hasText: /cancelled/i }).waitFor({ timeout: 10000 });
log(true, "cancel: message says Cancelled and nothing was produced");
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
await page.waitForTimeout(4000); // a late result from the abandoned job must not appear
log((await page.getByRole("button", { name: /download animation\.gif/i }).count()) === 0, "cancel: no download appears afterwards (the abandoned job's result is discarded)");
log(await page.getByRole("button", { name: /build gif/i }).isEnabled(), "cancel: Build is usable again");
await page.getByRole("button", { name: /build gif/i }).click();
await page.getByRole("button", { name: /download animation\.gif/i }).waitFor({ timeout: 60000 });
log(true, "cancel: a new build after cancelling succeeds (retry)");
log(external.length === 0, `no third-party requests (${external.join(", ").slice(0, 150)})`);
log(errors.length === 0, `no uncaught page errors ${errors.join("|").slice(0, 150)}`);
await browser.close();
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
