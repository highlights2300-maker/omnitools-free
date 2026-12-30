// Loads the FFmpeg WebAssembly engine from our own origin, verifying every executable byte before it runs.
// - All engine files (wrapper scripts, worker chunk, core script, wasm) are fetched as bytes, checked against digests
//   compiled into the app (engine-trust.generated.js) and only then executed from blob: URLs.
// - The 30.6 MiB wasm is stored as hash-verified parts (hosts such as Cloudflare cap one file at 25 MiB). Each part, the
//   manifest structure/order/sizes AND the complete reconstructed file are verified. Any failure is retried once with the
//   browser/service-worker caches bypassed and cleared, then reported; nothing unverified is ever executed.
// - Progress is real, a stalled download times out, oversized responses are cut off, and the download can be cancelled.
// Nothing here sends user files anywhere: it only downloads the processing engine.
import { ENGINE_TRUST } from "./engine-trust.generated";
import { validateManifest, verifyAssembled, verifyScript, patchWrapperWorker, MAX_MANIFEST_BYTES } from "./engine-integrity.mjs";

export class EngineError extends Error {} // message is safe and useful to show to the person

const STALL_TIMEOUT_MS = 45000;
const base = "/ffmpeg/";

async function sha256Hex(bytes) {
  if (!globalThis.crypto?.subtle) throw new EngineError("This browser cannot verify the video engine (a secure https connection is required).");
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Reads a response body with a hard byte limit (aborts as soon as the limit is exceeded) and progress callback.
async function readLimited(res, limit, onBytes) {
  if (!res.ok) throw new EngineError(`Download failed (${res.status}).`);
  const declared = Number(res.headers.get("content-length"));
  if (declared && declared > limit) { res.body?.cancel?.(); throw new EngineError("A video engine file is larger than expected and was refused."); }
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
    if (got > limit) { reader.cancel(); throw new EngineError("A video engine file is larger than expected and was refused."); }
    chunks.push(value);
    onBytes?.(value.length);
  }
  const out = new Uint8Array(got);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}

async function forgetCached(url) {
  try { for (const name of await caches.keys()) if (name.startsWith("quickzeta-")) await (await caches.open(name)).delete(url); } catch { /* no Cache API */ }
}

// Fetches a small executable asset, verifies it, returns a blob: URL (revoked by releaseEngine).
const blobUrls = new Set();
async function verifiedScriptUrl(name, signal, transform) {
  const trusted = ENGINE_TRUST.scripts[name];
  for (let attempt = 0; attempt < 2; attempt++) {
    const url = base + name;
    const bytes = await readLimited(await fetch(url, { signal, cache: attempt ? "reload" : "default" }), trusted.size, null).catch((e) => { if (attempt) throw e; return null; });
    if (bytes && (await verifyScript(bytes, trusted, sha256Hex))) {
      let payload = bytes;
      if (transform) {
        const text = transform(new TextDecoder().decode(bytes));
        if (text === null) throw new EngineError(`The video engine file ${name} is not the expected build.`);
        payload = new TextEncoder().encode(text);
      }
      const u = URL.createObjectURL(new Blob([payload], { type: "text/javascript" }));
      blobUrls.add(u);
      return u;
    }
    await forgetCached(url);
  }
  throw new EngineError(`The video engine file ${name} failed its integrity check twice. Reload the page and try again.`);
}

function runScript(blobUrl) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = blobUrl;
    s.onload = () => resolve();
    s.onerror = () => { s.remove(); reject(new EngineError("Could not start the video engine.")); };
    document.head.appendChild(s);
  });
}

let globals = null;
export async function loadFfmpegGlobals() {
  if (!globals) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 30000);
    try {
      // The wrapper needs ffmpeg.js and ffmpeg-util.js; they are executed only after their bytes match the trusted digests.
      const workerUrl = await verifiedScriptUrl("814.ffmpeg.js", ctl.signal);
      await runScript(await verifiedScriptUrl("ffmpeg.js", ctl.signal, (t) => patchWrapperWorker(t, workerUrl)));
      await runScript(await verifiedScriptUrl("ffmpeg-util.js", ctl.signal));
    } catch (e) {
      if (ctl.signal.aborted) throw new EngineError("The video engine took too long to load.");
      throw e instanceof EngineError ? e : new EngineError("Could not load the video engine. Check your connection and try again.");
    } finally { clearTimeout(t); }
    if (!window.FFmpegWASM || !window.FFmpegUtil) throw new EngineError("The video engine loaded but is not available in this browser.");
    globals = { FFmpeg: window.FFmpegWASM.FFmpeg, fetchFile: window.FFmpegUtil.fetchFile };
  }
  return globals;
}

