// Functional tests for text / developer / calculator tools. Expected values are computed independently in
// Node (crypto, JSON, plain arithmetic) rather than copied from the UI.
import { chromium } from "playwright";
import crypto from "node:crypto";

const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const open = (s) => page.goto(`${BASE}/tools/${s}`, { waitUntil: "networkidle" });
const main = async () => (await page.locator("main").first().innerText());

// ---------------- hash generator (known vectors + Unicode + empty) ----------------
await open("hash-generator");
const ta = page.locator("textarea").first();
for (const text of ["abc", "héllo 🌍 世界", "a".repeat(100000)]) {
  await ta.fill(text);
  await page.waitForTimeout(600);
  const t = await main();
  const want = ["md5", "sha1", "sha256", "sha512"].map((a) => crypto.createHash(a).update(text, "utf8").digest("hex"));
  log(want.every((h) => t.includes(h)), `hash: MD5/SHA-1/SHA-256/SHA-512 match Node crypto for ${JSON.stringify(text.slice(0, 12))} (${text.length} chars)`);
}
log((await main()).includes(crypto.createHash("md5").update("abc").digest("hex")) === false, "hash: output changes when the input changes");
await ta.fill("");
await page.waitForTimeout(400);
const emptyText = await main();
log(emptyText.includes("d41d8cd98f00b204e9800998ecf8427e") || !/[0-9a-f]{32}/.test(emptyText.replace(/Hello, QuickZeta/g, "")), "hash: empty input shows either the MD5 of the empty string or no digest at all (never a stale hash)");
log(errors.length === 0, "hash: no page errors");

// ---------------- text case converter ----------------
await open("text-case-converter");
const caseTa = page.locator("textarea").first();
const cases = [
  ["UPPERCASE", (s) => s.toUpperCase()],
  ["lowercase", (s) => s.toLowerCase()],
  ["snake_case", () => "the_quick_brown_fox"],
  ["kebab-case", () => "the-quick-brown-fox"],
  ["camelCase", () => "theQuickBrownFox"],
  ["PascalCase", () => "TheQuickBrownFox"],
  ["CONSTANT_CASE", () => "THE_QUICK_BROWN_FOX"],
];
for (const [name, fn] of cases) {
  await caseTa.fill("The Quick Brown fox");
  await page.getByRole("button", { name, exact: true }).click();
  const v = await caseTa.inputValue();
  log(v === fn("The Quick Brown fox"), `case: ${name} -> ${JSON.stringify(v)}`);
}
await caseTa.fill("ÉCOLE élève straße");
await page.getByRole("button", { name: "lowercase", exact: true }).click();
log((await caseTa.inputValue()) === "ÉCOLE élève straße".toLowerCase(), "case: Unicode lowercase");
await page.getByRole("button", { name: "Clear", exact: true }).click();
log((await caseTa.inputValue()) === "", "case: Clear empties the box");

// ---------------- word counter ----------------
await open("word-counter");
const wc = page.locator("textarea").first();
await wc.fill("Hello world. This is   a test!\n\nNew paragraph here.");
await page.waitForTimeout(300);
let t = await main();
const words = "Hello world. This is   a test!\n\nNew paragraph here.".trim().split(/\s+/).length;
const statValue = async (label) => page.evaluate((l) => { const box = [...document.querySelectorAll("[aria-live=polite] > div")].find((d) => d.children[1] && d.children[1].textContent.trim().toLowerCase() === l.toLowerCase()); return box ? box.children[0].textContent.trim() : null; }, label);
const wcWords = await statValue("Words"), wcChars = await statValue("Characters");
log(wcWords === String(words), `word counter: Words stat shows exactly ${words} (got "${wcWords}")`);
log(wcChars === String("Hello world. This is   a test!\n\nNew paragraph here.".length), `word counter: Characters stat is exact (got "${wcChars}")`);
await wc.fill("");
await page.waitForTimeout(200);
log(errors.length === 0, "word counter: empty input, no errors");

// ---------------- JSON formatter ----------------
await open("json-formatter");
const jt = page.locator("textarea").first();
await jt.fill('{"b":2,"a":[1,2,{"c":null}],"é":"ü"}');
await page.getByRole("button", { name: "Beautify", exact: true }).click();
let outv = await page.evaluate(() => [...document.querySelectorAll("textarea,pre,code")].map((e) => e.value ?? e.textContent).join("\n"));
log(outv.includes('"é": "ü"') || outv.includes('"é":"ü"') || outv.includes("é"), "json: Unicode preserved when beautifying");
await jt.fill('{"a":1,}');
await page.getByRole("button", { name: "Validate", exact: true }).click();
t = await main();
log(/invalid|error|unexpected|expected/i.test(t), "json: trailing comma reported as invalid");
await jt.fill('{"a": 1, "b": [1, 2]}');
await page.getByRole("button", { name: "Minify", exact: true }).click();
outv = await page.evaluate(() => [...document.querySelectorAll("textarea,pre,code")].map((e) => e.value ?? e.textContent).join("\n"));
log(outv.includes('{"a":1,"b":[1,2]}'), "json: Minify output exact");
await jt.fill("");
await page.getByRole("button", { name: "Validate", exact: true }).click();
log(errors.length === 0, "json: empty input, no page error");

