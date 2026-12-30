"use client";

import { useState } from "react";

const inputClass =
  "h-12 rounded-lg border border-slate-800 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-amber-400/50";

import { pctOf, whatPct, pctChange, adjust, markup as markupCalc } from "../../lib/calc.mjs";

const Msg = ({ r }) => <span role="alert" className="text-red-400">{r.error}</span>;

function NumberInput({ id, label, value, onChange, width = "w-28", step = "any" }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[11px] uppercase tracking-wider text-slate-500">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        className={`${inputClass} ${width}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Card({ title, children, result, note }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
      <h2 className="mb-3 text-xs font-medium text-slate-300">{title}</h2>
      <div className="flex flex-wrap items-end gap-3 text-sm">{children}</div>
      <div className="mt-3 font-mono text-amber-400" aria-live="polite">
        {result}
      </div>
      {note && <p className="mt-1 text-[11px] text-slate-500">{note}</p>}
    </section>
  );
}

export default function PercentageCalculatorClient() {
  // 1. X% of Y
  const [a1, setA1] = useState("20");
  const [b1, setB1] = useState("150");
  // 2. X is what % of Y
  const [a2, setA2] = useState("30");
  const [b2, setB2] = useState("120");
  // 3. change from A to B
  const [from, setFrom] = useState("80");
  const [to, setTo] = useState("100");
  // 4. discount / increase
  const [price, setPrice] = useState("100");
  const [pct, setPct] = useState("15");
  // 5. markup and margin
  const [cost, setCost] = useState("100");
  const [markup, setMarkup] = useState("30");

  // Exact decimal arithmetic (no floating point). Invalid input shows the reason instead of a wrong number.
  const R1 = pctOf(a1, b1);
  const R2 = whatPct(a2, b2);
  const R3 = pctChange(from, to);
  const R4 = adjust(price, pct);
  const R5 = markupCalc(cost, markup);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <Card
        title="What is X% of Y?"
        result={R1.ok ? `${a1}% of ${b1} = ${R1.text}` : <Msg r={R1} />}
      >
        <NumberInput id="pc-a1" label="Percent" value={a1} onChange={setA1} width="w-24" />
        <NumberInput id="pc-b1" label="Of" value={b1} onChange={setB1} />
      </Card>

      <Card
        title="X is what percent of Y?"
        result={R2.ok ? `${a2} is ${R2.text}% of ${b2}` : <Msg r={R2} />}
      >
        <NumberInput id="pc-a2" label="X" value={a2} onChange={setA2} width="w-24" />
        <NumberInput id="pc-b2" label="Y" value={b2} onChange={setB2} />
      </Card>

      <Card
        title="Percentage change from one value to another"
        result={R3.ok ? `${R3.dir}${R3.dir === "No change" ? "" : ` of ${R3.text}%`}` : <Msg r={R3} />}
        note="Change = (new − old) ÷ old. Going from 80 to 100 is +25%, but going from 100 back to 80 is −20%."
      >
        <NumberInput id="pc-from" label="Old value" value={from} onChange={setFrom} />
        <NumberInput id="pc-to" label="New value" value={to} onChange={setTo} />
      </Card>

      <Card
        title="Discount or increase a price by a percentage"
        result={
          R4.ok ? (
            <>
              <div>{pct}% off → {R4.discounted} (you save {R4.saved})</div>
              <div>{pct}% on top → {R4.increased} (adds {R4.added})</div>
            </>
          ) : <Msg r={R4} />
        }
      >
        <NumberInput id="pc-price" label="Price" value={price} onChange={setPrice} />
        <NumberInput id="pc-pct" label="Percent" value={pct} onChange={setPct} width="w-24" />
      </Card>

      <Card
        title="Markup: cost + markup → sale price and margin"
        result={
          R5.ok ? (
            <>
              <div>Sale price: {R5.sale} (profit {R5.profit})</div>
              <div>Profit margin: {R5.margin}% of the sale price</div>
            </>
          ) : <Msg r={R5} />
        }
        note="Markup is a percentage of cost; margin is a percentage of the sale price, so margin is always the smaller number."
      >
        <NumberInput id="pc-cost" label="Cost" value={cost} onChange={setCost} />
        <NumberInput id="pc-markup" label="Markup %" value={markup} onChange={setMarkup} width="w-24" />
      </Card>
    </div>
  );
}
