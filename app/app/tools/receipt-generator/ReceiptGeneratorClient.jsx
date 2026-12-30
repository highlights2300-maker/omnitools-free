"use client";

import { useMemo, useState, useEffect } from "react";
import { Plus, Trash2, Printer } from "lucide-react";
import { toCents, formatCents } from "../../lib/money.mjs";
import { amountsTotal } from "../../lib/calc.mjs";
import CalcErrors, { docMessages } from "../../components/CalcErrors";
import { localDateISO } from "../../lib/local-date.mjs";

const inputClass =
  "h-12 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-amber-400/50";
const textareaClass =
  "w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-100 outline-none transition focus:border-amber-400/50";

let receiptItemIdCounter = 2;

export default function ReceiptGeneratorClient() {
  const [business, setBusiness] = useState({
    name: "Your Business Name",
    email: "you@business.com",
    phone: "+1 555 000 1234",
  });
  const [payer, setPayer] = useState({ name: "Client Name", email: "client@email.com" });
  const [meta, setMeta] = useState({
    number: "RCT-1001",
    date: "", // filled with the visitor's own date after load (see effect below)
    method: "Card",
    currency: "$",
  });

  // Default dates come from the visitor's own calendar, after load: build-time dates would be stale and mismatch hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time post-mount read of the visitor's local date
    setMeta((m) => ({ ...m, date: m.date || localDateISO() }));
  }, []);
  const [items, setItems] = useState([{ id: "1", desc: "Payment for services", amount: 250 }]);
  const [notes, setNotes] = useState("Paid in full. Thank you for your business!");

  const updateItem = (id, field, value) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));

  const addItem = () => {
    receiptItemIdCounter += 1;
    setItems((prev) => [...prev, { id: String(receiptItemIdCounter), desc: "", amount: 0 }]);
  };

  const removeItem = (id) => setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));

  const calc = useMemo(() => amountsTotal(items), [items]); // exact; invalid amounts block the total
  const total = calc.ok ? calc.total : 0n;
  const fmt = (cents) => formatCents(cents, meta.currency, "en-US");

  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .receipt-print-area, .receipt-print-area * { visibility: visible; }
          .receipt-print-area {
            position: absolute; top: 0; left: 0; width: 100%; margin: 0;
            box-shadow: none !important; border: none !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="no-print mb-4 flex items-center justify-end">
        <button
          onClick={() => window.print()}
          disabled={!calc.ok}
          title={calc.ok ? undefined : "Fix the highlighted amounts first"}
          className="inline-flex h-12 items-center gap-2 rounded-lg bg-amber-400 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Printer className="h-4 w-4" />
          Print / Save as PDF
        </button>
      </div>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1fr_360px]">
        <div className="no-print flex flex-col gap-5">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Your business</h2>
            <div className="flex flex-col gap-3 md:grid md:grid-cols-2">
              <input className={inputClass} placeholder="Business name" value={business.name} onChange={(e) => setBusiness({ ...business, name: e.target.value })} />
              <input type="email" className={inputClass} placeholder="Email" value={business.email} onChange={(e) => setBusiness({ ...business, email: e.target.value })} />
              <input type="tel" inputMode="tel" className={`${inputClass} md:col-span-2`} placeholder="Phone" value={business.phone} onChange={(e) => setBusiness({ ...business, phone: e.target.value })} />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Received from</h2>
            <div className="flex flex-col gap-3 md:grid md:grid-cols-2">
              <input className={inputClass} placeholder="Payer name" value={payer.name} onChange={(e) => setPayer({ ...payer, name: e.target.value })} />
              <input type="email" className={inputClass} placeholder="Payer email" value={payer.email} onChange={(e) => setPayer({ ...payer, email: e.target.value })} />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Receipt details</h2>
            <div className="flex flex-col gap-3 md:grid md:grid-cols-4">
              <input className={inputClass} placeholder="Receipt #" value={meta.number} onChange={(e) => setMeta({ ...meta, number: e.target.value })} />
              <input aria-label="Receipt date" type="date" className={inputClass} value={meta.date} onChange={(e) => setMeta({ ...meta, date: e.target.value })} />
              <select aria-label="Payment method" className={inputClass} value={meta.method} onChange={(e) => setMeta({ ...meta, method: e.target.value })}>
                {["Cash", "Card", "Bank Transfer", "Check", "Other"].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <select aria-label="Currency" className={inputClass} value={meta.currency} onChange={(e) => setMeta({ ...meta, currency: e.target.value })}>
                {["$", "€", "£", "₹", "¥"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">What was paid for</h2>
              <button onClick={addItem} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition hover:bg-slate-800">
                <Plus className="h-3.5 w-3.5" />
                Add line
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {items.map((it) => (
                <div key={it.id} className="flex flex-col gap-2 rounded-lg border border-slate-800 p-3 md:grid md:grid-cols-[1fr_110px_40px] md:items-center md:gap-2 md:border-0 md:p-0">
                  <input className={inputClass} placeholder="Description" value={it.desc} onChange={(e) => updateItem(it.id, "desc", e.target.value)} />
                  <div className="flex gap-2 md:contents">
                    <input aria-label="Amount" type="number" inputMode="decimal" min="0" step="0.01" className={`${inputClass} text-right font-mono`} value={it.amount} aria-invalid={!!calc.errors.items[it.id]} onChange={(e) => updateItem(it.id, "amount", e.target.value)} />
                    <button onClick={() => removeItem(it.id)} aria-label="Remove line" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-red-500/10 hover:text-red-400 md:h-12 md:w-10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          <CalcErrors messages={docMessages(calc, items, "Line")} />
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Notes</h2>
            <textarea aria-label="Notes" className={textareaClass} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </section>

        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="receipt-print-area rounded-2xl border border-slate-800 bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-lg font-bold">{business.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{business.email} · {business.phone}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs uppercase tracking-widest text-slate-400">Receipt</p>
                <p className="font-mono text-sm font-semibold">{meta.number}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="uppercase tracking-widest text-slate-400">Received from</p>
                <p className="mt-1 font-semibold">{payer.name}</p>
                <p className="text-slate-500">{payer.email}</p>
              </div>
              <div className="text-right">
                <p><span className="uppercase tracking-widest text-slate-400">Date </span><span className="font-mono">{meta.date}</span></p>
                <p className="mt-1"><span className="uppercase tracking-widest text-slate-400">Method </span><span className="font-mono">{meta.method}</span></p>
              </div>
            </div>

            <table className="mt-6 w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left uppercase tracking-widest text-slate-400">
                  <th className="py-2 font-medium">Description</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-b border-slate-100">
                    <td className="py-2 pr-2">{it.desc || "—"}</td>
                    <td className="py-2 text-right font-mono">{calc.errors.items[it.id] ? "—" : fmt(toCents(it.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 flex justify-end">
              <div className="w-48 text-xs">
                <div className="mt-1 flex justify-between border-t border-slate-200 py-2 text-sm font-bold">
                  <span>Total received</span>
                  <span className="font-mono">{calc.ok ? fmt(total) : "—"}</span>
                </div>
              </div>
            </div>

            {notes && <div className="mt-6 border-t border-slate-200 pt-4 text-[11px] text-slate-500">{notes}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
