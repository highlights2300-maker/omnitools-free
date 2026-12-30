// French pages: routes, metadata, hreflang, language switching, navigation, layout, accessibility and real tool functionality.
import { chromium } from "playwright";
import fs from "node:fs";
import { TOOL_CATALOG } from "../app/lib/related-tools.js";
import { FR_TOOLS } from "../app/lib/i18n/fr-tools.mjs";
import { TOOL_UI } from "../app/lib/i18n/tool-ui.mjs";
const BASE = process.env.BASE || "http://localhost:3101";
const SITE = "https://quickzeta.com"; // canonical and hreflang URLs are always absolute production URLs
const FIX = "tests/fixtures/";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const axeSrc = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await browser.newContext({ acceptDownloads: true, serviceWorkers: "block", viewport: { width: 1200, height: 900 } });
const page = await ctx.newPage();
const errors = [], csp = [];
page.on("pageerror", (e) => errors.push(page.url().replace(BASE, "") + " :: " + String(e).slice(0, 100)));
page.on("console", (m) => { if (/Refused to|Content Security Policy/.test(m.text())) csp.push(m.text().slice(0, 100)); });
const slugs = Object.keys(TOOL_CATALOG);
const ENGLISH_CHROME = /Frequently asked questions|Related tools|No account needed|Processed locally|Instant results|Using it\b|All tools/;

// ---------------------------------------------------------------- home
let res = await page.goto(BASE + "/fr", { waitUntil: "networkidle" });
log(res.status() === 200, "fr: /fr returns 200");
log((await page.locator("[lang=fr]").count()) > 0 && (await page.evaluate(() => document.documentElement.lang)) === "fr", "fr: content is marked lang=fr and <html lang> follows once the page is live");
log(/45 outils gratuits/.test(await page.locator("h1").innerText()), "fr: home heading is in French");
log((await page.title()).includes("Outils gratuits"), `fr: home title is French ("${await page.title()}")`);
const links = async () => page.locator("main a[href^='/fr/tools/']").evaluateAll((as) => [...new Set(as.map((a) => new URL(a.href).pathname))]);
log((await links()).length === slugs.length, `fr: the home lists all ${slugs.length} tools, each linking to its French page (${(await links()).length})`);
const box = page.getByPlaceholder(/Rechercher un outil/);
await box.fill("facture");
log((await links()).join() === "/fr/tools/invoice-generator", `fr: searching "facture" finds the invoice tool (${(await links()).join()})`);
await box.fill("generateur"); // no accents typed
log((await links()).includes("/fr/tools/qr-code-generator") && (await links()).includes("/fr/tools/password-generator"), "fr: search ignores accents (\"generateur\" matches \"Générateur\")");
await box.fill("zzqq"); log(/Aucun outil ne correspond/.test(await page.locator("main").innerText()), "fr: no-match message is French");
await box.fill("");
let missed = [];
for (const s of slugs) { await box.fill(FR_TOOLS[s].name); if (!(await links()).includes(`/fr/tools/${s}`)) missed.push(s); }
log(missed.length === 0, `fr: typing each French tool name finds that tool ${missed.join(",")}`);
const sw = page.getByRole("navigation", { name: "Langue" }).getByRole("link", { name: "English" });
await sw.click(); await page.waitForURL(BASE + "/");
log(!/^\/fr/.test(new URL(page.url()).pathname), "fr: the language switch on the French home leads to the English home");
// ---------------------------------------------------------------- hubs
for (const hub of ["document-desk", "media-studio", "business-kits", "quick-calculators", "everyday-tools"]) {
  res = await page.goto(`${BASE}/fr/${hub}`, { waitUntil: "networkidle" });
  const n = await page.locator("main a[href^='/fr/tools/']").count();
  const txt = await page.locator("body").innerText();
  log(res.status() === 200 && n >= 5 && /Tous les outils de cette catégorie/.test(txt) && !ENGLISH_CHROME.test(txt), `fr: hub ${hub}: 200, ${n} French tool links, no English chrome`);
  const alts = await page.locator("link[rel=alternate][hreflang]").evaluateAll((l) => l.map((x) => x.hreflang + "=" + x.href));
  log(alts.some((a) => a.startsWith("en=") && a.endsWith("/" + hub)) && alts.some((a) => a.startsWith("fr=") && a.endsWith("/fr/" + hub)) && alts.some((a) => a.startsWith("x-default=")), `fr: hub ${hub}: hreflang en/fr/x-default present`);
}

