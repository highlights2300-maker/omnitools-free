// Functional verification of 14 tools that v0.3.0 only loaded or smoke-tested. Every check inspects a RESULT:
// a displayed value computed from known input, or an exported file read back by an independent program
// (ffprobe/ffmpeg, Pillow, wave). Capabilities the sandbox cannot provide (real screen capture, model downloads from
// third-party hosts) are listed in SKIPPED-CAPABILITIES at the end, never counted as passes.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const BASE = process.env.BASE || "http://localhost:3101";
const FIX = "tests/fixtures/";
const OUT = "tests/fixtures/out/"; fs.mkdirSync(OUT, { recursive: true });
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const py = (code, ...args) => execFileSync("python3", ["-I", "-c", code, ...args]).toString().trim();
const probe = (f) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration,format_name:stream=codec_type,codec_name,width,height,channels,sample_rate", "-of", "json", f]).toString());
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--autoplay-policy=no-user-gesture-required"] });
const ctx = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block", viewport: { width: 1200, height: 900 } });
const errors = [];
const csp = [];
const newPage = async (c = ctx) => { const p = await c.newPage(); p.on("pageerror", (e) => errors.push(p.url().replace(BASE, "") + " :: " + String(e).slice(0, 120))); p.on("console", (m) => { if (/Content Security Policy|Refused to/.test(m.text())) csp.push(m.text().slice(0, 140)); }); return p; };
const go = async (page, slug) => { await page.goto(`${BASE}/tools/${slug}`, { waitUntil: "networkidle" }); };
const download = async (page, locator, save) => { const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), locator.click()]); await dl.saveAs(save); return dl.suggestedFilename(); };

// =============================================================== Countdown timer / stopwatch (virtual clock, exact)
{
  const clockCtx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1200, height: 900 } }); // the virtual clock is context-wide, so it gets its own context
  const page = await newPage(clockCtx);
  await page.addInitScript(() => { window.__beeps = 0; const AC = window.AudioContext; window.AudioContext = function () { window.__beeps++; return new AC(); }; });
  await page.clock.install({ time: 0 });
  await go(page, "countdown-timer-stopwatch");
  const face = () => page.locator("main div[class*='text-5xl']").first().innerText();
  log((await face()) === "05:00", "timer: initial face 05:00");
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(10000);
  log((await face()) === "04:50", `timer: 10 s after Start shows 04:50 (${await face()})`);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.clock.runFor(30000);
  log((await face()) === "04:50", "timer: paused timer does not move for 30 s");
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(290000 + 400);
  log((await face()) === "00:00" && (await page.evaluate(() => window.__beeps)) === 1, `timer: reaches 00:00 and beeps exactly once (beeps=${await page.evaluate(() => window.__beeps)})`);
  await page.getByRole("button", { name: "Reset" }).click();
  log((await face()) === "05:00", "timer: Reset restores 05:00");
  await page.getByRole("button", { name: "1 min" }).click();
  log((await face()) === "01:00", "timer: preset 1 min -> 01:00");
  const mins = page.locator("input[type=number]").nth(0), secs = page.locator("input[type=number]").nth(1);
  await mins.fill("2"); await secs.fill("30"); await page.getByRole("button", { name: "Reset" }).click();
  log((await face()) === "02:30", "timer: custom 2 min 30 s -> 02:30");
  await mins.fill("0"); await secs.fill("3725"); await page.getByRole("button", { name: "Reset" }).click();
  log((await face()) === "01:02:05", `timer: 3725 s is shown as 01:02:05 (${await face()})`);
  // invalid or zero input must never start a timer, show NaN, or fire an instant alarm
  const beepsBefore = await page.evaluate(() => window.__beeps);
  for (const [m, s2, what] of [["-5", "0", "negative minutes"], ["", "", "blank fields"], ["0", "0", "zero"], ["0", "-30", "negative seconds"]]) {
    await mins.fill(m); await secs.fill(s2); await page.getByRole("button", { name: "Reset" }).click();
    const t = await page.locator("main").innerText();
    log(!/NaN|Infinity/.test(t) && !/^-/.test(await face()), `timer: ${what} never shows NaN/Infinity/negative (${await face()})`);
    log(await page.getByRole("button", { name: "Start" }).isDisabled(), `timer: ${what} -> Start is disabled`);
    await page.clock.runFor(2000);
    log((await page.evaluate(() => window.__beeps)) === beepsBefore, `timer: ${what} fires no alarm`);
  }
  // stopwatch
  await page.getByRole("button", { name: "Stopwatch" }).click();
  const sw = () => page.locator("main div[class*='text-5xl']").first().innerText();
  log((await sw()) === "00:00.00", "stopwatch: starts at 00:00.00");
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(1230);
  log((await sw()) === "00:01.23", `stopwatch: 1.23 s -> 00:01.23 (${await sw()})`);
  await page.getByRole("button", { name: /Lap/ }).click();
  await page.clock.runFor(3000);
  await page.getByRole("button", { name: /Lap/ }).click();
  const lapsText = await page.locator("main").innerText();
  log(/00:01\.2[0-9]/.test(lapsText) && /00:04\.2[0-9]/.test(lapsText), "stopwatch: two laps recorded at 1.2 s and 4.2 s");
  await page.getByRole("button", { name: "Pause" }).click(); const frozen = await sw(); await page.clock.runFor(5000);
  log((await sw()) === frozen, "stopwatch: pause freezes the display");
  await page.getByRole("button", { name: "Resume" }).click(); await page.clock.runFor(1000);
  log((await sw()) > frozen, "stopwatch: resume continues from the paused time");
  await page.getByRole("button", { name: "Reset" }).click();
  log((await sw()) === "00:00.00" && !/00:01\.2/.test(await page.locator("main").innerText()), "stopwatch: Reset clears time and laps");
  await clockCtx.close();
}

