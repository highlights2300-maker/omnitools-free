import test from "node:test";
import assert from "node:assert/strict";
import worker, { counterKey } from "../cloudflare/analytics-worker/worker.mjs";
const kv = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
const post = (body, origin = "https://quickzeta.com", raw) => new Request("https://w.example/", { method: "POST", headers: { origin, "content-type": "application/json" }, body: raw ?? JSON.stringify(body) });

test("counts an allow-listed event and stores only an aggregate counter", async () => {
  const COUNTERS = kv();
  const r = await worker.fetch(post({ name: "tool_opened", props: { tool: "word-counter" } }), { COUNTERS });
  assert.equal(r.status, 202);
  await worker.fetch(post({ name: "tool_opened", props: { tool: "word-counter" } }), { COUNTERS });
  assert.equal([...COUNTERS.m.values()][0], "2");
  assert.match([...COUNTERS.m.keys()][0], /^c\|\d{4}-\d{2}-\d{2}\|tool_opened\|word-counter$/);
});
test("extra fields (filename, text, email) are dropped, never stored", async () => {
  const COUNTERS = kv();
  await worker.fetch(post({ name: "tool_succeeded", props: { tool: "pdf-merger", filename: "secret.pdf", text: "hunter2", email: "a@b.c" }, userId: "u1" }), { COUNTERS });
  const all = JSON.stringify([...COUNTERS.m.entries()]);
  for (const s of ["secret", "hunter2", "a@b.c", "u1"]) assert.ok(!all.includes(s));
  assert.equal(COUNTERS.m.size, 1);
});
test("rejects unknown events, unknown tools, bad JSON, big bodies, wrong origin and wrong method", async () => {
  const COUNTERS = kv(), env = { COUNTERS };
  assert.equal((await worker.fetch(post({ name: "page_view_with_ip", props: { tool: "word-counter" } }), env)).status, 422);
  assert.equal((await worker.fetch(post({ name: "tool_opened", props: { tool: "../etc/passwd" } }), env)).status, 422);
  assert.equal((await worker.fetch(post({ name: "tool_opened", props: { tool: "not-a-real-tool" } }), env)).status, 422);
  assert.equal((await worker.fetch(post(null, undefined, "{oops"), env)).status, 400);
  assert.equal((await worker.fetch(post(null, undefined, JSON.stringify({ name: "tool_opened", props: { tool: "x".repeat(600) } })), env)).status, 413);
  assert.equal((await worker.fetch(post({ name: "tool_opened", props: { tool: "word-counter" } }, "https://evil.example"), env)).status, 403);
  assert.equal((await worker.fetch(new Request("https://w.example/", { method: "GET" }), env)).status, 405);
  assert.equal(COUNTERS.m.size, 0);
});
test("the worker never reads identifying request headers", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../cloudflare/analytics-worker/worker.mjs", import.meta.url), "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n"); // code only: comments may name what is NOT read
  for (const h of ["cf-connecting-ip", "x-forwarded-for", "user-agent", "cookie"]) assert.ok(!src.toLowerCase().includes(h), h);
});
test("related-tool events keep both slugs in the key", () => {
  assert.equal(counterKey("2026-01-01", { name: "related_tool_clicked", props: { tool: "a", to: "b" } }), "c|2026-01-01|related_tool_clicked|a|b");
});
