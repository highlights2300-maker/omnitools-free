// Exact money arithmetic for invoices, quotes, receipts and proposals.
// Floating point gives 910 * 8.25% = 75.07499999… and rounds it to 75.07; accountants expect 75.08.
// Everything here is done in integers (BigInt) and rounded half away from zero to whole cents.
const SCALE = 1_000_000n; // decimals are kept to 6 places

export function parseDecimal(v) {
  const s = String(v ?? "").trim().replace(/,/g, "");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return 0n;
  const neg = s.startsWith("-");
  const [i, f = ""] = s.replace(/^[-+]/, "").split(".");
  const frac = (f + "0000000").slice(0, 7); // 7 digits, round on the 7th
  let n = BigInt(i || "0") * SCALE + BigInt(frac.slice(0, 6));
  if (Number(frac[6]) >= 5) n += 1n;
  return neg ? -n : n;
}

function divRound(num, den) {
  // half away from zero
  const neg = num < 0n !== den < 0n;
  const a = num < 0n ? -num : num;
  const b = den < 0n ? -den : den;
  const q = (a * 2n + b) / (2n * b);
  return neg ? -q : q;
}

export const toCents = (v) => divRound(parseDecimal(v) * 100n, SCALE);
export const lineCents = (qty, rate) => divRound(parseDecimal(qty) * parseDecimal(rate) * 100n, SCALE * SCALE);
export const taxCents = (subtotalCents, ratePercent) => divRound(subtotalCents * parseDecimal(ratePercent), 100n * SCALE);
export const sumCents = (arr) => arr.reduce((a, b) => a + b, 0n);

export function formatCents(cents, currency = "", locale) {
  const neg = cents < 0n;
  const abs = neg ? -cents : cents;
  const whole = (abs / 100n).toLocaleString(locale); // BigInt formatting: exact beyond 2^53
  const frac = String(abs % 100n).padStart(2, "0");
  const dec = (1.1).toLocaleString(locale).charAt(1);
  return `${neg ? "-" : ""}${currency}${whole}${dec}${frac}`;
}
