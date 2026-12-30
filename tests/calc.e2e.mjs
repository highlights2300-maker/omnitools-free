// Calculators and business documents: edits, invalid input and monetary boundaries through the real UI (not only defaults).
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0;
const log = (ok, m) => { console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ serviceWorkers: "block" });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
const go = (slug) => page.goto(`${BASE}/tools/${slug}`, { waitUntil: "networkidle" });
const alerts = async () => (await page.locator("p[role=alert], div[role=alert], span[role=alert]").allInnerTexts()).filter((t) => t.trim());
const stat = async (label) => (await page.locator("div", { hasText: new RegExp("^" + label + "$", "i") }).last().locator("xpath=preceding-sibling::div[1]").innerText()).trim();
const fill = async (loc, v) => { await loc.fill(""); await loc.fill(v); };

// ---------------- Timesheet
await go("timesheet-calculator");
const rate = page.getByLabel("Hourly rate"); const hours = page.getByLabel("Hours worked");
log((await stat("Total hours")) === "16" && (await stat("Total pay")) === "$320.00", "timesheet default: 16 h, $320.00");
await fill(hours.nth(1), "-3");
log((await stat("Total hours")) === "—" && (await stat("Total pay")) === "—", "timesheet: negative hours -> totals hidden (v0.3.0 summed -3 and showed 100)");
log((await alerts()).some((t) => /cannot be negative/.test(t)), "timesheet: row error says hours cannot be negative");
await fill(hours.nth(1), "");
log((await stat("Total pay")) === "—" && (await alerts()).some((t) => /empty/.test(t)), "timesheet: blank hours is an error, not a silent 0");
await fill(hours.nth(1), "25");
log((await alerts()).some((t) => /more than 24/.test(t)), "timesheet: 25 h in a day rejected");
await fill(hours.nth(1), "0.1"); await fill(hours.nth(0), "0.2"); await fill(rate, "10");
log((await stat("Total hours")) === "0.3" && (await stat("Total pay")) === "$3.00", "timesheet: 0.1 + 0.2 h at 10 = exactly 0.3 h, $3.00");
await fill(rate, "-20");
log((await stat("Total pay")) === "—" && (await alerts()).some((t) => /rate.*negative/i.test(t)), "timesheet: negative rate rejected");
await fill(rate, "1000001");
log((await stat("Total pay")) === "—" && (await alerts()).some((t) => /too large/.test(t)), "timesheet: rate above the limit rejected with the limit named");
await fill(rate, "1000000"); await fill(hours.nth(0), "24"); await fill(hours.nth(1), "24");
log((await stat("Total pay")) === "$48,000,000.00", "timesheet: boundary 48 h x 1,000,000 = $48,000,000.00 exactly (got " + (await stat("Total pay")) + ")");
await fill(rate, "20.005"); await fill(hours.nth(0), "1"); await fill(hours.nth(1), "0");
log((await stat("Total pay")) === "$20.01", "timesheet: 1 h at 20.005 rounds half up to $20.01 (got " + (await stat("Total pay")) + ")");
// retry / recovery: invalid -> valid again
await fill(hours.nth(0), "abc").catch(() => {});
await fill(hours.nth(0), "8"); await fill(rate, "20");
log((await stat("Total pay")) === "$160.00" && (await alerts()).filter((t) => !/^$/.test(t)).length === 0, "timesheet: after fixing every field the totals come back and no error remains");

// ---------------- Tip
await go("tip-calculator");
const bill = page.getByLabel("Bill amount"); const people = page.getByLabel("Number of people");
log((await stat("Total")) === "$57.50" && (await stat("Tip")) === "$7.50", "tip default: $7.50 tip, $57.50 total");
await fill(bill, "-5"); log((await stat("Total")) === "—" && (await alerts()).some((t) => /cannot be negative/.test(t)), "tip: negative bill rejected");
await fill(bill, "100"); await fill(people, "3");
log((await stat("Per person")) === "$38.33" && /does not divide evenly/.test(await page.locator("body").innerText()), "tip: $115 / 3 = $38.33 with the leftover cent explained");
for (const bad of ["0", "-2", "1.5", ""]) { await fill(people, bad); log((await stat("Per person")) === "—", `tip: ${JSON.stringify(bad)} people -> no result`); }
await fill(people, "1001"); log((await alerts()).some((t) => /too large/.test(t)), "tip: 1001 people over the limit");
await fill(bill, "1000000000"); await fill(people, "1000");
log((await stat("Total")) !== "—", "tip: boundary bill 1,000,000,000 and 1000 people still calculates (" + (await stat("Total")) + ")");

