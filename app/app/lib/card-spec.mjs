// Print geometry for business cards. All maths is in one place so it can be unit-tested.
export const DPI = 300;
export const SIZES = {
  us: { label: "US / Canada — 3.5 × 2 in", trimIn: [3.5, 2] },
  eu: { label: "International — 85 × 55 mm", trimIn: [85 / 25.4, 55 / 25.4] },
};
export const BLEED_IN = 0.125; // ≈ 3.175 mm; the common print-shop standard
export const SAFE_IN = 0.125; // text stays at least this far inside the trim line

export function cardGeometry(sizeKey, withBleed) {
  const [tw, th] = SIZES[sizeKey].trimIn;
  const bleed = withBleed ? BLEED_IN : 0;
  const px = (inches) => Math.round(inches * DPI);
  const pt = (inches) => inches * 72;
  return {
    trimIn: [tw, th],
    bleedIn: bleed,
    canvasPx: [px(tw + 2 * bleed), px(th + 2 * bleed)],
    trimPx: { x: px(bleed), y: px(bleed), w: px(tw), h: px(th) },
    safePx: { x: px(bleed + SAFE_IN), y: px(bleed + SAFE_IN), w: px(tw - 2 * SAFE_IN), h: px(th - 2 * SAFE_IN) },
    pagePt: [pt(tw + 2 * bleed), pt(th + 2 * bleed)],
    trimBoxPt: [pt(bleed), pt(bleed), pt(tw), pt(th)], // x, y, width, height
  };
}

// Shrinks a font size until the text fits maxWidth (never below minSize).
export function fitFontSize(measure, text, startSize, maxWidth, minSize = 10) {
  let size = startSize;
  while (size > minSize && measure(text, size) > maxWidth) size -= 1;
  return size;
}
