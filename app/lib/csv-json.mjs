// Pure CSV <-> JSON logic (no DOM), unit-tested in tests/csv-json.test.mjs.
// Rules: never lose data silently. Anything we change or cannot represent is either
// rejected with an error or reported in `warnings`.

export const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB of text

export function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function detectDelimiter(text) {
  // Look at the first record outside quotes, pick the most frequent candidate.
  const cands = [",", ";", "\t", "|"];
  const counts = Object.fromEntries(cands.map((c) => [c, 0]));
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') inQ = !inQ;
    else if (!inQ && (c === "\n" || c === "\r")) break;
    else if (!inQ && c in counts) counts[c]++;
  }
  let best = ",";
  for (const c of cands) if (counts[c] > counts[best]) best = c;
  return best;
}

// Returns { records: string[][], error?: string }. Strict about quotes.
export function tokenizeCsv(text, delimiter) {
  const records = [];
  const blank = []; // blank[i] is true only for a truly empty line (no characters at all), never for "" or " "
  let row = [];
  let field = "";
  let state = "start"; // start | unquoted | quoted | afterQuote
  let touched = false; // did the current line contain any character other than its line break?
  const line = () => records.length + 1;
  const endField = () => { row.push(field); field = ""; state = "start"; };
  const endRow = () => { endField(); records.push(row); blank.push(!touched); row = []; touched = false; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c !== "\n" && c !== "\r") touched = true;
    else if (state === "quoted") touched = true;
    if (state === "quoted") {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else state = "afterQuote";
      } else field += c;
      continue;
    }
    if (state === "afterQuote") {
      if (c === delimiter) endField();
      else if (c === "\n") endRow();
      else if (c === "\r") { if (text[i + 1] === "\n") i++; endRow(); }
      else return { records, blank, error: `Row ${line()}: unexpected character "${c}" after a closing quote. Quotes inside a quoted field must be doubled ("").` };
      continue;
    }
    if (c === delimiter) { endField(); continue; }
    if (c === "\n") { endRow(); continue; }
    if (c === "\r") { if (text[i + 1] === "\n") i++; endRow(); continue; }
    if (c === '"') {
      if (state === "start" && field === "") { state = "quoted"; continue; }
      return { records, blank, error: `Row ${line()}: a quote appears inside an unquoted field. Wrap the whole field in quotes and double any inner quotes.` };
    }
    field += c;
    state = "unquoted";
  }
  if (state === "quoted") return { records, blank, error: `Row ${line()}: a quoted field is never closed (missing closing quote).` };
  if (state !== "start" || field !== "" || row.length || touched) endRow();
  return { records, blank };
}

export function csvToJson(rawText, opts = {}) {
  const warnings = [];
  if (new TextEncoder().encode(rawText).length > MAX_INPUT_BYTES) return { error: "Input is larger than 10 MB. Split the file and convert it in parts." };
  let text = stripBom(rawText);
  if (/\u0000/.test(text)) return { error: "This looks like a binary file, not CSV text." };
  const delimiter = !opts.delimiter || opts.delimiter === "auto" ? detectDelimiter(text) : opts.delimiter;
  const tok = tokenizeCsv(text, delimiter);
  if (tok.error) return { error: tok.error };
  // Only truly empty lines are skipped (and reported). A line holding "" or spaces is a real record and is kept.
  const skipped = tok.blank.filter(Boolean).length;
  let records = tok.records.filter((_, i) => !tok.blank[i]);
  if (skipped) warnings.push(`${skipped} empty line(s) were skipped.`);
  if (!records.length) return { json: "[]", rows: 0, delimiter, warnings };
  let headers = records[0].slice(); // header text is kept exactly as written
  headers.forEach((h, i) => { if (h !== h.trim() && h.trim() !== "") warnings.push(`Header "${h}" (column ${i + 1}) has leading or trailing spaces; they are kept, so the JSON key includes them.`); });
  const width = headers.length;
  const bad = [];
  records.slice(1).forEach((r, i) => { if (r.length !== width) bad.push(`row ${i + 2} has ${r.length} field${r.length === 1 ? "" : "s"}`); });
  if (bad.length) {
    return { error: `The header has ${width} columns but ${bad.length} row(s) differ: ${bad.slice(0, 5).join("; ")}${bad.length > 5 ? "; …" : ""}. Fix the file or check the delimiter (detected: ${JSON.stringify(delimiter)}).` };
  }
  // empty / duplicate headers get unique names, reported (never silently merged)
  const seen = new Map();
  headers = headers.map((h, idx) => {
    let name = h === "" ? `column_${idx + 1}` : h;
    if (h === "") warnings.push(`Column ${idx + 1} had an empty header; named "${name}".`);
    if (seen.has(name)) {
      const n = seen.get(name) + 1;
      let candidate = `${name}_${n}`;
      while (seen.has(candidate)) candidate += "_";
      warnings.push(`Duplicate header "${name}" at column ${idx + 1}; renamed to "${candidate}" so no data is lost.`);
      seen.set(name, n);
      name = candidate;
    }
    seen.set(name, seen.get(name) || 1);
    return name;
  });
  const objs = records.slice(1).map((r) => {
    const o = Object.create(null); // "__proto__", "constructor" etc. become ordinary keys
    headers.forEach((h, i) => Object.defineProperty(o, h, { value: r[i], enumerable: true, writable: true, configurable: true }));
    return o;
  });
  return { json: JSON.stringify(objs, null, 2), rows: objs.length, delimiter, warnings };
}

