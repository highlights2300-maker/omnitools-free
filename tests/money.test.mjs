import test from "node:test";
import assert from "node:assert/strict";
import { parseDecimal, toCents, lineCents, taxCents, sumCents, formatCents } from "../app/lib/money.mjs";

test("float trap: 10% tax on 0.15 is 0.02 (half up), but floats give 0.01", () => {
  assert.equal(taxCents(toCents("0.15"), "10"), 2n);
  assert.equal((0.15 * (10 / 100)).toFixed(2), "0.01"); // documents why floats are wrong here
  assert.equal(taxCents(toCents("0.20"), "7.5"), 2n);
});
test("910 at 8.25% tax is 75.08", () => assert.equal(taxCents(toCents(910), "8.25"), 7508n));
test("3 x 0.10 is exactly 30 cents", () => assert.equal(lineCents("3", "0.1"), 30n));
test("0.1 + 0.2 style sums are exact", () => assert.equal(sumCents([toCents("0.1"), toCents("0.2")]), 30n));
test("line totals round half up to cents", () => {
  assert.equal(lineCents("1.5", "0.01"), 2n); // 0.015 -> 0.02
  assert.equal(lineCents("2", "19.995"), 3999n); // exactly 39.99
  assert.equal(lineCents("3", "19.995"), 5999n); // 59.985 rounds half up to 59.99
});
test("empty, garbage and negative input", () => {
  assert.equal(toCents(""), 0n);
  assert.equal(toCents("abc"), 0n);
  assert.equal(toCents(undefined), 0n);
  assert.equal(toCents("-12.345"), -1235n);
  assert.equal(taxCents(toCents(100), ""), 0n);
});
test("big values stay exact", () => {
  assert.equal(lineCents("1000000", "999999.99"), 99999999000000n);
  assert.equal(formatCents(99999999000000n, "$", "en-US"), "$999,999,990,000.00");
});
test("format", () => {
  assert.equal(formatCents(0n, "$", "en-US"), "$0.00");
  assert.equal(formatCents(-5n, "€", "en-US"), "-€0.05");
  assert.equal(formatCents(123456n, "£", "en-US"), "£1,234.56");
});
test("parseDecimal keeps 6 places and rounds the 7th", () => {
  assert.equal(parseDecimal("0.1234565"), 123457n);
  assert.equal(parseDecimal("1,234.5"), 1234500000n);
});
