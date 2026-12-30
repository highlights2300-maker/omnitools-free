// Functional tests for file/image/PDF/QR/password/colour tools. Every output is re-opened with an INDEPENDENT
// reader (Pillow, pdf-lib, pdftotext, jszip, jsQR) and compared with values known from the fixtures.
import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import jsQR from "jsqr";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";

const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
const errors = [], external = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("request", (r) => { const u = r.url(); if (/^https?:/.test(u) && !u.startsWith(BASE)) external.push(u); });
const open = (s) => page.goto(`${BASE}/tools/${s}`, { waitUntil: "networkidle" });
fs.mkdirSync("test-logs/out", { recursive: true });
async function download(click, name) {
  const [d] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), click()]);
  const p = `test-logs/out/${name}`;
  await d.saveAs(p);
  return { path: p, suggested: d.suggestedFilename(), bytes: fs.readFileSync(p) };
}
const py = (f) => JSON.parse(execFileSync("python3", ["-I", "tests/verify_image.py", f]).toString());
const btn = (n, o = {}) => page.getByRole("button", { name: n, ...o });

// ---------- image format converter ----------
for (const [fmt, pil, ext] of [["PNG", "PNG", "png"], ["JPG", "JPEG", "jpg"], ["WebP", "WEBP", "webp"], ["BMP", "BMP", "bmp"]]) {
  await open("image-format-converter");
  await page.setInputFiles("input[type=file]", "tests/fixtures/red.png");
  await btn(fmt, { exact: true }).click();
  const o = await download(() => btn("Download", { exact: true }).click(), `conv.${ext}`);
  const info = py(o.path);
  const [r, g, b] = info.pixel;
  log(info.format === pil && info.size[0] === 240 && info.size[1] === 160 && r > 190 && g < 70 && b < 70, `format converter: red.png -> ${fmt}: Pillow reads ${info.format} ${info.size.join("x")} centre pixel ${info.pixel} (file ${o.suggested})`);
}

// ---------- image compressor ----------
await open("image-compressor");
await page.setInputFiles("input[type=file]", "tests/fixtures/red.png");
await page.waitForFunction(() => document.querySelector("main")?.innerText.includes("smaller"), null, { timeout: 15000 });
let o = await download(() => btn(/download compressed image/i).click(), "compressed.jpg");
let info = py(o.path);
log(info.format === "JPEG" && info.size[0] === 240, `image compressor: valid JPEG ${info.size.join("x")}, ${o.bytes.length} bytes`);
await open("image-compressor");
await page.setInputFiles("input[type=file]", "tests/fixtures/corrupt.png");
await page.waitForSelector("p[role=alert]", { timeout: 10000 }).catch(() => {});
log(await page.locator("p[role=alert]").count() > 0 && !(await btn(/download compressed image/i).isEnabled()), "image compressor: corrupt image shows an error and Download stays disabled");

// ---------- image cropper ----------
await open("image-cropper");
await page.setInputFiles("input[type=file]", "tests/fixtures/red.png");
await page.waitForTimeout(800);
await btn("1:1", { exact: true }).click();
await page.waitForTimeout(300);
o = await download(() => btn("Download", { exact: true }).click(), "crop.png");
info = py(o.path);
log(info.size[0] === info.size[1] && info.size[0] > 0, `image cropper: 1:1 crop is square (${info.size.join("x")})`);

// ---------- image -> PDF ----------
await open("image-to-pdf");
await page.setInputFiles("input[type=file]", ["tests/fixtures/red.png", "tests/fixtures/green.png", "tests/fixtures/blue.png"]);
await page.waitForTimeout(800);
await btn(/build pdf from/i).click();
o = await download(() => page.getByRole("button", { name: /download/i }).first().click(), "images.pdf");
let pdf = await PDFDocument.load(o.bytes);
log(pdf.getPageCount() === 3, `image -> PDF: 3 images produce ${pdf.getPageCount()} pages`);

