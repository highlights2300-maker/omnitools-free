"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { timesheet, fmtCents, TIMESHEET_LIMITS } from "../../lib/calc.mjs";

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

export default function TimesheetCalculatorClient() {
  const [rate, setRate] = useState("20");
  const [rows, setRows] = useState([
    { id: "1", day: "Monday", hours: "8" },
    { id: "2", day: "Tuesday", hours: "8" },
  ]);
  const rowIdCounter = useRef(2);

  const updateRow = (id, field, val) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };
  const addRow = () => {
    rowIdCounter.current += 1;
    setRows((prev) => (prev.length >= TIMESHEET_LIMITS.maxRows ? prev : [...prev, { id: String(rowIdCounter.current), day: "", hours: "0" }]));
  };
  const removeRow = (id) => setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));

  // Exact decimal arithmetic; nothing is guessed. Any invalid field blocks the totals instead of silently counting as 0.
  const calc = timesheet(rate, rows);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="mb-4 flex items-center gap-2">
        <label className="text-xs text-slate-500">Hourly rate</label>
        <input aria-label="Hourly rate"
          type="number"
          inputMode="decimal"
          min="0"
          aria-invalid={!!calc.errors.rate}
          className={`${inputClass} w-28 ${calc.errors.rate ? "border-red-500/70" : ""}`}
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />
      </div>
      {calc.errors.rate && <p role="alert" className="-mt-2 mb-3 text-xs text-red-400">{calc.errors.rate}</p>}
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.id}>
          <div className="grid grid-cols-[1fr_100px_44px] items-center gap-2">
            <input
              className={inputClass}
              placeholder="Day"
              value={r.day}
              onChange={(e) => updateRow(r.id, "day", e.target.value)}
            />
            <input aria-label="Hours worked"
              type="number"
              inputMode="decimal"
              min="0"
              max="24"
              aria-invalid={!!calc.errors.rows[r.id]}
              className={`${inputClass} text-right font-mono ${calc.errors.rows[r.id] ? "border-red-500/70" : ""}`}
              value={r.hours}
              onChange={(e) => updateRow(r.id, "hours", e.target.value)}
            />
            <button
              onClick={() => removeRow(r.id)}
              aria-label="Remove day"
              className="flex h-12 w-12 items-center justify-center rounded-lg text-slate-600 transition hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          {calc.errors.rows[r.id] && <p role="alert" className="mt-1 text-xs text-red-400">{r.day ? `${r.day}: ` : ""}{calc.errors.rows[r.id]}</p>}
          </div>
        ))}
      </div>
      <button
        onClick={addRow}
        className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-4 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
      >
        <Plus className="h-3.5 w-3.5" />
        Add day
      </button>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <StatBox label="Total hours" value={calc.ok ? calc.hoursText : "—"} />
        <StatBox label="Total pay" value={calc.ok ? fmtCents(calc.payCents, "$") : "—"} />
      </div>
      {!calc.ok && <p className="mt-3 text-xs text-slate-400">Totals are hidden until every field above is a valid number (hours 0–{TIMESHEET_LIMITS.maxHoursPerDay} per day, rate 0–{TIMESHEET_LIMITS.maxRate.toLocaleString("en-US")}).</p>}
    </div>
  );
}
