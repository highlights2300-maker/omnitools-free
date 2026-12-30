// Ads consent / kill-switch / allow-list tests. NO real ad network is contacted: googlesyndication requests are
// intercepted and answered by a local stub, and counted. Two servers: the SHIPPED build (ads off) on SHIPPED, and an
// ads-ENABLED test build (NEXT_PUBLIC_QZ_ADS=1) on ADTEST that allow-lists /guides/ only.
import { chromium } from "playwright";
const SHIPPED = process.env.SHIPPED || "http://localhost:3101";
const ADTEST = process.env.ADTEST || "http://localhost:3104";
let failures = 0, total = 0;
const log = (ok, m) => { total++; console.log((ok ? "PASS " : "FAIL ") + m); if (!ok) failures++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

async function session({ kill = { disabled: false }, killStatus = 200, consent, base }) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const adReqs = [];
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await ctx.route(/ad-stub\.invalid|googlesyndication\.com|doubleclick\.net|googleadservices\.com|adservice\.google/, (route) => {
    adReqs.push(route.request().url());
    route.fulfill({ status: 200, contentType: "application/javascript", body: "window.__stubAdsLoaded=(window.__stubAdsLoaded||0)+1;" });
  });
  await ctx.route("**/ads-kill.json", (route) => route.fulfill({ status: killStatus, contentType: "application/json", body: typeof kill === "string" ? kill : JSON.stringify(kill) }));
  if (consent) await ctx.addInitScript((c) => { try { if (!sessionStorage.getItem("__init")) { localStorage.setItem("qz:consent:v1", JSON.stringify({ value: c, at: Date.now(), v: 1 })); sessionStorage.setItem("__init", "1"); } } catch {} }, consent);
  return { ctx, page, adReqs, errors, base };
}
const settle = (p) => p.waitForTimeout(1200);
const insCount = (p) => p.locator("ins.adsbygoogle").count();

// ---------- A. shipped build: ads off everywhere, even if a visitor 'consented' ----------
{
  const s = await session({ consent: "granted", base: SHIPPED });
  for (const path of ["/guides/how-to-merge-pdf-files", "/guides", "/tools/pdf-merger", "/tools/invoice-generator", "/"]) {
    await s.page.goto(s.base + path, { waitUntil: "networkidle" });
    await settle(s.page);
  }
  log(s.adReqs.length === 0, `shipped build: 0 ad-network requests on guide, tool and home pages even with stored consent (${s.adReqs.length})`);
  log((await insCount(s.page)) === 0 && (await s.page.getByRole("dialog", { name: /advertising/i }).count()) === 0, "shipped build: no ad slot and no consent banner");
  await s.ctx.close();
}

