"use client";

import { acceptImages, checkImageDims } from "../../lib/limits.mjs";
import { useEffect, useRef, useState } from "react";
import { Clapperboard, ChevronUp, ChevronDown, Trash2, Loader2, FileOutput, X } from "lucide-react";

// Encoder is served from our own origin (copied from the pinned npm package gif.js@0.2.0, MIT)
// by scripts/copy-vendor.mjs, so no third-party script runs and the worker is same-origin.
const GIF_SCRIPT = "/vendor/gifjs/gif.js";
const GIF_WORKER = "/vendor/gifjs/gif.worker.js";
const IMAGE_TIMEOUT_MS = 15000;
const ENCODE_TIMEOUT_MS = 120000;
const MAX_FRAMES = 60;
const FRAME_SIZE = 480;

function loadEncoder() {
  if (window.GIF) return Promise.resolve(window.GIF);
  return new Promise((resolve, reject) => {
    document.querySelectorAll(`script[data-gif-encoder]`).forEach((n) => n.remove()); // clear a failed earlier attempt so retry works
    const s = document.createElement("script");
    s.src = GIF_SCRIPT;
    s.dataset.gifEncoder = "1";
    const timer = setTimeout(() => { s.remove(); reject(new Error("The GIF encoder took too long to load.")); }, 15000);
    s.onload = () => {
      clearTimeout(timer);
      if (window.GIF) resolve(window.GIF);
      else { s.remove(); reject(new Error("The GIF encoder loaded but is not available in this browser.")); }
    };
    s.onerror = () => { clearTimeout(timer); s.remove(); reject(new Error("Could not load the GIF encoder. Check your connection and try again.")); };
    document.head.appendChild(s);
  });
}

function decodeImage(item) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = setTimeout(() => { img.src = ""; reject(new Error(`"${item.file.name}" took too long to decode.`)); }, IMAGE_TIMEOUT_MS);
    img.onload = () => {
      clearTimeout(timer);
      const tooBig = checkImageDims(img.naturalWidth, img.naturalHeight);
      if (tooBig) reject(new Error(`"${item.file.name}": ${tooBig}`));
      else resolve(img);
    };
    img.onerror = () => { clearTimeout(timer); reject(new Error(`"${item.file.name}" could not be read as an image (corrupted or unsupported format).`)); };
    img.src = item.url;
  });
}

