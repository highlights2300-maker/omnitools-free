// Strict, exact input handling for every calculator and business-document tool. No floating point is used for money,
// hours or percentages, nothing is silently turned into 0, and every limit is explained to the person.
// Numbers are decimal strings parsed into BigInt scaled by 1e6 (SCALE). Results are rounded half away from zero.
export const SCALE = 1_000_000n;
const fmtInt = (n) => n.toLocaleString("en-US");
const PLAIN = /^[0-9]+(\.[0-9]+)?$|^\.[0-9]+$|^[0-9]+\.$/;
const SIGNED = /^[-+]?([0-9]+(\.[0-9]+)?|\.[0-9]+|[0-9]+\.)$/;

/**
 * @param {unknown} raw  text typed by the person
 * @param {{min?:number, max:number, maxDecimals?:number, name?:string, integer?:boolean}} o  min/max are plain numbers (safe integers)
 * @returns {{ok:true, v:bigint} | {ok:false, empty?:boolean, error:string}}
 */
export function parseStrict(raw, { min = 0, max, maxDecimals = 6, name = "This value", integer = false } = {}) {
  let t = typeof raw === "number" ? (Number.isFinite(raw) ? String(raw) : "NaN") : String(raw ?? "").trim();
  if (t.includes(",")) { // commas are only accepted as proper thousands separators (1,234.5), never to hide typos like "1,,"
    if (!/^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) return { ok: false, error: `${name} is not a valid number.` };
    t = t.replace(/,/g, "");
  }
  if (t === "") return { ok: false, empty: true, error: `${name} is empty or not a valid number.` };
  if (/[eE]/.test(t)) return { ok: false, error: `${name}: write the number out in full (no e-notation such as 1e5).` };
  if (!(min < 0 ? SIGNED : PLAIN).test(t)) return { ok: false, error: /^-/.test(t) && min >= 0 ? `${name} cannot be negative.` : `${name} is not a valid number.` };
  const neg = t.startsWith("-");
  const [i, f = ""] = t.replace(/^[-+]/, "").split(".");
  if (integer && /[1-9]/.test(f)) return { ok: false, error: `${name} must be a whole number.` };
  if (f.length > maxDecimals && /[1-9]/.test(f.slice(maxDecimals))) return { ok: false, error: `${name} can have at most ${maxDecimals} decimal place${maxDecimals === 1 ? "" : "s"}.` };
  if (i.replace(/^0+(?=\d)/, "").length > 15) return { ok: false, error: `${name} is too large. The limit is ${fmtInt(max)}.` };
  let v = BigInt(i || "0") * SCALE + BigInt((f + "000000").slice(0, 6));
  if (neg) v = -v;
  if (v > BigInt(max) * SCALE) return { ok: false, error: `${name} is too large. The limit is ${fmtInt(max)}.` };
  if (v < BigInt(min) * SCALE) return { ok: false, error: min === 0 ? `${name} cannot be negative.` : `${name} is too small. The minimum is ${fmtInt(min)}.` };
  return { ok: true, v };
}

export function divRound(num, den) {
  if (den === 0n) throw new RangeError("division by zero");
  const neg = num < 0n !== den < 0n;
  const a = num < 0n ? -num : num;
  const b = den < 0n ? -den : den;
  const q = (a * 2n + b) / (2n * b);
  return neg ? -q : q;
}

/** Formats a scaled (1e6) BigInt with the given number of decimals, rounded half away from zero. */
export function fmtScaled(v, decimals = 2, { group = true } = {}) {
  const unit = 10n ** BigInt(6 - decimals);
  const r = divRound(v, unit);
  const neg = r < 0n;
  const abs = neg ? -r : r;
  const p = 10n ** BigInt(decimals);
  const whole = group ? (abs / p).toLocaleString("en-US") : String(abs / p);
  const frac = decimals ? "." + String(abs % p).padStart(decimals, "0") : "";
  return (neg && abs !== 0n ? "-" : "") + whole + frac;
}
export const fmtCents = (c, cur = "") => `${c < 0n ? "-" : ""}${cur}${fmtScaled((c < 0n ? -c : c) * 10_000n, 2)}`;

