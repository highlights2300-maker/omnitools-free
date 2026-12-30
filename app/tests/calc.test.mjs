import test from "node:test";
import assert from "node:assert/strict";
import { parseStrict, timesheet, tip, pctOf, whatPct, pctChange, adjust, markup, documentTotals, amountsTotal, fmtCents, fmtScaled, divRound, DOC_LIMITS } from "../app/lib/calc.mjs";
import { formatCents } from "../app/lib/money.mjs";

const rows = (...h) => h.map((x, i) => ({ id: String(i), hours: x }));
const bad = (v, o) => assert.equal(parseStrict(v, o).ok, false, JSON.stringify(v));

test("parseStrict: rejects everything that is not a plain, in-range number", () => {
  for (const v of ["", "  ", "-", "+", ".", "abc", "1e5", "1E5", "1e999", "Infinity", "-Infinity", "NaN", "0x10", "1 2", "1..2", "--1", "1,,", "٣", "１２"]) bad(v, { max: 1000 });
  bad("-1", { max: 1000 }); bad("-0.01", { max: 1000 });
  bad("1000.000001", { max: 1000 });
  bad("99999999999999999999", { max: 1e12 });
  bad(Infinity, { max: 10 }); bad(NaN, { max: 10 });
  bad("1.12345", { max: 10, maxDecimals: 4 });
  bad("2.5", { max: 10, integer: true });
  bad("0", { min: 1, max: 10 });
});
test("parseStrict: accepts normal values, limits themselves, trailing zeros beyond the precision and comma thousands", () => {
  assert.equal(parseStrict("1000", { max: 1000 }).ok, true);
  assert.equal(parseStrict("0", { max: 1000 }).ok, true);
  assert.equal(parseStrict("1.10000", { max: 10, maxDecimals: 2 }).ok, true);
  assert.equal(parseStrict(".5", { max: 10 }).v, 500000n);
  assert.equal(parseStrict("5.", { max: 10 }).v, 5000000n);
  assert.equal(parseStrict("1,234.5", { max: 10000 }).v, 1234500000n);
  assert.equal(parseStrict("-5", { min: -10, max: 10 }).v, -5000000n);
  assert.equal(parseStrict(2.5, { max: 10 }).v, 2500000n);
});

test("timesheet: normal case is exact (8 + 8 h at 20.00 = 16 h, 320.00)", () => {
  const r = timesheet("20", rows("8", "8")); assert.equal(r.ok, true); assert.equal(r.hoursText, "16"); assert.equal(fmtCents(r.payCents, "$"), "$320.00");
});
test("timesheet: decimals are exact where floats are not (0.1 + 0.2 h at 10)", () => {
  const r = timesheet("10", rows("0.1", "0.2")); assert.equal(r.hoursText, "0.3"); assert.equal(fmtCents(r.payCents), "3.00");
});
test("timesheet: rounding happens once, half away from zero (10 h at 0.0015 = 1.5 cents -> 2 cents)", () => {
  const r = timesheet("0.0015", rows("10")); assert.equal(fmtCents(r.payCents), "0.02");
});
test("timesheet: negative, blank, NaN, Infinity, e-notation and >24 h/day hours are rejected with a message on that row", () => {
  for (const h of ["-1", "", "abc", "Infinity", "NaN", "1e2", "24.01", "25", "99999999999999999999"]) {
    const r = timesheet("20", rows("8", h)); assert.equal(r.ok, false, h); assert.ok(r.errors.rows["1"], h); assert.equal(r.errors.rows["0"], undefined);
  }
  assert.equal(timesheet("20", rows("24")).ok, true);
});
test("timesheet: invalid rates are rejected (negative, blank, huge, e-notation, 5 decimals)", () => {
  for (const x of ["-5", "", "1e3", "1000000.01", "Infinity", "1.23456"]) { const r = timesheet(x, rows("8")); assert.equal(r.ok, false, x); assert.ok(r.errors.rate, x); }
  assert.equal(timesheet("1000000", rows("24")).ok, true);
});
test("timesheet: monetary boundary — max rate x 366 days x 24 h does not overflow or lose cents", () => {
  const many = rows(...new Array(366).fill("24"));
  const r = timesheet("1000000", many); assert.equal(r.ok, true);
  assert.equal(fmtCents(r.payCents), (8784n * 1000000n).toLocaleString("en-US") + ".00");
  assert.equal(timesheet("1", rows(...new Array(367).fill("1"))).ok, false);
});
test("timesheet: an error in one row blocks the totals (no partial/wrong total)", () => { const r = timesheet("20", rows("8", "-3")); assert.equal(r.ok, false); assert.equal(r.payCents, undefined); });