function drawImageCover(ctx, img, dx, dy, dw, dh) {
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const dstRatio = dw / dh;
  let sx, sy, sw, sh;
  if (srcRatio > dstRatio) {
    sh = img.naturalHeight;
    sw = sh * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
    sy = 0;
  } else {
    sw = img.naturalWidth;
    sh = sw / dstRatio;
    sx = 0;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export default function GifMakerClient() {
  const [files, setFiles] = useState([]); // { id, file, url }
  const [delay, setDelay] = useState(400);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [result, setResult] = useState(null); // { url, bytes, frames, delay }
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const idCounter = useRef(0);
  const jobRef = useRef(0); // increments on every build/cancel/change; older jobs ignore their own results
  const gifRef = useRef(null);
  const filesRef = useRef([]);
  const resultRef = useRef(null);
  useEffect(() => {
    filesRef.current = files;
    resultRef.current = result;
  });

  const stopJob = () => {
    jobRef.current += 1;
    try { gifRef.current?.abort(); } catch { /* already finished */ }
    gifRef.current = null;
  };
  const clearResult = () => {
    setResult((prev) => { if (prev) URL.revokeObjectURL(prev.url); return null; });
  };
  // Any change to photos or settings makes an existing result stale: drop it and stop a running job.
  const invalidate = () => { stopJob(); setBusy(false); setProgress(0); setStage(""); setError(null); clearResult(); };

  useEffect(() => () => {
    jobRef.current += 1;
    try { gifRef.current?.abort(); } catch { /* ignore */ }
    filesRef.current.forEach((f) => URL.revokeObjectURL(f.url));
    if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
  }, []);

  const addFiles = (fileList) => {
    const all = Array.from(fileList || []);
    const { picked, message } = acceptImages(all, files.length);
    invalidate();
    if (message) setError(message);
    if (!picked.length) return;
    setFiles((prev) => {
      const room = Math.max(0, MAX_FRAMES - prev.length);
      if (picked.length > room) setError(`Only ${MAX_FRAMES} photos are allowed per GIF; the extra ones were ignored.`);
      return [
        ...prev,
        ...picked.slice(0, room).map((file) => {
          idCounter.current += 1;
          return { id: `f${idCounter.current}`, file, url: URL.createObjectURL(file) };
        }),
      ];
    });
  };

  const removeFile = (id) => {
    invalidate();
    setFiles((prev) => {
      const gone = prev.find((f) => f.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return prev.filter((f) => f.id !== id);
    });
  };
  const move = (index, dir) => {
    invalidate();
    setFiles((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const cancel = () => {
    stopJob();
    setBusy(false);
    setProgress(0);
    setStage("");
    setError("Cancelled. Nothing was produced.");
  };

  const build = async () => {
    if (files.length < 2 || busy) return; // duplicate clicks are ignored while a job runs
    clearResult();
    stopJob();
    const job = jobRef.current;
    const alive = () => jobRef.current === job;
    const snapshot = files.slice();
    const frameDelay = delay;
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      setStage("Loading encoder…");
      const GIF = await loadEncoder();
      if (!alive()) return;
      setStage("Reading photos…");
      const loaded = [];
      for (const item of snapshot) {
        loaded.push(await decodeImage(item));
        if (!alive()) return;
      }
      setStage("Encoding…");
      const gif = new GIF({ workers: 2, quality: 10, workerScript: GIF_WORKER, width: FRAME_SIZE, height: FRAME_SIZE, repeat: 0 });
      gifRef.current = gif;
      loaded.forEach((img) => {
        const canvas = document.createElement("canvas");
        canvas.width = FRAME_SIZE;
        canvas.height = FRAME_SIZE;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, FRAME_SIZE, FRAME_SIZE);
        drawImageCover(ctx, img, 0, 0, FRAME_SIZE, FRAME_SIZE);
        gif.addFrame(canvas, { copy: true, delay: frameDelay });
      });
      const blob = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => { try { gif.abort(); } catch { /* ignore */ } reject(new Error("Encoding took too long and was stopped.")); }, ENCODE_TIMEOUT_MS);
        gif.on("progress", (p) => { if (alive()) setProgress(Math.round(p * 100)); });
        gif.on("abort", () => { clearTimeout(timer); reject(new Error("aborted")); });
        gif.on("finished", (b) => { clearTimeout(timer); resolve(b); });
        gif.render();
      });
      if (!alive()) return;
      // Validate before offering a download: must be a non-empty GIF89a file.
      const head = new Uint8Array(await blob.slice(0, 6).arrayBuffer());
      const sig = String.fromCharCode(...head);
      if (blob.size < 20 || (sig !== "GIF89a" && sig !== "GIF87a")) throw new Error("The encoder returned an invalid file.");
      if (!alive()) return;
      setResult({ url: URL.createObjectURL(blob), bytes: blob.size, frames: snapshot.length, delay: frameDelay });
      setStage("");
    } catch (e) {
      if (alive() && e.message !== "aborted") setError(e.message || "Couldn't build the GIF. Try fewer or smaller images.");
    } finally {
      if (alive()) { setBusy(false); gifRef.current = null; }
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = "animation.gif";
    a.click();
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          addFiles(e.dataTransfer.files);
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/40 px-6 py-10 text-center transition hover:border-amber-400/40"
      >
        <Clapperboard className="mb-2 h-8 w-8 text-slate-600" />
        <p className="text-sm font-medium text-slate-300">Drag & drop photos here, or tap to add (2 or more)</p>
        <p className="mt-1 text-xs text-slate-500">They&apos;ll play in this order, looping forever</p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <div className="mt-4 flex flex-col gap-2">
          {files.map((f, i) => (
            <div
              key={f.id}
              className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2"
            >
              <img src={f.url} alt="" className="h-8 w-8 shrink-0 rounded object-cover" />
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-800 font-mono text-[11px] text-slate-400">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{f.file.name}</span>
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label="Move up"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-20"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === files.length - 1}
                aria-label="Move down"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-20"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                onClick={() => removeFile(f.id)}
                aria-label="Remove photo"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4">
        <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">
          Frame delay — {delay}ms per photo
        </label>
        <input
          type="range"
          min="100"
          max="1200"
          step="50"
          value={delay}
          onChange={(e) => { invalidate(); setDelay(Number(e.target.value)); }}
          className="h-12 w-full accent-amber-400"
        />
      </div>

      {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
      {busy && stage && <p role="status" className="mt-3 text-xs text-slate-400">{stage}</p>}

      {result && (
        <>
          <div className="mt-4 flex justify-center overflow-hidden rounded-xl border border-slate-800 bg-white p-2">
            <img src={result.url} alt="GIF preview" className="max-h-64" />
          </div>
          <p role="status" className="mt-2 text-xs text-slate-400">
            Ready: {result.frames} frames, {result.delay} ms each, loops forever, {(result.bytes / 1024).toFixed(0)} KB. Output is a 480 × 480 square; photos are cropped to fill it.
          </p>
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          onClick={build}
          disabled={files.length < 2 || busy}
          className="inline-flex h-12 items-center gap-2 rounded-lg bg-amber-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clapperboard className="h-4 w-4" />}
          {busy ? `Encoding… ${progress}%` : "Build GIF"}
        </button>
        {busy && (
          <button
            onClick={cancel}
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-slate-700 px-5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        )}
        {result && (
          <button
            onClick={download}
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-amber-400/40 px-5 text-sm font-semibold text-amber-400 transition hover:bg-amber-400/10"
          >
            <FileOutput className="h-4 w-4" />
            Download animation.gif
          </button>
        )}
      </div>
    </div>
  );
}
