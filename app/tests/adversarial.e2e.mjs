// Malicious, malformed, oversized and unsupported input. Every case must end in a clear message or a correct result,
// never a hang, a crash, a script running, or an unexplained blank screen.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const BASE = process.env.BASE || "http://localhost:3101";
const FIX = "tests/fixtures/";
const TMP = "/tmp/adv/"; fs.mkdirSync(TMP, { recursive: true });
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };

// ---- generate hostile fixtures (all harmless: zeros, tiny headers, text)
execFileSync("python3", ["-I", "-c", `
from PIL import Image
import os
Image.new("1",(20000,2)).save("${TMP}wide.png")
Image.new("1",(12000,12000)).save("${TMP}huge-pixels.png", optimize=True)
open("${TMP}empty.png","wb").close()
open("${TMP}text-as.png","w").write("this is not an image\\n"*50)
open("${TMP}text-as.pdf","w").write("%PDF-1.4\\nnot really a pdf\\n"*5)
with open("${TMP}big.png","wb") as f:
    f.write(open("${FIX}red.png","rb").read()); f.write(b"\\0"*(51*1024*1024))
open("${TMP}big.wav","wb").close()
`]);
fs.copyFileSync(FIX + "evil.svg", TMP + "evil.svg");

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block" });
const external = []; const csp = []; const errors = [];
const newPage = async () => { const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(p.url().replace(BASE, "") + " :: " + String(e).slice(0, 100)));
  p.on("console", (m) => { if (/Refused to|Content Security Policy/.test(m.text())) csp.push(m.text().slice(0, 120)); });
  p.on("request", (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "localhost") external.push(r.url()); });
  await p.addInitScript(() => { window.__svgpwn = undefined; }); return p; };
const alive = async (p) => Promise.race([p.evaluate(() => 1 + 1).then((v) => v === 2), new Promise((r) => setTimeout(() => r(false), 15000))]);
const text = async (p) => (await p.locator("main").innerText());

// ================= 1. hostile SVG in every tool that accepts images
const imgTools = ["image-compressor", "image-format-converter", "image-cropper", "meme-generator", "photo-collage-maker", "gif-maker", "image-to-pdf", "video-slideshow-maker", "business-card-designer"];
for (const t of imgTools) {
  const p = await newPage(); await p.goto(`${BASE}/tools/${t}`, { waitUntil: "networkidle" });
  const inp = p.locator("input[type=file][accept*='image']").first();
  if (await inp.count()) { await inp.setInputFiles(TMP + "evil.svg").catch(() => {}); await p.waitForTimeout(1500); }
  const pwned = await p.evaluate(() => window.__svgpwn === 1);
  log(!pwned, `svg: ${t}: script and onload inside an SVG never execute`);
  log(await alive(p), `svg: ${t}: page still responsive`);
  if (t === "image-compressor" || t === "image-format-converter") log(/SVG that uses features the browser will not let a page export/.test(await text(p)), `svg: ${t}: a hostile SVG gets a clear explanation instead of a silent failure`);
  await p.close();
}
log(!external.some((u) => /evil\.invalid/.test(u)), `svg: no request was ever made to the host named inside the SVG (${external.filter((u) => /evil/.test(u)).join(",")})`);

// ================= 2. oversized / empty / wrong-type images
const imageCases = [["wide.png", /pixels|longest side|Shrink/i, "20000x2 px (header wider than the 16,384 limit)"], ["huge-pixels.png", /megapixel|pixels|Shrink/i, "144-megapixel image"], ["empty.png", /empty|0 bytes|could not be read|not an image|couldn.t read/i, "zero-byte file"], ["text-as.png", /could not be read|couldn.t read|not an image|corrupt|unsupported/i, "text file named .png"], ["big.png", /MB|accepts image files up to/i, "51 MB file (limit 50 MB)"]];
for (const t of ["image-compressor", "image-format-converter", "image-cropper", "image-to-pdf", "meme-generator", "gif-maker"]) {
  for (const [f, rx, label] of imageCases) {
    const p = await newPage(); await p.goto(`${BASE}/tools/${t}`, { waitUntil: "networkidle" });
    await p.locator("input[type=file]").first().setInputFiles(t === "gif-maker" || t === "image-to-pdf" ? [TMP + f, TMP + f] : TMP + f);
    let msg = "";
    const act = p.getByRole("button", { name: /^(Compress|Convert|Build GIF|Create PDF|Build PDF|Download)/i }).first();
    if (t === "gif-maker" || t === "image-to-pdf") { if (await act.count()) await act.click().catch(() => {}); }
    await p.waitForTimeout(t === "gif-maker" ? 4000 : 2500);
    msg = await p.locator("p.text-red-400, [role=alert]").filter({ hasText: /\w{4}/ }).allInnerTexts().then((a) => a.join(" | "));
    const ok = rx.test(msg) || (f === "empty.png" && /empty|not an image|read/i.test(msg + (await text(p))));
    log(ok && (await alive(p)), `limits: ${t}: ${label} -> explained ("${msg.slice(0, 80)}")`);
    await p.close();
  }
}