// ---------- B. ads-enabled test build ----------
const GUIDE = "/guides/how-to-merge-pdf-files";
{ // B1 unknown consent
  const s = await session({ base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  log(await s.page.getByRole("dialog", { name: /advertising choices/i }).isVisible(), "ads build: banner asks on a guide page when consent is unknown");
  log(s.adReqs.length === 0 && (await insCount(s.page)) === 0, `ads build: nothing loads before the visitor chooses (${s.adReqs.length} requests)`);
  const dBtn = await s.page.getByRole("button", { name: "Decline" }).boundingBox(); const aBtn = await s.page.getByRole("button", { name: "Allow ads" }).boundingBox();
  log(Math.abs(dBtn.height - aBtn.height) < 1 && Math.abs(dBtn.width - aBtn.width) < 30, "ads build: Decline is as prominent as Allow (same size)");
  // B2 decline
  await s.page.getByRole("button", { name: "Decline" }).click(); await settle(s.page);
  log(s.adReqs.length === 0 && (await insCount(s.page)) === 0, "ads build: after Decline no ad request and no ad slot");
  await s.page.reload({ waitUntil: "networkidle" }); await settle(s.page);
  log(s.adReqs.length === 0 && (await s.page.getByRole("dialog", { name: /advertising choices/i }).count()) === 0, "ads build: Decline persists across reload (no banner, no ads)");
  // B3 allow
  await s.page.getByRole("button", { name: /Change advertising choice/ }).click().catch(() => {});
  await s.page.waitForLoadState("networkidle"); await settle(s.page);
  await s.page.getByRole("button", { name: "Allow ads" }).click(); await settle(s.page);
  log(s.adReqs.length === 1 && /^https:\/\/ad-stub\.invalid\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-0000000000000000$/.test(s.adReqs[0]), `ads build: after Allow exactly one ad script request with the publisher id (${s.adReqs.length})`);
  log((await insCount(s.page)) >= 1 && (await s.page.locator("ins.adsbygoogle").first().getAttribute("data-ad-slot")) === "0000000000", "ads build: an ad slot with a unit id is rendered after consent");
  log((await s.page.getByText("Advertisement", { exact: true }).count()) >= 1, "ads build: the slot is labelled 'Advertisement'");
  // B4 withdraw
  const before = s.adReqs.length;
  await Promise.all([s.page.waitForNavigation({ waitUntil: "networkidle" }).catch(() => {}), s.page.getByRole("button", { name: /Change advertising choice/ }).click()]);
  await settle(s.page);
  const consentNow = await s.page.evaluate(() => localStorage.getItem("qz:consent:v1"));
  log(consentNow === null && (await insCount(s.page)) === 0 && (await s.page.getByRole("dialog", { name: /advertising choices/i }).isVisible()), "ads build: withdrawing consent clears the record, removes ads and asks again");
  log(s.adReqs.length === before, `ads build: no further ad requests after withdrawal (${s.adReqs.length - before} new)`);
  await s.ctx.close();
}
for (const [label, opts] of [
  ["kill file says disabled:true", { kill: { disabled: true } }],
  ["kill file returns HTTP 500", { kill: {}, killStatus: 500 }],
  ["kill file is not JSON", { kill: "<html>oops</html>" }],
  ["kill file missing the field", { kill: {} }],
  ["kill file disabled:'false' (string, not boolean)", { kill: { disabled: "false" } }],
]) {
  const s = await session({ ...opts, consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  log(s.adReqs.length === 0 && (await insCount(s.page)) === 0, `kill switch: ${label} -> no ads even though visitor consented (${s.adReqs.length} requests)`);
  await s.ctx.close();
}
{ // consented + kill ok: only guide articles show ads
  const s = await session({ consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  log(s.adReqs.length === 1, "control: with consent and kill-file ok, the guide page DOES load ads (so the zero results elsewhere are meaningful)");
  await s.ctx.close();
  for (const path of ["/tools/pdf-merger", "/tools/invoice-generator", "/tools/password-generator", "/", "/guides", "/privacy", "/welcome", "/business-kits"]) {
    const t = await session({ consent: "granted", base: ADTEST });
    await t.page.goto(ADTEST + path, { waitUntil: "networkidle" }); await settle(t.page);
    log(t.adReqs.length === 0 && (await insCount(t.page)) === 0 && (await t.page.getByRole("dialog", { name: /advertising/i }).count()) === 0, `private/non-article page ${path}: no ads, no banner, no ad request`);
    await t.ctx.close();
  }
}

// ---------- C. v0.4.0 isolation: navigation boundaries, multiple tabs, live kill switch, network failure, stub-only ----------
const marker = (p) => p.evaluate(() => { window.__marker = "same-document"; });
const hasMarker = (p) => p.evaluate(() => window.__marker === "same-document");
const adScriptPresent = (p) => p.evaluate(() => !!document.querySelector("script[data-qz-ads]") || "adsbygoogle" in window || !!window.__qzAdScriptLoaded);
{ // C1 guide -> tool by clicking a normal in-page link
  const s = await session({ consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  log(await adScriptPresent(s.page) && s.adReqs.length === 1, "C1: ad script is running on the guide before navigating");
  await marker(s.page);
  const toolLink = s.page.locator('main a[href^="/tools/"]').first();
  log((await toolLink.count()) >= 1, "C1: the guide contains a link into a tool");
  await toolLink.click();
  await s.page.waitForURL(/\/tools\//); await s.page.waitForLoadState("networkidle"); await settle(s.page);
  log(!(await hasMarker(s.page)), "C1: guide -> tool was a FULL page load (document replaced), not a client-side transition");
  log(!(await adScriptPresent(s.page)) && (await insCount(s.page)) === 0, "C1: no ad script, global or slot exists on the tool page");
  const n = s.adReqs.length; await s.page.waitForTimeout(1500);
  log(s.adReqs.length === n, "C1: no ad requests after reaching the tool page");
  // C2 tool -> guide client-side, then ads load only on the guide
  await s.page.goBack(); await s.page.waitForLoadState("networkidle"); await settle(s.page);
  log(s.page.url().includes("/guides/") && (await insCount(s.page)) >= 1, "C2: back from the tool to the guide shows the ad slot again (consent still granted)");
  await s.ctx.close();
}
{ // C3 tool -> guide: only the guide loads the script
  const s = await session({ consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + "/tools/word-counter", { waitUntil: "networkidle" }); await settle(s.page);
  log(s.adReqs.length === 0 && !(await adScriptPresent(s.page)), "C3: tool page loads no ad script");
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  log(s.adReqs.length === 1, "C3: opening a guide afterwards loads exactly one ad script");
  await s.ctx.close();
}
{ // C4 programmatic client navigation (history API / router) to a tool while the script runs -> reload
  const s = await session({ consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  await marker(s.page);
  await s.page.evaluate(() => { window.next?.router?.push?.("/tools/word-counter"); });
  const usedRouter = await s.page.evaluate(() => !!window.next?.router?.push);
  if (usedRouter) { await s.page.waitForURL(/word-counter/); await s.page.waitForLoadState("networkidle"); await settle(s.page);
    log(!(await hasMarker(s.page)) && !(await adScriptPresent(s.page)), "C4: router.push from a guide to a tool reloads the page and drops the ad script"); }
  else { // no router handle in production builds: drive a real <a> injected into the page and clicked via Next's own handler path
    await s.page.evaluate(() => { const a = document.createElement("a"); a.href = "/tools/word-counter"; a.id = "inj"; a.textContent = "go"; document.querySelector("main").appendChild(a); });
    await s.page.click("#inj"); await s.page.waitForURL(/word-counter/); await s.page.waitForLoadState("networkidle"); await settle(s.page);
    log(!(await hasMarker(s.page)) && !(await adScriptPresent(s.page)), "C4: an in-page link to a tool (injected, no Next Link) also gives a clean page without the ad script"); }
  await s.ctx.close();
}
{ // C5 multiple tabs: withdraw consent in tab 2, tab 1 (ads running) must reload without ads
  const s = await session({ consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  await marker(s.page);
  log((await insCount(s.page)) >= 1 && s.adReqs.length === 1, "C5: tab 1 shows an ad");
  const tab2 = await s.ctx.newPage();
  await tab2.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(tab2);
  const before = s.adReqs.length;
  await Promise.all([tab2.waitForNavigation({ waitUntil: "networkidle" }).catch(() => {}), tab2.getByRole("button", { name: /Change advertising choice/ }).click()]);
  await s.page.waitForFunction(() => window.__marker !== "same-document", null, { timeout: 8000 }).catch(() => {});
  await s.page.waitForLoadState("networkidle"); await settle(s.page);
  log(!(await hasMarker(s.page)), "C5: tab 1 reloaded itself when consent was withdrawn in tab 2");
  log((await insCount(s.page)) === 0 && !(await adScriptPresent(s.page)), "C5: tab 1 has no ad slot or script afterwards");
  log(s.adReqs.length === before, "C5: no ad requests after withdrawal in either tab (" + (s.adReqs.length - before) + ")");
  // and granting in one tab with the other undecided
  await s.ctx.close();
}
{ // C6 remote kill activated during an active session
  const s = await session({ consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  await marker(s.page);
  log((await insCount(s.page)) >= 1, "C6: ad visible before the kill switch is flipped");
  await s.ctx.unroute("**/ads-kill.json");
  await s.ctx.route("**/ads-kill.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"disabled": true}' }));
  const before = s.adReqs.length;
  await s.page.evaluate(() => window.dispatchEvent(new Event("online"))); // same trigger the 60 s timer / tab-visible handler uses
  await s.page.waitForFunction(() => window.__marker !== "same-document", null, { timeout: 8000 }).catch(() => {});
  await s.page.waitForLoadState("networkidle"); await settle(s.page);
  log(!(await hasMarker(s.page)) && (await insCount(s.page)) === 0 && !(await adScriptPresent(s.page)), "C6: kill switch flipped mid-session -> page reloaded, no ad slot, no ad script");
  log(s.adReqs.length === before, "C6: no ad requests after the kill switch (" + (s.adReqs.length - before) + ")");
  await s.ctx.close();
}
{ // C7 kill file unreachable mid-session -> slot disappears (fail closed), page is NOT reloaded
  const s = await session({ consent: "granted", base: ADTEST });
  await s.page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(s.page);
  await marker(s.page);
  await s.ctx.unroute("**/ads-kill.json");
  await s.ctx.route("**/ads-kill.json", (r) => r.abort("failed"));
  await s.page.evaluate(() => window.dispatchEvent(new Event("online")));
  await s.page.waitForFunction(() => document.querySelectorAll("ins.adsbygoogle").length === 0, null, { timeout: 8000 }).catch(() => {});
  log((await insCount(s.page)) === 0, "C7: kill file unreachable -> ad slot removed (fails closed)");
  log(await hasMarker(s.page), "C7: the page was not reloaded (an offline reload would have broken it)");
  // recovery: file reachable and ok again -> ads may come back
  await s.ctx.unroute("**/ads-kill.json");
  await s.ctx.route("**/ads-kill.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"disabled": false}' }));
  await s.page.evaluate(() => window.dispatchEvent(new Event("online")));
  await s.page.waitForFunction(() => document.querySelectorAll("ins.adsbygoogle").length >= 1, null, { timeout: 8000 }).catch(() => {});
  log((await insCount(s.page)) >= 1, "C7: when the kill file is reachable and ok again the slot returns");
  await s.ctx.close();
}
{ // C8 test build can only talk to the unresolvable stub host; nothing may reach any real ad domain
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  const hosts = new Set();
  page.on("request", (r) => { try { const h = new URL(r.url()).hostname; if (h !== "localhost") hosts.add(h); } catch {} });
  await ctx.route("**/ads-kill.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"disabled": false}' }));
  await ctx.addInitScript(() => { try { localStorage.setItem("qz:consent:v1", JSON.stringify({ value: "granted", at: Date.now(), v: 1 })); } catch {} });
  await page.goto(ADTEST + GUIDE, { waitUntil: "networkidle" }); await settle(page);   // NO ad route installed on purpose
  log([...hosts].every((h) => h === "ad-stub.invalid") && hosts.size === 1, "C8: ads-enabled test build contacts only ad-stub.invalid (" + [...hosts].join(",") + ")");
  const html = await page.content();
  log(!/googlesyndication|pagead2|ca-pub-4888254554218740/.test(html), "C8: the test build's page never mentions the real AdSense host or the real publisher id");
  await ctx.close();
}
await browser.close();
console.log(`\n${total - failures}/${total} passed`);
process.exit(failures ? 1 : 0);
