// Practical limits that keep a tab responsive. Every limit is explained to the person (what, why, what to do) and nothing
// is processed silently beyond them. Limits are about the browser's memory and time, not about content.
export const LIMITS = {
  imageBytes: 50 * 1024 * 1024, // 50 MiB per image file
  imagePixels: 100_000_000, // 100 megapixels decoded (a 10,000 x 10,000 image is ~400 MB of RAM)
  imageSide: 16_384, // longest side
  audioBytes: 200 * 1024 * 1024,
  videoBytes: 500 * 1024 * 1024,
  pdfBytes: 100 * 1024 * 1024,
  pdfPages: 2_000,
  textChars: 20_000_000,
  maxFiles: 100,
};
const mb = (n) => Math.round(n / 1024 / 1024);

/** @returns {string|null} a human explanation when the file must be refused, otherwise null */
export function checkFileSize(file, kind) {
  const max = LIMITS[kind + "Bytes"];
  if (!max || !file) return null;
  if (file.size > max) return `That file is ${mb(file.size)} MB. This tool accepts ${kind} files up to ${mb(max)} MB so your browser tab does not run out of memory. Try a smaller or shorter file.`;
  if (file.size === 0) return "That file is empty (0 bytes).";
  return null;
}
/** Checks decoded image dimensions (after the browser has read the header). */
export function checkImageDims(w, h) {
  if (!(w > 0) || !(h > 0)) return "That image has no readable size.";
  if (Math.max(w, h) > LIMITS.imageSide) return `That image is ${w}×${h} pixels. The longest side can be at most ${LIMITS.imageSide.toLocaleString("en-US")} pixels. Shrink it first and try again.`;
  if (w * h > LIMITS.imagePixels) return `That image has ${Math.round((w * h) / 1e6)} megapixels. The limit is ${LIMITS.imagePixels / 1e6} megapixels so your browser can hold it in memory. Shrink it first and try again.`;
  return null;
}
export function checkFileCount(n) {
  return n > LIMITS.maxFiles ? `You chose ${n} files. The limit is ${LIMITS.maxFiles} at once.` : null;
}

const KIND_LABEL = { image: "an image", audio: "an audio file", video: "a video" };
/** Type + size gate used by every tool that accepts one file. Returns a plain-language reason, or null if the file is fine. */
export function rejectFile(file, kind) {
  if (!file) return null;
  if (!file.type || !file.type.startsWith(kind + "/")) return `“${file.name}” is not ${KIND_LABEL[kind] || kind}. Choose ${KIND_LABEL[kind] || "a " + kind + " file"} instead.`;
  return checkFileSize(file, kind);
}

/** For multi-file tools: keeps real images within size and count limits and explains everything that was left out. */
export function acceptImages(fileList, existingCount = 0, kind = "image") {
  const all = Array.from(fileList || []);
  const notKind = all.filter((f) => !f.type || !f.type.startsWith(kind + "/"));
  const msgs = [];
  if (notKind.length) msgs.push(`${notKind.length} file(s) skipped because they are not ${kind === "image" ? "images" : kind + " files"}: ${notKind.slice(0, 3).map((f) => f.name).join(", ")}${notKind.length > 3 ? "…" : ""}.`);
  let picked = [];
  for (const f of all.filter((x) => !notKind.includes(x))) {
    const why = checkFileSize(f, kind);
    if (why) msgs.push(`“${f.name}”: ${why}`); else picked.push(f);
  }
  const room = Math.max(0, LIMITS.maxFiles - existingCount);
  if (picked.length > room) { msgs.push(`Only ${LIMITS.maxFiles} files are accepted at once; ${picked.length - room} extra file(s) were left out.`); picked = picked.slice(0, room); }
  return { picked, message: msgs.join(" ") || null };
}
