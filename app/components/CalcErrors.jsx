// Lists every invalid field of a calculator or document in one place (screen readers announce it), so wrong totals are never shown silently.
export default function CalcErrors({ messages }) {
  if (!messages.length) return null;
  return (
    <div role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
      <p className="font-semibold">Totals are hidden until these are fixed:</p>
      <ul className="mt-1 list-disc pl-5">{messages.map((m, i) => <li key={i}>{m}</li>)}</ul>
    </div>
  );
}
export const docMessages = (calc, items, label = "Line") => {
  const out = [];
  if (calc.errors.general) out.push(calc.errors.general);
  items.forEach((it, i) => {
    const e = calc.errors.items[it.id];
    if (!e) return;
    for (const m of typeof e === "string" ? [e] : [e.qty, e.rate]) if (m) out.push(`${label} ${i + 1}: ${m}`);
  });
  if (calc.errors.tax) out.push(calc.errors.tax);
  return out;
};
