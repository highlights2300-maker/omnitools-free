import test from "node:test";
import assert from "node:assert/strict";
import { safeEntryNames } from "../app/lib/zip-names.mjs";
test("path traversal and absolute paths are neutralised", () => {
  for (const bad of ["../../etc/passwd", "..\\..\\win.ini", "/etc/passwd", "a/../../b", "....//x"]) {
    const [n] = safeEntryNames([bad]);
    assert.ok(!n.includes("/") && !n.includes("\\") && !n.includes(".."), `${bad} -> ${n}`);
    assert.ok(!n.startsWith("."));
  }
});
test("duplicate names are kept apart, case-insensitively, instead of overwriting", () => {
  assert.deepEqual(safeEntryNames(["a.txt", "a.txt", "A.TXT", "b"]), ["a.txt", "a (2).txt", "A (3).TXT", "b"]);
});
test("empty or control-character names get a usable name", () => {
  assert.deepEqual(safeEntryNames(["", "\u0000\u0001", "ok.txt"]), ["file", "file (2)", "ok.txt"]);
});
test("ordinary names are unchanged", () => { assert.deepEqual(safeEntryNames(["report 2024.pdf", "photo.JPG"]), ["report 2024.pdf", "photo.JPG"]); });