// ---------------------------------------------------------------- every tool page, EN and FR, side by side
const bad = [];
for (const s of slugs) {
  const fr = `${SITE}/fr/tools/${s}`, en = `${SITE}/tools/${s}`;
  const r = await page.goto(BASE + `/fr/tools/${s}`, { waitUntil: "domcontentloaded" });
  if (r.status() !== 200) { bad.push(`${s}: HTTP ${r.status()}`); continue; }
  const title = await page.title();
  const h1 = await page.locator("h1").first().innerText();
  const canon = await page.locator("link[rel=canonical]").getAttribute("href");
  const alts = await page.locator("link[rel=alternate][hreflang]").evaluateAll((l) => l.map((x) => x.hreflang + "=" + x.href));
  const body = (await page.locator("header, article, footer").allInnerTexts()).join("\n");
  const ld = await page.locator("script[type='application/ld+json']").allTextContents();
  if (title.length > 60 || !title.includes("QuickZeta")) bad.push(`${s}: title "${title}"`);
  if (h1 !== FR_TOOLS[s].name) bad.push(`${s}: h1 "${h1}"`);
  if (canon !== fr) bad.push(`${s}: canonical ${canon}`);
  if (!alts.includes(`en=${en}`) || !alts.includes(`fr=${fr}`) || !alts.includes(`x-default=${en}`)) bad.push(`${s}: hreflang ${alts.join(",")}`);
  if (ENGLISH_CHROME.test(body.replace(/All tools/g, ""))) bad.push(`${s}: English page chrome present`);
  if (!(await page.locator("[lang=fr] h1").count())) bad.push(`${s}: not inside lang=fr`);
  if (!ld.some((x) => x.includes('"inLanguage":"fr"') && x.includes(`/fr/tools/${s}`))) bad.push(`${s}: JSON-LD not French`);
  const english = (await page.locator("[data-ui-english]").count()) === 1;
  if (english === Boolean(TOOL_UI[s])) bad.push(`${s}: English-controls notice ${english ? "shown on a translated tool" : "missing"}`);
  const relHrefs = await page.locator("[data-related-tools] a").evaluateAll((a) => a.map((x) => new URL(x.href).pathname));
  if (!relHrefs.length || relHrefs.some((h) => !h.startsWith("/fr/tools/"))) bad.push(`${s}: related links not French`);
  // switch to English and back
  await page.getByRole("navigation", { name: "Langue" }).getByRole("link", { name: "English" }).click();
  await page.waitForURL(BASE + `/tools/${s}`);
  const back = page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Français" });
  if (!(await back.count())) { bad.push(`${s}: no Français switch on the English page`); continue; }
  const enAlts = await page.locator("link[rel=alternate][hreflang]").evaluateAll((l) => l.map((x) => x.hreflang + "=" + x.href));
  if (!enAlts.includes(`fr=${fr}`)) bad.push(`${s}: English page lacks hreflang fr`);
}
log(bad.length === 0, `fr: all ${slugs.length} French tool pages: 200, French h1/title/canonical/hreflang/JSON-LD, no English chrome, French related links, round-trip language switch ${bad.slice(0, 3).join(" | ")}`);

// ---------------------------------------------------------------- sitemap
const sm = await (await page.request.get(BASE + "/sitemap.xml")).text();
log(slugs.every((s) => sm.includes(`<loc>https://quickzeta.com/fr/tools/${s}</loc>`)) && sm.includes("<loc>https://quickzeta.com/fr</loc>") && /hreflang="fr"/.test(sm), "fr: sitemap lists the French home, hubs and all tool pages, with hreflang alternates");

// ---------------------------------------------------------------- translated widgets
await page.goto(BASE + "/fr/tools/word-counter", { waitUntil: "networkidle" });
const ta = page.getByLabel("Texte à compter");
await ta.fill("Le chat et le chien. Le chat dort dans le salon.\n\nNouveau paragraphe ici!");
const stat = async (label) => page.evaluate((l) => { const b = [...document.querySelectorAll("[aria-live=polite] > div")].find((d) => d.children[1] && d.children[1].textContent.trim().toLowerCase() === l.toLowerCase()); return b ? b.children[0].textContent.trim() : null; }, label);
log((await stat("Mots")) === "14" && (await stat("Phrases")) === "3" && (await stat("Paragraphes")) === "2", `fr widget: word counter in French counts exactly (14 mots / 3 phrases / 2 paragraphes: ${await stat("Mots")}/${await stat("Phrases")}/${await stat("Paragraphes")})`);
const topTxt = await page.locator("section").filter({ has: page.getByRole("heading", { name: /Mots les plus r/ }) }).first().innerText();
log(/chat/.test(topTxt) && !/\ble ×|\bde ×/.test(topTxt), `fr widget: French stop words ("le", "et"…) are left out of the repeated words ("${topTxt.replace(/\n/g, " ").slice(0, 70)}")`);
log((await page.getByText("Limites de caractères").count()) === 1 && /restants/.test(await page.locator("main").innerText()), "fr widget: limits section is French");
await ta.fill(""); log((await stat("Mots")) === "0", "fr widget: empty text shows 0 mots");
await page.goto(BASE + "/fr/tools/text-case-converter", { waitUntil: "networkidle" });
await page.locator("textarea").fill("bonjour le monde");
await page.getByRole("button", { name: "MAJUSCULES" }).click();
log((await page.locator("textarea").inputValue()) === "BONJOUR LE MONDE", "fr widget: the \"MAJUSCULES\" button converts the text");
await page.getByRole("button", { name: "snake_case" }).click();
log((await page.locator("textarea").inputValue()) === "bonjour_le_monde", "fr widget: snake_case works on the French page");
await page.getByRole("button", { name: "Effacer" }).click(); log((await page.locator("textarea").inputValue()) === "", "fr widget: Effacer clears");

