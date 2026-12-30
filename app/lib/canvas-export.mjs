// A canvas that has drawn certain SVGs (ones containing <foreignObject>, or external references) becomes "tainted": the browser then
// refuses to export it and throws a SecurityError. That used to surface as an uncaught error and a tool that just stopped.
export const TAINTED_MESSAGE = "This image can't be processed: it is an SVG that uses features the browser will not let a page export (embedded web content or external links). Export it as a PNG or JPG from the program that made it and try again.";
export function canvasTaintMessage(canvas) {
  try { canvas.getContext("2d").getImageData(0, 0, 1, 1); return null; }
  catch { return TAINTED_MESSAGE; }
}