// ---------------------------------------------------------------- Timesheet
export const TIMESHEET_LIMITS = { maxRate: 1_000_000, maxHoursPerDay: 24, maxRows: 366 };
export function timesheet(rateText, rows) {
  const errors = { rate: null, rows: {} };
  const rate = parseStrict(rateText, { max: TIMESHEET_LIMITS.maxRate, maxDecimals: 4, name: "Hourly rate" });
  if (!rate.ok) errors.rate = rate.error;
  let hours = 0n;
  if (rows.length > TIMESHEET_LIMITS.maxRows) errors.rate = errors.rate || `A timesheet can have at most ${TIMESHEET_LIMITS.maxRows} days.`;
  for (const r of rows) {
    const h = parseStrict(r.hours, { max: TIMESHEET_LIMITS.maxHoursPerDay, maxDecimals: 4, name: "Hours" });
    if (!h.ok) errors.rows[r.id] = h.error.replace(/is too large\. The limit is 24\./, "cannot be more than 24 in one day.");
    else hours += h.v;
  }
  const ok = !errors.rate && Object.keys(errors.rows).length === 0;
  if (!ok) return { ok: false, errors };
  const payCents = divRound(hours * rate.v, SCALE * 10_000n); // hours × rate, rounded once, to whole cents
  return { ok: true, errors, hoursScaled: hours, hoursText: fmtScaled(hours, 4).replace(/\.?0+$/, "") || "0", payCents };
}

// ---------------------------------------------------------------- Tip
export function tip(billText, pctText, peopleText) {
  const errors = {};
  const bill = parseStrict(billText, { max: 1_000_000_000, maxDecimals: 2, name: "Bill amount" });
  const pct = parseStrict(pctText, { max: 100, maxDecimals: 2, name: "Tip percentage" });
  const people = parseStrict(peopleText, { min: 1, max: 1000, integer: true, name: "Number of people" });
  if (!bill.ok) errors.bill = bill.error; if (!pct.ok) errors.pct = pct.error; if (!people.ok) errors.people = people.error;
  if (!bill.ok || !pct.ok || !people.ok) return { ok: false, errors };
  const billC = divRound(bill.v, 10_000n);
  const tipC = divRound(billC * pct.v, 100n * SCALE);
  const total = billC + tipC;
  const n = people.v / SCALE;
  const each = divRound(total, n);
  return { ok: true, errors, tipC, total, each, people: n, remainder: total - each * n };
}

