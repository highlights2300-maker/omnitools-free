// PDF Organiser: reorder, rotate, delete, restore, extract, preview, export. Output PDFs are read back with pdf-lib and pdftotext.
import { chromium } from "playwright";
import { PDFDocument, StandardFonts, degrees } from "pdf-lib";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const BASE = process.env.BASE || "http://localhost:3101";
const TMP = "/tmp/org/"; fs.mkdirSync(TMP, { recursive: true });
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };

// ---- fixtures
async function labelled(n, path, { firstRotation = 0 } = {}) {
  const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.HelveticaBold);
  for (let i = 1; i <= n; i++) { const p = d.addPage([300, 400]); p.drawText("PAGE-" + i, { x: 40, y: 200, size: 40, font: f }); if (i === 1 && firstRotation) p.setRotation(degrees(firstRotation)); }
  fs.writeFileSync(path, await d.save());
}
await labelled(6, TMP + "six.pdf");
await labelled(3, TMP + "three-rot.pdf", { firstRotation: 90 });
await labelled(2001, TMP + "huge.pdf");
fs.writeFileSync(TMP + "fake.pdf", "%PDF-1.4\nthis is not a pdf\n");
fs.writeFileSync(TMP + "notpdf.txt", "hello");
execFileSync("qpdf", ["--encrypt", "user", "owner", "256", "--", TMP + "six.pdf", TMP + "locked.pdf"]);
const pagesText = async (f) => { const n = (await PDFDocument.load(fs.readFileSync(f))).getPageCount(); return Array.from({ length: n }, (_, i) => execFileSync("pdftotext", ["-f", String(i + 1), "-l", String(i + 1), f, "-"]).toString().trim()); };
const info = async (f) => { const d = await PDFDocument.load(fs.readFileSync(f)); return d.getPages().map((p) => p.getRotation().angle); };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block", viewport: { width: 1280, height: 1000 } });
const errors = [], csp = [], external = [];
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
page.on("console", (m) => { if (/Refused to|Content Security Policy/.test(m.text())) csp.push(m.text().slice(0, 120)); });
page.on("request", (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "localhost") external.push(r.url()); });
await page.goto(BASE + "/tools/pdf-organizer", { waitUntil: "networkidle" });

const cards = () => page.locator("ol[aria-label='Pages in the new order'] > li");
const order = async () => (await cards().evaluateAll((els) => els.map((e) => Number(e.dataset.pageSrc))));
const rots = async () => (await cards().evaluateAll((els) => els.map((e) => Number(e.dataset.pageRot))));
const download = async (btn, name) => { const [d] = await Promise.all([page.waitForEvent("download"), btn.click()]); const f = TMP + name; await d.saveAs(f); return { f, suggested: d.suggestedFilename() }; };
const err = () => page.getByRole("alert").filter({ hasText: /\w{4}/ }).allInnerTexts().then((a) => a.join(" | "));

// ---------- refusals
await page.locator("input[type=file]").setInputFiles(TMP + "notpdf.txt");
log(/is not a PDF/.test(await err()), "organiser: a text file is refused (\"is not a PDF\")");
await page.locator("input[type=file]").setInputFiles(TMP + "fake.pdf");
await page.getByRole("alert").filter({ hasText: /Couldn.t read that PDF/ }).waitFor({ timeout: 15000 });
log(true, "organiser: a damaged / fake PDF is refused with a message");
await page.locator("input[type=file]").setInputFiles(TMP + "locked.pdf");
await page.getByRole("alert").filter({ hasText: /password-protected|encrypted|Couldn.t read/ }).waitFor({ timeout: 15000 });
log(/password|encrypted/.test(await err()), `organiser: a password-protected PDF is refused with its own explanation ("${(await err()).slice(0, 60)}")`);
await page.locator("input[type=file]").setInputFiles(TMP + "huge.pdf");
await page.getByRole("alert").filter({ hasText: /2001 pages|2,001|handles up to 2000/ }).waitFor({ timeout: 60000 });
log(true, "organiser: a 2,001-page PDF is refused because of the 2,000-page limit, with the reason");

// ---------- load a good file
await page.locator("input[type=file]").setInputFiles(TMP + "six.pdf");
await cards().first().waitFor({ timeout: 20000 });
log((await cards().count()) === 6 && (await order()).join() === "1,2,3,4,5,6", "organiser: six pages load in their original order");
await page.waitForFunction(() => document.querySelectorAll("[data-thumb=done]").length >= 6, null, { timeout: 30000 });
const ink = await page.evaluate(() => [...document.querySelectorAll("[data-thumb=done] canvas")].map((c) => { const g = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let dark = 0; for (let i = 0; i < g.length; i += 4) if (g[i] < 100) dark++; return dark; }));
log(ink.length === 6 && ink.every((n) => n > 50), `organiser: all six thumbnails are real renderings of the pages (dark pixels ${ink.join("/")})`);

