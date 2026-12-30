// Static + header checks against a running production server (BASE) and the build output.
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE || "http://localhost:3101";
let failures = 0;
const check = (ok, msg) => { console.log((ok ? "PASS " : "FAIL ") + msg); if (!ok) failures++; };

// 1. security headers
const res = await fetch(BASE + "/");
for (const h of ["x-content-type-options", "referrer-policy", "x-frame-options", "content-security-policy", "permissions-policy"]) {
  check(res.headers.has(h), `header present: ${h}`);
}
check(!res.headers.has("x-powered-by"), "x-powered-by header removed");

// 2. no ad script anywhere in the production HTML, ads default off
const dir = ".next/server/app";
const htmls = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p) : p.endsWith(".html") && htmls.push(p); } })(dir);
check(htmls.length >= 50, `found ${htmls.length} prerendered pages`);
let adHits = 0, noTitle = 0, longTitle = 0, longDesc = 0, noCanon = 0, h1bad = 0;
for (const f of htmls) {
  const s = fs.readFileSync(f, "utf8");
  if (/adsbygoogle|pagead2|googlesyndication/.test(s)) adHits++;
  if (f.includes("_not-found") || f.includes("_global-error") || f.includes("welcome")) continue;
  const dec = (x) => x.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
  const t = dec((s.match(/<title>([^<]*)<\/title>/) || [])[1] || "");
  const d = dec((s.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
  if (!t) noTitle++; else if (t.length > 60) longTitle++;
  if (d.length > 160) longDesc++;
  if (!/<link rel="canonical"/.test(s)) noCanon++;
  const h1s = (s.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) h1bad++;
}
check(adHits === 0, "no advertising script references in any prerendered page");
check(noTitle === 0, "every page has a title");
check(longTitle === 0, "no title over 60 characters");
check(longDesc === 0, "no meta description over 160 characters");
check(noCanon === 0, "every indexable page has a canonical");
check(h1bad === 0, "every indexable page has exactly one H1");

// 3. ads.txt + robots + sitemap
const ads = await (await fetch(BASE + "/ads.txt")).text();
check(/^google\.com, pub-\d+, DIRECT, f08c47fec0942fa0/m.test(ads), "ads.txt has a valid Google line");
const robots = await (await fetch(BASE + "/robots.txt")).text();
check(/Sitemap: https:\/\/quickzeta\.com\/sitemap\.xml/.test(robots) && !/Disallow: \/\s*$/m.test(robots), "robots.txt allows crawling and lists sitemap");
const sm = await (await fetch(BASE + "/sitemap.xml")).text();
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(urls.length >= 55, `sitemap lists ${urls.length} URLs`);
let bad = 0;
for (const u of urls) { const r = await fetch(u.replace("https://quickzeta.com", BASE)); if (r.status !== 200) { bad++; console.log("  non-200:", u, r.status); } }
check(bad === 0, "every sitemap URL returns 200 locally");

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
