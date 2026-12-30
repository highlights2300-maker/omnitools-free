import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildCsp } from "../scripts/csp.mjs";

const parse = (c) => Object.fromEntries(c.split("; ").map((d) => { const [k, ...v] = d.split(" "); return [k, v]; }));
test("shipped policy has no ad hosts and blocks plugins, framing and foreign form posts", () => {
  const p = parse(buildCsp());
  for (const [k, v] of Object.entries(p)) assert.ok(!v.join(" ").match(/googlesyndication|doubleclick|ad-stub/), "ad host in " + k);
  assert.deepEqual(p["object-src"], ["'none'"]); assert.deepEqual(p["frame-ancestors"], ["'none'"]); assert.deepEqual(p["frame-src"], ["'none'"]);
  assert.deepEqual(p["default-src"], ["'self'"]);
});
test("no wildcard script sources and no unsafe-eval", () => {
  const p = parse(buildCsp());
  assert.ok(!p["script-src"].includes("*") && !p["script-src"].includes("https:") && !p["script-src"].includes("'unsafe-eval'"));
});
test("live ad mode adds only Google ad hosts and test mode only the .invalid stub", () => {
  assert.match(buildCsp({ ads: "live" }), /pagead2\.googlesyndication\.com/);
  assert.ok(!/googlesyndication/.test(buildCsp({ ads: "test" })) && /ad-stub\.invalid/.test(buildCsp({ ads: "test" })));
});
test("cloudflare/_headers carries exactly the shipped policy", () => {
  const h = fs.readFileSync(new URL("../cloudflare/_headers", import.meta.url), "utf8");
  assert.ok(h.includes("Content-Security-Policy: " + buildCsp({ ads: "none" })));
});
test("every external host referenced by tool code is allowed by the policy", () => {
  const src = ["app/tools/background-remover/BackgroundRemoverClient.jsx", "app/tools/audio-transcriber/AudioTranscriberClient.jsx"].map((f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8")).join("\n");
  const hosts = [...src.matchAll(/https:\/\/([a-z0-9.-]+)\//g)].map((m) => "https://" + m[1]);
  const csp = buildCsp();
  for (const h of new Set(hosts)) assert.ok(csp.includes(h), h + " is imported but not allowed");
});

test("the events endpoint origin is added to connect-src only when the optional provider is configured with https", async () => {
  const { eventsOrigin, buildCsp } = await import("../scripts/csp.mjs");
  assert.equal(eventsOrigin({}), "");
  assert.equal(eventsOrigin({ NEXT_PUBLIC_ANALYTICS: "cloudflare-events", NEXT_PUBLIC_EVENTS_URL: "https://e.example.workers.dev/x" }), "https://e.example.workers.dev");
  assert.equal(eventsOrigin({ NEXT_PUBLIC_ANALYTICS: "cloudflare-events", NEXT_PUBLIC_EVENTS_URL: "http://insecure.example" }), "");
  assert.equal(eventsOrigin({ NEXT_PUBLIC_ANALYTICS: "none", NEXT_PUBLIC_EVENTS_URL: "https://e.example" }), "");
  assert.ok(!buildCsp().includes("workers.dev"));
});
