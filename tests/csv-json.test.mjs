import test from "node:test";
import assert from "node:assert/strict";
import { csvToJson, jsonToCsv, tokenizeCsv, isFormulaRisk, detectDelimiter, parseJsonLossless } from "../app/lib/csv-json.mjs";

const J = (r) => JSON.parse(r.json);

test("basic csv -> json", () => { assert.deepEqual(J(csvToJson("a,b\n1,2\n3,4")), [{ a: "1", b: "2" }, { a: "3", b: "4" }]); });
test("BOM stripped from first header", () => { assert.deepEqual(Object.keys(J(csvToJson("\uFEFFid,name\n1,x"))[0]), ["id", "name"]); });
test("CRLF, CR and LF endings", () => { for (const nl of ["\r\n", "\r", "\n"]) assert.equal(J(csvToJson(`a,b${nl}1,2${nl}3,4${nl}`)).length, 2); });
test("multiline quoted value, escaped quotes, delimiter in field", () => {
  const r = J(csvToJson('a,b\n"line1\nline2","he said ""hi"", ok"'));
  assert.equal(r[0].a, "line1\nline2"); assert.equal(r[0].b, 'he said "hi", ok');
});
test("empty fields and unicode", () => { const r = J(csvToJson("a,b,c\n,é日本🙂,")); assert.deepEqual(r[0], { a: "", b: "é日本🙂", c: "" }); });
test("semicolon / tab / pipe auto-detected", () => { for (const d of [";", "\t", "|"]) assert.equal(J(csvToJson(`a${d}b\n1${d}2`))[0].b, "2"); assert.equal(detectDelimiter('"a,b";c\n'), ";"); });
test("duplicate headers are renamed with a warning, no data lost", () => {
  const r = csvToJson("name,name,name\n1,2,3"); assert.deepEqual(J(r)[0], { name: "1", name_2: "2", name_3: "3" }); assert.equal(r.warnings.length, 2);
});
test("empty header named and reported", () => { const r = csvToJson("a,,c\n1,2,3"); assert.equal(J(r)[0].column_2, "2"); assert.ok(r.warnings[0].includes("empty header")); });
test("ragged rows rejected with row numbers", () => { const r = csvToJson("a,b,c\n1,2\n1,2,3,4"); assert.ok(r.error.includes("row 2")); assert.ok(r.error.includes("row 3")); });
test("quote inside unquoted field rejected", () => { assert.ok(csvToJson('a,b\nab"c,2').error.includes("quote appears inside")); });
test("text after closing quote rejected", () => { assert.ok(csvToJson('a,b\n"x"y,2').error.includes("after a closing quote")); });
test("unterminated quote rejected", () => { assert.ok(csvToJson('a,b\n"x,2').error.includes("never closed")); });
test("special property names kept as ordinary keys", () => {
  const r = csvToJson("__proto__,constructor,toString\n1,2,3"); const o = JSON.parse(r.json)[0];
  assert.equal(Object.getOwnPropertyNames(o).length, 3); assert.equal(o["__proto__"], "1"); assert.equal(o.constructor, "2");
  assert.equal(({}).polluted, undefined);
});
test("binary and oversize input rejected", () => { assert.ok(csvToJson("a\u0000b").error); assert.ok(csvToJson("a\n" + "x".repeat(11 * 1024 * 1024)).error.includes("10 MB")); });
test("empty input", () => { assert.equal(csvToJson("").json, "[]"); });