// =============================================================== Typing speed test (virtual clock)
{
  const clockCtx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1200, height: 900 } });
  const page = await newPage(clockCtx);
  await page.clock.install({ time: 0 });
  await go(page, "typing-speed-test");
  await page.clock.pauseAt(1000); // time only moves when the test says so
  const passage = async () => (await page.locator("main div.cursor-text").innerText()).replace(/\n/g, "");
  const stat = async (l) => (await page.locator("div", { hasText: new RegExp("^" + l + "$", "i") }).last().locator("xpath=preceding-sibling::div[1]").innerText()).trim();
  const P = await passage(); const n = P.length;
  const input = page.getByPlaceholder("Start typing here…");
  log((await stat("WPM")) === "0" && (await stat("Accuracy")) === "100%", "typing: idle shows 0 WPM, 100% accuracy");
  await input.pressSequentially(P.slice(0, n - 1));
  await page.clock.runFor(30000);
  await input.pressSequentially(P[n - 1]);
  const expectedWpm = Math.round(n / 5 / 0.5);
  log((await stat("WPM")) === String(expectedWpm) && (await stat("Accuracy")) === "100%", `typing: ${n} correct chars in 30 s -> ${expectedWpm} WPM, 100% (got ${await stat("WPM")} / ${await stat("Accuracy")})`);
  log(/Finished! \d+ words per minute at 100% accuracy/.test(await page.locator("main").innerText()), "typing: finish banner shown");
  await page.getByRole("button", { name: /another passage|New passage/ }).click();
  const P2 = await passage(); const n2 = P2.length;
  // 5 wrong characters (replace first five letters by '#')
  const typed = "#####" + P2.slice(5, n2 - 1);
  await input.pressSequentially(typed); await page.clock.runFor(60000); await input.pressSequentially(P2[n2 - 1]);
  const correct = n2 - 5; const acc = Math.round((correct / n2) * 100); const wpm2 = Math.round(correct / 5 / 1);
  log((await stat("Accuracy")) === acc + "%" && (await stat("WPM")) === String(wpm2), `typing: 5 errors in ${n2} chars over 60 s -> ${acc}% and ${wpm2} WPM (got ${await stat("Accuracy")} / ${await stat("WPM")})`);
  await page.getByRole("button", { name: /another passage|New passage/ }).click();
  log((await stat("WPM")) === "0" && (await input.inputValue()) === "", "typing: new passage resets the typed text and stats");
  // typing past the end is ignored
  const P3 = await passage(); await input.pressSequentially(P3 + "extra");
  log((await input.inputValue()).length === P3.length, "typing: input cannot exceed the passage length");
  await clockCtx.close();
}

// =============================================================== Text diff checker
{
  const page = await newPage();
  await go(page, "text-diff-checker");
  const a = page.locator("#diff-original"), b = page.locator("#diff-changed");
  const out = page.locator("main");
  const counts = async () => { const t = await out.innerText(); return { add: Number(/(\d+) lines? added/.exec(t)[1]), rem: Number(/(\d+) lines? removed/.exec(t)[1]) }; };
  const setBig = (id, v) => page.evaluate(({ id, v }) => { const el = document.getElementById(id); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); }, { id, v });
  await a.fill("The quick brown fox\njumps over\nthe lazy dog"); await b.fill("The quick red fox\njumps over\nthe lazy dog\nand runs away");
  const html = await page.locator("main").innerHTML();
  const t = await out.innerText();
  log(/brown/.test(t) && /red/.test(t) && /and runs away/.test(t), "diff: removed word, added word and added line are all shown");
  const removed = await page.locator("main del, main [class*='red']").allInnerTexts();
  const added = await page.locator("main ins, main [class*='emerald'], main [class*='green']").allInnerTexts();
  log(removed.join(" ").includes("brown") && added.join(" ").includes("red"), `diff: "brown" is marked removed and "red" added (removed=${JSON.stringify(removed).slice(0, 80)} added=${JSON.stringify(added).slice(0, 80)})`);
  await a.fill("same text"); await b.fill("same text");
  let c = await counts();
  log(c.add === 0 && c.rem === 0, "diff: identical texts -> 0 lines added, 0 removed");
  await a.fill("Hello World"); await b.fill("hello world");
  c = await counts(); const caseBefore = c.add + c.rem;
  await page.locator("#diff-case").check(); c = await counts();
  log(caseBefore === 2 && c.add === 0 && c.rem === 0, `diff: 'ignore case' removes a case-only difference (before ${caseBefore} changed lines, after ${c.add + c.rem})`);
  await page.locator("#diff-case").uncheck();
  await a.fill("a  b"); await b.fill("a b"); c = await counts(); const spBefore = c.add + c.rem;
  await page.locator("#diff-space").check(); c = await counts();
  log(spBefore === 2 && c.add === 0 && c.rem === 0, `diff: 'ignore extra spaces' treats "a  b" and "a b" as equal (before ${spBefore}, after ${c.add + c.rem})`);
  await page.locator("#diff-space").uncheck();
  await a.fill("one\ntwo\nthree"); await b.fill("one\n2\nthree"); await page.locator("#diff-only").check();
  const onlyText = await out.innerText();
  log(/two/.test(onlyText) && /2/.test(onlyText) && !/\bone\b/.test((await page.locator("main div.border-l-2").allInnerTexts()).join(" ")), "diff: 'show only changed lines' hides unchanged lines");
  await page.locator("#diff-only").uncheck();
  await a.fill("naïve café 😀 日本語"); await b.fill("naïve café 😀 日本");
  log(/日本語|日本/.test(await out.innerText()), "diff: Unicode, emoji and CJK text compared without errors");
  await a.fill("left"); await b.fill("right"); await page.getByRole("button", { name: "Swap sides" }).click();
  log((await a.inputValue()) === "right" && (await b.inputValue()) === "left", "diff: Swap sides exchanges the two texts");
  const big = Array.from({ length: 3000 }, (_, i) => "line " + i).join("\n");
  const t0 = Date.now(); await setBig("diff-original", big); await setBig("diff-changed", big.replace("line 1500", "LINE 1500")); await page.waitForTimeout(300);
  c = await counts();
  log(/LINE 1500/.test(await out.innerText()) && c.add === 1 && c.rem === 1 && Date.now() - t0 < 5000, `diff: 3000-line texts with one changed line -> exactly 1 added / 1 removed in ${Date.now() - t0} ms`);
  const huge = Array.from({ length: 6000 }, (_, i) => "a" + i).join("\n"); const huge2 = Array.from({ length: 6000 }, (_, i) => "b" + i).join("\n");
  await setBig("diff-original", huge); await setBig("diff-changed", huge2); await page.waitForTimeout(300);
  log(/too (large|big)|smaller|compare .*pieces|split/i.test(await out.innerText()), "diff: two 6000-line totally different texts are refused with an explanation instead of freezing the tab");
  await a.fill("<script>window.__xss=1</script>"); await b.fill("<img src=x onerror=window.__xss=1>");
  log(!(await page.evaluate(() => window.__xss)), "diff: HTML in the inputs is shown as text and never executed");
  await page.close();
}

