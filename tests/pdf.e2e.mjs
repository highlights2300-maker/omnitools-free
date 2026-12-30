// End-to-end: PDF Merger and PDF Compressor with synthetic PDFs, output verified by an
// independent parser (pdf-lib reload; page count + page order via per-page sizes).
import { chromium } from "playwright";
import { PDFDocument, StandardFonts } from "pdf-lib";
import fs from "node:fs";

const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0;
const log = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };

async function makePdf(file, widths) {
  const d = await PDFDocument.create();
  const f = await d.embedFont(StandardFonts.Helvetica);
  widths.forEach((w, i) => { const p = d.addPage([w, 400]); p.drawText(`Synthetic page ${i + 1} width ${w}`, { x: 20, y: 200, size: 18, font: f }); });
  fs.writeFileSync(file, await d.save());
}
await makePdf("tests/fixtures/a.pdf", [300, 310, 320]);
await makePdf("tests/fixtures/b.pdf", [500, 510]);

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

// --- merger
await page.goto(BASE + "/tools/pdf-merger", { waitUntil: "networkidle" });
await page.setInputFiles('input[type=file]', ["tests/fixtures/a.pdf", "tests/fixtures/b.pdf"]);
await page.waitForTimeout(800);
await page.getByRole("button", { name: /merge \d+ pdfs/i }).click();
const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.getByRole("button", { name: /download merged\.pdf/i }).click()]);
const out = "tests/fixtures/merged-out.pdf";
await dl.saveAs(out);
const merged = await PDFDocument.load(fs.readFileSync(out));
const widths = merged.getPages().map((p) => Math.round(p.getWidth()));
log(merged.getPageCount() === 5, `merger: 5 pages in output (got ${merged.getPageCount()})`);
log(JSON.stringify(widths) === JSON.stringify([300, 310, 320, 500, 510]), `merger: page order preserved ${JSON.stringify(widths)}`);

// --- compressor (uses self-hosted PDF.js worker; any unpkg request would fail in this sandbox)
const reqs = [];
page.on("request", (r) => reqs.push(r.url()));
await page.goto(BASE + "/tools/pdf-compressor", { waitUntil: "networkidle" });
await page.setInputFiles('input[type=file]', "tests/fixtures/a.pdf");
await page.waitForTimeout(800);
const btns = await page.$$eval("button", (bs) => bs.map((b) => b.innerText.trim()).filter(Boolean));
console.log("  compressor buttons:", JSON.stringify(btns));
const cbtn = page.getByRole("button", { name: /compress/i }).first();
const [dl2] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }).catch(() => null), cbtn.click().then(async () => { await page.waitForTimeout(500); const d = page.getByRole("button", { name: /download/i }).first(); if (await d.count()) await d.click(); })]);
if (dl2) {
  await dl2.saveAs("tests/fixtures/compressed-out.pdf");
  const c = await PDFDocument.load(fs.readFileSync("tests/fixtures/compressed-out.pdf"));
  log(c.getPageCount() === 3, `compressor: 3 pages in output (got ${c.getPageCount()})`);
} else log(false, "compressor: no download produced");
log(!reqs.some((u) => u.includes("unpkg.com")), "compressor: no request to unpkg.com (worker is self-hosted)");
log(errors.length === 0, `no uncaught page errors (${errors.join(" | ").slice(0, 200)})`);
await browser.close();
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