// ---------- PDF splitter ----------
await open("pdf-splitter");
await page.setInputFiles("input[type=file]", "tests/fixtures/a.pdf");
await page.waitForTimeout(600);
await btn(/split into 3 pdfs/i).click();
o = await download(() => page.getByRole("button", { name: /download/i }).first().click(), "split.zip");
const zip = await JSZip.loadAsync(o.bytes);
const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir).sort();
const widths = [];
for (const n of names) { const d = await PDFDocument.load(await zip.files[n].async("uint8array")); widths.push([d.getPageCount(), Math.round(d.getPage(0).getWidth())]); }
log(names.length === 3 && JSON.stringify(widths) === JSON.stringify([[1, 300], [1, 310], [1, 320]]), `PDF splitter: 3 single-page PDFs in original order ${JSON.stringify(widths)}`);
log(names.every((n) => !n.includes("..") && !n.startsWith("/")), "PDF splitter: no path traversal in zip entry names");

// ---------- PDF watermarker ----------
await open("pdf-watermarker");
await page.setInputFiles("input[type=file]", "tests/fixtures/a.pdf");
await page.waitForTimeout(600);
await page.locator('main input:not([type=file]):not([type=range])').first().fill("QZ-WATERMARK-TEST");
await btn(/apply watermark/i).click();
o = await download(() => page.getByRole("button", { name: /download/i }).first().click(), "watermarked.pdf");
const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs"); // independent reader (not pdf-lib, which wrote the file)
const rd = await pdfjs.getDocument({ data: new Uint8Array(o.bytes), useSystemFonts: true }).promise;
const perPage = [];
for (let i = 1; i <= rd.numPages; i++) perPage.push((await (await rd.getPage(i)).getTextContent()).items.map((x) => x.str).join("|"));
log(rd.numPages === 3 && perPage.every((t, i) => t.includes("QZ-WATERMARK-TEST") && t.includes(`Synthetic page ${i + 1}`)), `PDF watermarker: full watermark text + original text on all 3 pages ${JSON.stringify(perPage.map((t) => t.slice(-30)))}`);
// geometry: the rotated text must be centred on the page and inside it
const geo = await (await rd.getPage(1)).getTextContent();
const wm = geo.items.find((x) => x.str === "QZ-WATERMARK-TEST");
const vp = (await rd.getPage(1)).getViewport({ scale: 1 });
const size = Math.hypot(wm.transform[0], wm.transform[1]);
const tw = wm.width, ang = Math.atan2(wm.transform[1], wm.transform[0]) * 180 / Math.PI;
const cxw = wm.transform[4] + (tw / 2) * Math.cos(ang * Math.PI / 180), cyw = wm.transform[5] + (tw / 2) * Math.sin(ang * Math.PI / 180);
log(Math.abs(ang - 45) < 0.5 && Math.abs(cxw - vp.width / 2) < 0.1 * vp.width && Math.abs(cyw - vp.height / 2) < 0.1 * vp.height, `PDF watermarker: rotated 45deg (${ang.toFixed(1)}) and centred (${cxw.toFixed(0)},${cyw.toFixed(0)} vs page ${vp.width}x${vp.height})`);

// ---------- file archiver ----------
await open("file-archiver");
await page.setInputFiles("input[type=file]", ["tests/fixtures/a.pdf", "tests/fixtures/b.pdf"]);
await page.waitForTimeout(500);
await page.locator('main input:not([type=file])').first().fill("my-archive");
o = await download(async () => { await btn(/zip 2 files/i).click(); }, "archive.zip").catch(async () => {
  return await download(() => page.getByRole("button", { name: /download/i }).first().click(), "archive.zip");
});
const z2 = await JSZip.loadAsync(o.bytes);
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const okA = sha(await z2.files["a.pdf"].async("nodebuffer")) === sha(fs.readFileSync("tests/fixtures/a.pdf"));
const okB = sha(await z2.files["b.pdf"].async("nodebuffer")) === sha(fs.readFileSync("tests/fixtures/b.pdf"));
log(okA && okB && /my-archive/.test(o.suggested), `file archiver: both files byte-identical inside "${o.suggested}"`);

