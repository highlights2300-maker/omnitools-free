const test = require("node:test");
const assert = require("node:assert/strict");
const { shouldHandle, cacheable, ownCachesToDelete } = require("../scripts/sw.template.js");
const O = "https://quickzeta.com";
const req = (url, { method = "GET", mode = "no-cors", range = false } = {}) => ({ method, mode, url, headers: { has: (h) => range && h.toLowerCase() === "range" } });
const h = (path, o) => shouldHandle(new URL(O + path), req(O + path, o), O);

test("pages allow-listed, others passed through", () => {
  assert.equal(h("/", { mode: "navigate" }), "page");
  assert.equal(h("/tools/pdf-merger", { mode: "navigate" }), "page");
  assert.equal(h("/privacy", { mode: "navigate" }), "page");
  assert.equal(h("/welcome", { mode: "navigate" }), "none"); // ad landing page not cached
  assert.equal(h("/tools/pdf-merger?x=1", { mode: "navigate" }), "none"); // never cache query strings
  assert.equal(h("/some/unknown", { mode: "navigate" }), "none");
});
test("static allow-list", () => {
  assert.equal(h("/_next/static/chunks/a.js"), "static");
  assert.equal(h("/ffmpeg/ffmpeg-core.wasm"), "static");
  assert.equal(h("/vendor/pdfjs/pdf.worker.min.mjs"), "static");
  assert.equal(h("/ads.txt"), "none");
  assert.equal(h("/random.js"), "none");
});
test("analytics, api, non-GET, range and cross-origin are never handled", () => {
  assert.equal(h("/_vercel/insights/script.js"), "none");
  assert.equal(h("/api/x"), "none");
  assert.equal(h("/tools/pdf-merger", { mode: "navigate", method: "POST" }), "none");
  assert.equal(h("/ffmpeg/ffmpeg-core.wasm", { range: true }), "none");
  const x = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
  assert.equal(shouldHandle(new URL(x), req(x), O), "none");
  const c = "https://cdn.jsdelivr.net/npm/foo.js";
  assert.equal(shouldHandle(new URL(c), req(c), O), "none");
});
test("only complete same-origin 200 responses are cacheable", () => {
  assert.equal(cacheable({ status: 200, type: "basic" }), true);
  assert.equal(cacheable({ status: 206, type: "basic" }), false);
  assert.equal(cacheable({ status: 200, type: "opaque" }), false);
  assert.equal(cacheable({ status: 404, type: "basic" }), false);
  assert.equal(cacheable(null), false);
});
test("cleanup deletes only old quickzeta caches, never foreign ones", () => {
  const keys = ["quickzeta-0.1.0-a", "quickzeta-0.2.0-b", "transformers-cache", "workbox-x", "other-app", "quickzeta-v3"];
  assert.deepEqual(ownCachesToDelete(keys, "quickzeta-0.2.0-b").sort(), ["quickzeta-0.1.0-a", "quickzeta-v3"].sort());
});