// =============================================================== Lorem ipsum generator
{
  const page = await newPage();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await go(page, "lorem-ipsum-generator");
  const sel = page.locator("select").first(), count = page.locator("input[type=number]").first();
  const outText = async () => (await page.locator("main .whitespace-pre-wrap, main pre, main [data-testid=lorem-output]").first().innerText().catch(async () => "")) || "";
  const body = async () => (await page.locator("main").innerText());
  const words = (s) => (s.match(/[A-Za-zÀ-ÿ']+/g) || []).length;
  const copyNow = async () => { await page.getByRole("button", { name: /Copy to clipboard|Copied!/ }).click(); return page.evaluate(() => navigator.clipboard.readText()); };
  for (const [unit, n] of [["Words", 25], ["Sentences", 4], ["Paragraphs", 3]]) {
    await sel.selectOption({ label: unit }); await count.fill(String(n));
    const clip = await copyNow();
    let ok;
    if (unit === "Words") ok = words(clip) === n;
    else if (unit === "Sentences") ok = (clip.match(/[.!?](\s|$)/g) || []).length === n;
    else ok = clip.split(/\n\s*\n/).filter(Boolean).length === n;
    log(ok, `lorem: ${n} ${unit.toLowerCase()} -> exactly that many in the copied text (words=${words(clip)})`);
  }
  await sel.selectOption({ label: "Words" }); await count.fill("12");
  const withClassic = await copyNow();
  log(/^Lorem ipsum dolor sit amet/.test(withClassic), "lorem: 'classic opening' on -> starts with 'Lorem ipsum dolor sit amet'");
  await page.locator("input[type=checkbox]").first().click();
  const without = await copyNow();
  log(!/^Lorem ipsum dolor sit amet/.test(without) && words(without) === 12, "lorem: 'classic opening' off -> random start, still 12 words");
  for (const [bad, why] of [["0", "zero"], ["-3", "negative"], ["", "blank"], ["100000", "above the limit"], ["1.5", "fractional"], ["1e2", "e-notation"]]) {
    await count.fill(bad);
    const t = await body();
    log(/Count/.test(t) && (await page.locator("p[role=alert]").filter({ hasText: /Count|Allowed/ }).count()) >= 1 && !/NaN|Infinity|undefined/.test(t), `lorem: count ${why} (${JSON.stringify(bad)}) -> explanation shown, no NaN`);
    log(await page.getByRole("button", { name: /Copy to clipboard|Copied!/ }).isDisabled(), `lorem: count ${why} -> Copy disabled, no output generated`);
  }
  await sel.selectOption({ label: "Paragraphs" }); await count.fill("100");
  log((await page.locator("main div.whitespace-pre-line").innerText()).split(/\n\n/).length === 100, "lorem: the upper limit (100 paragraphs) works");
  await count.fill("101"); log(await page.getByRole("button", { name: /Copy to clipboard|Copied!/ }).isDisabled(), "lorem: 101 paragraphs refused");
  await sel.selectOption({ label: "Words" }); await count.fill("5");
  await page.getByRole("button", { name: "Regenerate" }).click();
  log(words(await copyNow()) === 5, "lorem: Regenerate keeps the requested length");
  await page.close();
}

// =============================================================== Contract template kit
{
  const page = await newPage();
  await go(page, "contract-template-kit");
  await page.locator('[aria-label="Service provider name"], [placeholder="Service provider name"]').first().fill("Acme Design Ltd");
  await page.locator('[aria-label="Client name"], [placeholder="Client name"]').first().fill("Beta & <b>Co</b>");
  await page.locator('[aria-label="Services description"], [placeholder="Services description"]').first().fill("Design of a logo and brand sheet.");
  await page.locator('[aria-label="Governing law"], [placeholder="Governing law"]').first().fill("the laws of Ireland");
  await page.locator('[aria-label="Total amount"], [placeholder="Total amount"]').first().fill("12345.6");
  const doc = page.locator("main").getByText("Service Agreement").first();
  const t = await page.locator("main").innerText();
  log(/Acme Design Ltd/.test(t) && /Design of a logo and brand sheet\./.test(t) && /12,345\.60/.test(t) && /the laws of Ireland/.test(t), "contract: provider, services, exact fee 12,345.60 and governing law appear in the agreement text");
  log(/Beta & <b>Co<\/b>/.test(t) && (await page.locator("main b", { hasText: "Co" }).count()) === 0, "contract: HTML typed into a name is shown as text, not rendered (no injected <b>)");
  await page.locator("select").first().selectOption("€");
  log(/€\s?12,345\.60/.test(await page.locator("main").innerText()), "contract: changing currency to € updates the agreement");
  await page.locator('[aria-label="Total amount"], [placeholder="Total amount"]').first().fill("-5");
  log(/\[amount to be agreed\]/.test(await page.locator("main").innerText()), "contract: an invalid fee is replaced by a visible placeholder, never printed as a number");
  log(await page.getByRole("button", { name: /Print \/ Save as PDF/ }).isEnabled(), "contract: print button present (the browser print dialog itself is an owner check)");
  await page.close();
}

// =============================================================== E-signature pad
{
  const page = await newPage();
  await go(page, "e-signature-pad");
  const canvas = page.locator("canvas").first();
  const box = await canvas.boundingBox();
  const stroke = async (x0, y0, x1, y1) => { await page.mouse.move(box.x + x0, box.y + y0); await page.mouse.down(); for (let i = 1; i <= 20; i++) await page.mouse.move(box.x + x0 + ((x1 - x0) * i) / 20, box.y + y0 + ((y1 - y0) * i) / 20 + Math.sin(i) * 3); await page.mouse.up(); };
  const dl = page.getByRole("button", { name: "Download signature.png" });
  log(await dl.isDisabled(), "signature: nothing drawn -> download is disabled");
  await page.locator("input[type=color]").fill("#ff0000");
  await stroke(40, 60, 160, 90);
  const f1 = OUT + "sig1.png"; const name = await download(page, dl, f1);
  log(name === "signature.png", "signature: file is named signature.png");
  const info = JSON.parse(py(`import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert("RGBA"); w,h=im.size; px=im.load()
opaque=[(x,y) for y in range(h) for x in range(w) if px[x,y][3]>200]
red=sum(1 for x,y in opaque if px[x,y][0]>200 and px[x,y][1]<60 and px[x,y][2]<60)
print(json.dumps({"size":im.size,"corner":px[0,0],"opaque":len(opaque),"red":red,"fmt":Image.open(sys.argv[1]).format}))`, f1));
  log(info.fmt === "PNG" && info.opaque > 100 && info.red / info.opaque > 0.8, `signature: PNG with red ink (${info.red}/${info.opaque} opaque pixels are red)`);
  log(info.size[0] < 400 && info.size[0] > 60 && info.size[1] < 120, `signature: cropped tightly to the ink (${info.size.join("x")}), not the whole canvas`);
  await stroke(60, 160, 200, 170);
  await download(page, dl, OUT + "sig2.png");
  const h2 = JSON.parse(py(`import sys,json
from PIL import Image
print(json.dumps({"size":Image.open(sys.argv[1]).size}))`, OUT + "sig2.png"));
  log(h2.size[1] > info.size[1] + 40, `signature: a second stroke enlarges the export (${info.size[1]} -> ${h2.size[1]} px high)`);
  await page.getByRole("button", { name: "Undo" }).click();
  await download(page, dl, OUT + "sig3.png");
  const h3 = JSON.parse(py(`import sys,json
from PIL import Image
print(json.dumps({"size":Image.open(sys.argv[1]).size}))`, OUT + "sig3.png"));
  log(Math.abs(h3.size[1] - info.size[1]) <= 2 && Math.abs(h3.size[0] - info.size[0]) <= 2, `signature: Undo removes only the last stroke (export back to ${h3.size.join("x")})`);
  await page.getByRole("button", { name: "Clear" }).click();
  log(await dl.isDisabled(), "signature: Clear empties the pad and disables download");
  await stroke(30, 30, 90, 60); await download(page, dl, OUT + "sig4.png");
  log(fs.statSync(OUT + "sig4.png").size > 100, "signature: pad is reusable after Clear");
  await page.close();
}

// =============================================================== Meme generator
{
  const page = await newPage();
  await go(page, "meme-generator");
  await page.locator("input[type=file]").setInputFiles(FIX + "pattern.png");
  const top = page.getByRole("textbox").nth(0), bottom = page.getByRole("textbox").nth(1);
  await top.waitFor({ timeout: 60000 });
  await top.fill(""); await bottom.fill("");
  await download(page, page.getByRole("button", { name: "Download PNG" }), OUT + "meme-empty.png");
  const same = py(`import sys
from PIL import Image, ImageChops
a=Image.open(sys.argv[1]).convert("RGB"); b=Image.open(sys.argv[2]).convert("RGB")
print("same" if a.size==b.size and ImageChops.difference(a,b).getbbox() is None else "diff %s %s"%(a.size,b.size))`, OUT + "meme-empty.png", FIX + "pattern.png");
  log(same === "same", `meme: empty captions -> exported PNG is pixel-identical to the source (${same})`);
  await top.fill("HELLO TOP"); await bottom.fill("BOTTOM LINE");
  const f = OUT + "meme.png"; const nm = await download(page, page.getByRole("button", { name: "Download PNG" }), f);
  const r = JSON.parse(py(`import sys,json
from PIL import Image, ImageChops
src=Image.open(sys.argv[2]).convert("RGB"); out=Image.open(sys.argv[1]).convert("RGB")
w,h=out.size
top=(0,0,w,h//4); mid=(0,h*2//5,w,h*3//5); bot=(0,h*3//4,w,h)
def changed(box): d=ImageChops.difference(out.crop(box),src.crop(box)); return d.getbbox() is not None
def white(box): px=out.crop(box).getdata(); return sum(1 for p in px if p[0]>240 and p[1]>240 and p[2]>240)
print(json.dumps({"size":out.size,"top":changed(top),"mid":changed(mid),"bot":changed(bot),"wtop":white(top)}))`, f, FIX + "pattern.png"));
  log(nm === "meme.png" && r.size[0] === 400 && r.size[1] === 300, `meme: export keeps the source resolution (${r.size.join("x")})`);
  log(r.top && r.bot && !r.mid, `meme: text changed the top and bottom bands only (top=${r.top} mid=${r.mid} bottom=${r.bot})`);
  log(r.wtop > 80, `meme: caption pixels are white (${r.wtop} near-white pixels in the top band)`);
  await top.fill("<img src=x onerror=window.__meme=1>"); await page.waitForTimeout(200);
  log(!(await page.evaluate(() => window.__meme)), "meme: HTML in a caption is drawn as text and never executed");
  await page.getByRole("button", { name: "Choose another image" }).click();
  await page.locator("input[type=file]").setInputFiles(FIX + "corrupt.png");
  await page.locator("p[role=alert]").filter({ hasText: /could not be read/ }).waitFor({ timeout: 8000 });
  log((await page.getByRole("button", { name: "Download PNG" }).count()) === 0, "meme: a corrupt image is refused with a clear message and no download button");
  await page.locator("input[type=file]").setInputFiles(FIX + "not-audio.wav");
  log(/not an image/.test(await page.locator("p[role=alert]").filter({ hasText: /image/ }).first().innerText()), "meme: a non-image file is refused with a message");
  await page.locator("input[type=file]").setInputFiles(FIX + "pattern.png");
  await page.getByRole("textbox").first().waitFor();
  log((await page.getByRole("button", { name: "Download PNG" }).count()) === 1, "meme: after a refused file, a valid image works (retry)");
  await page.close();
}

// =============================================================== Photo collage maker
{
  const page = await newPage();
  await go(page, "photo-collage-maker");
  await page.locator("input[type=file]").first().setInputFiles([FIX + "red.png", FIX + "green.png", FIX + "blue.png"]);
  await page.getByRole("button", { name: "One row" }).click();
  const dl = () => page.getByRole("button", { name: /Download collage\./ });
  const f = OUT + "collage-row.png"; const nm = await download(page, dl(), f);
  const gap = Number(await page.locator("input[type=range]").first().inputValue());
  const cell = Number(await page.locator("select").first().inputValue());
  const rowInfo = JSON.parse(py(`import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert("RGB"); w,h=im.size; gap=int(sys.argv[2]); cell=int(sys.argv[3])
centers=[im.getpixel((gap+i*(cell+gap)+cell//2, h//2)) for i in range(3)]
print(json.dumps({"size":im.size,"centers":centers,"gapPx":im.getpixel((gap//2,h//2)), "corner":im.getpixel((0,0))}))`, f, String(gap), String(cell)));
  log(nm === "collage.png" && rowInfo.size[0] === 3 * cell + 4 * gap && rowInfo.size[1] === cell + 2 * gap, `collage: One row size is exactly ${3 * cell + 4 * gap}x${cell + 2 * gap} (got ${rowInfo.size.join("x")})`);
  const isRed = (p) => p[0] > 170 && p[1] < 90 && p[2] < 90, isGreen = (p) => p[1] > 150 && p[0] < 90 && p[2] < 110, isBlue = (p) => p[2] > 170 && p[0] < 90 && p[1] < 110;
  log(isRed(rowInfo.centers[0]) && isGreen(rowInfo.centers[1]) && isBlue(rowInfo.centers[2]), `collage: cells are red, green, blue in upload order (${JSON.stringify(rowInfo.centers)})`);
  const near = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 12);
  log(near(rowInfo.corner, [15, 23, 42]), `collage: background colour #0f172a fills the margin (${JSON.stringify(rowInfo.corner)})`);
  await page.getByRole("button", { name: "Move photo 1 later" }).click();
  await download(page, dl(), OUT + "collage-moved.png");
  const moved = JSON.parse(py(`import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert("RGB"); w,h=im.size; gap=int(sys.argv[2]); cell=int(sys.argv[3])
print(json.dumps([im.getpixel((gap+i*(cell+gap)+cell//2, h//2)) for i in range(3)]))`, OUT + "collage-moved.png", String(gap), String(cell)));
  log(isGreen(moved[0]) && isRed(moved[1]) && isBlue(moved[2]), `collage: 'Move photo 1 later' swaps red and green (${JSON.stringify(moved)})`);
  await page.getByRole("button", { name: "One column" }).click();
  await download(page, dl(), OUT + "collage-col.png");
  const col = JSON.parse(py(`import sys,json
from PIL import Image
print(json.dumps(Image.open(sys.argv[1]).size))`, OUT + "collage-col.png"));
  log(col[1] > col[0] && col[1] === 3 * cell + 4 * gap, `collage: One column is ${col.join("x")} (taller than wide)`);
  await page.getByRole("button", { name: "Remove photo 3" }).click(); await page.getByRole("button", { name: "Remove photo 2" }).click();
  log(/at least one more photo/i.test(await page.locator("main").innerText()) && (await dl().count()) === 0, "collage: with a single photo the download is withheld and the tool says to add one more");
  await page.getByRole("button", { name: "Remove all photos" }).click();
  await page.locator("input[type=file]").first().setInputFiles([FIX + "red.png", FIX + "corrupt.png", FIX + "green.png"]); await page.waitForTimeout(1000);
  const t = await page.locator("main").innerText();
  log(!/undefined|NaN|\[object/.test(t), "collage: a corrupt image among valid ones does not break the page");
  await page.close();
}

// =============================================================== Video slideshow maker (real MediaRecorder; output read by ffprobe/ffmpeg)
{
  const page = await newPage();
  await go(page, "video-slideshow-maker");
  await page.locator("input[type=file]").first().setInputFiles([FIX + "red.png", FIX + "green.png"]);
  const build = page.getByRole("button", { name: "Build video" });
  const range = page.locator("input[type=range]").first();
  await range.evaluate((el) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, "1.5"); el.dispatchEvent(new Event("input", { bubbles: true })); });
  await build.click();
  const dlBtn = page.getByRole("button", { name: /Download slideshow\.webm/ });
  await dlBtn.waitFor({ timeout: 90000 });
  const f = OUT + "slideshow.webm"; await download(page, dlBtn, f);
  const pr = probe(f);
  const v = pr.streams.find((s) => s.codec_type === "video");
  const dur = parseFloat(pr.format.duration);
  log(!!v && /vp8|vp9|av1|h264/.test(v.codec_name), `slideshow: output has a video stream (${v && v.codec_name} ${v && v.width}x${v && v.height})`);
  log(dur > 2.2 && dur < 4.5, `slideshow: 2 slides x 1.5 s -> about 3 s (ffprobe duration ${dur.toFixed(2)} s)`);
  const frame = (t) => { const o = OUT + `frame${t}.png`; execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(t), "-i", f, "-frames:v", "1", o]); return JSON.parse(py(`import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert("RGB"); w,h=im.size
pix=[im.getpixel((w//2+dx,h//2+dy)) for dx in (-40,0,40) for dy in (-40,0,40)]
print(json.dumps([sum(p[i] for p in pix)//9 for i in range(3)]))`, o)); };
  const early = frame(0.5), late = frame(dur - 0.5);
  log(early[0] > early[1] + 60 && early[0] > early[2] + 60, `slideshow: first slide is red (${JSON.stringify(early)})`);
  log(late[1] > late[0] + 60 && late[1] > late[2] + 30, `slideshow: last slide is green (${JSON.stringify(late)})`);
  log(!pr.streams.some((s) => s.codec_type === "audio"), "slideshow: without music the file has no audio stream");
  // with music
  await page.getByRole("button", { name: "Choose an audio file" }).waitFor();
  await page.locator("input[type=file][accept^='audio']").setInputFiles(FIX + "tone2s.wav");
  await build.click();
  await dlBtn.waitFor({ timeout: 90000 });
  await download(page, dlBtn, OUT + "slideshow-audio.webm");
  const pa = probe(OUT + "slideshow-audio.webm");
  log(pa.streams.some((s) => s.codec_type === "audio"), "slideshow: with a music file the output contains an audio stream (" + pa.streams.map((s) => s.codec_name).join("+") + ")");
  // too many/oversized or unreadable images
  await page.locator("input[type=file]").first().setInputFiles(FIX + "corrupt.png"); await page.waitForTimeout(800);
  log(!/undefined|NaN|\[object/.test(await page.locator("main").innerText()), "slideshow: a corrupt image does not break the page");
  await page.close();
}