// ---------- QR generator (decode with jsQR) ----------
async function qrDecode() {
  const o = await download(() => btn("Download PNG").click(), "qr.png");
  const raw = JSON.parse(execFileSync("python3", ["-I", "-c", "import sys,json;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');print(json.dumps({'w':im.width,'h':im.height,'d':list(im.tobytes())}))", o.path], { maxBuffer: 1 << 28 }).toString());
  const r = jsQR(new Uint8ClampedArray(raw.d), raw.w, raw.h);
  return r?.data;
}
await open("qr-code-generator");
await page.getByPlaceholder("https://example.com").fill("https://quickzeta.com/?a=1&b=héllo");
await page.waitForTimeout(600);
let dec = await qrDecode();
log(dec === "https://quickzeta.com/?a=1&b=héllo", `QR link round-trips through jsQR (decoded ${JSON.stringify(dec)})`);
await btn("Text", { exact: true }).click();
await page.locator("textarea").first().fill("Line1\nLine2 — 世界 🌍");
await page.waitForTimeout(600);
dec = await qrDecode();
log(dec === "Line1\nLine2 — 世界 🌍", "QR text with newline/Unicode round-trips");
await btn("Wi-Fi", { exact: true }).click();
const wifiInputs = page.locator("main input[type=text], main input[type=password], main input:not([type])");
await wifiInputs.nth(0).fill('My;Net:"x"');
await wifiInputs.nth(1).fill("pa;ss\\word,1");
await page.waitForTimeout(600);
dec = await qrDecode();
log(dec === 'WIFI:T:WPA;S:My\\;Net\\:\\"x\\";P:pa\\;ss\\\\word\\,1;;', `QR Wi-Fi payload escapes ; : " \\ , (decoded ${JSON.stringify(dec)})`);

// ---------- password generator ----------
await open("password-generator");
const readPw = async () => (await page.getByTestId("password-output").innerText()).trim();
const seen = new Set();
for (let i = 0; i < 20; i++) { await btn("Generate new password").first().click(); seen.add(await readPw()); }
log(seen.size === 20, `password: 20 generated passwords are all different`);
let missing = 0;
for (let i = 0; i < 40; i++) { await btn("Generate new password").first().click(); const x = await readPw(); if (!(/[a-z]/.test(x) && /[A-Z]/.test(x) && /[0-9]/.test(x) && /[^A-Za-z0-9]/.test(x))) missing++; }
log(missing === 0, `password: all 4 selected classes present in every one of 40 default passwords (${missing} missing)`);
const pw = [...seen][0];
log(pw.length === 16 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw), `password: default 16 chars with all four classes (${pw.length})`);
const boxes = page.locator('main input[type=checkbox]');
await boxes.nth(1).uncheck(); await boxes.nth(3).uncheck();
await page.locator("input[type=range]").fill("40");
await page.waitForTimeout(300);
const pw2 = await readPw();
log(pw2.length === 40 && !/[A-Z]/.test(pw2) && /^[a-z0-9]+$/.test(pw2), `password: 40 chars, lower+digits only (${pw2.length})`);
for (const i of [0, 1, 2, 3, 4]) await boxes.nth(i).check();
await page.waitForTimeout(300);
let amb = true; for (let i = 0; i < 30; i++) { await btn("Generate new password").first().click(); if (/[ilI1Lo0O]/.test(await readPw())) amb = false; }
log(amb, "password: 'exclude ambiguous' never emits i l I 1 L o 0 O over 30 passwords");
for (const b of [0, 1, 2, 3]) await boxes.nth(b).uncheck();
await page.waitForTimeout(200);
log(/select|choose|at least/i.test(await page.locator("main").innerText()), "password: all character classes off shows guidance");

// ---------- colour picker ----------
await open("color-picker-converter");
const hex = page.locator("main input:not([type=color]):not([type=number])").first();
await hex.fill("#ff0000"); await page.waitForTimeout(200);
const rgbv = await Promise.all(["red", "green", "blue"].map((c) => page.getByLabel(new RegExp(`RGB ${c}`)).inputValue()));
const hslv = await Promise.all([/hue/, /saturation/, /lightness/].map((r) => page.getByLabel(new RegExp("HSL " + r.source)).inputValue()));
log(rgbv.join() === "255,0,0" && hslv.join() === "0,100,50", `colour picker: #ff0000 -> RGB ${rgbv} HSL ${hslv}`);
await hex.fill("#123");
await page.waitForTimeout(200);
log((await page.getByLabel(/RGB red/).inputValue()) === "17", "colour picker: 3-digit hex #123 expands (red=17)");
await hex.fill("zzz"); await page.waitForTimeout(200);
log(!/NaN/.test(await page.locator("main").innerText()), "colour picker: invalid hex does not show NaN");

log(external.length === 0, `no third-party requests during suite (${external.length})`);
log(errors.length === 0, `no uncaught page errors (${errors.length}) ${errors.slice(0, 2)}`);
await browser.close();
console.log(`\n${total - failures}/${total} passed`);
process.exit(failures ? 1 : 0);
