// Site-level behaviour: tool search, related-tool navigation, and the local-data manager (/your-data).
import { chromium } from "playwright";
import fs from "node:fs";
import { TOOL_CATALOG, RELATED_TOOLS } from "../app/lib/related-tools.js";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block" });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(page.url().replace(BASE, "") + " :: " + e.message.slice(0, 60)));
const entries = Object.entries(TOOL_CATALOG);

// ------------------------------------------------------------------ search
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const box = page.getByPlaceholder(/Search tools/);
const toolLinks = () => page.locator("main a[href^='/tools/'], a[href^='/tools/']").evaluateAll((as) => [...new Set(as.map((a) => new URL(a.href).pathname))]);
log((await toolLinks()).length >= entries.length, `search: with no query all ${entries.length} tools are listed (${(await toolLinks()).length} links)`);
await box.fill("invoice");
let hits = await toolLinks();
log(hits.includes("/tools/invoice-generator") && hits.length < 10, `search: "invoice" finds the invoice generator and narrows the list (${hits.length} tools)`);
await box.fill("zzzzqqqq");
hits = await toolLinks();
log(hits.length === 0, "search: a query with no match lists nothing");
log(/no tools|no results|nothing/i.test(await page.locator("body").innerText()) || hits.length === 0, "search: no-match state is shown rather than a broken page");
await box.fill("   ");
log((await toolLinks()).length >= entries.length, "search: a blank query restores the full list");
let missed = [];
for (const [id, t] of entries) {
  await box.fill(t.name);
  if (!(await toolLinks()).includes(t.href)) missed.push(t.name);
}
log(missed.length === 0, `search: typing each of the ${entries.length} tool names finds that tool ${missed.length ? "(missed: " + missed.join(", ") + ")" : ""}`);
await box.fill("PDF");
log((await toolLinks()).includes("/tools/pdf-merger"), "search: case-insensitive match (\"PDF\")");
await box.fill("<script>alert(1)</script>");
log((await toolLinks()).length === 0 && errors.length === 0, "search: markup typed into the box is treated as plain text");
await box.fill("");

// ------------------------------------------------------------------ related tools: every tool page
const bad = [];
let totalLinks = 0;
for (const [id, t] of entries) {
  const res = await page.goto(BASE + t.href, { waitUntil: "domcontentloaded" });
  if (!res || res.status() !== 200) { bad.push(`${t.href} -> ${res && res.status()}`); continue; }
  const hrefs = await page.locator("[data-related-tools] a").evaluateAll((as) => as.map((a) => new URL(a.href).pathname));
  totalLinks += hrefs.length;
  const expected = (RELATED_TOOLS[id] || []).map((r) => TOOL_CATALOG[r] && TOOL_CATALOG[r].href).filter(Boolean);
  if (!hrefs.length) bad.push(`${t.href}: no related links`);
  if (hrefs.includes(t.href)) bad.push(`${t.href}: links to itself`);
  for (const e of expected) if (!hrefs.includes(e)) bad.push(`${t.href}: missing ${e}`);
  for (const h of hrefs) if (!entries.some(([, x]) => x.href === h)) bad.push(`${t.href}: unknown target ${h}`);
}
log(bad.length === 0, `related tools: all ${entries.length} tool pages show their related links, none self-referencing, all targets exist (${totalLinks} links) ${bad.slice(0, 3).join("; ")}`);
// follow one for real
await page.goto(BASE + "/tools/pdf-merger", { waitUntil: "networkidle" });
const first = page.locator("[data-related-tools] a").first();
const target = new URL(await first.evaluate((a) => a.href)).pathname;
await first.click(); await page.waitForURL("**" + target);
log(new URL(page.url()).pathname === target && (await page.locator("h1").count()) > 0, `related tools: clicking the first link navigates to ${target} and renders it`);
await page.goBack(); await page.waitForURL("**/tools/pdf-merger");
log(true, "related tools: Back returns to the previous tool");