const NUMERIC = /^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/;
// Spreadsheets can run a cell as a formula if it starts with = + - @ , a tab or CR, even after leading spaces or control characters.
export function isFormulaRisk(s) {
  if (typeof s !== "string" || s === "") return false;
  if (NUMERIC.test(s.trim())) return false;
  return /^[\u0000-\u0020\u00a0\u2000-\u200b\ufeff]*[=+\-@]/.test(s) || /^[\t\r]/.test(s);
}

// ---------------------------------------------------------------------------
// Lossless JSON reading. JSON.parse would silently round big integers, turn 1e999 into Infinity and keep only the
// last of two duplicate keys. This parser keeps every number as its exact source text and refuses ambiguity.
// ---------------------------------------------------------------------------
class Num { constructor(raw) { this.raw = raw; } }
class Obj { constructor() { this.entries = []; } }
const MAX_DEPTH = 100;

export function parseJsonLossless(text) {
  let i = 0;
  const err = (m) => { const pre = text.slice(0, i); const line = pre.split("\n").length; return { error: `Invalid JSON at line ${line}: ${m}` }; };
  const ws = () => { while (i < text.length && " \t\n\r".includes(text[i])) i++; };
  function value(depth) {
    if (depth > MAX_DEPTH) return err(`nesting deeper than ${MAX_DEPTH} levels`);
    ws();
    const c = text[i];
    if (c === "{") {
      i++; const o = new Obj(); const seen = new Set(); ws();
      if (text[i] === "}") { i++; return { v: o }; }
      for (;;) {
        ws();
        if (text[i] !== '"') return err("expected a property name in double quotes");
        const k = str(); if (k.error) return k;
        if (seen.has(k.v)) return err(`duplicate property "${k.v}" in one object. JSON allows it but readers disagree on which value wins, so nothing was converted. Remove or rename one.`);
        seen.add(k.v);
        ws();
        if (text[i] !== ":") return err("expected ':' after a property name");
        i++;
        const v = value(depth + 1); if (v.error) return v;
        o.entries.push([k.v, v.v]);
        ws();
        if (text[i] === ",") { i++; continue; }
        if (text[i] === "}") { i++; return { v: o }; }
        return err("expected ',' or '}'");
      }
    }
    if (c === "[") {
      i++; const a = []; ws();
      if (text[i] === "]") { i++; return { v: a }; }
      for (;;) {
        const v = value(depth + 1); if (v.error) return v;
        a.push(v.v); ws();
        if (text[i] === ",") { i++; continue; }
        if (text[i] === "]") { i++; return { v: a }; }
        return err("expected ',' or ']'");
      }
    }
    if (c === '"') { const s = str(); return s.error ? s : { v: s.v }; }
    if (text.startsWith("true", i)) { i += 4; return { v: true }; }
    if (text.startsWith("false", i)) { i += 5; return { v: false }; }
    if (text.startsWith("null", i)) { i += 4; return { v: null }; }
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i, i + 4096));
    if (m) { i += m[0].length; return { v: new Num(m[0]) }; }
    return err(i >= text.length ? "unexpected end of input" : `unexpected character "${c}"`);
  }
  function str() {
    const start = i; i++;
    while (i < text.length && text[i] !== '"') { if (text[i] === "\\") i++; i++; }
    if (i >= text.length) return err("unterminated string");
    i++;
    try { return { v: JSON.parse(text.slice(start, i)) }; } catch { i = start; return err("bad escape or control character inside a string"); }
  }
  const r = value(0);
  if (r.error) return r;
  ws();
  if (i < text.length) return err("extra text after the JSON value");
  return { value: r.v };
}

const isObj = (v) => v instanceof Obj;
const isScalar = (v) => v === null || typeof v !== "object" || v instanceof Num;
export function stringifyLossless(v) {
  if (v === null) return "null";
  if (v instanceof Num) return v.raw;
  if (Array.isArray(v)) return "[" + v.map(stringifyLossless).join(",") + "]";
  if (isObj(v)) return "{" + v.entries.map(([k, x]) => JSON.stringify(k) + ":" + stringifyLossless(x)).join(",") + "}";
  return JSON.stringify(v);
}
const scalarText = (v) => (v === null ? "" : v instanceof Num ? v.raw : String(v));

