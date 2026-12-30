"use client";

import { useState } from "react";
import { tip, fmtCents } from "../../lib/calc.mjs";

const inputClass =
  "h-12 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-amber-400/50";

function StatBox({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3 text-center">
      <div className="font-mono text-xl font-semibold text-amber-400">{value}</div>
      <div className="mt-1 text-[11px] uppercase tracking-wider text-slate-500">{label}</div>
    </div>
  );
}

const Err = ({ m }) => (m ? <p role="alert" className="mt-1 text-xs text-red-400">{m}</p> : null);

export default function TipCalculatorClient() {
  const [bill, setBill] = useState("50");
  const [tipPct, setTipPct] = useState(15);
  const [people, setPeople] = useState(1);

  const calc = tip(bill, String(tipPct), String(people));

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Bill amount</label>
          <input
            type="number"
            inputMode="decimal"
            aria-label="Bill amount"
            aria-invalid={!!calc.errors.bill}
            min="0"
            className={`${inputClass} ${calc.errors.bill ? "border-red-500/70" : ""}`}
            value={bill}
            onChange={(e) => setBill(e.target.value)}
          />
          <Err m={calc.errors.bill} />
        </div>
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">Number of people</label>
          <input
            type="number"
            inputMode="decimal"
            min="1"
            step="1"
            aria-label="Number of people"
            aria-invalid={!!calc.errors.people}
            className={`${inputClass} ${calc.errors.people ? "border-red-500/70" : ""}`}
            value={people}
            onChange={(e) => setPeople(e.target.value)}
          />
          <Err m={calc.errors.people} />
        </div>
      </div>
      <div className="mt-4">
        <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">
          Tip percentage — {tipPct}%
        </label>
        <input
          type="range"
          min="0"
          max="30"
          value={tipPct}
          onChange={(e) => setTipPct(Number(e.target.value))}
          className="h-12 w-full accent-amber-400"
        />
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        <StatBox label="Tip" value={calc.ok ? fmtCents(calc.tipC, "$") : "—"} />
        <StatBox label="Total" value={calc.ok ? fmtCents(calc.total, "$") : "—"} />
        <StatBox label="Per person" value={calc.ok ? fmtCents(calc.each, "$") : "—"} />
      </div>
      {calc.ok && calc.remainder !== 0n && <p className="mt-3 text-xs text-slate-400">The total does not divide evenly in cents: {fmtCents(calc.each, "$")} × {String(calc.people)} is {fmtCents(calc.each * calc.people, "$")}, which is {fmtCents(calc.remainder < 0n ? -calc.remainder : calc.remainder, "$")} {calc.remainder < 0n ? "more" : "less"} than the total. Someone covers the difference.</p>}
    </div>
  );
}
