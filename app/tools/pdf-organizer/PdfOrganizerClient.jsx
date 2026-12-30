"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PDFDocument, degrees } from "pdf-lib";
import { LayoutGrid, RotateCcw, RotateCw, Trash2, ArrowLeft, ArrowRight, Eye, FileText, Loader2, FileOutput, Undo2, X } from "lucide-react";
import { LIMITS } from "../../lib/limits.mjs";
import * as O from "../../lib/pdf-organize.mjs";

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(2)} MB`;
}

// Renders one page to a canvas (never uploaded anywhere: pdf.js runs in this tab).
async function renderPage(doc, srcIndex, targetWidth) {
  const page = await doc.getPage(srcIndex + 1);
  const base = page.getViewport({ scale: 1 });
  const scale = targetWidth / base.width;
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  return canvas;
}

function Thumb({ doc, src, rot, queue }) {
  const holder = useRef(null);
  const [state, setState] = useState("idle");
  useEffect(() => {
    const el = holder.current;
    if (!el || !doc) return;
    let cancelled = false;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      queue.add(async () => {
        if (cancelled) return;
        try {
          const canvas = await renderPage(doc, src, 220);
          if (cancelled) return;
          canvas.className = "h-full w-full object-contain";
          el.replaceChildren(canvas);
          setState("done");
        } catch { if (!cancelled) setState("error"); }
      });
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => { cancelled = true; io.disconnect(); };
  }, [doc, src, queue]);
  return (
    <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-md bg-white" aria-hidden="true">
      {/* The canvas is put into `holder` by hand, so React must not render children there (it would try to remove nodes it no longer owns). */}
      <div ref={holder} data-thumb={state} className="flex h-full w-full items-center justify-center transition-transform duration-150" style={{ transform: `rotate(${rot}deg)` }} />
      {state !== "done" && <span className="absolute text-[10px] text-slate-400">{state === "error" ? "No preview" : "…"}</span>}
    </div>
  );
}

// A tiny sequential job queue so a 500-page document does not render 500 canvases at once.
function makeQueue() {
  let running = 0; const jobs = [];
  const pump = () => { while (running < 2 && jobs.length) { const j = jobs.shift(); running++; j().finally(() => { running--; pump(); }); } };
  return { add(fn) { jobs.push(fn); pump(); }, clear() { jobs.length = 0; } };
}

export default function PdfOrganizerClient() {
  const [file, setFile] = useState(null);
  const [state, setState] = useState(O.initState(0));
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState("");
  const [range, setRange] = useState("");
  const [result, setResult] = useState(null); // { url, size, pages, name }
  const [preview, setPreview] = useState(null); // page id
  const [dragId, setDragId] = useState(null);
  const docRef = useRef(null);
  const bytesRef = useRef(null);
  const inputRef = useRef(null);
  const [queue] = useState(makeQueue);
  const [pdfDoc, setPdfDoc] = useState(null);

  const clearResult = useCallback(() => setResult((r) => { if (r) URL.revokeObjectURL(r.url); return null; }), []);
  const change = (fn) => { setState(fn); clearResult(); setNote(""); setError(null); };

  const closeDoc = useCallback(() => {
    setPdfDoc(null);
    queue.clear();
    try { const d = docRef.current; if (d) (d.__task || d).destroy(); } catch { /* already gone */ }
    docRef.current = null; bytesRef.current = null;
  }, [queue]);
  useEffect(() => () => closeDoc(), [closeDoc]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const onPickFile = async (f) => {
    if (!f) return;
    setError(null); setNote("");
    if (f.type !== "application/pdf" && !/\.pdf$/i.test(f.name)) { setError(`“${f.name}” is not a PDF.`); return; }
    const sizeProblem = f.size > LIMITS.pdfBytes ? `That file is ${Math.round(f.size / 1048576)} MB. This tool accepts PDFs up to ${Math.round(LIMITS.pdfBytes / 1048576)} MB so your browser tab does not run out of memory.` : f.size === 0 ? "That file is empty (0 bytes)." : null;
    if (sizeProblem) { setError(sizeProblem); return; }
    setLoading(true); clearResult(); closeDoc();
    try {
      const bytes = await f.arrayBuffer();
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.min.mjs";
      const task = pdfjsLib.getDocument({ data: bytes.slice(0) });
      const doc = await task.promise;
      doc.__task = task;
      if (doc.numPages > O.MAX_PAGES) { task.destroy(); setError(`That PDF has ${doc.numPages} pages. This tool handles up to ${O.MAX_PAGES} pages so your browser stays responsive. Split it first.`); setLoading(false); return; }
      // pdf-lib must also be able to read it, otherwise export would fail later, so find out now.
      await PDFDocument.load(bytes.slice(0));
      docRef.current = doc; bytesRef.current = bytes; setPdfDoc(doc);
      setFile(f); setPageCount(doc.numPages); setState(O.initState(doc.numPages)); setRange("");
    } catch (e) {
      console.error("PDF organiser could not open the file:", e);
      const enc = /password|encrypt/i.test(String(e && (e.name + " " + e.message)));
      setError(enc ? "That PDF is password-protected or encrypted. Remove the password first, then try again." : "Couldn't read that PDF. It may be damaged, or it may not be a real PDF file.");
    } finally { setLoading(false); }
  };

  const reset = () => { closeDoc(); clearResult(); setFile(null); setState(O.initState(0)); setPageCount(0); setError(null); setNote(""); setPreview(null); };

  const exportPdf = async (onlySelected) => {
    setBusy(true); setError(null); setNote("");
    try {
      const plan = O.buildPlan(state, { onlySelected });
      if (!onlySelected && O.isIdentity(plan, pageCount)) { setNote("Nothing has been changed yet, so the export would be identical to the original."); }
      const out = await O.buildOrganized({ PDFDocument, degrees }, bytesRef.current.slice(0), plan);
      const blob = new Blob([out], { type: "application/pdf" });
      clearResult();
      const base = file.name.replace(/\.pdf$/i, "");
      setResult({ url: URL.createObjectURL(blob), size: blob.size, pages: plan.length, name: `${base}-${onlySelected ? "extracted" : "organized"}.pdf` });
    } catch (e) { setError(e && e.message && /pages|selected|nothing|exist/i.test(e.message) ? e.message : "Couldn't build the new PDF from these pages. Try a different file."); }
    finally { setBusy(false); }
  };
  const download = () => { if (!result) return; const a = document.createElement("a"); a.href = result.url; a.download = result.name; a.click(); };

  const sel = O.selectedIds(state);
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40";
  const iconBtn = "inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-700 text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-30";

  const previewIdx = preview == null ? -1 : state.pages.findIndex((p) => p.id === preview);
  useEffect(() => {
    if (previewIdx < 0) return;
    const h = (e) => { if (e.key === "Escape") setPreview(null); };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [previewIdx]);

  if (!file) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div onClick={() => inputRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onPickFile(e.dataTransfer.files?.[0]); }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/40 px-6 py-16 text-center transition hover:border-amber-400/50">
          {loading ? <Loader2 className="mb-3 h-9 w-9 animate-spin text-amber-400" /> : <LayoutGrid className="mb-3 h-9 w-9 text-slate-600" />}
          <p className="text-sm font-medium text-slate-300">{loading ? "Reading your PDF…" : "Drag & drop a PDF, or tap to choose one"}</p>
          <p className="mt-1 text-xs text-slate-500">Up to {Math.round(LIMITS.pdfBytes / 1048576)} MB and {O.MAX_PAGES} pages · nothing is uploaded</p>
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3">
        <FileText className="h-8 w-8 shrink-0 text-amber-400" />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{file.name}</p>
          <p className="font-mono text-xs text-slate-500">{formatBytes(file.size)} · {pageCount} page{pageCount === 1 ? "" : "s"} originally · {state.pages.length} now{state.trash.length ? ` · ${state.trash.length} deleted` : ""}</p></div>
        <button onClick={reset} className={btn}>Choose another file</button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Organise pages">
        <button className={btn} onClick={() => change((s) => O.selectAll(s, true))}>Select all</button>
        <button className={btn} onClick={() => change((s) => O.selectAll(s, false))} disabled={!sel.length}>Select none</button>
        <label className="flex items-center gap-1 text-xs text-slate-400">Pages
          <input value={range} onChange={(e) => setRange(e.target.value)} placeholder="e.g. 1-3, 7" aria-label="Page range to select" className="h-9 w-28 rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100" />
        </label>
        <button className={btn} onClick={() => { const r = O.parseRange(range, state.pages.length); if (r.error) { setError(r.error); return; } change((s) => O.selectPositions(s, r.positions)); }}>Select range</button>
        <span className="mx-1 hidden h-6 w-px bg-slate-700 sm:block" />
        <button className={btn} onClick={() => change((s) => O.rotatePages(s, sel, -90))} disabled={!sel.length}><RotateCcw className="h-3.5 w-3.5" />Rotate selected left</button>
        <button className={btn} onClick={() => change((s) => O.rotatePages(s, sel, 90))} disabled={!sel.length}><RotateCw className="h-3.5 w-3.5" />Rotate selected right</button>
        <button className={btn} onClick={() => change((s) => O.deletePages(s, sel))} disabled={!sel.length}><Trash2 className="h-3.5 w-3.5" />Delete selected</button>
        <button className={btn} onClick={() => change((s) => O.restoreDeleted(s))} disabled={!state.trash.length}><Undo2 className="h-3.5 w-3.5" />Restore deleted ({state.trash.length})</button>
        <button className={btn} onClick={() => change((s) => O.reversePages(s))} disabled={state.pages.length < 2}>Reverse order</button>
        <button className={btn} onClick={() => change(() => O.resetAll(pageCount))}>Start over</button>
      </div>

      <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" aria-label="Pages in the new order">
        {state.pages.map((p, i) => (
          <li key={p.id} draggable onDragStart={() => setDragId(p.id)} onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (dragId != null) change((s) => O.moveToIndex(s, dragId, i)); setDragId(null); }}
            data-page-src={p.src + 1} data-page-rot={p.rot}
            className={`rounded-xl border p-2 ${p.selected ? "border-amber-400 bg-amber-400/10" : "border-slate-800 bg-slate-950/40"}`}>
            <Thumb doc={pdfDoc} src={p.src} rot={p.rot} queue={queue} />
            <div className="mt-2 flex items-center justify-between gap-1">
              <label className="flex items-center gap-1.5 text-xs text-slate-300">
                <input type="checkbox" checked={p.selected} onChange={() => change((s) => O.toggleSelect(s, p.id))} aria-label={`Select page ${i + 1}`} className="h-4 w-4 accent-amber-400" />
                <span>Page {i + 1}</span>
              </label>
              <span className="text-[10px] text-slate-500" title="Position in the original file">{p.src + 1 !== i + 1 ? `was ${p.src + 1}` : ""}{p.rot ? ` ${p.rot}°` : ""}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              <button className={iconBtn} aria-label={`Move page ${i + 1} earlier`} disabled={i === 0} onClick={() => change((s) => O.movePage(s, p.id, -1))}><ArrowLeft className="h-3.5 w-3.5" /></button>
              <button className={iconBtn} aria-label={`Move page ${i + 1} later`} disabled={i === state.pages.length - 1} onClick={() => change((s) => O.movePage(s, p.id, 1))}><ArrowRight className="h-3.5 w-3.5" /></button>
              <button className={iconBtn} aria-label={`Rotate page ${i + 1} left`} onClick={() => change((s) => O.rotatePages(s, [p.id], -90))}><RotateCcw className="h-3.5 w-3.5" /></button>
              <button className={iconBtn} aria-label={`Rotate page ${i + 1} right`} onClick={() => change((s) => O.rotatePages(s, [p.id], 90))}><RotateCw className="h-3.5 w-3.5" /></button>
              <button className={iconBtn} aria-label={`Preview page ${i + 1}`} onClick={() => setPreview(p.id)}><Eye className="h-3.5 w-3.5" /></button>
              <button className={iconBtn} aria-label={`Delete page ${i + 1}`} onClick={() => change((s) => O.deletePages(s, [p.id]))}><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </li>
        ))}
      </ol>
      {!state.pages.length && <p className="mt-4 rounded-lg border border-slate-800 p-4 text-sm text-slate-400">Every page is deleted. Use “Restore deleted” or “Start over”.</p>}

      {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
      {note && <p role="status" className="mt-3 text-xs text-amber-300">{note}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button onClick={() => exportPdf(false)} disabled={busy || !state.pages.length} className="inline-flex h-12 items-center gap-2 rounded-lg bg-amber-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LayoutGrid className="h-4 w-4" />}{busy ? "Building…" : `Export ${state.pages.length} page${state.pages.length === 1 ? "" : "s"}`}
        </button>
        <button onClick={() => exportPdf(true)} disabled={busy || !sel.length} className="inline-flex h-12 items-center gap-2 rounded-lg border border-amber-400/40 px-5 text-sm font-semibold text-amber-300 transition hover:bg-amber-400/10 disabled:cursor-not-allowed disabled:opacity-40">
          Extract {sel.length} selected
        </button>
        {result && (
          <button onClick={download} className="inline-flex h-12 items-center gap-2 rounded-lg border border-emerald-400/40 px-5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/10">
            <FileOutput className="h-4 w-4" />Download {result.name} · {result.pages} page{result.pages === 1 ? "" : "s"} · {formatBytes(result.size)}
          </button>
        )}
      </div>

      {previewIdx >= 0 && (
        <PreviewDialog key={`${preview}-${state.pages[previewIdx].rot}`} doc={pdfDoc} page={state.pages[previewIdx]} position={previewIdx + 1} total={state.pages.length}
          onClose={() => setPreview(null)} onPrev={() => setPreview(state.pages[previewIdx - 1].id)} onNext={() => setPreview(state.pages[previewIdx + 1].id)} />
      )}
    </div>
  );
}

function PreviewDialog({ doc, page, position, total, onClose, onPrev, onNext }) {
  const holder = useRef(null);
  const [err, setErr] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let cancelled = false;
    renderPage(doc, page.src, 700).then((c) => { if (!cancelled && holder.current) { c.className = "max-h-[70vh] max-w-full object-contain"; holder.current.replaceChildren(c); setDone(true); } }).catch(() => !cancelled && setErr(true));
    return () => { cancelled = true; };
  }, [doc, page.src]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Preview of page ${position}`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="max-h-full w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-slate-200">Page {position} of {total} <span className="text-xs text-slate-500">(original page {page.src + 1}{page.rot ? `, rotated ${page.rot}°` : ""})</span></p>
          <button autoFocus onClick={onClose} aria-label="Close preview" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </div>
        <div className="relative flex min-h-[200px] items-center justify-center overflow-auto rounded-lg bg-white p-2">
          <div ref={holder} data-preview style={{ transform: `rotate(${page.rot}deg)` }} className="flex items-center justify-center" />
          {!done && <span className="absolute text-sm text-slate-400">{err ? "No preview available" : "Loading…"}</span>}
        </div>
        <div className="mt-3 flex justify-between">
          <button className="h-9 rounded-lg border border-slate-700 px-3 text-xs text-slate-200 disabled:opacity-40" onClick={onPrev} disabled={position === 1}>Previous page</button>
          <button className="h-9 rounded-lg border border-slate-700 px-3 text-xs text-slate-200 disabled:opacity-40" onClick={onNext} disabled={position === total}>Next page</button>
        </div>
      </div>
    </div>
  );
}
