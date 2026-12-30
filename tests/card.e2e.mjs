// Business card designer: bleed geometry, safe area, QR on back, print-ready PDF. Verified with independent readers.
import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import jsQR from "jsqr";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await (await browser.newContext({ acceptDownloads: true })).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
fs.mkdirSync("test-logs/out", { recursive: true });
const dl = async (click, name) => { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), click()]); const p = "test-logs/out/" + name; await d.saveAs(p); return p; };
const dims = (f) => JSON.parse(execFileSync("python3", ["-I", "tests/verify_image.py", f]).toString());
await page.goto(BASE + "/tools/business-card-designer", { waitUntil: "networkidle" });
await page.waitForSelector('img[alt="Business card front"]');
let p = await dl(() => page.getByRole("button", { name: "Download front" }).click(), "card-front-bleed.png");
let d = dims(p);
log(d.size[0] === 1125 && d.size[1] === 675, `bleed ON: front PNG is 1125x675 px (3.75x2.25 in @300dpi) - got ${d.size}`);
// bleed area must be filled with the background colour (not transparent / white)
const edge = execFileSync("python3", ["-I", "-c", "import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGB');print(im.getpixel((300,2)),im.getpixel((1122,672)))", p]).toString().trim();
log(edge.includes("(15, 23, 42)"), `bleed ON: bleed corner/edge pixels are the card background colour ${edge}`);
// safe area: no text pixels (differing from bg/accent) closer than 0.125in (38px) to the trim edge -> i.e. nothing within 75px of canvas edge except the accent stripe
const outside = execFileSync("python3", ["-I", "tests/verify_margin.py", p, "75", "all"]).toString().trim();
log(outside === "0", `safe area: ${outside} non-background pixels in the outer 0.25in margin (must be 0)`);
p = await dl(() => page.getByRole("button", { name: /print-ready pdf/i }).click(), "card-bleed.pdf");
let pdf = await PDFDocument.load(fs.readFileSync(p));
let pg = pdf.getPage(0);
log(pdf.getPageCount() === 2 && Math.abs(pg.getWidth() - 270) < 0.01 && Math.abs(pg.getHeight() - 162) < 0.01, `PDF: 2 pages (front+back), page size ${pg.getWidth()}x${pg.getHeight()} pt = 3.75x2.25 in`);
const tb = pg.getTrimBox(), bb = pg.getBleedBox();
log(Math.abs(tb.x - 9) < 0.01 && Math.abs(tb.width - 252) < 0.01 && Math.abs(tb.height - 144) < 0.01 && bb.width === 270, `PDF: TrimBox ${JSON.stringify(tb)} (252x144 pt = 3.5x2 in), BleedBox ${bb.width}x${bb.height}`);
// bleed OFF
await page.getByLabel(/Add 0.125 in/).uncheck();
await page.waitForTimeout(800);
p = await dl(() => page.getByRole("button", { name: "Download front" }).click(), "card-front.png");
d = dims(p);
log(d.size[0] === 1050 && d.size[1] === 600, `bleed OFF: front PNG is 1050x600 px (3.5x2 in) - got ${d.size}`);
p = await dl(() => page.getByRole("button", { name: /print-ready pdf/i }).click(), "card.pdf");
pdf = await PDFDocument.load(fs.readFileSync(p));
log(Math.abs(pdf.getPage(0).getWidth() - 252) < 0.01 && Math.abs(pdf.getPage(0).getHeight() - 144) < 0.01, "PDF without bleed: 252x144 pt");
// EU size
await page.getByLabel("Card size").selectOption("eu");
await page.waitForTimeout(800);
p = await dl(() => page.getByRole("button", { name: /print-ready pdf/i }).click(), "card-eu.pdf");
pdf = await PDFDocument.load(fs.readFileSync(p));
log(Math.abs(pdf.getPage(0).getWidth() * 25.4 / 72 - 85) < 0.1 && Math.abs(pdf.getPage(0).getHeight() * 25.4 / 72 - 55) < 0.1, `PDF 85x55 mm card: ${(pdf.getPage(0).getWidth() * 25.4 / 72).toFixed(2)}x${(pdf.getPage(0).getHeight() * 25.4 / 72).toFixed(2)} mm`);
// QR on back
await page.getByLabel(/QR code of the website/).check();
await page.getByLabel("Website", { exact: true }).fill("studionorth.co/hello?x=1");
await page.waitForTimeout(1200);
p = await dl(() => page.getByRole("button", { name: "Download back" }).click(), "card-back-qr.png");
const raw = JSON.parse(execFileSync("python3", ["-I", "-c", "import sys,json;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');print(json.dumps({'w':im.width,'h':im.height,'d':list(im.tobytes())}))", p], { maxBuffer: 1 << 28 }).toString());
const q = jsQR(new Uint8ClampedArray(raw.d), raw.w, raw.h);
log(q?.data === "https://studionorth.co/hello?x=1", `QR on back decodes to the website URL (${q?.data})`);
// long text must not overflow the safe area
await page.getByLabel("Name", { exact: true }).fill("Bartholomew Maximilian Featherstonehaugh-Cholmondeley III");
await page.waitForTimeout(800);
p = await dl(() => page.getByRole("button", { name: "Download front" }).click(), "card-long.png");
const bad2 = execFileSync("python3", ["-I", "tests/verify_margin.py", p, "38", "right"]).toString().trim();
log(bad2 === "0", `long name is shrunk to fit: ${bad2} text pixels in the right-hand safe margin`);
log(errors.length === 0, `no page errors (${errors.length})`);
await browser.close();
console.log(`\n${total - failures}/${total} passed`);
process.exit(failures ? 1 : 0);
