import test from "node:test";
import assert from "node:assert/strict";
import { cardGeometry, fitFontSize, SIZES } from "../app/lib/card-spec.mjs";

test("US card without bleed is exactly 1050x600 px at 300 dpi", () => {
  const g = cardGeometry("us", false);
  assert.deepEqual(g.canvasPx, [1050, 600]);
  assert.deepEqual(g.pagePt, [252, 144]);
});
test("US card with 0.125in bleed is 1125x675 px and 270x162 pt, trim box inset 9pt", () => {
  const g = cardGeometry("us", true);
  assert.deepEqual(g.canvasPx, [1125, 675]);
  assert.deepEqual(g.pagePt, [270, 162]);
  assert.deepEqual(g.trimBoxPt, [9, 9, 252, 144]);
  assert.deepEqual(g.trimPx, { x: 38, y: 38, w: 1050, h: 600 }); // 0.125in*300 = 37.5 -> 38
});
test("safe area is inside the trim area on every side", () => {
  for (const k of Object.keys(SIZES)) for (const b of [false, true]) {
    const g = cardGeometry(k, b);
    assert.ok(g.safePx.x > g.trimPx.x && g.safePx.y > g.trimPx.y);
    assert.ok(g.safePx.x + g.safePx.w < g.trimPx.x + g.trimPx.w);
    assert.ok(g.safePx.y + g.safePx.h < g.trimPx.y + g.trimPx.h);
  }
});
test("international card trim is 85x55 mm", () => {
  const g = cardGeometry("eu", false);
  assert.ok(Math.abs(g.trimIn[0] * 25.4 - 85) < 1e-9 && Math.abs(g.trimIn[1] * 25.4 - 55) < 1e-9);
});
test("fitFontSize shrinks long text and respects the minimum", () => {
  const measure = (t, s) => t.length * s * 0.5;
  assert.equal(fitFontSize(measure, "short", 50, 1000), 50);
  assert.equal(fitFontSize(measure, "x".repeat(40), 50, 500), 25); // 40 chars * 25 * 0.5 = 500
  assert.equal(fitFontSize(measure, "x".repeat(10000), 50, 10), 10);
});