// =============================================================== Screen recorder (capture source is synthetic; the recording pipeline is real)
{
  const mockCtx = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block", viewport: { width: 1200, height: 900 } });
  await mockCtx.addInitScript(() => {
    // Real screen capture needs a person to pick a screen, which no automated browser can do. This stand-in produces a
    // genuine MediaStream (animated canvas) so that MediaRecorder, stop, blob creation and download are all exercised for real.
    window.__captureMode = "ok";
    navigator.mediaDevices.getDisplayMedia = async () => {
      if (window.__captureMode === "denied") throw new DOMException("Permission denied", "NotAllowedError");
      const c = document.createElement("canvas"); c.width = 320; c.height = 240; const g = c.getContext("2d"); let n = 0;
      setInterval(() => { g.fillStyle = n % 30 < 15 ? "#e00" : "#00e"; g.fillRect(0, 0, 320, 240); g.fillStyle = "#fff"; g.fillText(String(n++), 10, 20); }, 33);
      return c.captureStream(30);
    };
  });
  const page = await newPage(mockCtx);
  await go(page, "screen-recorder");
  const start = page.getByRole("button", { name: "Start recording" });
  window_denied: {
    await page.evaluate(() => { window.__captureMode = "denied"; });
    await start.click();
    await page.locator("p, div").filter({ hasText: /Couldn.t start screen recording|permission|denied/i }).first().waitFor({ timeout: 8000 });
    log(await start.isEnabled(), "recorder: permission denied -> clear message and the Start button is usable again");
  }
  await page.evaluate(() => { window.__captureMode = "ok"; });
  await start.click();
  const stop = page.getByRole("button", { name: /Stop/ });
  await stop.waitFor({ timeout: 8000 });
  await page.waitForTimeout(2500);
  await stop.click();
  const dl = page.getByRole("button", { name: /Download \.webm/ });
  await dl.waitFor({ timeout: 15000 });
  const f = OUT + "recording.webm"; const nm = await download(page, dl, f);
  const pr = probe(f); const v = pr.streams.find((s) => s.codec_type === "video");
  log(nm === "screen-recording.webm" && !!v, `recorder: file screen-recording.webm has a video stream (${v && v.codec_name})`);
  const o1 = OUT + "rec1.png", o2 = OUT + "rec2.png";
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "0.2", "-i", f, "-frames:v", "1", o1]); execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "0.8", "-i", f, "-frames:v", "1", o2]);
  const dims = py(`import sys
from PIL import Image
a=Image.open(sys.argv[1]).convert("RGB"); b=Image.open(sys.argv[2]).convert("RGB")
print(a.size, a.getpixel((300,200)), b.getpixel((300,200)))`, o1, o2);
  log(/\(320, 240\)/.test(dims), `recorder: recorded frames have the captured size 320x240 (${dims})`);
  // reuse: record again
  await page.getByRole("button", { name: /New recording|Record again|Discard/ }).first().click().catch(() => {});
  await start.waitFor({ timeout: 5000 });
  log(await start.isEnabled(), "recorder: the tool can be used again after a recording");
  await page.close();
  const bare = await newPage();
  await bare.addInitScript(() => { Object.defineProperty(navigator.mediaDevices, "getDisplayMedia", { value: undefined, configurable: true }); });
  await go(bare, "screen-recorder");
  log(/doesn.t support the screen-recording/i.test(await bare.locator("main").innerText()), "recorder: a browser without screen capture shows an explanation instead of a dead button");
  await mockCtx.close();
}

