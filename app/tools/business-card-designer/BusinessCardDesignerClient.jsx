"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileOutput } from "lucide-react";
import { cardGeometry, fitFontSize, SIZES } from "../../lib/card-spec.mjs";

const inputClass =
  "h-12 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-amber-400/50";

export default function BusinessCardDesignerClient() {
  const [name, setName] = useState("Jordan Blake");
  const [title, setTitle] = useState("Founder & Designer");
  const [company, setCompany] = useState("Studio North");
  const [phone, setPhone] = useState("+1 555 012 3456");
  const [email, setEmail] = useState("jordan@studionorth.co");
  const [website, setWebsite] = useState("studionorth.co");
  const [tagline, setTagline] = useState("Design that works as hard as you do.");
  const [accent, setAccent] = useState("#fbbf24");
  const [bg, setBg] = useState("#0f172a");
  const [text, setText] = useState("#f8fafc");
  const [sizeKey, setSizeKey] = useState("us");
  const [withBleed, setWithBleed] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [qrOn, setQrOn] = useState(false);
  const [front, setFront] = useState(null); // { url, blob }
  const [back, setBack] = useState(null);
  const [error, setError] = useState(null);
  const [busyPdf, setBusyPdf] = useState(false);
  const urlsRef = useRef([]);

  const geo = useMemo(() => cardGeometry(sizeKey, withBleed), [sizeKey, withBleed]);

  /* eslint-disable react-hooks/set-state-in-effect -- renders the two card faces to canvases when any field changes */
  useEffect(() => {
    let cancelled = false;
    const [W, H] = geo.canvasPx;
    const { safePx } = geo;
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      return c;
    };
    const fit = (ctx, text, weight, start, maxW) =>
      fitFontSize((t, size) => { ctx.font = `${weight} ${size}px Arial, sans-serif`; return ctx.measureText(t).width; }, text, start, maxW, 12);
    const put = (ctx, text, weight, start, x, y, maxW, align = "left") => {
      const size = fit(ctx, text, weight, start, maxW);
      ctx.font = `${weight} ${size}px Arial, sans-serif`;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
    };

    // Front. Backgrounds always fill the WHOLE canvas (including the bleed); text stays inside the safe area.
    const fc = mk();
    const f = fc.getContext("2d");
    f.fillStyle = bg;
    f.fillRect(0, 0, W, H);
    f.fillStyle = accent;
    f.fillRect(0, 0, geo.trimPx.x + 18, H);
    f.textBaseline = "alphabetic";
    const left = safePx.x + 36;
    const maxW = safePx.x + safePx.w - left;
    const top = safePx.y;
    f.fillStyle = text;
    put(f, name, "700", 52, left, top + 130, maxW);
    f.fillStyle = accent;
    put(f, title, "400", 28, left, top + 175, maxW);
    f.fillStyle = text;
    put(f, company, "600", 24, left, top + 230, maxW);
    f.globalAlpha = 0.85;
    const bottom = safePx.y + safePx.h - 8; // leave room for descenders (g, p, y) inside the safe area
    put(f, phone, "400", 22, left, bottom - 70, maxW);
    put(f, email, "400", 22, left, bottom - 35, maxW);
    put(f, website, "400", 22, left, bottom, maxW);
    f.globalAlpha = 1;

    // Back
    const bc = mk();
    const b = bc.getContext("2d");
    b.fillStyle = accent;
    b.fillRect(0, 0, W, H);
    b.fillStyle = bg;
    const cx = geo.trimPx.x + geo.trimPx.w / 2;
    const cy = geo.trimPx.y + geo.trimPx.h / 2;
    const qrSize = Math.round(geo.safePx.h * 0.42);
    const shift = qrOn ? -qrSize / 2 : 0;
    put(b, company, "700", 56, cx, cy - 10 + shift, safePx.w, "center");
    b.globalAlpha = 0.85;
    put(b, tagline, "400", 24, cx, cy + 40 + shift, safePx.w, "center");
    b.globalAlpha = 1;

    const finish = async () => {
      try {
        if (qrOn && website.trim()) {
          const QRCode = (await import("qrcode")).default;
          const url = /^https?:\/\//i.test(website.trim()) ? website.trim() : `https://${website.trim()}`;
          const dataUrl = await QRCode.toDataURL(url, { width: qrSize, margin: 1, color: { dark: bg, light: "#ffffff" } });
          const img = new Image();
          await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = dataUrl; });
          if (cancelled) return;
          b.drawImage(img, cx - qrSize / 2, cy + 70 + shift + 20, qrSize, qrSize);
        }
        const toBlob = (c) => new Promise((res) => c.toBlob(res, "image/png"));
        const [fb, bb] = await Promise.all([toBlob(fc), toBlob(bc)]);
        if (cancelled) return;
        if (!fb || !bb) throw new Error("encode");
        const next = { f: { url: URL.createObjectURL(fb), blob: fb }, b: { url: URL.createObjectURL(bb), blob: bb } };
        urlsRef.current.push(next.f.url, next.b.url);
        setFront(next.f);
        setBack(next.b);
        setError(null);
        // keep only the two newest URLs alive
        while (urlsRef.current.length > 4) URL.revokeObjectURL(urlsRef.current.shift());
      } catch {
        if (!cancelled) setError("Could not render the card in this browser.");
      }
    };
    finish();
    return () => {
      cancelled = true;
    };
  }, [name, title, company, phone, email, website, tagline, accent, bg, text, geo, qrOn]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(
    () => () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    },
    []
  );

  const downloadUrl = (url, filename) => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  };

  const downloadPdf = async () => {
    if (!front || !back) return;
    setBusyPdf(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      doc.setTitle("Business card (print-ready)");
      const [pw, ph] = geo.pagePt;
      const [tx, ty, tw, th] = geo.trimBoxPt;
      for (const face of [front, back]) {
        const img = await doc.embedPng(new Uint8Array(await face.blob.arrayBuffer()));
        const page = doc.addPage([pw, ph]);
        page.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
        page.setTrimBox(tx, ty, tw, th);
        page.setBleedBox(0, 0, pw, ph);
      }
      const bytes = await doc.save();
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      downloadUrl(url, `business-card-${sizeKey}${withBleed ? "-bleed" : ""}.pdf`);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setError("Could not build the PDF.");
    } finally {
      setBusyPdf(false);
    }
  };

  const frontUrl = front?.url;
  const backUrl = back?.url;
  // Guide overlay (preview only — never part of the exported files), as percentages of the canvas.
  const [cw, ch] = geo.canvasPx;
  const pct = (v, total) => `${(v / total) * 100}%`;
  const guides =
    showGuides ? (
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {withBleed && (
          <div className="absolute border border-dashed border-red-400/90" style={{ left: pct(geo.trimPx.x, cw), top: pct(geo.trimPx.y, ch), width: pct(geo.trimPx.w, cw), height: pct(geo.trimPx.h, ch) }} />
        )}
        <div className="absolute border border-dashed border-sky-400/90" style={{ left: pct(geo.safePx.x, cw), top: pct(geo.safePx.y, ch), width: pct(geo.safePx.w, cw), height: pct(geo.safePx.h, ch) }} />
      </div>
    ) : null;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Name</label>
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Title</label>
              <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Company</label>
              <input className={inputClass} value={company} onChange={(e) => setCompany(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Phone</label>
              <input type="tel" inputMode="tel" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Email</label>
              <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Website</label>
              <input className={inputClass} value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Back-of-card tagline</label>
              <input className={inputClass} value={tagline} onChange={(e) => setTagline(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <div>
              <label htmlFor="bc-size" className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Card size</label>
              <select id="bc-size" className={inputClass} value={sizeKey} onChange={(e) => setSizeKey(e.target.value)}>
                {Object.entries(SIZES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            <fieldset className="flex flex-col justify-end gap-2 text-sm text-slate-300">
              <legend className="sr-only">Print options</legend>
              <label className="flex items-center gap-2"><input type="checkbox" checked={withBleed} onChange={(e) => setWithBleed(e.target.checked)} /> Add 0.125 in (3 mm) bleed for print</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={qrOn} onChange={(e) => setQrOn(e.target.checked)} /> Put a QR code of the website on the back</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={showGuides} onChange={(e) => setShowGuides(e.target.checked)} /> Show trim and safe-area guides (preview only)</label>
            </fieldset>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Accent</label>
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-12 w-full cursor-pointer rounded-lg border border-slate-800 bg-transparent" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Background</label>
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-12 w-full cursor-pointer rounded-lg border border-slate-800 bg-transparent" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Text</label>
              <input type="color" value={text} onChange={(e) => setText(e.target.value)} className="h-12 w-full cursor-pointer rounded-lg border border-slate-800 bg-transparent" />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-slate-500">Front</p>
            <div className="relative overflow-hidden rounded-xl border border-slate-800">
              {frontUrl && <img src={frontUrl} alt="Business card front" className="w-full" />}
              {guides}
            </div>
            <button
              onClick={() => downloadUrl(frontUrl, "business-card-front.png")}
              disabled={!frontUrl}
              className="mt-2 inline-flex h-10 items-center gap-2 rounded-lg bg-amber-400 px-4 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileOutput className="h-3.5 w-3.5" />
              Download front
            </button>
          </div>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wider text-slate-500">Back</p>
            <div className="relative overflow-hidden rounded-xl border border-slate-800">
              {backUrl && <img src={backUrl} alt="Business card back" className="w-full" />}
              {guides}
            </div>
            <button
              onClick={() => downloadUrl(backUrl, "business-card-back.png")}
              disabled={!backUrl}
              className="mt-2 inline-flex h-10 items-center gap-2 rounded-lg bg-amber-400 px-4 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileOutput className="h-3.5 w-3.5" />
              Download back
            </button>
          </div>
          <div>
            <button
              onClick={downloadPdf}
              disabled={!front || !back || busyPdf}
              className="inline-flex h-12 items-center gap-2 rounded-lg border border-amber-400/60 px-5 text-sm font-semibold text-amber-300 transition hover:bg-amber-400/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileOutput className="h-4 w-4" />
              {busyPdf ? "Building PDF…" : "Download print-ready PDF (front + back)"}
            </button>
            <p className="mt-2 text-xs text-slate-500">
              {withBleed ? "Pages include 0.125 in bleed with TrimBox and BleedBox set; cut lines are not drawn." : "No bleed: many printers need 0.125 in — turn bleed on for professional printing."} Check colours with your printer: this tool outputs RGB, not CMYK.
            </p>
            {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
