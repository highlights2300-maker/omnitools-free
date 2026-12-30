"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";

// Searches the French names and descriptions of the tools. `groups` is [{ id, name, desc, tools: [{ href, name, desc }] }].
const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export default function HomeSearch({ groups, placeholder, noResults }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const needle = fold(q.trim());
    if (!needle) return groups;
    return groups.map((g) => ({ ...g, tools: g.tools.filter((t) => fold(t.name + " " + t.desc).includes(needle)) })).filter((g) => g.tools.length);
  }, [groups, q]);
  return (
    <div>
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder}
          className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 pl-10 pr-4 text-sm text-slate-100 outline-none transition focus:border-amber-400/50" />
      </div>
      <div className="mt-8 space-y-10">
        {shown.map((g) => (
          <section key={g.id} aria-labelledby={`cat-${g.id}`}>
            <h2 id={`cat-${g.id}`} className="text-lg font-semibold text-slate-100"><Link href={g.href} className="hover:text-amber-400">{g.name}</Link></h2>
            <p className="mt-1 text-xs text-slate-500">{g.desc}</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.tools.map((tool) => (
                <Link key={tool.href} href={tool.href} className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3.5 transition hover:border-amber-400/30 hover:bg-slate-900">
                  <p className="text-sm font-semibold text-slate-100">{tool.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{tool.desc}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
        {!shown.length && <p role="status" className="text-sm text-slate-400">{noResults}</p>}
      </div>
    </div>
  );
}
