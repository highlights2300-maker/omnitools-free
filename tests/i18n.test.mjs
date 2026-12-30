import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { UI, CATEGORY_FR } from "../app/lib/i18n/ui.mjs";
import { FR_TOOLS, FR_PRIVACY_FAQ } from "../app/lib/i18n/fr-tools.mjs";
import { TOOL_UI } from "../app/lib/i18n/tool-ui.mjs";
import { TOOL_SLUGS } from "../app/lib/tool-slugs.mjs";
import { localeOfPath, stripLocale, localePath, alternatesFor, fmt } from "../app/lib/i18n/index.mjs";

const placeholders = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
test("UI dictionaries: identical keys, no empty strings, same placeholders", () => {
  const en = Object.keys(UI.en).sort(), fr = Object.keys(UI.fr).sort();
  assert.deepEqual(fr, en, "every English key needs a French key and vice versa");
  for (const k of en) { assert.ok(UI.fr[k].trim(), k + " is empty in French"); assert.equal(placeholders(UI.fr[k]), placeholders(UI.en[k]), k); }
});
test("French is actually French: no UI string is a copy of the English one (except brand/language names)", () => {
  const same = Object.keys(UI.en).filter((k) => UI.en[k] === UI.fr[k]);
  // These are the same word in both languages (Contact, FAQ, Guides) or the name of a language in its own language.
  assert.deepEqual(same.sort(), ["nav.contact", "nav.faq", "nav.guides", "nav.switchToEnglish", "nav.switchToFrench"], "untranslated: " + same);
});
test("every tool has a complete French entry", () => {
  assert.equal(TOOL_SLUGS.length, 45);
  for (const slug of TOOL_SLUGS) {
    const c = FR_TOOLS[slug]; assert.ok(c, "missing French entry for " + slug);
    for (const k of ["name", "desc", "intro"]) assert.ok(typeof c[k] === "string" && c[k].trim().length > 8, `${slug}.${k}`);
    assert.equal(c.steps.length, 3, slug + " needs exactly three steps");
    assert.ok(c.faq.length >= 1 && c.faq.every(([q, a]) => q.trim() && a.trim()), slug + " faq");
  }
  assert.deepEqual(Object.keys(FR_TOOLS).sort(), [...TOOL_SLUGS].sort(), "no French entry for a tool that does not exist");
  assert.ok(FR_PRIVACY_FAQ[0] && FR_PRIVACY_FAQ[1]);
});
test("French tool copy is not left in English", () => {
  const englishish = /\b(the|your|and|with|free|click|upload)\b/i;
  for (const [slug, c] of Object.entries(FR_TOOLS)) for (const s of [c.desc, c.intro, ...c.steps]) assert.ok(!englishish.test(s), `${slug}: "${s.slice(0, 50)}" looks English`);
});
test("SEO titles fit and descriptions are a sensible length", () => {
  for (const [slug, c] of Object.entries(FR_TOOLS)) {
    const full = `${c.name} gratuit | QuickZeta`; const title = full.length <= 60 ? full : `${c.name} | QuickZeta`;
    assert.ok(title.length <= 60, `${slug}: ${title.length} chars`);
    const d = `${c.desc} Gratuit, sans inscription, traité dans votre navigateur.`; assert.ok(d.length >= 60 && d.length <= 200, `${slug} description ${d.length}`);
  }
});
test("honest model-download notes exist for the two tools that fetch third-party code", () => {
  for (const s of ["background-remover", "audio-transcriber"]) assert.match(FR_TOOLS[s].note, /services tiers/);
});
test("categories are translated and cover all five hubs", () => { assert.equal(Object.keys(CATEGORY_FR).length, 5); for (const c of Object.values(CATEGORY_FR)) assert.ok(c.name && c.desc); });
test("translated tool widgets have identical keys in both languages", () => {
  for (const [slug, d] of Object.entries(TOOL_UI)) {
    assert.deepEqual(Object.keys(d.fr).sort(), Object.keys(d.en).sort(), slug);
    for (const k of Object.keys(d.en)) assert.equal(placeholders(d.fr[k]), placeholders(d.en[k]), `${slug}.${k}`);
  }
});
test("path helpers", () => {
  assert.equal(localeOfPath("/fr"), "fr"); assert.equal(localeOfPath("/fr/tools/x"), "fr"); assert.equal(localeOfPath("/frog"), "en"); assert.equal(localeOfPath("/tools/x"), "en");
  assert.equal(stripLocale("/fr"), "/"); assert.equal(stripLocale("/fr/tools/x"), "/tools/x"); assert.equal(stripLocale("/tools/x"), "/tools/x");
  assert.equal(localePath("fr", "/"), "/fr"); assert.equal(localePath("fr", "/tools/x"), "/fr/tools/x"); assert.equal(localePath("en", "/tools/x"), "/tools/x");
  const a = alternatesFor("/tools/x", "fr"); assert.equal(a.canonical, "https://quickzeta.com/fr/tools/x"); assert.equal(a.languages["x-default"], "https://quickzeta.com/tools/x");
  assert.equal(fmt("a {n} b {m}", { n: 1 }), "a 1 b {m}");
});
test("the French client registry lists every tool folder", () => {
  const reg = fs.readFileSync(new URL("../app/fr/tools/[slug]/clients.js", import.meta.url), "utf8");
  for (const slug of TOOL_SLUGS) assert.ok(reg.includes(`"${slug}":`), slug);
});