test("tip: standard values and exact cents (bill 50.00, 15%, 1 person)", () => {
  const r = tip("50", "15", "1"); assert.equal(fmtCents(r.tipC), "7.50"); assert.equal(fmtCents(r.total), "57.50"); assert.equal(fmtCents(r.each), "57.50");
});
test("tip: float trap 0.07 x 15% and uneven splits keep every cent accounted for", () => {
  const r = tip("100", "15", "3"); assert.equal(fmtCents(r.total), "115.00"); assert.equal(fmtCents(r.each), "38.33"); assert.equal(r.each * r.people + r.remainder, r.total);
  assert.equal(fmtCents(tip("0.07", "15", "1").tipC), "0.01");
});
test("tip: invalid bill, percent and people are rejected individually", () => {
  assert.ok(tip("-5", "15", "1").errors.bill); assert.ok(tip("", "15", "1").errors.bill); assert.ok(tip("1e9", "15", "1").errors.bill); assert.ok(tip("1000000001", "15", "1").errors.bill);
  assert.ok(tip("50", "101", "1").errors.pct); assert.ok(tip("50", "-1", "1").errors.pct);
  for (const p of ["0", "-2", "1.5", "", "abc", "1001", "Infinity"]) assert.ok(tip("50", "15", p).errors.people, p);
  assert.equal(tip("1000000000", "100", "1000").ok, true);
});

test("percentages: exact results and rounding", () => {
  assert.equal(pctOf("20", "150").text, "30.00");
  assert.equal(pctOf("8.25", "910").text, "75.08"); // float gives 75.07499…
  assert.equal(whatPct("30", "120").text, "25.00");
  assert.equal(whatPct("1", "3").text, "33.33");
  assert.deepEqual(pctChange("80", "100"), { ok: true, dir: "Increase", text: "25" });
  assert.deepEqual(pctChange("100", "80"), { ok: true, dir: "Decrease", text: "20" });
  assert.equal(pctChange("3", "4").text, "33.33"); // two decimals kept when they matter
  assert.equal(pctChange("100", "100.5").text, "0.5"); // trailing zeros trimmed, exactly as the page showed before
  assert.equal(pctChange("-50", "-25").dir, "Increase");
  const a = adjust("100", "15"); assert.equal(a.discounted, "85.00"); assert.equal(a.increased, "115.00");
  const m = markup("100", "30"); assert.equal(m.sale, "130.00"); assert.equal(m.margin, "23.08");
});
test("percentages: undefined cases are explained, never NaN/Infinity", () => {
  assert.match(whatPct("5", "0").error, /zero/);
  assert.match(pctChange("0", "5").error, /from 0/);
  for (const [f, args] of [[pctOf, ["1e999", "5"]], [pctOf, ["", "5"]], [pctOf, ["abc", "5"]], [whatPct, ["Infinity", "5"]], [adjust, ["100", "1e3x"]], [markup, ["-1", "5"]], [pctOf, ["1000000000001", "5"]]]) {
    const r = f(...args); assert.equal(r.ok, false, JSON.stringify(args)); assert.ok(r.error);
  }
  assert.equal(pctOf("1000000000000", "1000000000000").ok, true); // boundary x boundary: exact, no overflow
  assert.equal(pctOf("1000000000000", "1000000000000").text, "10,000,000,000,000,000,000,000.00");
  assert.match(markup("0", "0").error, /margin/);
});