// =============================================================== Audio converter (real FFmpeg engine; output read by ffprobe)
{
  const page = await newPage();
  await go(page, "audio-converter");
  const pick = async (f) => {
    const again = page.getByRole("button", { name: "Choose another file" });
    if (await again.count()) await again.click();
    await page.locator("input[type=file]").setInputFiles(f);
  };
  const convertTo = async (fmt, src) => {
    await pick(src);
    await page.getByRole("button", { name: new RegExp("^"+fmt+"$","i") }).click();
    await page.getByRole("button", { name: new RegExp("^Convert to " + fmt) }).click();
    const dlBtn = page.getByRole("button", { name: new RegExp("Download converted\\." + fmt.toLowerCase()) });
    await dlBtn.waitFor({ timeout: 240000 });
    const f = OUT + "converted." + fmt.toLowerCase(); await download(page, dlBtn, f); return f;
  };
  const expect = { MP3: /mp3/, OGG: /vorbis|opus/, M4A: /aac/, WAV: /pcm_s16le/ };
  for (const fmt of ["MP3", "OGG", "M4A"]) {
    const f = await convertTo(fmt, FIX + "tone2s.wav");
    const pr = probe(f); const a = pr.streams.find((s) => s.codec_type === "audio"); const d = parseFloat(pr.format.duration);
    log(!!a && expect[fmt].test(a.codec_name) && Math.abs(d - 2) < 0.3, `audio converter: WAV -> ${fmt} gives codec ${a && a.codec_name}, duration ${d.toFixed(2)} s (source 2.0 s)`);
    const rms = JSON.parse(py(`import sys,json,subprocess
r=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-f","s16le","-ac","1","-ar","16000","-"],capture_output=True).stdout
import struct,math
n=len(r)//2; s=struct.unpack("<%dh"%n,r[:n*2]); print(json.dumps(math.sqrt(sum(x*x for x in s)/max(n,1))/32768))`, f));
    log(rms > 0.05, `audio converter: ${fmt} output is not silent (RMS ${rms.toFixed(3)})`);
  }
  // convert the MP3 back to WAV: a second, repeated use, with a different input type
  const w = await convertTo("WAV", OUT + "converted.mp3");
  const pw = probe(w); log(pw.streams.some((s) => /pcm_s16le/.test(s.codec_name)), "audio converter: MP3 -> WAV works as a second run on the same page (repeated use)");
  // failure recovery
  await pick(FIX + "not-audio.wav");
  await page.getByRole("button", { name: /^mp3$/i }).click();
  await page.getByRole("button", { name: /^Convert to MP3/ }).click();
  await page.locator("p.text-red-400").first().waitFor({ timeout: 120000 });
  log(/couldn.t convert|try a different/i.test(await page.locator("p.text-red-400").first().innerText()) && (await page.getByRole("button", { name: /Download converted/ }).count()) === 0, "audio converter: a file that is not audio gives a clear error and no download");
  const f2 = await convertTo("MP3", FIX + "tone2s.wav");
  log(fs.statSync(f2).size > 1000, "audio converter: after the failure, a valid file converts normally (recovery without reloading)");
  await page.close();
}

