// Minimal, dependency-free 24-bit BMP encoder. Canvas cannot produce BMP, so the converter writes it itself.
// Transparent pixels are composited over white (24-bit BMP has no reliable alpha support).
export function encodeBmp24(rgba, width, height) {
  const rowSize = Math.ceil((width * 3) / 4) * 4; // rows are padded to 4 bytes
  const pixelBytes = rowSize * height;
  const fileSize = 54 + pixelBytes;
  const out = new Uint8Array(fileSize);
  const dv = new DataView(out.buffer);
  out[0] = 0x42; out[1] = 0x4d; // "BM"
  dv.setUint32(2, fileSize, true);
  dv.setUint32(10, 54, true); // pixel data offset
  dv.setUint32(14, 40, true); // BITMAPINFOHEADER size
  dv.setInt32(18, width, true);
  dv.setInt32(22, height, true); // positive = bottom-up
  dv.setUint16(26, 1, true);
  dv.setUint16(28, 24, true);
  dv.setUint32(34, pixelBytes, true);
  dv.setInt32(38, 2835, true); dv.setInt32(42, 2835, true); // 72 dpi
  for (let y = 0; y < height; y++) {
    const src = (height - 1 - y) * width * 4;
    let dst = 54 + y * rowSize;
    for (let x = 0; x < width; x++) {
      const i = src + x * 4;
      const a = rgba[i + 3] / 255;
      out[dst++] = Math.round(rgba[i + 2] * a + 255 * (1 - a));
      out[dst++] = Math.round(rgba[i + 1] * a + 255 * (1 - a));
      out[dst++] = Math.round(rgba[i] * a + 255 * (1 - a));
    }
  }
  return out;
}
