// Pure integrity logic for the FFmpeg engine download (no DOM, unit-tested in tests/engine-integrity.test.mjs).
// The manifest served next to the files is UNTRUSTED input: it is validated strictly and must equal the digests that are
// compiled into the app (engine-trust.generated.js). After download the complete reconstructed file is hashed again.
export const MAX_MANIFEST_BYTES = 16 * 1024;
const HEX64 = /^[0-9a-f]{64}$/;
const PART_NAME = /^ffmpeg-core\.wasm\.part(\d{1,2})$/;
const MANIFEST_KEYS = ["file", "size", "sha256", "source", "parts"];
const PART_KEYS = ["name", "size", "sha256"];
const isInt = (n, max) => Number.isInteger(n) && n > 0 && n <= max;
const sameKeys = (o, keys) => o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).length === keys.length && keys.every((k) => Object.prototype.hasOwnProperty.call(o, k));

export function validateManifest(manifest, trusted) {
  const fail = (m) => ({ ok: false, error: `Engine manifest rejected: ${m}` });
  if (!sameKeys(manifest, MANIFEST_KEYS)) return fail("unexpected structure");
  if (manifest.file !== "ffmpeg-core.wasm") return fail("wrong file name");
  if (!isInt(manifest.size, 64 * 1024 * 1024) || !HEX64.test(manifest.sha256) || typeof manifest.source !== "string") return fail("bad size or digest");
  if (!Array.isArray(manifest.parts) || manifest.parts.length < 1 || manifest.parts.length > 16) return fail("bad part count");
  let sum = 0;
  const seen = new Set();
  for (let i = 0; i < manifest.parts.length; i++) {
    const p = manifest.parts[i];
    if (!sameKeys(p, PART_KEYS)) return fail(`part ${i} has an unexpected structure`);
    const m = PART_NAME.exec(p.name);
    if (!m || Number(m[1]) !== i) return fail(`part ${i} has the wrong name or is out of order`);
    if (seen.has(p.name)) return fail(`duplicate part ${p.name}`);
    seen.add(p.name);
    if (!isInt(p.size, 16 * 1024 * 1024) || !HEX64.test(p.sha256)) return fail(`part ${i} has a bad size or digest`);
    sum += p.size;
  }
  if (sum !== manifest.size) return fail("part sizes do not add up to the file size");
  // Must be exactly the release-specific trusted values compiled into the app.
  if (manifest.size !== trusted.size || manifest.sha256 !== trusted.sha256) return fail("does not match this release");
  if (manifest.parts.length !== trusted.parts.length) return fail("wrong number of parts for this release");
  for (let i = 0; i < trusted.parts.length; i++) {
    const t = trusted.parts[i], p = manifest.parts[i];
    if (p.name !== t.name || p.size !== t.size || p.sha256 !== t.sha256) return fail(`part ${i} does not match this release`);
  }
  return { ok: true, parts: trusted.parts };
}

export function concatParts(buffers, totalSize) {
  const out = new Uint8Array(totalSize);
  let off = 0;
  for (const b of buffers) {
    if (off + b.length > totalSize) throw new Error("oversized");
    out.set(b, off);
    off += b.length;
  }
  if (off !== totalSize) throw new Error("incomplete");
  return out;
}

/** Hashes each part (by index), then the complete reconstructed file. sha256 is async (Uint8Array)=>hex. */
export async function verifyAssembled(buffers, trusted, sha256) {
  if (buffers.length !== trusted.parts.length) return { ok: false, reason: "count", detail: `expected ${trusted.parts.length} parts, got ${buffers.length}` };
  for (let i = 0; i < buffers.length; i++) {
    const t = trusted.parts[i];
    if (buffers[i].length !== t.size) return { ok: false, reason: "size", index: i, detail: `part ${i} is ${buffers[i].length} bytes, expected ${t.size}` };
    if ((await sha256(buffers[i])) !== t.sha256) return { ok: false, reason: "part-hash", index: i, detail: `part ${i} failed its digest` };
  }
  let whole;
  try { whole = concatParts(buffers, trusted.size); } catch (e) { return { ok: false, reason: "size", detail: e.message }; }
  if ((await sha256(whole)) !== trusted.sha256) return { ok: false, reason: "whole-hash", detail: "the reconstructed engine failed its whole-file digest" };
  return { ok: true, whole };
}

/** Verifies an executable script's bytes against the trusted digest before it is ever executed. */
export async function verifyScript(bytes, trustedEntry, sha256) {
  if (!trustedEntry) return false;
  return bytes.length === trustedEntry.size && (await sha256(bytes)) === trustedEntry.sha256;
}

// The FFmpeg wrapper builds its worker URL from the page URL of its own <script>. Because we execute the wrapper from a
// verified blob: URL, that lookup would point nowhere (and an unverified same-origin worker file would be run otherwise).
// So after the wrapper's bytes are verified, exactly one expression is replaced with the blob: URL of the ALSO-verified worker.
export const WORKER_EXPR = "new URL(e.p+e.u(814),e.b)";
export function patchWrapperWorker(wrapperText, workerBlobUrl) {
  const first = wrapperText.indexOf(WORKER_EXPR);
  if (first < 0 || wrapperText.indexOf(WORKER_EXPR, first + 1) >= 0) return null; // must occur exactly once
  if (!/^blob:[A-Za-z0-9:/._-]+$/.test(workerBlobUrl)) return null;
  return wrapperText.slice(0, first) + `new URL(${JSON.stringify(workerBlobUrl)},e.b)` + wrapperText.slice(first + WORKER_EXPR.length);
}