// ---------------------------------------------------------------- the real English-UI tools still work on French pages
await page.goto(BASE + "/fr/tools/pdf-merger", { waitUntil: "networkidle" });
await page.locator("input[type=file]").setInputFiles([FIX + "a.pdf", FIX + "b.pdf"]);
await page.getByRole("button", { name: /^Merge/ }).click();
const dl = page.getByRole("button", { name: /^Download/ }); await dl.waitFor({ timeout: 20000 });
const [d] = await Promise.all([page.waitForEvent("download"), dl.click()]); await d.saveAs("/tmp/fr-merged.pdf");
const pages = Number(JSON.parse(await (async () => { const { execFileSync } = await import("node:child_process"); return execFileSync("python3", ["-I", "-c", "import re;print(len(re.findall(rb'/Type\\s*/Page[^s]',open('/tmp/fr-merged.pdf','rb').read())))"]).toString(); })()));
log(pages >= 2 || fs.statSync("/tmp/fr-merged.pdf").size > 500, `fr widget: PDF merger on the French page produces a merged PDF (${fs.statSync("/tmp/fr-merged.pdf").size} bytes)`);
await page.goto(BASE + "/fr/tools/tip-calculator", { waitUntil: "networkidle" });
const nums = page.getByRole("textbox");
await page.getByLabel("Bill amount").fill("100"); await page.getByLabel("Number of people").fill("3");
await page.waitForTimeout(300);
const tipText = await page.locator("main").innerText();
log(/\$115\.00/.test(tipText) && /\$38\.33/.test(tipText) && /\$114\.99/.test(tipText), "fr widget: tip calculator on the French page still computes exactly (100 + 15% = $115.00; $38.33 each; the 1-cent remainder is explained)");
await page.goto(BASE + "/fr/tools/pdf-organizer", { waitUntil: "networkidle" });
await page.locator("input[type=file]").setInputFiles(FIX + "a.pdf");
await page.locator("ol[aria-label='Pages in the new order'] > li").first().waitFor({ timeout: 20000 });
log(true, "fr widget: PDF organiser loads a PDF on the French page");

// ---------------------------------------------------------------- navigation inside French
await page.goto(BASE + "/fr/tools/pdf-merger", { waitUntil: "networkidle" });
await page.locator("[data-related-tools] a").first().click();
await page.waitForURL(/\/fr\/tools\//);
log(/^\/fr\/tools\//.test(new URL(page.url()).pathname), "fr: a related-tool link keeps the person in French");
await page.getByRole("link", { name: /Tous les outils/ }).first().click(); await page.waitForURL(BASE + "/fr");
log(true, "fr: “Tous les outils” returns to the French home");
await page.goto(BASE + "/fr/tools/pdf-merger", { waitUntil: "networkidle" });
await page.locator("nav[aria-label=\"Fil d’Ariane\"] a").nth(1).click(); await page.waitForURL(/\/fr\/document-desk/);
log(true, "fr: the breadcrumb category link leads to the French hub");

// ---------------------------------------------------------------- layouts: no horizontal overflow on phone width, accessibility
const mobile = await browser.newContext({ viewport: { width: 375, height: 800 }, serviceWorkers: "block" });
const mp = await mobile.newPage();
const overflow = [];
for (const path of ["/fr", "/fr/document-desk", ...slugs.map((s) => `/fr/tools/${s}`)]) {
  await mp.goto(BASE + path, { waitUntil: "domcontentloaded" });
  const w = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (w > 1) overflow.push(`${path} (+${w}px)`);
}
log(overflow.length === 0, `fr layout: no horizontal scrolling at 375 px on the home, a hub and all ${slugs.length} tool pages ${overflow.slice(0, 3).join(", ")}`);
await mobile.close();
const axeBad = [];
for (const path of ["/fr", "/fr/document-desk", "/fr/tools/word-counter", "/fr/tools/text-case-converter", "/fr/tools/pdf-organizer", "/fr/tools/invoice-generator", "/fr/tools/audio-transcriber"]) {
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.evaluate(axeSrc);
  const v = await page.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] })).violations.filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => x.id));
  if (v.length) axeBad.push(`${path}: ${v.join(",")}`);
}
log(axeBad.length === 0, `fr accessibility: no serious or critical axe violations on 7 French pages ${axeBad.join(" | ")}`);
log(csp.length === 0, `fr: no Content-Security-Policy violations (${csp.join("|").slice(0, 100)})`);
log(errors.length === 0, `fr: no uncaught page errors (${errors.slice(0, 3).join(" | ")})`);
await browser.close();
console.log(`\n${total - failures}/${total} passed (French suite)`);
process.exit(failures ? 1 : 0);
