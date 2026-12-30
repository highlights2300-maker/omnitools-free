import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, degrees, StandardFonts } from "pdf-lib";
import * as O from "../app/lib/pdf-organize.mjs";

const ids = (s) => s.pages.map((p) => p.src);
test("reorder: move later, earlier, clamp at the ends, drag to an index", () => {
  let s = O.initState(5);
  s = O.movePage(s, 0, 2); assert.deepEqual(ids(s), [1, 2, 0, 3, 4]);
  s = O.movePage(s, 4, -1); assert.deepEqual(ids(s), [1, 2, 0, 4, 3]);
  assert.equal(O.movePage(s, 1, -5).pages[0].src, 1, "already first stays first");
  s = O.moveToIndex(s, 3, 0); assert.deepEqual(ids(s), [3, 1, 2, 0, 4]);
  assert.equal(O.movePage(s, 999, 1), s, "unknown id is a no-op");
});
test("rotate: stacks, wraps and handles negatives", () => {
  let s = O.initState(2);
  s = O.rotatePages(s, [0], 90); s = O.rotatePages(s, [0], 90); assert.equal(s.pages[0].rot, 180);
  s = O.rotatePages(s, [0], 180); assert.equal(s.pages[0].rot, 0);
  s = O.rotatePages(s, [1], -90); assert.equal(s.pages[1].rot, 270);
  assert.equal(O.normRot(-450), 270); assert.equal(O.normRot(360), 0);
});
test("delete and restore", () => {
  let s = O.initState(4);
  s = O.deletePages(s, [1, 2]); assert.deepEqual(ids(s), [0, 3]); assert.equal(s.trash.length, 2);
  s = O.restoreDeleted(s); assert.deepEqual(ids(s), [0, 3, 1, 2]); assert.equal(s.trash.length, 0);
  assert.throws(() => O.buildPlan(O.deletePages(O.initState(2), [0, 1])), /nothing to export/);
});
test("selection and extract", () => {
  let s = O.initState(5);
  s = O.toggleSelect(s, 1); s = O.toggleSelect(s, 3);
  assert.deepEqual(O.buildPlan(s, { onlySelected: true }).map((p) => p.src), [1, 3]);
  assert.throws(() => O.buildPlan(O.initState(3), { onlySelected: true }), /No pages are selected/);
  s = O.selectAll(s, true); assert.equal(O.selectedIds(s).length, 5);
  s = O.selectAll(s, false); assert.equal(O.selectedIds(s).length, 0);
});
test("range parsing: valid, open-ended, and every kind of invalid input", () => {
  assert.deepEqual(O.parseRange("1-3, 7", 9).positions, [0, 1, 2, 6]);
  assert.deepEqual(O.parseRange("8-", 9).positions, [7, 8]);
  assert.deepEqual(O.parseRange("-2", 9).positions, [0, 1]);
  assert.deepEqual(O.parseRange("2,2,2", 9).positions, [1]);
  for (const bad of ["", "abc", "0", "10", "5-3", "1-10", "1;2", "1..3", "-"]) assert.ok(O.parseRange(bad, 9).error, `"${bad}" must be rejected`);
});
test("page limit", () => { assert.equal(O.initState(999999).pages.length, O.MAX_PAGES); assert.equal(O.initState(-4).pages.length, 0); assert.equal(O.initState("x").pages.length, 0); });
test("identity detection", () => {
  const s = O.initState(3); assert.ok(O.isIdentity(O.buildPlan(s), 3));
  assert.ok(!O.isIdentity(O.buildPlan(O.movePage(s, 0, 1)), 3));
  assert.ok(!O.isIdentity(O.buildPlan(O.rotatePages(s, [0], 90)), 3));
});

async function samplePdf(n, firstRotation = 0) {
  const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= n; i++) { const p = d.addPage([200, 300 + i]); p.drawText("PAGE " + i, { x: 20, y: 150, size: 24, font: f }); if (i === 1 && firstRotation) p.setRotation(degrees(firstRotation)); }
  return d.save();
}
test("export: order, rotation (added to an existing rotation), deletion and extraction produce the right pages", async () => {
  const bytes = await samplePdf(5, 90);
  let s = O.initState(5);
  s = O.movePage(s, 4, -4);         // 5,1,2,3,4
  s = O.rotatePages(s, [0], 90);    // page 1 had /Rotate 90 -> 180
  s = O.deletePages(s, [2]);        // drop page 3
  s = O.toggleSelect(s, 4); s = O.toggleSelect(s, 3);
  const all = await PDFDocument.load(await O.buildOrganized({ PDFDocument, degrees }, bytes, O.buildPlan(s)));
  assert.equal(all.getPageCount(), 4);
  assert.deepEqual(all.getPages().map((p) => Math.round(p.getHeight())), [305, 301, 302, 304], "heights identify the source pages: 5,1,2,4");
  assert.deepEqual(all.getPages().map((p) => p.getRotation().angle), [0, 180, 0, 0], "rotation is added to the page's own rotation");
  const ext = await PDFDocument.load(await O.buildOrganized({ PDFDocument, degrees }, bytes, O.buildPlan(s, { onlySelected: true })));
  assert.deepEqual(ext.getPages().map((p) => Math.round(p.getHeight())), [305, 304]);
});
test("export refuses a plan that points outside the file", async () => {
  await assert.rejects(O.buildOrganized({ PDFDocument, degrees }, await samplePdf(2), [{ src: 5, rot: 0 }]), /does not exist/);
});
