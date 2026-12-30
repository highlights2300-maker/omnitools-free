// "Today" for default document dates. It must be read in the visitor's browser (their calendar day, their time zone),
// never baked in at build time and never taken from UTC (toISOString shows yesterday/tomorrow near midnight).
export function localDateISO(now = new Date(), addDays = 0) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + addDays); // calendar arithmetic, DST-safe
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
