import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { validateManifest, verifyAssembled, verifyScript, concatParts, patchWrapperWorker, WORKER_EXPR } from "../app/lib/engine-integrity.mjs";
import { ENGINE_TRUST } from "../app/lib/engine-trust.generated.js";

const sha = async (b) => crypto.createHash("sha256").update(b).digest("hex");
const T = ENGINE_TRUST.wasm;
const real = () => T.parts.map((p) => new Uint8Array(fs.readFileSync("public/ffmpeg/wasm/" + p.name)));
const goodManifest = () => ({ file: "ffmpeg-core.wasm", size: T.size, sha256: T.sha256, source: "x", parts: T.parts.map((p) => ({ ...p })) });

test("the shipped manifest matches the compiled-in trusted digests", () => {
  const m = JSON.parse(fs.readFileSync("public/ffmpeg/wasm/manifest.json", "utf8"));
  assert.equal(validateManifest(m, T).ok, true);
});
test("untouched parts verify (per part and whole file)", async () => { const r = await verifyAssembled(real(), T, sha); assert.equal(r.ok, true); assert.equal(r.whole.length, T.size); });

test("swapping two VALID parts of equal size is rejected (v0.3.0 accepted this)", async () => {
  const b = real(); [b[0], b[1]] = [b[1], b[0]];
  const r = await verifyAssembled(b, T, sha);
  assert.equal(r.ok, false);
});
test("per-part hash alone is NOT enough: simulate v0.3.0 logic accepts the swap, new logic does not", async () => {
  // v0.3.0 checked each downloaded part against the hash listed next to *its own name* in the manifest, taken from the same server.
  // A server that serves a self-consistent but reordered manifest passes that. The new validator refuses any manifest
  // whose order differs from the compiled-in release digests.
  const m = goodManifest(); [m.parts[0], m.parts[1]] = [m.parts[1], m.parts[0]];
  m.parts[0].name = "ffmpeg-core.wasm.part0"; m.parts[1].name = "ffmpeg-core.wasm.part1"; // names renumbered so the order check passes
  const v = validateManifest(m, T);
  assert.equal(v.ok, false);
  assert.match(v.error, /does not match this release/);
});
test("duplicated part", async () => { const b = real(); b[1] = b[0]; assert.equal((await verifyAssembled(b, T, sha)).ok, false); });
test("missing part", async () => { const b = real(); b.pop(); const r = await verifyAssembled(b, T, sha); assert.equal(r.ok, false); assert.equal(r.reason, "count"); });
test("extra part", async () => { const b = real(); b.push(new Uint8Array(1)); assert.equal((await verifyAssembled(b, T, sha)).reason, "count"); });
test("truncated part", async () => { const b = real(); b[2] = b[2].slice(0, b[2].length - 1); const r = await verifyAssembled(b, T, sha); assert.equal(r.ok, false); assert.equal(r.reason, "size"); });
test("oversized part", async () => { const b = real(); const x = new Uint8Array(b[3].length + 1); x.set(b[3]); b[3] = x; assert.equal((await verifyAssembled(b, T, sha)).reason, "size"); });
test("one flipped bit in any part", async () => { for (let i = 0; i < 4; i++) { const b = real(); b[i] = b[i].slice(); b[i][1000] ^= 1; const r = await verifyAssembled(b, T, sha); assert.equal(r.ok, false); assert.equal(r.reason, "part-hash"); assert.equal(r.index, i); } });
test("whole-file digest independently catches what part digests cannot (parts all valid, trusted whole differs)", async () => {
  const tampered = { ...T, sha256: "0".repeat(64) }; // parts match, whole does not
  const r = await verifyAssembled(real(), tampered, sha);
  assert.equal(r.reason, "whole-hash");
});
test("concatParts bounds", () => { assert.throws(() => concatParts([new Uint8Array(5)], 4), /oversized/); assert.throws(() => concatParts([new Uint8Array(3)], 4), /incomplete/); });