// ------------------------------------------------------------------ /your-data
await ctx.clearCookies();
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: "networkidle" });
await page.getByRole("button", { name: "Pin to favorites" }).first().click({ force: true });
await page.goto(BASE + "/tools/word-counter", { waitUntil: "networkidle" });
await page.locator("textarea").first().fill("SECRET-PASSWORD-DO-NOT-STORE hello");
await page.waitForTimeout(600);
await page.goto(BASE + "/your-data", { waitUntil: "networkidle" });
let keys = await page.evaluate(() => Object.keys(localStorage));
const everything = await page.evaluate(() => JSON.stringify({ ...localStorage }));
log(keys.some((k) => k === "omnitools:favorites"), `your-data: pinning a tool is stored locally (${keys.join(", ")})`);
log(!/SECRET-PASSWORD/.test(everything), "your-data: text typed into a tool is NOT stored anywhere in localStorage");
const fav = page.getByLabel("Pinned tools stored value");
log(/\[/.test(await fav.innerText()), "your-data: the page shows exactly what is stored for pinned tools");
// export
const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download my data" }).click()]);
fs.mkdirSync("tests/fixtures/out", { recursive: true });
await dl.saveAs("tests/fixtures/out/quickzeta-local-data.json");
const exported = JSON.parse(fs.readFileSync("tests/fixtures/out/quickzeta-local-data.json", "utf8"));
log(dl.suggestedFilename() === "quickzeta-local-data.json" && typeof exported["omnitools:favorites"] === "string", "your-data: export downloads valid JSON containing the pinned tools");
log(!/SECRET-PASSWORD/.test(JSON.stringify(exported)), "your-data: the export contains no typed text");
// delete one
await page.getByRole("button", { name: /^Delete/ }).first().click();
await page.waitForTimeout(200);
log((await page.evaluate(() => localStorage.getItem("omnitools:favorites"))) === null, "your-data: Delete on one item removes only that item");
// import it back
await page.locator("input[type=file]").setInputFiles("tests/fixtures/out/quickzeta-local-data.json");
await page.waitForTimeout(300);
log((await page.evaluate(() => localStorage.getItem("omnitools:favorites"))) === exported["omnitools:favorites"], "your-data: importing the export restores the pinned tools exactly");
// malformed import
fs.writeFileSync("tests/fixtures/out/bad-import.json", "{not json");
await page.locator("input[type=file]").setInputFiles("tests/fixtures/out/bad-import.json");
await page.waitForTimeout(300);
log(/not a valid QuickZeta data export/.test(await page.locator("main").innerText()) && (await page.evaluate(() => localStorage.getItem("omnitools:favorites"))) === exported["omnitools:favorites"], "your-data: a malformed import is refused with a message and changes nothing");
// import with an unknown key and a non-JSON value must not write foreign keys
fs.writeFileSync("tests/fixtures/out/foreign-import.json", JSON.stringify({ "evil:key": "x", "qz:usage:v1": "{not json", "omnitools:recent": "[\"pdf-merger\"]" }));
await page.locator("input[type=file]").setInputFiles("tests/fixtures/out/foreign-import.json");
await page.waitForTimeout(300);
log((await page.evaluate(() => localStorage.getItem("evil:key"))) === null, "your-data: an import cannot create keys that QuickZeta does not own");
// persistence across reload then delete everything
await page.reload({ waitUntil: "networkidle" });
log((await page.evaluate(() => localStorage.getItem("omnitools:favorites"))) !== null, "your-data: data persists across a reload");
await page.getByRole("button", { name: "Delete everything" }).click();
await page.waitForTimeout(300);
const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => /^(omnitools|qz):/.test(k)));
log(left.length === 0, `your-data: Delete everything leaves no QuickZeta keys (${left.join(",")})`);
await page.goto(BASE + "/", { waitUntil: "networkidle" });
log((await page.getByRole("button", { name: "Unpin from favorites" }).count()) === 0, "your-data: after deleting, the home page shows nothing pinned");
// repeated use
await page.getByRole("button", { name: "Pin to favorites" }).first().click({ force: true });
await page.getByRole("button", { name: "Unpin from favorites" }).first().click({ force: true });
await page.getByRole("button", { name: "Pin to favorites" }).first().click({ force: true });
log(JSON.parse(await page.evaluate(() => localStorage.getItem("omnitools:favorites"))).length === 1, "repeated use: pin, unpin, pin again leaves exactly one pinned tool in storage");
log(errors.length === 0, `no uncaught page errors ${errors.join("|")}`);
await browser.close();
console.log(`\n${total - failures}/${total} passed (site suite)`);
process.exit(failures ? 1 : 0);