// ---------------------------------------------------------------- Percentages (all exact, 2 decimals shown)
const P = (t, name, o = {}) => parseStrict(t, { min: -1_000_000_000_000, max: 1_000_000_000_000, maxDecimals: 6, name, ...o });
export function pctOf(a, b) { const x = P(a, "Percent"), y = P(b, "Of"); if (!x.ok || !y.ok) return { ok: false, error: (x.ok ? y : x).error }; return { ok: true, text: fmtScaled(divRound(x.v * y.v, 100n * SCALE), 2) }; }
export function whatPct(a, b) { const x = P(a, "X"), y = P(b, "Y"); if (!x.ok || !y.ok) return { ok: false, error: (x.ok ? y : x).error }; if (y.v === 0n) return { ok: false, error: "Y can't be zero." }; return { ok: true, text: fmtScaled(divRound(x.v * 100n * SCALE, y.v), 2) }; }
export function pctChange(f, t) { const x = P(f, "Old value"), y = P(t, "New value"); if (!x.ok || !y.ok) return { ok: false, error: (x.ok ? y : x).error }; if (x.v === 0n) return { ok: false, error: "Can't calculate a % change from 0." }; const d = y.v - x.v; const abs = x.v < 0n ? -x.v : x.v; const v = divRound(d * 100n * SCALE, abs); return { ok: true, dir: v > 0n ? "Increase" : v < 0n ? "Decrease" : "No change", text: fmtScaled(v < 0n ? -v : v, 2).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "") }; }
export function adjust(price, pct) { const p = P(price, "Price"), c = P(pct, "Percent", { min: -1000, max: 1000 }); if (!p.ok || !c.ok) return { ok: false, error: (p.ok ? c : p).error }; const off = p.v - divRound(p.v * (100n * SCALE - c.v), 100n * SCALE), on = divRound(p.v * (100n * SCALE + c.v), 100n * SCALE); return { ok: true, discounted: fmtScaled(p.v - off, 2), saved: fmtScaled(off, 2), increased: fmtScaled(on, 2), added: fmtScaled(on - p.v, 2) }; }
export function markup(cost, m) { const c = P(cost, "Cost", { min: 0 }), k = P(m, "Markup", { min: -100, max: 100000 }); if (!c.ok || !k.ok) return { ok: false, error: (c.ok ? k : c).error }; const sale = divRound(c.v * (100n * SCALE + k.v), 100n * SCALE); if (sale === 0n) return { ok: false, error: "The sale price is 0, so margin can't be calculated." }; const margin = divRound((sale - c.v) * 100n * SCALE, sale); return { ok: true, sale: fmtScaled(sale, 2), profit: fmtScaled(sale - c.v, 2), margin: fmtScaled(margin, 2) }; }

// ---------------------------------------------------------------- Business documents (invoice, quote, receipt, proposal)
export const DOC_LIMITS = { maxQty: 1_000_000, maxRate: 1_000_000_000, maxAmount: 1_000_000_000_000, maxTax: 100, maxItems: 500 };
export function documentTotals(items, taxText) {
  const errors = { items: {}, tax: null, general: null };
  let subtotal = 0n;
  if (items.length > DOC_LIMITS.maxItems) errors.general = `A document can have at most ${DOC_LIMITS.maxItems} lines.`;
  for (const it of items) {
    const e = {};
    const q = parseStrict(it.qty, { max: DOC_LIMITS.maxQty, maxDecimals: 4, name: "Quantity" });
    const r = parseStrict(it.rate, { max: DOC_LIMITS.maxRate, maxDecimals: 4, name: "Rate" });
    if (!q.ok) e.qty = q.error; if (!r.ok) e.rate = r.error;
    if (q.ok && r.ok) subtotal += divRound(q.v * r.v, SCALE * 10_000n);
    if (e.qty || e.rate) errors.items[it.id] = e;
  }
  const tax = parseStrict(taxText, { max: DOC_LIMITS.maxTax, maxDecimals: 4, name: "Tax rate" });
  if (!tax.ok) errors.tax = tax.error.replace("is too large. The limit is 100.", "cannot be more than 100%.");
  const ok = !errors.general && !errors.tax && Object.keys(errors.items).length === 0;
  if (!ok) return { ok: false, errors };
  const taxC = divRound(subtotal * tax.v, 100n * SCALE);
  return { ok: true, errors, subtotal, tax: taxC, total: subtotal + taxC };
}
export function amountsTotal(items) {
  const errors = { items: {}, general: null };
  let total = 0n;
  if (items.length > DOC_LIMITS.maxItems) errors.general = `A document can have at most ${DOC_LIMITS.maxItems} lines.`;
  for (const it of items) {
    const a = parseStrict(it.amount, { max: DOC_LIMITS.maxAmount, maxDecimals: 4, name: "Amount" });
    if (!a.ok) errors.items[it.id] = a.error; else total += divRound(a.v, 10_000n);
  }
  const ok = !errors.general && Object.keys(errors.items).length === 0;
  return ok ? { ok: true, errors, total } : { ok: false, errors };
}
