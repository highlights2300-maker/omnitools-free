// Per-tool smoke + accessibility matrix: all enabled tool pages x {375px phone, 1280px desktop}.
// Checks: HTTP 200, one H1, no uncaught errors / console errors, no horizontal overflow,
// no third-party requests while loading, first Tab stops land on interactive elements,
// axe-core WCAG 2.x A/AA + best-practice scan (desktop). Writes test-logs/matrix.json.
import { chromium } from "playwright";
import fs from "node:fs";
const BASE = process.env.BASE || "http://localhost:3101";
const slugs = fs.readdirSync("app/tools").filter((d) => fs.existsSync(`app/tools/${d}/page.jsx`)).sort();
const axeSrc = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const report = {}; let failures = 0;
const IGNORE_CONSOLE = [/_vercel\/insights/, /Failed to load resource.*(404|MIME)/i, /accounts\.google\.com/];
for (const slug of slugs) {
  report[slug] = {};
  for (const [name, vp] of [["phone", { width: 375, height: 800 }], ["desktop", { width: 1280, height: 900 }]]) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errs = []; const external = [];
    page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 120)));
    page.on("console", (m) => { if (m.type() === "error" && !IGNORE_CONSOLE.some((re) => re.test(m.text()))) errs.push("console: " + m.text().slice(0, 120)); });
    page.on("request", (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== new URL(BASE).hostname) external.push(r.url()); });
    const res = await page.goto(BASE + "/tools/" + slug, { waitUntil: "networkidle" });
    const r = { status: res.status() };
    r.h1 = await page.locator("h1").count();
    r.overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
    r.tabTarget = await page.evaluate(() => { const a = document.activeElement; return a ? a.tagName + (a.getAttribute("aria-label") ? "[" + a.getAttribute("aria-label").slice(0, 20) + "]" : "") : null; });
    r.tabOk = await page.evaluate(() => { const a = document.activeElement; return !!a && a !== document.body && (/^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(a.tagName) || (a.tabIndex >= 0 && !!a.getAttribute('aria-label'))); });
    r.errors = errs; r.external = external;
    if (name === "desktop") {
      await page.evaluate(axeSrc);
      r.axe = await page.evaluate(async () => { const x = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }); return x.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 110)) })); });
    }
    const bad = r.status !== 200 || r.h1 !== 1 || r.overflow > 1 || errs.length || external.length || !r.tabOk;
    r.ok = !bad; if (bad) failures++;
    report[slug][name] = r;
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync("test-logs/matrix.json", JSON.stringify(report, null, 1));
let rows = 0, sev = {};
for (const [slug, v] of Object.entries(report)) {
  for (const [vp, r] of Object.entries(v)) {
    rows++;
    if (!r.ok) console.log("FAIL", slug, vp, JSON.stringify({ status: r.status, h1: r.h1, overflow: r.overflow, tabOk: r.tabOk, errors: r.errors.slice(0, 2), external: r.external.slice(0, 2) }));
  }
  for (const a of v.desktop.axe || []) sev[a.id + ":" + a.impact] = (sev[a.id + ":" + a.impact] || 0) + 1;
}
console.log(`\n${rows} page/viewport checks, ${failures} failing`);
console.log("axe violations by rule (pages affected):", JSON.stringify(Object.fromEntries(Object.entries(sev).sort((a, b) => b[1] - a[1]))));
process.exit(failures ? 1 : 0);