// =============================================================== Audio noise remover (Web Audio; output measured with Python)
{
  const page = await newPage();
  await go(page, "audio-noise-remover");
  const dl = page.getByRole("button", { name: /Download enhanced-audio\.wav/ });
  const measure = (file) => JSON.parse(py(`import sys,json,wave,struct,math
w=wave.open(sys.argv[1]); sr=w.getframerate(); ch=w.getnchannels(); n=w.getnframes(); raw=w.readframes(n); w.close()
s=struct.unpack("<%dh"%(len(raw)//2),raw)
if ch>1: s=s[::ch]
rms=lambda a: math.sqrt(sum(x*x for x in a)/max(len(a),1))/32768
print(json.dumps({"sr":sr,"ch":ch,"dur":n/sr,"noise":rms(s[int(sr*0.1):int(sr*0.9)]),"tone":rms(s[int(sr*1.1):int(sr*1.9)]), "peak":max(abs(x) for x in s)/32768}))`, file));
  const db = (x) => 20 * Math.log10(x);
  const setStrength = (v) => page.locator("input[type=range]").evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v)); el.dispatchEvent(new Event("input", { bubbles: true })); }, v);
  const runAt = async (strength, name) => {
    await page.getByRole("button", { name: "Choose another file" }).click().catch(() => {});
    await page.locator("input[type=file]").setInputFiles(FIX + "noise-then-tone.wav");
    await setStrength(strength);
    await page.getByRole("button", { name: /Enhance audio|Process again/ }).click();
    await dl.waitFor({ timeout: 60000 });
    const f = OUT + name; await download(page, dl, f); return measure(f);
  };
  const gateOff = await runAt(0, "enhanced-s0.wav"), mid = await runAt(0.6, "enhanced-s60.wav"), max = await runAt(0.95, "enhanced-s95.wav");
  log(Math.abs(mid.dur - 2) < 0.1 && mid.ch >= 1, `noise remover: output is a valid WAV of the same length (${mid.dur.toFixed(2)} s, ${mid.sr} Hz, ${mid.ch} ch)`);
  // The tool also compresses and then normalises, so absolute levels move. Hiss relative to the tone (scale-free) is the yardstick,
  // and the gate's own effect is the difference between "gate off" (strength 0) and the chosen strength.
  const ratio = (o) => db(o.noise / o.tone);
  const gain60 = ratio(gateOff) - ratio(mid), gain95 = ratio(gateOff) - ratio(max);
  log(gain60 > 6, `noise remover: strength 60% puts the hiss ${gain60.toFixed(1)} dB further below the tone than with the gate off`);
  log(gain95 > gain60 + 6 && gain95 > 12, `noise remover: strength 95% does more (${gain95.toFixed(1)} dB) - the slider has a real, graded effect`);
  log(mid.tone > 0.1 && mid.peak <= 0.97, `noise remover: tone survives and nothing clips (tone RMS ${mid.tone.toFixed(3)}, peak ${mid.peak.toFixed(2)})`);
  console.log(`  INFO noise remover: overall hiss-to-tone ratio, gate off ${db(gateOff.noise / gateOff.tone).toFixed(1)} dB, 60% ${db(mid.noise / mid.tone).toFixed(1)} dB, 95% ${db(max.noise / max.tone).toFixed(1)} dB (input -35.7 dB; the compressor narrows dynamic range, documented as a limitation)`);
  // silent input must not produce NaN / noise / crash
  await page.getByRole("button", { name: "Choose another file" }).click();
  await page.locator("input[type=file]").setInputFiles(FIX + "silence1s.wav");
  await page.getByRole("button", { name: "Enhance audio" }).click();
  await dl.waitFor({ timeout: 60000 }); await download(page, dl, OUT + "enhanced-silence.wav");
  const sil = measure(OUT + "enhanced-silence.wav");
  log(sil.peak === 0 && Math.abs(sil.dur - 1) < 0.1, `noise remover: silence in -> silence out (peak ${sil.peak})`);
  await page.getByRole("button", { name: "Choose another file" }).click();
  await page.locator("input[type=file]").setInputFiles(FIX + "not-audio.wav");
  await page.getByRole("button", { name: "Enhance audio" }).click();
  await page.locator("p.text-red-400, p[role=alert]").first().waitFor({ timeout: 20000 });
  log((await dl.count()) === 0, "noise remover: a file that is not audio gives an error and no download");
  await page.close();
}

