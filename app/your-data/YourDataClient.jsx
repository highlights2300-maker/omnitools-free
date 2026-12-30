"use client";

import { useCallback, useEffect, useState } from "react";

// Everything QuickZeta keeps in your browser. Nothing here is sent anywhere. You can look at it, download it or delete it.
const ENTRIES = [
  { key: "omnitools:favorites", label: "Pinned tools", why: "The tools you pinned on the home page." },
  { key: "omnitools:recent", label: "Recently used tools", why: "Shortcut list on the home page." },
  { key: "qz:usage:v1", label: "Usage counters", why: "Counts of which tools you opened and used, and which days. Used only for 'returning' shortcuts and never uploaded." },
  { key: "qz:consent:v1", label: "Advertising choice", why: "Whether you allowed or declined ads on article pages (only used if ads are ever switched on)." },
];

function snapshot() {
  const out = {};
  for (const e of ENTRIES) {
    try { out[e.key] = window.localStorage.getItem(e.key); } catch { out[e.key] = null; }
  }
  return out;
}

export default function YourDataClient() {
  // Start empty and read localStorage after mount: reading it during the first render made the server HTML and the first
  // client render differ (React hydration error #418) for anyone who had stored data.
  const [data, setData] = useState({});
  const [msg, setMsg] = useState("");
  const refresh = useCallback(() => setData(snapshot()), []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable in the browser, after mount
  useEffect(() => { refresh(); }, [refresh]);

  const remove = (key) => { try { window.localStorage.removeItem(key); } catch { /* ignore */ } refresh(); setMsg("Deleted."); };
  const removeAll = () => { ENTRIES.forEach((e) => { try { window.localStorage.removeItem(e.key); } catch { /* ignore */ } }); refresh(); setMsg("All QuickZeta data on this device was deleted."); };
  const exportAll = () => {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "quickzeta-local-data.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const importFile = async (file) => {
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      let n = 0;
      for (const e of ENTRIES) if (typeof obj[e.key] === "string") { JSON.parse(obj[e.key]); window.localStorage.setItem(e.key, obj[e.key]); n++; }
      refresh(); setMsg(`Imported ${n} item(s).`);
    } catch { setMsg("That file is not a valid QuickZeta data export."); }
  };

  return (
    <div>
      <p className="text-sm text-slate-300">
        QuickZeta has no accounts, so anything it remembers lives only in this browser. Your files, text and passwords are never stored here.
      </p>
      <ul className="mt-6 space-y-3">
        {ENTRIES.map((e) => (
          <li key={e.key} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-100">{e.label}</h2>
              <button onClick={() => remove(e.key)} disabled={!data[e.key]} className="h-9 rounded-lg border border-slate-700 px-3 text-xs text-slate-200 hover:bg-slate-800 disabled:opacity-40">Delete</button>
            </div>
            <p className="mt-1 text-xs text-slate-400">{e.why}</p>
            <pre tabIndex={0} aria-label={`${e.label} stored value`} className="mt-2 max-h-32 overflow-auto rounded-lg bg-slate-950 p-2 text-xs text-slate-300">{data[e.key] ?? "Nothing stored."}</pre>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={exportAll} className="h-11 rounded-lg bg-amber-400 px-5 text-sm font-semibold text-slate-950 hover:bg-amber-300">Download my data</button>
        <label className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-slate-700 px-5 text-sm text-slate-200 hover:bg-slate-800">
          Import data
          <input type="file" accept="application/json" className="sr-only" onChange={(e) => importFile(e.target.files?.[0])} />
        </label>
        <button onClick={removeAll} className="h-11 rounded-lg border border-red-500/50 px-5 text-sm text-red-300 hover:bg-red-500/10">Delete everything</button>
      </div>
      <p role="status" className="mt-4 text-sm text-emerald-300">{msg}</p>
    </div>
  );
}