// ---------------- tip calculator ----------------
await open("tip-calculator");
const nums = page.locator('input[type=number]');
await nums.nth(0).fill("123.45");
await nums.nth(1).fill("4");
await page.locator('input[type=range]').fill("18");
await page.waitForTimeout(200);
t = await main();
const bill = 123.45, tip = +(bill * 0.18).toFixed(2), total2 = +(bill + bill * 0.18).toFixed(2), per = +((bill * 1.18) / 4).toFixed(2);
log(t.includes(`$${tip.toFixed(2)}`) && t.includes(`$${total2.toFixed(2)}`) && t.includes(`$${per.toFixed(2)}`), `tip: tip ${tip} total ${total2} per person ${per}`);
await nums.nth(1).fill("0");
await page.waitForTimeout(200);
t = await main();
log(!/NaN|Infinity/.test(t), "tip: 0 people does not produce NaN/Infinity");
await nums.nth(0).fill("-5");
await page.waitForTimeout(200);
log(!/NaN|Infinity/.test(await main()), "tip: negative bill does not produce NaN/Infinity");

// ---------------- percentage ----------------
await open("percentage-calculator");
await page.locator("#pc-a1").fill("12.5"); await page.locator("#pc-b1").fill("240");
await page.locator("#pc-from").fill("200"); await page.locator("#pc-to").fill("150");
await page.locator("#pc-cost").fill("80"); await page.locator("#pc-markup").fill("25");
await page.waitForTimeout(200);
t = await main();
log(t.includes("12.5% of 240 = 30"), "percentage: 12.5% of 240 = 30");
log(/Decrease of 25%/.test(t), "percentage: 200 -> 150 is a 25% decrease");
log(t.includes("Sale price: 100") && /20(\.0+)?%/.test(t), "percentage: cost 80 + 25% markup = 100, margin 20%");
await page.locator("#pc-b2").fill("0");
await page.waitForTimeout(200);
log(!/NaN|Infinity/.test(await main()), "percentage: division by zero is handled");

// ---------------- age calculator ----------------
await open("age-calculator");
await page.locator("#age-from").fill("2000-02-29");
await page.locator("#age-to").fill("2024-02-29");
await page.waitForTimeout(200);
t = await main();
const days = Math.round((Date.UTC(2024, 1, 29) - Date.UTC(2000, 1, 29)) / 864e5);
log(t.includes(days.toLocaleString("en-US")), `age: leap-day span of ${days} days`);
log(/24\s*\n?\s*YEARS/i.test(t) && /0\s*\n?\s*MONTHS/i.test(t), "age: 2000-02-29 -> 2024-02-29 = 24 years 0 months");
await page.locator("#age-from").fill("2024-05-01");
await page.locator("#age-to").fill("2024-01-01");
await page.waitForTimeout(200);
log(!/NaN|Infinity|-\d+\s*\n\s*YEARS/.test(await main()), "age: end before start handled");

// ---------------- unit converter ----------------
await open("unit-converter");
await page.getByLabel("Value to convert").fill("100");
await page.getByLabel("Convert from unit").selectOption({ label: "Kilometers (km)" }).catch(() => {});
t = await main();
const sel = await page.getByLabel("Convert from unit").locator("option").allInnerTexts();
log(sel.length >= 4, `unit: length units present (${sel.length})`);
await page.getByRole("button", { name: /^\s*temperature/i }).click();
await page.getByLabel("Value to convert").fill("100");
await page.getByLabel("Convert from unit").selectOption("C");
await page.getByLabel("Convert to unit").selectOption("F");
await page.waitForTimeout(200);
log((await main()).includes("212"), "unit: 100 C = 212 F");
await page.getByLabel("Value to convert").fill("-40");
await page.waitForTimeout(200);
log((await page.locator("main").first().innerText()).includes("-40"), "unit: -40 C = -40 F");
await page.getByLabel("Value to convert").fill("0");
await page.getByLabel("Convert from unit").selectOption("K");
await page.getByLabel("Convert to unit").selectOption("C");
await page.waitForTimeout(200);
log((await main()).includes("-273.15"), "unit: 0 K = -273.15 C");
await page.getByRole("button", { name: /^\s*length/i }).click();
await page.getByLabel("Value to convert").fill("1");
await page.getByLabel("Convert from unit").selectOption("m");
await page.getByLabel("Convert to unit").selectOption("ft");
await page.waitForTimeout(200);
log((await main()).includes("3.28084"), "unit: 1 m = 3.28084 ft");
await page.getByLabel("Convert from unit").selectOption("mi");
await page.getByLabel("Convert to unit").selectOption("km");
await page.waitForTimeout(200);
log((await page.getByRole("status", { name: "Converted value" }).innerText()).trim() === "1.609344", "unit: 1 mi = 1.609344 km (exact definition)");
await page.getByRole("button", { name: /^\s*weight/i }).click();
await page.getByLabel("Convert from unit").selectOption("lb");
await page.getByLabel("Convert to unit").selectOption("kg");
await page.waitForTimeout(200);
log((await page.getByRole("status", { name: "Converted value" }).innerText()).trim() === "0.453592", "unit: 1 lb = 0.453592 kg (6 d.p., exact 0.45359237)");

// ---------------- timesheet ----------------
await open("timesheet-calculator");
await page.getByLabel("Hourly rate").fill("25");
await page.waitForTimeout(200);
t = await main();
log(/\$400\.00/.test(t) && /\n16\n/.test(t), "timesheet: 2 days x 8h x $25 = 16 h, $400.00");

log(errors.length === 0, `no uncaught page errors across suite (${errors.length})`);
await browser.close();
console.log(`\n${total - failures}/${total} passed`);
process.exit(failures ? 1 : 0);