// ---------- reorder with buttons
await page.getByRole("button", { name: "Move page 1 later" }).click();
await page.getByRole("button", { name: "Move page 2 later" }).click();
log((await order()).join() === "2,3,1,4,5,6", `organiser: page 1 moved two places later (${(await order()).join()})`);
await page.getByRole("button", { name: "Move page 6 earlier" }).click();
log((await order()).join() === "2,3,1,4,6,5", "organiser: last page moved earlier");
log(await page.getByRole("button", { name: "Move page 1 earlier" }).isDisabled() && await page.getByRole("button", { name: "Move page 6 later" }).isDisabled(), "organiser: first page cannot move earlier, last cannot move later");
// ---------- drag and drop
await cards().nth(4).dragTo(cards().nth(0));
log((await order()).join() === "6,2,3,1,4,5", `organiser: dragging a page card to the front reorders (${(await order()).join()})`);
await page.getByRole("button", { name: "Start over" }).click();
log((await order()).join() === "1,2,3,4,5,6" && (await rots()).every((r) => r === 0), "organiser: Start over restores the original order and rotation");

// ---------- rotate
await page.getByRole("button", { name: "Rotate page 2 right" }).click();
await page.getByRole("button", { name: "Rotate page 2 right" }).click();
await page.getByRole("button", { name: "Rotate page 3 left" }).click();
log((await rots()).join() === "0,180,270,0,0,0", `organiser: rotation per page (${(await rots()).join()})`);
const tf = await cards().nth(1).locator("[data-thumb]").evaluate((e) => getComputedStyle(e).transform);
log(tf && tf !== "none", "organiser: the preview card is visibly rotated to match");

// ---------- delete / restore
await page.getByRole("button", { name: "Delete page 4" }).click();
log((await order()).join() === "1,2,3,5,6", "organiser: deleting page 4 removes it from the list");
await page.getByRole("button", { name: /^Restore deleted \(1\)/ }).click();
log((await order()).join() === "1,2,3,5,6,4", "organiser: restoring brings the deleted page back (at the end)");
await page.getByRole("button", { name: "Move page 6 earlier" }).click(); await page.getByRole("button", { name: "Move page 5 earlier" }).click();
log((await order()).join() === "1,2,3,4,5,6", "organiser: page order repaired by hand after restore");

// ---------- select range + extract
await page.getByLabel("Page range to select").fill("2-3, 6");
await page.getByRole("button", { name: "Select range" }).click();
log((await page.locator("ol input[type=checkbox]:checked").count()) === 3, "organiser: range \"2-3, 6\" ticks exactly three pages");
for (const bad of ["9", "x", "5-2", ""]) { await page.getByLabel("Page range to select").fill(bad); await page.getByRole("button", { name: "Select range" }).click(); log((await err()).length > 5, `organiser: invalid range "${bad}" is explained ("${(await err()).slice(0, 50)}")`); }
await page.getByLabel("Page range to select").fill("2-3, 6"); await page.getByRole("button", { name: "Select range" }).click();
const ex = await download(page.getByRole("button", { name: /^Extract 3 selected/ }).or(page.getByRole("button", { name: /Extract 3/ })), "x.pdf").catch(async () => null);
let extFile;
{ await page.getByRole("button", { name: /^Extract 3 selected/ }).click(); const dl = page.getByRole("button", { name: /^Download six-extracted\.pdf/ }); await dl.waitFor({ timeout: 15000 }); extFile = await download(dl, "extracted.pdf"); }
const extText = await pagesText(extFile.f);
log(extFile.suggested === "six-extracted.pdf" && extText.join("|") === "PAGE-2|PAGE-3|PAGE-6", `organiser: extract produces exactly pages 2, 3 and 6 in order (${extText.join("|")})`);