test("json -> csv escaping of CR, LF, quotes, delimiters, leading space", () => {
  const out = jsonToCsv(JSON.stringify([{ a: 'x"y', b: "l1\r\nl2", c: "a,b", d: " pad" }])).csv;
  assert.equal(out, 'a,b,c,d\r\n"x""y","l1\r\nl2","a,b"," pad"');
});
test("round trip json -> csv -> json preserves strings exactly", () => {
  const src = [{ a: 'q"uote', b: "multi\nline", c: "emoji🙂,comma", d: "", e: "  spaced  ", f: "日本" }, { a: "2", b: "3", c: "4", d: "5", e: "6", f: "7" }];
  const csv = jsonToCsv(JSON.stringify(src)).csv; assert.deepEqual(J(csvToJson(csv)), src);
});
test("round trip csv -> json -> csv -> json", () => {
  const csv = 'id;note\n1;"a;b"\n2;"x\ny"'; const j1 = csvToJson(csv); const j2 = csvToJson(jsonToCsv(j1.json, { delimiter: ";" }).csv); assert.deepEqual(J(j2), J(j1));
});
test("non-object items rejected", () => { assert.ok(jsonToCsv("[1,2]").error.includes("not an object")); assert.ok(jsonToCsv("[[1]]").error.includes("array")); assert.ok(jsonToCsv("[null]").error.includes("null")); });
test("invalid json reports error", () => { assert.ok(jsonToCsv("{oops").error.startsWith("Invalid JSON")); });
test("nested values: lossless json cell by default, flatten optional, warnings shown", () => {
  const src = [{ id: 1, tags: ["a", "b"], meta: { k: "v" } }];
  const d = jsonToCsv(JSON.stringify(src)); assert.ok(d.warnings[0].includes("nested")); assert.deepEqual(JSON.parse(J(csvToJson(d.csv))[0].tags), ["a", "b"]);
  const f = jsonToCsv(JSON.stringify(src), { nested: "flatten" }); assert.ok(f.csv.split("\r\n")[0].includes("meta.k")); assert.ok(f.csv.includes("tags.1"));
});
test("union of keys, missing and null reported, not hidden", () => { const r = jsonToCsv('[{"a":1},{"b":null}]'); assert.equal(r.csv, "a,b\r\n1,\r\n,"); assert.ok(r.warnings.some((w) => w.includes("empty value"))); });
test("formula risk detected but data unchanged by default; prefix only when opted in", () => {
  const src = JSON.stringify([{ a: "=SUM(A1)", b: "-5", c: "@x", d: "+1.5", e: "-cmd" }]);
  const d = jsonToCsv(src); assert.ok(d.csv.includes("=SUM(A1)")); assert.equal(d.riskyCells, 3); assert.ok(d.warnings[0].includes("formulas"));
  const p = jsonToCsv(src, { formulaMode: "prefix" }); assert.ok(p.csv.includes("'=SUM(A1)")); assert.ok(p.csv.includes(",-5,")); assert.ok(!p.csv.includes("'-5"));
});
test("isFormulaRisk", () => { assert.equal(isFormulaRisk("-12.5"), false); assert.equal(isFormulaRisk("=1+1"), true); assert.equal(isFormulaRisk("\tx"), true); assert.equal(isFormulaRisk("hello"), false); });
test("big integer is kept digit for digit and flagged", () => { const r = jsonToCsv('[{"id":12345678901234567890}]'); assert.ok(r.csv.includes("12345678901234567890")); assert.ok(r.warnings.some((w) => w.includes("larger than JavaScript"))); });
test("tokenizer: blank line kept as its own record, trailing newline adds none", () => { assert.equal(tokenizeCsv("a,b\n\n1,2\n", ",").records.length, 3); });

test("JSON -> CSV keeps __proto__ and constructor as ordinary columns (regression)", () => {
  const r = jsonToCsv(JSON.stringify([{ ["__proto__"]: "p", constructor: "c", a: 1 }]).replace('"__proto__"', '"__proto__"'));
  assert.ok(r.csv.split("\r\n")[0].split(",").includes("__proto__"), r.csv);
  assert.ok(r.csv.includes("constructor"));
  assert.equal(r.csv.split("\r\n")[1], "p,c,1");
});

