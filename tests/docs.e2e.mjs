// Invoice / quote / receipt / proposal / contract: exact totals (computed independently with decimal strings), print hook, no hydration errors.
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await (await browser.newContext()).newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.addInitScript(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
const text = async () => (await page.locator("main").innerText());

for (const [slug, taxLabel, sub, tax, tot] of [["invoice-generator", "Tax rate (%)", "910.00", "75.08", "985.08"], ["quote-builder", "Tax rate (%)", "1,850.00", "152.63", "2,002.63"]]) {
  await page.goto(`${BASE}/tools/${slug}`, { waitUntil: "networkidle" });
  let t = await text();
  log(t.includes(`$${sub}`), `${slug}: default items give subtotal $${sub}`);
  await page.getByLabel(taxLabel).fill("8.25");
  t = await text();
  log(t.includes(`$${tax}`) && t.includes(`$${tot}`), `${slug}: 8.25% tax on ${sub} = $${tax}, total $${tot} (half-up, exact)`);
  // second line item: qty 3 x 19.995 -> 59.99 ; first item cleared
  const qty = page.getByLabel("Quantity").or(page.getByLabel("Qty")).or(page.locator('input[placeholder="Qty"]'));
  const rate = page.locator('input[placeholder="Rate"], input[aria-label="Rate"]');
  await qty.nth(0).fill("3"); await rate.nth(0).fill("19.995");
  await qty.nth(1).fill("0"); await rate.nth(1).fill("0");
  await page.getByLabel(taxLabel).fill("0");
  t = await text();
  log(t.includes("$59.99"), `${slug}: 3 x 19.995 = $59.99 (no float error)`);
  await qty.nth(0).fill(""); await rate.nth(0).fill("abc").catch(() => {});
  t = await text();
  log(!/NaN|Infinity|undefined/.test(t), `${slug}: empty qty / non-numeric rate never shows NaN`);
  await qty.nth(0).fill("1000000"); await rate.nth(0).fill("999999.99");
  t = await text();
  log(t.includes("$999,999,990,000.00"), `${slug}: 1,000,000 x 999,999.99 = $999,999,990,000.00 exactly`);
  await page.getByRole("button", { name: /print|save as pdf/i }).first().click();
  log((await page.evaluate(() => window.__printed)) === 1, `${slug}: Print / Save as PDF calls window.print once`);
  // currency switch
  await page.getByLabel("Currency").selectOption("€");
  log((await text()).includes("€999,999,990,000.00"), `${slug}: currency symbol switches to €`);
}

await page.goto(`${BASE}/tools/receipt-generator`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /add item|add line/i }).first().click();
const amt = page.locator('input[aria-label="Amount"], input[placeholder="Amount"]');
const n = await amt.count();
for (let i = 0; i < n; i++) await amt.nth(i).fill(i === 0 ? "0.1" : "0.2");
log((await text()).includes("$0.30"), `receipt: 0.1 + 0.2 = $0.30 (${n} lines)`);

await page.goto(`${BASE}/tools/proposal-builder`, { waitUntil: "networkidle" });
const pamt = page.locator('input[aria-label="Amount"], input[placeholder="Amount"]');
const pn = await pamt.count();
for (let i = 0; i < pn; i++) await pamt.nth(i).fill(i === 0 ? "1200.55" : "99.45");
log((await text()).includes("$1,300.00") || (await text()).includes("1,300.00"), `proposal: 1200.55 + 99.45 = 1,300.00 (${pn} lines)`);

await page.goto(`${BASE}/tools/contract-template-kit`, { waitUntil: "networkidle" });
log(/Services|Payment|Term/.test(await text()), "contract: sections render");
await page.getByRole("button", { name: /print|save as pdf/i }).first().click();
log((await page.evaluate(() => window.__printed)) === 1, "contract: print hook fires");

log(errors.length === 0, `no console/page errors incl. hydration (${errors.length}) ${errors.slice(0, 2)}`);
await browser.close();
console.log(`\n${total - failures}/${total} passed`);
process.exit(failures ? 1 : 0);
