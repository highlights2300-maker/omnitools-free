"use client";

import { useState } from "react";
import { parseStrict } from "../../lib/calc.mjs";
import { ArrowRight } from "lucide-react";

const inputClass =
  "h-12 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-amber-400/50";
const selectClass =
  "h-12 rounded-lg border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-amber-400/50";

const LENGTH_UNITS = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 };
const WEIGHT_UNITS = { mg: 0.000001, g: 0.001, kg: 1, oz: 0.028349523125, lb: 0.45359237 };

export default function UnitConverterClient() {
  const [type, setType] = useState("length");
  const [from, setFrom] = useState("m");
  const [to, setTo] = useState("ft");
  const [value, setValue] = useState("1");

  const units = type === "length" ? LENGTH_UNITS : type === "weight" ? WEIGHT_UNITS : null;

  // Input must be a plain finite number within +/-1e12 (no e-notation, no blanks counted as 0); anything else shows the reason.
  const parsed = parseStrict(value, { min: -1_000_000_000_000, max: 1_000_000_000_000, name: "Value" });
  const convert = () => {
    const v = parsed.ok ? Number(parsed.v) / 1_000_000 : NaN;
    if (!parsed.ok) return NaN;
    if (type === "temperature") {
      if (from === to) return v;
      let celsius = from === "C" ? v : from === "F" ? ((v - 32) * 5) / 9 : v - 273.15;
      if (to === "C") return celsius;
      if (to === "F") return (celsius * 9) / 5 + 32;
      return celsius + 273.15;
    }
    const base = v * units[from];
    return base / units[to];
  };

  const raw = convert();
  const kelvinFloor = !parsed.ok ? false : (type === "temperature" && ((from === "K" && Number(parsed.v) < 0) || (from === "C" && Number(parsed.v) / 1e6 < -273.15) || (from === "F" && Number(parsed.v) / 1e6 < -459.67)));
  const problem = !parsed.ok ? parsed.error : kelvinFloor ? "That is below absolute zero." : !Number.isFinite(raw) ? "The result is too large to show." : null;
  const result = problem ? NaN : raw;
  const unitList = type === "temperature" ? ["C", "F", "K"] : Object.keys(units);

  const changeType = (t) => {
    setType(t);
    if (t === "temperature") {
      setFrom("C");
      setTo("F");
    } else {
      const u = t === "length" ? LENGTH_UNITS : WEIGHT_UNITS;
      const keys = Object.keys(u);
      setFrom(keys[0]);
      setTo(keys[1]);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="mb-4 flex flex-wrap gap-2">
        {["length", "weight", "temperature"].map((t) => (
          <button
            key={t}
            onClick={() => changeType(t)}
            className={`h-10 rounded-lg px-4 text-xs font-medium capitalize transition ${
              type === t ? "bg-amber-400 text-slate-950" : "border border-slate-700 text-slate-300 hover:bg-slate-800"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-end">
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">From</label>
          <div className="flex gap-2">
            <input aria-label="Value to convert"
              type="number"
              inputMode="decimal"
              aria-invalid={!!problem}
              className={inputClass}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <select aria-label="Convert from unit" className={`${selectClass} w-24`} value={from} onChange={(e) => setFrom(e.target.value)}>
              {unitList.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="hidden items-center justify-center pb-2.5 text-slate-600 sm:flex">
          <ArrowRight className="h-4 w-4" />
        </div>
        <div>
          <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">To</label>
          <div className="flex gap-2">
            <div role="status" aria-label="Converted value" className={`${inputClass} flex items-center font-mono text-amber-400`}>
              {problem ? "—" : result.toLocaleString(undefined, { maximumFractionDigits: 6 })}
            </div>
            <select aria-label="Convert to unit" className={`${selectClass} w-24`} value={to} onChange={(e) => setTo(e.target.value)}>
              {unitList.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {problem && <p role="alert" className="mt-3 text-xs text-red-400">{problem}</p>}
    </div>
  );
}