// ---------------- Percentage
await go("percentage-calculator");
const body = () => page.locator("main").innerText();
await fill(page.locator("#pc-a1"), "8.25"); await fill(page.locator("#pc-b1"), "910");
log(/= 75\.08/.test(await body()), "percentage: 8.25% of 910 = 75.08 (floats give 75.07)");
await fill(page.locator("#pc-b2"), "0"); log(/can't be zero/i.test(await body()), "percentage: dividing by zero explained");
await fill(page.locator("#pc-a1"), "1e5"); log(/e-notation/.test(await body()), "percentage: 1e5 rejected with an explanation");
await fill(page.locator("#pc-a1"), "1e999"); log(/empty or not a valid number/.test(await body()), "percentage: 1e999 (browser reports it as invalid) rejected");
log(!/Infinity|NaN/.test(await body()), "percentage: page never shows Infinity or NaN");
await fill(page.locator("#pc-a1"), "-5"); await fill(page.locator("#pc-b1"), "200"); log(/= -10\.00/.test(await body()), "percentage: negative percent is allowed and exact (-5% of 200 = -10.00)");
await fill(page.locator("#pc-from"), "0"); log(/from 0/.test(await body()), "percentage: change from 0 explained");

// ---------------- Business documents
for (const slug of ["invoice-generator", "quote-builder"]) {
  await go(slug);
  const qty = page.locator('input[placeholder="Qty"], input[aria-label="Quantity"]').first();
  const rt = page.locator('input[placeholder="Rate"], input[aria-label="Rate"]').first();
  const tax = page.getByLabel("Tax rate (%)");
  const printBtn = page.getByRole("button", { name: /print/i });
  while ((await page.getByRole("button", { name: "Remove item" }).count()) > 1) await page.getByRole("button", { name: "Remove item" }).last().click();
  await fill(rt, "910"); await fill(qty, "1"); await fill(tax, "8.25");
  const txt = async () => (await page.locator("body").innerText());
  log(/75\.08/.test(await txt()) && /985\.08/.test(await txt()), `${slug}: 910 + 8.25% tax = tax 75.08, total 985.08`);
  await fill(qty, "-2");
  log(/Totals are hidden/.test(await txt()) && await printBtn.isDisabled(), `${slug}: negative quantity -> totals hidden and print disabled`);
  await fill(qty, "1"); await fill(rt, "1e3");
  log((await alerts()).some((t) => /e-notation/.test(t)), `${slug}: e-notation rate rejected`);
  await fill(rt, "1000000000.01"); log((await alerts()).some((t) => /too large/.test(t)), `${slug}: rate over the limit rejected`);
  await fill(rt, "10"); await fill(tax, "101"); log((await alerts()).some((t) => /more than 100%/.test(t)) && await printBtn.isDisabled(), `${slug}: tax over 100% rejected`);
  await fill(tax, "-1"); log((await alerts()).some((t) => /negative/.test(t)), `${slug}: negative tax rejected`);
  await fill(tax, "0"); await fill(qty, "1000000"); await fill(rt, "1000000000");
  log(/1,000,000,000,000,000\.00/.test(await txt()), `${slug}: boundary 1,000,000 x 1,000,000,000 = 1,000,000,000,000,000.00 exactly`);
  await fill(qty, "1"); await fill(rt, "10");
  log(!(await printBtn.isDisabled()) && (await alerts()).length === 0, `${slug}: after fixing everything totals return and print is enabled again`);
}
for (const [slug, label] of [["receipt-generator", "Amount"], ["proposal-builder", "Amount"]]) {
  await go(slug);
  const amt = page.getByLabel(label).first(); const printBtn = page.getByRole("button", { name: /print/i });
  await fill(amt, "-10"); log(/Totals are hidden/.test(await page.locator("body").innerText()) && await printBtn.isDisabled(), `${slug}: negative amount blocks the total and print`);
  await fill(amt, "1e5"); log((await alerts()).some((t) => /e-notation/.test(t)), `${slug}: e-notation rejected`);
  await fill(amt, "1000000000000"); log(/1,000,000,000,000\.00/.test(await page.locator("body").innerText()), `${slug}: boundary amount shown exactly`);
  await fill(amt, "1000000000001"); log(await printBtn.isDisabled(), `${slug}: amount over the limit blocks print`);
  await fill(amt, "25.50"); log(!(await printBtn.isDisabled()), `${slug}: valid again`);
}

// ---------------- Unit converter / contract
await go("unit-converter");
const val = page.getByLabel("Value to convert");
await fill(val, "1"); log(/3\.28084/.test(await page.getByRole("status", { name: "Converted value" }).innerText()), "unit converter: 1 m = 3.28084 ft");
for (const [v, re] of [["", /empty or not a valid/], ["1e999", /empty or not a valid/], ["1e5", /e-notation/], ["1000000000001", /too large/]]) {
  await fill(val, v); log((await page.getByRole("status", { name: "Converted value" }).innerText()) === "—" && (await alerts()).some((t) => re.test(t)), `unit converter: ${JSON.stringify(v)} shows a reason, not 0 or Infinity`);
}
await page.getByRole("button", { name: "temperature" }).click(); await fill(val, "-300");
log((await alerts()).some((t) => /absolute zero/.test(t)), "unit converter: -300 C is below absolute zero");
await go("contract-template-kit");
const camt = page.getByLabel("Total amount");
await fill(camt, "-5"); log(/\[amount to be agreed\]/.test(await page.locator("body").innerText()) && (await alerts()).some((t) => /negative/.test(t)), "contract: negative fee is refused and left as a visible placeholder");
await fill(camt, "12345.6"); log(/12,345\.60/.test(await page.locator("body").innerText()), "contract: fee printed exactly with 2 decimals");
log(errors.length === 0, "no uncaught page errors " + errors.join("|").slice(0, 150));
await browser.close();
console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