const item = (id, qty, rate) => ({ id, qty, rate });
test("documents: exact totals and tax rounding (910 x 8.25% = 75.08)", () => {
  const r = documentTotals([item("a", "1", "910")], "8.25"); assert.equal(fmtCents(r.tax), "75.08"); assert.equal(fmtCents(r.total), "985.08");
  const q = documentTotals([item("a", "3", "0.1"), item("b", "1.5", "19.99")], "0"); assert.equal(fmtCents(q.subtotal), "30.29");
});
test("documents: negative / blank / non-finite / e-notation quantities, rates and tax are rejected per field", () => {
  for (const v of ["-1", "", "abc", "1e3", "Infinity", "NaN", "1,,2"]) {
    const r = documentTotals([item("a", v, "10")], "0"); assert.equal(r.ok, false, "qty " + v); assert.ok(r.errors.items.a.qty);
    const s = documentTotals([item("a", "1", v)], "0"); assert.equal(s.ok, false, "rate " + v); assert.ok(s.errors.items.a.rate);
  }
  assert.ok(documentTotals([item("a", "1000000.01", "1")], "0").errors.items.a.qty, "qty above limit");
  assert.ok(documentTotals([item("a", "1", "1000000000.01")], "0").errors.items.a.rate, "rate above limit");
  for (const v of ["-1", "", "100.01", "1e1", "NaN"]) assert.ok(documentTotals([item("a", "1", "1")], v).errors.tax, "tax " + v);
  assert.equal(documentTotals([item("a", "1", "1")], "100").ok, true);
});
test("documents: boundary values — qty 1,000,000 x rate 1,000,000,000 x 500 lines stays exact", () => {
  const items = Array.from({ length: 500 }, (_, i) => item(String(i), "1000000", "1000000000"));
  const r = documentTotals(items, "100"); assert.equal(r.ok, true);
  assert.equal(r.subtotal, 500n * 10n ** 15n * 100n);
  assert.equal(formatCents(r.total, "$", "en-US"), "$" + (10n ** 18n).toLocaleString("en-US") + ".00");
  assert.equal(documentTotals([...items, item("x", "1", "1")], "0").ok, false);
});
test("documents: sub-cent quantity x rate rounds once per line (0.333 x 0.01 -> 0.00, 0.5 x 0.01 -> 0.01)", () => {
  assert.equal(fmtCents(documentTotals([item("a", "0.333", "0.01")], "0").subtotal), "0.00");
  assert.equal(fmtCents(documentTotals([item("a", "0.5", "0.01")], "0").subtotal), "0.01");
});
test("receipt/proposal amounts: validated and exact", () => {
  assert.equal(fmtCents(amountsTotal([{ id: "a", amount: "0.1" }, { id: "b", amount: "0.2" }]).total), "0.30");
  for (const v of ["-1", "", "x", "1e5", "1000000000001"]) assert.equal(amountsTotal([{ id: "a", amount: v }]).ok, false, v);
  assert.equal(amountsTotal([{ id: "a", amount: "1000000000000" }]).ok, true);
});
test("formatCents handles values beyond 2^53 exactly", () => { assert.equal(formatCents(10n ** 20n, "", "en-US"), "1,000,000,000,000,000,000.00"); assert.equal(formatCents(-5n, "$", "en-US"), "-$0.05"); });
test("divRound: half away from zero, zero denominator throws", () => { assert.equal(divRound(5n, 2n), 3n); assert.equal(divRound(-5n, 2n), -3n); assert.equal(divRound(4n, 2n), 2n); assert.throws(() => divRound(1n, 0n)); });

import { localDateISO } from "../app/lib/local-date.mjs";
test("localDateISO: uses the local calendar day, not UTC, and adds days across month/year/DST boundaries", () => {
  assert.equal(localDateISO(new Date(2026, 11, 29, 23, 59)), "2026-12-29");
  assert.equal(localDateISO(new Date(2026, 11, 29, 0, 1)), "2026-12-29");
  assert.equal(localDateISO(new Date(2026, 11, 29, 12), 14), "2027-01-12");
  assert.equal(localDateISO(new Date(2024, 1, 28, 12), 2), "2024-03-01"); // leap year
  assert.equal(localDateISO(new Date(2026, 2, 28, 12), 3), "2026-03-31");
});
