import test from "node:test";
import assert from "node:assert/strict";
import { canShowAds, consentNeeded, isPrivatePath, pathAllowed, adEligiblePath, PRIVATE_PATH_PREFIXES } from "../app/lib/ads-policy.mjs";
import { readConsent, writeConsent, clearConsent, CONSENT_MAX_AGE_MS } from "../app/lib/consent.mjs";
import * as shipped from "../app/lib/ads-config.js";

const good = { mode: "live", cmpCertified: true, enabled: true, emergencyDisable: false, publisherId: "pub-4888254554218740", allowedPaths: ["/guides/"], units: { banner: "123" } };
const ok = (over = {}, ctx = {}) => canShowAds({ config: { ...good, ...over }, pathname: "/guides/how-to-merge-pdfs", consent: "granted", remoteKill: "ok", ...ctx });

test("shipped configuration shows ads nowhere", () => {
  assert.equal(shipped.ADS_ENABLED, false);
  assert.equal(shipped.ADS_EMERGENCY_DISABLE, false);
  assert.deepEqual(shipped.ADS_ALLOWED_PATHS, []);
  assert.deepEqual(shipped.AD_UNITS, {});
  for (const p of ["/", "/guides/x", "/tools/pdf-merger", "/about"]) assert.equal(canShowAds({ config: shipped.adsConfig, pathname: p, consent: "granted", remoteKill: "ok" }).allowed, false);
});
test("everything correct => allowed", () => assert.deepEqual(ok(), { allowed: true, reason: "ok" }));
test("emergency disable beats everything", () => assert.equal(ok({ emergencyDisable: true }).reason, "emergency-disable"));
test("disabled flag", () => assert.equal(ok({ enabled: false }).reason, "ads-disabled"));
test("remote kill: disabled, unreachable and unchecked all block (fail closed)", () => {
  for (const k of ["disabled", "unreachable", "unchecked"]) assert.equal(ok({}, { remoteKill: k }).allowed, false);
});
test("consent must be granted: unknown and denied block", () => {
  assert.equal(ok({}, { consent: "unknown" }).reason, "consent-unknown");
  assert.equal(ok({}, { consent: "denied" }).reason, "consent-denied");
});
test("private pages are blocked even when someone allow-lists them", () => {
  for (const p of ["/tools/pdf-merger", "/tools/invoice-generator", "/welcome", "/business-kits", "/quick-calculators/", "/privacy", "/terms"]) {
    const r = ok({ allowedPaths: ["/", "/tools/", p, "/welcome", "/privacy"] }, { pathname: p });
    assert.equal(r.allowed, false, p);
    assert.equal(r.reason, "private-page", p);
  }
});
test("pages not on the allow-list are blocked", () => {
  assert.equal(ok({}, { pathname: "/" }).reason, "path-not-allowlisted");
  assert.equal(ok({}, { pathname: "/about" }).reason, "path-not-allowlisted");
  assert.equal(ok({}, { pathname: "/guides/" }).reason, "path-not-allowlisted"); // the index itself is not an article
});
test("missing ad unit or malformed publisher id blocks", () => {
  assert.equal(ok({ units: {} }).reason, "no-ad-unit");
  assert.equal(ok({ publisherId: "" }).reason, "no-publisher-id");
  assert.equal(ok({ publisherId: "pub-abc" }).reason, "no-publisher-id");
});
test("config cannot bypass consent or kill switch by any combination", () => {
  for (const enabled of [true, false]) for (const emergencyDisable of [true, false]) for (const consent of ["granted", "denied", "unknown"]) for (const remoteKill of ["ok", "disabled", "unreachable", "unchecked"]) for (const pathname of ["/guides/a", "/tools/x", "/"]) {
    const r = canShowAds({ config: { ...good, enabled, emergencyDisable }, pathname, consent, remoteKill });
    if (r.allowed) assert.ok(enabled && !emergencyDisable && consent === "granted" && remoteKill === "ok" && pathname === "/guides/a");
  }
});
test("consentNeeded only on pages where ads could appear", () => {
  assert.equal(consentNeeded({ config: good, pathname: "/guides/a" }), true);
  assert.equal(consentNeeded({ config: good, pathname: "/tools/a" }), false);
  assert.equal(consentNeeded({ config: { ...good, enabled: false }, pathname: "/guides/a" }), false);
});
test("path helpers", () => {
  assert.equal(isPrivatePath("/toolsx"), false);
  assert.equal(pathAllowed("/guides/a", ["/guides/"]), true);
  assert.ok(PRIVATE_PATH_PREFIXES.includes("/tools/"));
});

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
test("consent: default unknown, grant, deny, withdraw", () => {
  const s = mem();
  assert.equal(readConsent(s), "unknown");
  writeConsent(s, "granted", 1000); assert.equal(readConsent(s, 2000), "granted");
  writeConsent(s, "denied", 1000); assert.equal(readConsent(s, 2000), "denied");
  clearConsent(s); assert.equal(readConsent(s), "unknown");
});
test("consent expires after 180 days and rejects corrupt or future records", () => {
  const s = mem();
  writeConsent(s, "granted", 1000);
  assert.equal(readConsent(s, 1000 + CONSENT_MAX_AGE_MS + 1), "unknown");
  s.setItem("qz:consent:v1", "{not json"); assert.equal(readConsent(s), "unknown");
  s.setItem("qz:consent:v1", JSON.stringify({ value: "yes", at: 1 })); assert.equal(readConsent(s), "unknown");
  s.setItem("qz:consent:v1", JSON.stringify({ value: "granted", at: Date.now() + 10 * 86400000 })); assert.equal(readConsent(s), "unknown");
  assert.throws(() => writeConsent(s, "maybe"));
});
test("storage that throws is treated as unknown", () => {
  assert.equal(readConsent({ getItem() { throw new Error("blocked"); } }), "unknown");
});

// ---- v0.4.0 ----
test("live mode without a certified consent platform never allows ads, even with everything else correct", () => {
  assert.equal(ok({ cmpCertified: false }).reason, "cmp-not-certified");
  assert.equal(ok({ cmpCertified: undefined }).allowed, false);
  assert.equal(ok({ mode: undefined, cmpCertified: false }).allowed, false);
});
test("test mode needs no CMP (stub endpoints only)", () => assert.equal(ok({ mode: "test", cmpCertified: false }).allowed, true));
test("shipped config is live-mode with no CMP: flipping ADS_ENABLED alone would still show nothing", () => {
  assert.equal(shipped.adsConfig.mode, "live");
  assert.equal(shipped.CMP_CERTIFIED, false);
  const flipped = { ...shipped.adsConfig, enabled: true, allowedPaths: ["/guides/"], units: { banner: "1" } };
  assert.equal(canShowAds({ config: flipped, pathname: "/guides/x", consent: "granted", remoteKill: "ok" }).reason, "cmp-not-certified");
});
test("shipped script host is the real AdSense host, publisher id is the ads.txt one (test build uses fakes)", () => {
  assert.equal(shipped.AD_SCRIPT_HOST, "https://pagead2.googlesyndication.com");
  assert.equal(shipped.ADSENSE_PUBLISHER_ID, "pub-4888254554218740");
});
test("adEligiblePath: only allow-listed non-private pages; index, tools and everything else need a full page load", () => {
  const a = ["/guides/"];
  assert.equal(adEligiblePath("/guides/how-to-merge-pdf-files", a), true);
  for (const p of ["/guides", "/", "/tools/pdf-merger", "/privacy", "/your-data", "/business-kits/x"]) assert.equal(adEligiblePath(p, a), false, p);
  assert.equal(adEligiblePath("/guides/x", []), false);
});