const mutate = (fn) => { const m = goodManifest(); fn(m); return validateManifest(m, T); };
test("malformed manifests are all rejected", () => {
  const cases = {
    "not an object": null, array: [], string: "x",
  };
  for (const [k, v] of Object.entries(cases)) assert.equal(validateManifest(v, T).ok, false, k);
  assert.equal(mutate((m) => { m.extra = 1; }).ok, false, "extra key");
  assert.equal(mutate((m) => { delete m.source; }).ok, false, "missing key");
  assert.equal(mutate((m) => { m.file = "evil.wasm"; }).ok, false, "file name");
  assert.equal(mutate((m) => { m.size = "32129114"; }).ok, false, "size type");
  assert.equal(mutate((m) => { m.size = -1; }).ok, false);
  assert.equal(mutate((m) => { m.size = 1e12; }).ok, false, "huge size");
  assert.equal(mutate((m) => { m.sha256 = "ABC"; }).ok, false, "digest format");
  assert.equal(mutate((m) => { m.sha256 = m.sha256.toUpperCase(); }).ok, false, "uppercase digest");
  assert.equal(mutate((m) => { m.parts = "x"; }).ok, false);
  assert.equal(mutate((m) => { m.parts = []; }).ok, false);
  assert.equal(mutate((m) => { m.parts = new Array(40).fill(m.parts[0]); }).ok, false, "too many");
  assert.equal(mutate((m) => { m.parts[1].name = "../../etc/passwd"; }).ok, false, "path traversal");
  assert.equal(mutate((m) => { m.parts[1].name = "https://evil.example/part1"; }).ok, false, "absolute url");
  assert.equal(mutate((m) => { m.parts[1].name = "ffmpeg-core.wasm.part0"; }).ok, false, "duplicate/out of order name");
  assert.equal(mutate((m) => { m.parts[1].name = "ffmpeg-core.wasm.part5"; }).ok, false, "wrong index");
  assert.equal(mutate((m) => { m.parts[0].size += 1; }).ok, false, "size sum mismatch");
  assert.equal(mutate((m) => { m.parts[0].extra = 1; }).ok, false, "part extra key");
  assert.equal(mutate((m) => { m.parts[2].sha256 = "g".repeat(64); }).ok, false, "non-hex");
  assert.equal(mutate((m) => { m.parts.pop(); }).ok, false, "dropped part");
  assert.equal(mutate((m) => { m.parts[3].sha256 = m.parts[2].sha256; }).ok, false, "valid-looking but wrong digest");
  // self-consistent forged manifest for different content must still fail against the trusted release values
  const forged = goodManifest(); forged.sha256 = "a".repeat(64);
  assert.equal(validateManifest(forged, T).ok, false);
});
test("script verification: exact bytes only", async () => {
  const bytes = new Uint8Array(fs.readFileSync("public/ffmpeg/ffmpeg-core.js"));
  const t = ENGINE_TRUST.scripts["ffmpeg-core.js"];
  assert.equal(await verifyScript(bytes, t, sha), true);
  const x = bytes.slice(); x[10] ^= 1;
  assert.equal(await verifyScript(x, t, sha), false);
  assert.equal(await verifyScript(bytes.slice(1), t, sha), false);
  assert.equal(await verifyScript(bytes, undefined, sha), false);
});
test("every executable engine asset has a trusted digest and matches the file on disk", async () => {
  for (const f of ["ffmpeg.js", "ffmpeg-util.js", "ffmpeg-core.js", "814.ffmpeg.js"]) {
    const t = ENGINE_TRUST.scripts[f]; assert.ok(t, f);
    assert.equal(await verifyScript(new Uint8Array(fs.readFileSync("public/ffmpeg/" + f)), t, sha), true, f);
  }
});

test("wrapper patch: exactly one expression replaced with a verified blob URL; anything else is refused", () => {
  const real = fs.readFileSync("public/ffmpeg/ffmpeg.js", "utf8");
  const out = patchWrapperWorker(real, "blob:http://localhost:3101/abc-123");
  assert.ok(out && out.includes('new URL("blob:http://localhost:3101/abc-123",e.b)') && !out.includes(WORKER_EXPR));
  assert.equal(patchWrapperWorker("nothing here", "blob:http://x/y"), null, "expression missing");
  assert.equal(patchWrapperWorker(real + real, "blob:http://x/y"), null, "expression twice");
  assert.equal(patchWrapperWorker(real, "https://evil.example/w.js"), null, "non-blob url");
  assert.equal(patchWrapperWorker(real, 'blob:x");alert(1);("'), null, "injection attempt");
});