// ================= 3. unsupported documents in PDF tools
for (const t of ["pdf-merger", "pdf-splitter", "pdf-compressor", "pdf-watermarker"]) {
  const p = await newPage(); await p.goto(`${BASE}/tools/${t}`, { waitUntil: "networkidle" });
  await p.locator("input[type=file]").first().setInputFiles(t === "pdf-merger" ? [TMP + "text-as.pdf", TMP + "text-as.pdf"] : TMP + "text-as.pdf");
  await p.waitForTimeout(2500);
  const btn = p.getByRole("button", { name: /^(Merge|Split|Compress|Add watermark|Apply)/i }).first();
  if (await btn.count() && await btn.isEnabled()) await btn.click().catch(() => {});
  await p.waitForTimeout(3000);
  const msg = await p.locator("p.text-red-400, [role=alert]").filter({ hasText: /\w{4}/ }).allInnerTexts().then((a) => a.join(" | "));
  log(/couldn.t|could not|not a valid|invalid|corrupt|unable|failed|error|read/i.test(msg) && (await alive(p)), `unsupported: ${t}: a fake PDF is refused with a message ("${msg.slice(0, 70)}")`);
  await p.close();
}
// archiver with a hostile file name (path traversal) must not produce a traversal entry
{
  const p = await newPage(); await p.goto(`${BASE}/tools/file-archiver`, { waitUntil: "networkidle" });
  await p.locator("input[type=file]").first().setInputFiles([{ name: "../../etc/passwd", mimeType: "text/plain", buffer: Buffer.from("x") }, { name: "ok.txt", mimeType: "text/plain", buffer: Buffer.from("y") }, { name: "ok.txt", mimeType: "text/plain", buffer: Buffer.from("z") }]);
  await p.waitForTimeout(600);
  await p.getByRole("button", { name: /^Zip/ }).click();
  const dlb = p.getByRole("button", { name: /^Download .*\.zip/ }); await dlb.waitFor({ timeout: 15000 });
  let names = [];
  const [d] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }), dlb.click()]);
  await d.saveAs(TMP + "a.zip"); names = JSON.parse(execFileSync("python3", ["-I", "-c", `import zipfile,json;print(json.dumps(zipfile.ZipFile("${TMP}a.zip").namelist()))`]).toString());
  log(names.length === 3, `archiver: two files with the same name both survive in the ZIP (${JSON.stringify(names)})`);
  log(names.every((n) => !n.includes("..") && !n.startsWith("/")), `archiver: hostile file name cannot create a path-traversal entry in the ZIP (${JSON.stringify(names)})`);
  await p.close();
}

// ================= 4. resource exhaustion in text tools (must stay responsive; may refuse, must not freeze)
const setText = (p, sel, v) => p.locator(sel).first().evaluate((el, v) => { const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); }, v);
{
  const p = await newPage(); await p.goto(`${BASE}/tools/json-formatter`, { waitUntil: "networkidle" });
  await setText(p, "textarea", "[".repeat(200000) + "]".repeat(200000));
  await p.waitForTimeout(3000);
  log(await alive(p), "exhaustion: json-formatter: 200,000 levels of nesting does not freeze or crash the tab");
  await p.close();
}
{
  const p = await newPage(); await p.goto(`${BASE}/tools/word-counter`, { waitUntil: "networkidle" });
  const t0 = Date.now(); await setText(p, "textarea", "lorem ipsum dolor ".repeat(500000));
  await p.waitForFunction(() => /9,000,000|3,000,000/.test(document.body.innerText) || true, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  log(await alive(p), `exhaustion: word-counter: 9 million characters handled (${Date.now() - t0} ms), page responsive`);
  await p.close();
}
{
  const p = await newPage(); await p.goto(`${BASE}/tools/csv-json-converter`, { waitUntil: "networkidle" });
  const rows = "a,b,c\n" + "1,2,3\n".repeat(300000);
  await setText(p, "textarea", rows); await p.waitForTimeout(4000);
  log(await alive(p), "exhaustion: csv-json-converter: 300,000 rows does not freeze the tab");
  await p.close();
}
{
  const p = await newPage(); await p.goto(`${BASE}/tools/text-diff-checker`, { waitUntil: "networkidle" });
  const a = Array.from({ length: 40000 }, (_, i) => "line " + i).join("\n"), b = Array.from({ length: 40000 }, (_, i) => "line " + (i * 7 % 40000)).join("\n");
  const ta = p.locator("textarea"); await setText(p, "textarea >> nth=0", a).catch(() => {});
  await ta.nth(0).evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); }, a);
  await ta.nth(1).evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); }, b);
  await p.waitForTimeout(6000);
  log(await alive(p), "exhaustion: text-diff-checker: two 40,000-line texts that differ almost everywhere do not freeze the tab");
  await p.close();
}
{
  const p = await newPage(); await p.goto(`${BASE}/tools/qr-code-generator`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /^Text$/ }).click();
  await setText(p, "textarea", "x".repeat(20000)); await p.waitForTimeout(2500);
  log((await alive(p)) && /too big|too long|too much|limit|maximum/i.test(await text(p)), "exhaustion: qr-code-generator: 20,000 characters is refused with an explanation, not a blank result");
  await p.close();
}
{
  const p = await newPage(); await p.goto(`${BASE}/tools/hash-generator`, { waitUntil: "networkidle" });
  const ta = p.locator("textarea").first(); await setText(p, "textarea", "a".repeat(5_000_000)); await p.waitForTimeout(3000);
  log(await alive(p), "exhaustion: hash-generator: 5 MB of text hashed without freezing");
  await p.close();
}

log(csp.length === 0, `adversarial suite: no Content-Security-Policy violations (${csp.slice(0, 2).join(" | ")})`);
log(errors.length === 0, `adversarial suite: no uncaught page errors (${errors.slice(0, 3).join(" | ")})`);
await browser.close();
console.log(`\n${total - failures}/${total} passed (adversarial suite)`);
process.exit(failures ? 1 : 0);