function flatten(value, prefix, out, collisions) {
  if (!isScalar(value)) {
    const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v]) : value.entries;
    if (!entries.length) return put(out, prefix, Array.isArray(value) ? "[]" : "{}", collisions);
    for (const [k, v] of entries) flatten(v, prefix ? `${prefix}.${k}` : k, out, collisions);
  } else put(out, prefix, value, collisions);
}
function put(out, key, v, collisions) {
  if (Object.prototype.hasOwnProperty.call(out, key)) collisions.add(key);
  else out[key] = v;
}

export function jsonToCsv(rawText, opts = {}) {
  const warnings = [];
  const delimiter = opts.delimiter || ",";
  if (new TextEncoder().encode(rawText).length > MAX_INPUT_BYTES) return { error: "Input is larger than 10 MB. Split the file and convert it in parts." };
  const pr = parseJsonLossless(stripBom(rawText));
  if (pr.error) return { error: pr.error };
  const parsed = pr.value;
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  if (!arr.length) return { csv: "", rows: 0, warnings };
  for (let i = 0; i < arr.length; i++) {
    const r = arr[i];
    if (!isObj(r)) {
      return { error: `Item ${i + 1} is ${r === null ? "null" : Array.isArray(r) ? "an array" : "a " + (r instanceof Num ? "number" : typeof r)}, not an object. This converter needs an array of objects like [{"a":1},{"a":2}].` };
    }
  }
  const nestedMode = opts.nested || "json"; // "json" (lossless text) | "flatten"
  let nestedCount = 0;
  const collisions = new Set();
  const rows = arr.map((r) => {
    const flat = Object.create(null); // so "__proto__" is an ordinary column, not a prototype assignment
    for (const [k, v] of r.entries) {
      if (!isScalar(v)) {
        nestedCount++;
        if (nestedMode === "flatten") flatten(v, k, flat, collisions);
        else put(flat, k, stringifyLossless(v), collisions);
      } else put(flat, k, v, collisions);
    }
    return flat;
  });
  if (collisions.size) {
    return { error: `Flattening would merge different values into the same column: ${[...collisions].slice(0, 5).map((k) => JSON.stringify(k)).join(", ")}${collisions.size > 5 ? ", …" : ""}. A key such as "a.b" collides with a nested a → b. Rename one of them, or use the "keep nested values as JSON text" option.` };
  }
  if (nestedCount) warnings.push(nestedMode === "flatten"
    ? `${nestedCount} nested value(s) were flattened into dotted columns (a.b, list.0). Converting back will not rebuild the original nesting.`
    : `${nestedCount} nested value(s) were written as JSON text inside one cell. This keeps all data but looks like text in a spreadsheet.`);
  const headers = [];
  const hset = new Set();
  for (const r of rows) for (const k of Object.keys(r)) if (!hset.has(k)) { hset.add(k); headers.push(k); }
  let nulls = 0, typed = 0, big = 0, huge = 0;
  const protect = opts.formulaMode === "prefix";
  const single = headers.length === 1; // an empty value alone on a line would look like a blank line, so it is written as ""
  let risky = 0;
  const cell = (v, isHeader) => {
    let s;
    if (v === null || v === undefined) { s = ""; if (!isHeader) nulls++; }
    else {
      s = scalarText(v);
      if (!isHeader && typeof v !== "string") typed++;
      if (v instanceof Num) {
        const n = Number(v.raw);
        if (!Number.isFinite(n)) huge++;
        else if (/^-?\d+$/.test(v.raw) && !Number.isSafeInteger(n)) big++;
      }
    }
    if (typeof v === "string" && isFormulaRisk(s)) { risky++; if (protect) s = "'" + s; }
    const needsQuote = s.includes(delimiter) || /["\r\n]/.test(s) || /^\s|\s$/.test(s) || (s === "" && single);
    return needsQuote ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map((h) => cell(h, true)).join(delimiter)];
  for (const r of rows) lines.push(headers.map((h) => cell(Object.prototype.hasOwnProperty.call(r, h) ? r[h] : undefined, false)).join(delimiter));
  if (nulls) warnings.push(`${nulls} empty value(s) (null or missing keys) were written as empty cells; CSV cannot tell them apart.`);
  if (typed) warnings.push(`${typed} number/true/false value(s) are plain text in CSV. Converting back gives text, not numbers or booleans.`);
  if (big) warnings.push(`${big} integer(s) are larger than JavaScript can hold exactly (above 9007199254740991). They were written with every digit exactly as in your JSON. Spreadsheets such as Excel keep only 15 digits, so format those columns as text before opening.`);
  if (huge) warnings.push(`${huge} number(s) are outside the range JavaScript and spreadsheets can handle (they would become Infinity). They were written exactly as text.`);
  if (risky) warnings.push(protect
    ? `${risky} cell(s) starting with = + - @ were prefixed with ' so spreadsheets treat them as text. This changes those values.`
    : `${risky} cell(s) start with = + - @ . Opening this CSV in a spreadsheet could run them as formulas. Use "Protect against spreadsheet formulas" if the file will be opened in Excel or Sheets (this prefixes those cells with ').`);
  return { csv: lines.join("\r\n"), rows: rows.length, warnings, riskyCells: risky };
}