// =============================================================== Audio transcriber and background remover: the models live on third-party hosts
// The sandbox cannot reach them (see SKIPPED-CAPABILITIES). What can be verified without them is verified here.
for (const [slug, fixture, action, label] of [["audio-transcriber", "tone2s.wav", "Transcribe", "transcriber"], ["background-remover", "pattern.png", "Remove background", "background remover"]]) {
  const page = await newPage();
  await ctx.route(/cdn\.jsdelivr\.net|huggingface\.co|staticimgly\.com|hf\.co/, (r) => r.abort("failed")); // simulate the library/model host being unreachable
  await go(page, slug);
  const bad = slug === "audio-transcriber" ? "pattern.png" : "not-audio.wav";
  await page.locator("input[type=file]").setInputFiles(FIX + bad);
  const rej = page.getByRole("alert").filter({ hasText: /is not (an image|an audio file)/ });
  await rej.waitFor({ timeout: 5000 });
  log((await page.getByRole("button", { name: action }).count()) === 0, `${label}: a wrong-type file is refused with a reason ("${(await rej.innerText()).slice(0, 60)}") and never reaches the model`);
  await page.locator("input[type=file]").setInputFiles(FIX + fixture);
  const btn = page.getByRole("button", { name: action });
  await btn.waitFor({ timeout: 8000 });
  await btn.click();
  await page.locator("p.text-red-400, p[role=alert]").filter({ hasText: /\w{5}/ }).first().waitFor({ timeout: 90000 });
  const err = await page.locator("p.text-red-400, p[role=alert]").filter({ hasText: /\w{5}/ }).first().innerText();
  log(/couldn.t|could not|failed|connection|try again|offline|network/i.test(err) && (await btn.isEnabled()), `${label}: model/library host unreachable -> "${err.slice(0, 70)}" and the button is usable again (retry)`);
  await ctx.unroute(/cdn\.jsdelivr\.net|huggingface\.co|staticimgly\.com|hf\.co/);
  await page.close();
}

log(errors.length === 0, `media suite: no uncaught page errors (${errors.slice(0, 3).join(" | ")})`);
log(csp.length === 0, `media suite: zero Content-Security-Policy violations across all media tools (${csp.slice(0, 2).join(" | ")})`);
console.log(`\n${total - failures}/${total} passed (media suite)`);
fs.writeFileSync("test-logs/media-partA.json", JSON.stringify({ total, failures, errors, csp }));
await browser.close();
process.exit(failures ? 1 : 0);
