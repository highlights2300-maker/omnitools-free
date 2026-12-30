// Usage events: what is recorded for real interactions, and proof that private content never appears in an event.
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true });
const SECRETS = ["SECRET-TEXT-123", "hunter2", "a.pdf", "corrupt.png", "red.png"];
const net = [];
async function fresh(seedUsage) {
  const page = await ctx.newPage();
  await page.addInitScript((seed) => {
    window.__events = [];
    window.__QZ_EVENT_SINK = (e) => window.__events.push(e);
    if (seed && !sessionStorage.getItem("__s")) { localStorage.setItem("qz:usage:v1", seed); sessionStorage.setItem("__s", "1"); }
  }, seedUsage || null);
  page.on("request", (r) => net.push(r.url()));
  return page;
}
const ev = (p) => p.evaluate(() => window.__events);
const names = async (p) => (await ev(p)).map((e) => e.name);

let p = await fresh();
await p.goto(BASE + "/tools/pdf-merger", { waitUntil: "networkidle" });
log((await names(p)).join() === "tool_opened", `opening a tool records only tool_opened (${(await names(p)).join()})`);
await p.setInputFiles("input[type=file]", ["tests/fixtures/a.pdf", "tests/fixtures/b.pdf"]);
await p.waitForTimeout(600);
await p.getByRole("button", { name: /merge \d+ pdfs/i }).click();
const [d] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: /download merged\.pdf/i }).click()]);
await p.waitForTimeout(300);
let n = await names(p);
log(n.includes("tool_started") && n.includes("output_downloaded") && n.includes("tool_succeeded"), `merge + download records started, downloaded, succeeded (${n.join()})`);
const blob = JSON.stringify(await ev(p));
log(!SECRETS.some((s) => blob.includes(s)) && (await ev(p)).every((e) => Object.keys(e.props).every((k) => ["tool", "to"].includes(k))), `no file name or content in any event payload: ${blob.slice(0, 160)}`);
await p.close();

p = await fresh();
await p.goto(BASE + "/tools/word-counter", { waitUntil: "networkidle" });
await p.locator("textarea").first().fill("SECRET-TEXT-123 hunter2");
await p.waitForTimeout(300);
const wc = JSON.stringify(await ev(p));
log((await names(p)).includes("tool_started") && !SECRETS.some((s) => wc.includes(s)), "typing text records tool_started but never the text");
await p.close();

p = await fresh();
await p.goto(BASE + "/tools/password-generator", { waitUntil: "networkidle" });
await p.getByRole("button", { name: "Copy password" }).click().catch(() => {});
await p.waitForTimeout(300);
log((await names(p)).includes("output_copied"), "copy button records output_copied (no clipboard content)");
await p.close();

p = await fresh();
await p.goto(BASE + "/tools/image-compressor", { waitUntil: "networkidle" });
await p.setInputFiles("input[type=file]", "tests/fixtures/corrupt.png");
await p.waitForSelector("p[role=alert]", { timeout: 10000 });
await p.waitForTimeout(300);
log((await names(p)).includes("tool_failed"), "an error message records tool_failed");
await p.close();

p = await fresh();
await p.goto(BASE + "/tools/pdf-merger", { waitUntil: "networkidle" });
const rel = p.locator("[data-related-tools] a[href^='/tools/']").first();
const to = (await rel.getAttribute("href")).split("/")[2];
await Promise.all([p.waitForURL(/\/tools\//), rel.click()]);
const evs = await ev(p).catch(() => []);
// navigation reloads the page context; the event was recorded before leaving, so read it from the local counters instead
const usage = await p.evaluate(() => JSON.parse(localStorage.getItem("qz:usage:v1") || "{}"));
log(usage.tools?.["pdf-merger"]?.related_tool_clicked >= 1, `related-tool click is counted for pdf-merger (-> ${to})`);
await p.close();

const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
p = await fresh(JSON.stringify({ days: [yesterday], tools: {} }));
await p.goto(BASE + "/tools/pdf-merger", { waitUntil: "networkidle" });
log((await names(p)).includes("returning_use"), "visiting on a later day than the first recorded day records returning_use");
await p.close();

log(net.every((u) => !/_vercel|vitals|analytics|collect|beacon/i.test(u)), `default build sends no analytics requests (provider none): ${net.filter((u) => /_vercel|analytics/i.test(u)).length} found`);
await browser.close();
console.log(`\n${total - failures}/${total} passed`);
process.exit(failures ? 1 : 0);