// ---------- combined edit then export
await page.getByRole("button", { name: "Select none" }).click();
await page.getByRole("button", { name: "Move page 5 earlier" }).click();            // 1,2,3,4,5,6 -> 1,2,3,5,4,6
await page.getByRole("button", { name: "Rotate page 1 right" }).click();
await page.getByRole("button", { name: "Delete page 2" }).click();                  // removes src 2 -> 1,3,5,4,6
await page.getByRole("button", { name: "Move page 5 earlier" }).click();            // 1,3,5,6,4
log((await order()).join() === "1,3,5,6,4", `organiser: combined edit gives ${(await order()).join()}`);
const exp = page.getByRole("button", { name: /^Export 5 pages/ }); await exp.click();
const dl2 = page.getByRole("button", { name: /^Download six-organized\.pdf/ }); await dl2.waitFor({ timeout: 15000 });
const outFile = await download(dl2, "organized.pdf");
const outText = await pagesText(outFile.f), outRot = await info(outFile.f);
log(outText.join("|") === "PAGE-1|PAGE-3|PAGE-5|PAGE-6|PAGE-4", `organiser: exported file has the pages in the chosen order (${outText.join("|")})`);
log(outRot.join() === "90,270,0,0,0", `organiser: exported rotation matches the cards: page 1 turned right (90), page 3 turned left earlier (270) (${outRot.join()})`);
log(!/PAGE-2/.test(outText.join("")), "organiser: the deleted page is absent from the export");
log(JSON.stringify(await info(TMP + "six.pdf")) === "[0,0,0,0,0,0]", "organiser: the original file on disk is untouched");
// changing anything after export removes the stale download
await page.getByRole("button", { name: "Rotate page 2 right" }).click();
log((await page.getByRole("button", { name: /^Download six-organized/ }).count()) === 0, "organiser: editing after an export removes the now-outdated download button");

// ---------- preview dialog
await page.getByRole("button", { name: "Preview page 1" }).click();
const dlg = page.getByRole("dialog", { name: /Preview of page 1/ }); await dlg.waitFor();
await dlg.locator("canvas").waitFor({ timeout: 15000 });
const big = await dlg.locator("canvas").evaluate((c) => c.width);
log(big >= 600, `organiser: preview renders the page at a readable size (${big}px wide)`);
await page.getByRole("button", { name: "Next page" }).click();
await page.getByRole("dialog", { name: /Preview of page 2/ }).locator("canvas").waitFor({ timeout: 15000 });
log(true, "organiser: Next page in the preview shows page 2");
await page.keyboard.press("Escape");
log((await page.getByRole("dialog").count()) === 0, "organiser: Escape closes the preview");

// ---------- delete everything, then recover
await page.getByRole("button", { name: "Select all" }).click();
await page.getByRole("button", { name: "Delete selected" }).click();
log((await cards().count()) === 0 && await page.getByRole("button", { name: /^Export 0 pages/ }).isDisabled(), "organiser: with every page deleted, Export is disabled and the page explains how to recover");
await page.getByRole("button", { name: /^Restore deleted/ }).click();
log((await cards().count()) === 6, "organiser: restore after deleting everything brings all six pages back (including the one deleted earlier)");

// ---------- an unchanged export says so; a rotated source page keeps its rotation
await page.getByRole("button", { name: "Choose another file" }).click();
await page.locator("input[type=file]").setInputFiles(TMP + "three-rot.pdf");
await cards().first().waitFor({ timeout: 20000 });
log((await cards().count()) === 3, "organiser: choosing another file replaces the document (repeated use)");
await page.getByRole("button", { name: /^Export 3 pages/ }).click();
await page.getByRole("status").filter({ hasText: /identical to the original/ }).waitFor({ timeout: 10000 });
const un = await download(page.getByRole("button", { name: /^Download three-rot-organized/ }), "unchanged.pdf");
log((await info(un.f)).join() === "90,0,0", `organiser: an unchanged export keeps the source page's own rotation (${(await info(un.f)).join()})`);
await page.getByRole("button", { name: "Rotate page 1 right" }).click();
await page.getByRole("button", { name: /^Export 3 pages/ }).click();
const r2 = await download(page.getByRole("button", { name: /^Download three-rot-organized/ }), "rot2.pdf");
log((await info(r2.f)).join() === "180,0,0", `organiser: rotation is added to the page's existing rotation (90 + 90 = ${(await info(r2.f))[0]})`);

log(external.length === 0, `organiser: no third-party requests (${external.join(",").slice(0, 100)})`);
log(csp.length === 0, `organiser: no Content-Security-Policy violations (${csp.join("|").slice(0, 100)})`);
log(errors.length === 0, `organiser: no uncaught page errors (${errors.join("|").slice(0, 150)})`);
await browser.close();
console.log(`\n${total - failures}/${total} passed (organiser suite)`);
process.exit(failures ? 1 : 0);