let cached = null; // { coreURL, wasmURL }
export function releaseEngine() {
  for (const u of blobUrls) URL.revokeObjectURL(u);
  blobUrls.clear();
  cached = null;
}

async function downloadVerifiedWasm(controller, arm, onProgress, fresh) {
  const manifestRes = await fetch(base + "wasm/manifest.json", { signal: controller.signal, cache: fresh ? "reload" : "default" });
  const manifestBytes = await readLimited(manifestRes, MAX_MANIFEST_BYTES, null);
  let manifest;
  try { manifest = JSON.parse(new TextDecoder().decode(manifestBytes)); } catch { throw new EngineError("Engine manifest rejected: it is not valid JSON."); }
  const v = validateManifest(manifest, ENGINE_TRUST.wasm);
  if (!v.ok) throw new EngineError(v.error);
  let loaded = 0;
  const buffers = [];
  for (const part of ENGINE_TRUST.wasm.parts) {
    const url = base + "wasm/" + part.name;
    const bytes = await readLimited(await fetch(url, { signal: controller.signal, cache: fresh ? "reload" : "default" }), part.size, (n) => { loaded += n; arm(); onProgress?.(loaded, ENGINE_TRUST.wasm.size); });
    buffers.push(bytes);
  }
  const verdict = await verifyAssembled(buffers, ENGINE_TRUST.wasm, sha256Hex);
  if (!verdict.ok) {
    const e = new EngineError(`The video engine failed its integrity check (${verdict.detail}).`);
    e.bad = verdict;
    throw e;
  }
  return verdict.whole;
}

/** @param {{ onProgress?: (loaded:number,total:number)=>void, signal?: AbortSignal }} opts */
export async function loadCoreUrls({ onProgress, signal } = {}) {
  if (cached) return cached;
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  let stall;
  const created = []; // blob: URLs made by this call (the wrapper's own verified blobs are kept for the page session)
  const arm = () => { clearTimeout(stall); stall = setTimeout(() => controller.abort(new Error("stalled")), STALL_TIMEOUT_MS); };
  try {
    arm();
    const coreURL = await verifiedScriptUrl("ffmpeg-core.js", controller.signal);
    created.push(coreURL);
    let whole = null;
    for (let attempt = 0; attempt < 2 && !whole; attempt++) {
      try {
        whole = await downloadVerifiedWasm(controller, arm, onProgress, attempt > 0);
      } catch (e) {
        if (controller.signal.aborted || !(e instanceof EngineError) || !e.bad || attempt) throw e;
        // corrupted or mis-ordered data: forget every cached copy, then try once more bypassing caches
        await Promise.all([...ENGINE_TRUST.wasm.parts.map((p) => forgetCached(base + "wasm/" + p.name)), forgetCached(base + "wasm/manifest.json")]);
      }
    }
    if (!whole) throw new EngineError("The video engine failed its integrity check twice. Reload the page and try again.");
    const wasmURL = URL.createObjectURL(new Blob([whole], { type: "application/wasm" }));
    blobUrls.add(wasmURL);
    created.push(wasmURL);
    cached = { coreURL, wasmURL };
    return cached;
  } catch (e) {
    for (const u of created) { URL.revokeObjectURL(u); blobUrls.delete(u); } // never leave half-built engine URLs behind
    if (signal?.aborted) throw new EngineError("Cancelled.");
    if (controller.signal.aborted) throw new EngineError("The video engine download stalled. Check your connection and try again.");
    if (e instanceof EngineError) throw e;
    throw new EngineError("Could not download the video engine. Check your connection and try again.");
  } finally {
    clearTimeout(stall);
    signal?.removeEventListener("abort", onAbort);
  }
}