// ---------------- v0.4.0 loss-prevention regressions (each one failed against v0.3.0) ----------------
test("quoted empty record in a one-column CSV is kept; truly blank lines are skipped and reported", () => {
  const r = csvToJson('name\n""\n\nBob\n');
  assert.deepEqual(J(r).map((o) => o.name), ["", "Bob"]);
  assert.ok(r.warnings.some((w) => w.includes("1 empty line")));
});
test("a line of only spaces is a record, not a blank line", () => { assert.deepEqual(J(csvToJson("a\n  \nx")).map((o) => o.a), ["  ", "x"]); });
test("quoted empty record survives a full round trip", () => {
  const csv = jsonToCsv('[{"n":""},{"n":"x"}]').csv;
  assert.deepEqual(J(csvToJson(csv)).map((o) => o.n), ["", "x"]);
});
test("header whitespace is preserved exactly and flagged", () => {
  const r = csvToJson(" name ,age\nA,1");
  assert.deepEqual(Object.keys(J(r)[0]), [" name ", "age"]);
  assert.ok(r.warnings.some((w) => w.includes("leading or trailing")));
});
test("flatten collision {a.b} vs {a:{b}} is refused, not overwritten", () => {
  const r = jsonToCsv('[{"a.b":1,"a":{"b":2}}]', { nested: "flatten" });
  assert.ok(r.error && r.error.includes("a.b"), JSON.stringify(r));
  const r2 = jsonToCsv('[{"a":{"b":2},"a.b":1}]', { nested: "flatten" });
  assert.ok(r2.error);
  assert.equal(jsonToCsv('[{"a.b":1,"a":{"b":2}}]').error, undefined); // json-text mode has no collision
});
test("9007199254740993 stays exactly 9007199254740993", () => {
  const r = jsonToCsv('[{"id":9007199254740993}]');
  assert.equal(r.csv.split("\r\n")[1], "9007199254740993");
  assert.ok(r.warnings.some((w) => w.includes("larger than JavaScript")));
  assert.ok(jsonToCsv('[{"id":[9007199254740993]}]').csv.includes("9007199254740993"));
  assert.ok(jsonToCsv('[{"id":[9007199254740993]}]', { nested: "flatten" }).csv.includes("9007199254740993"));
});
test("duplicate JSON properties are refused", () => {
  const r = jsonToCsv('[{"a":1,"a":2}]');
  assert.ok(r.error && r.error.includes('duplicate property "a"'));
  assert.ok(jsonToCsv('[{"o":{"x":1,"x":2}}]').error);
});
test("numbers beyond the finite range are kept as exact text and flagged, never Infinity", () => {
  const r = jsonToCsv('[{"n":1e999,"m":-1e999}]');
  assert.equal(r.csv.split("\r\n")[1], "1e999,-1e999");
  assert.ok(!r.csv.includes("Infinity"));
  assert.ok(r.warnings.some((w) => w.includes("Infinity")));
});
test("formula risk with leading whitespace or control characters", () => {
  for (const v of [" =1+1", "  @SUM(A1)", "\u00a0+cmd", "\n=1", "\t=1", "\u0001=1", "\ufeff=1"]) assert.equal(isFormulaRisk(v), true, JSON.stringify(v));
  for (const v of ["-5", " -5 ", "+1.5e3", "hello = world", "a=b", ""]) assert.equal(isFormulaRisk(v), false, JSON.stringify(v));
  const r = jsonToCsv('[{"x":" =1+1"}]', { formulaMode: "prefix" });
  assert.ok(r.csv.includes("' =1+1"));
});
test("lossless parser: grammar edge cases", () => {
  for (const bad of ["[01]", "[1.]", "[.5]", "[+1]", '{"a":1,}', "[1,]", "{'a':1}", '["a\nb"]', "[1] x", "", "[", '{"a"}', "[NaN]", "[Infinity]"]) assert.ok(parseJsonLossless(bad).error, bad);
  for (const ok of ["[]", "{}", "[-0]", "[0.5e-3]", '["\u00e9\ud83d\ude00"]', " [ 1 , 2 ] ", "[1E5]"]) assert.ok(!parseJsonLossless(ok).error, ok);
  assert.ok(parseJsonLossless("[".repeat(200) + "]".repeat(200)).error.includes("deeper"));
  assert.ok(!parseJsonLossless("[".repeat(90) + "]".repeat(90)).error);
});
test("Unicode, emoji, empty arrays/objects and nesting round-trip as text", () => {
  const j = '[{"名前":"José 😀","e":[],"o":{},"n":{"a":[1,{"b":null}]}}]';
  const r = jsonToCsv(j);
  const back = J(csvToJson(r.csv))[0];
  assert.equal(back["名前"], "José 😀");
  assert.equal(back.e, "[]");
  assert.equal(JSON.stringify(JSON.parse(back.n)), '{"a":[1,{"b":null}]}');
  const f = jsonToCsv(j, { nested: "flatten" }).csv.split("\r\n")[0];
  assert.ok(f.includes("n.a.0") && f.includes("n.a.1.b"));
});
test("numeric boundaries survive JSON -> CSV exactly", () => {
  const r = jsonToCsv('[{"a":9007199254740991,"b":-9007199254740991,"c":0.1000000000000000055511151231257827,"d":-0,"e":1E5}]');
  assert.equal(r.csv.split("\r\n")[1], "9007199254740991,-9007199254740991,0.1000000000000000055511151231257827,-0,1E5");
});
test("malformed JSON gives a line number, not a crash", () => {
  const r = jsonToCsv('[\n{"a":1},\n{"a":}\n]');
  assert.ok(r.error.includes("line 3"));
});
