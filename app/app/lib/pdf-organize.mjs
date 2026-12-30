// Pure page-organising logic for the PDF Organiser (no DOM, no PDF library), so it can be unit-tested exhaustively.
// A "page" is { id, src, rot, selected }:  id is stable for the life of the session, src is the 0-based page in the ORIGINAL file,
// rot is the extra rotation the person asked for (0/90/180/270). Deleted pages move to `trash` so they can be brought back.
export const MAX_PAGES = 2000;

export function initState(pageCount) {
  const n = Math.max(0, Math.min(Number(pageCount) || 0, MAX_PAGES));
  return { pages: Array.from({ length: n }, (_, i) => ({ id: i, src: i, rot: 0, selected: false })), trash: [] };
}
const idx = (pages, id) => pages.findIndex((p) => p.id === id);
const withPages = (s, pages) => ({ ...s, pages });

export function movePage(s, id, delta) {
  const i = idx(s.pages, id); if (i < 0) return s;
  const j = Math.max(0, Math.min(s.pages.length - 1, i + delta)); if (j === i) return s;
  const pages = s.pages.slice(); const [p] = pages.splice(i, 1); pages.splice(j, 0, p); return withPages(s, pages);
}
export function moveToIndex(s, id, to) {
  const i = idx(s.pages, id); if (i < 0) return s;
  const j = Math.max(0, Math.min(s.pages.length - 1, Math.trunc(to))); if (j === i) return s;
  const pages = s.pages.slice(); const [p] = pages.splice(i, 1); pages.splice(j, 0, p); return withPages(s, pages);
}
export const normRot = (d) => ((Math.round(d / 90) * 90) % 360 + 360) % 360;
export function rotatePages(s, ids, deltaDeg) {
  const set = new Set(ids); return withPages(s, s.pages.map((p) => (set.has(p.id) ? { ...p, rot: normRot(p.rot + deltaDeg) } : p)));
}
export function toggleSelect(s, id) { return withPages(s, s.pages.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))); }
export function selectAll(s, on) { return withPages(s, s.pages.map((p) => ({ ...p, selected: !!on }))); }
export const selectedIds = (s) => s.pages.filter((p) => p.selected).map((p) => p.id);

/** Parses "1-3, 7, 9-" style ranges against the CURRENT page list (1-based positions). Returns { ids } or { error }. */
export function parseRange(text, count) {
  const t = String(text ?? "").trim(); if (!t) return { error: "Type page numbers such as 1-3, 7." };
  const out = new Set();
  for (const part of t.split(",").map((x) => x.trim()).filter(Boolean)) {
    const m = /^(\d+)?\s*-\s*(\d+)?$/.exec(part) || /^(\d+)$/.exec(part);
    if (!m) return { error: `“${part}” is not a page number or a range like 3-5.` };
    if (m.length === 3 && !m[1] && !m[2]) return { error: `“${part}” needs a page number, for example 3- or -3.` };
    let a, b;
    if (m.length === 2) a = b = Number(m[1]); else { a = m[1] ? Number(m[1]) : 1; b = m[2] ? Number(m[2]) : count; }
    if (a < 1 || b < 1 || a > count || b > count) return { error: `“${part}” is outside this document (it has ${count} page${count === 1 ? "" : "s"}).` };
    if (a > b) return { error: `“${part}” goes backwards. Write it as ${b}-${a}.` };
    for (let k = a; k <= b; k++) out.add(k - 1);
  }
  return { positions: [...out].sort((x, y) => x - y) };
}
export function selectPositions(s, positions) {
  const set = new Set(positions); return withPages(s, s.pages.map((p, i) => ({ ...p, selected: set.has(i) })));
}
export function deletePages(s, ids) {
  const set = new Set(ids); if (!set.size) return s;
  return { pages: s.pages.filter((p) => !set.has(p.id)), trash: [...s.trash, ...s.pages.filter((p) => set.has(p.id)).map((p) => ({ ...p, selected: false }))] };
}
/** Brings every deleted page back at the end, in original order. */
export function restoreDeleted(s) { return { pages: [...s.pages, ...s.trash.slice().sort((a, b) => a.src - b.src)], trash: [] }; }
export function reversePages(s) { return withPages(s, s.pages.slice().reverse()); }
export function resetAll(pageCount) { return initState(pageCount); }

/** What to write: every remaining page, or only the selected ones (extract). Throws a plain-language error if nothing would be written. */
export function buildPlan(s, { onlySelected = false } = {}) {
  const src = onlySelected ? s.pages.filter((p) => p.selected) : s.pages;
  if (!src.length) throw new Error(onlySelected ? "No pages are selected. Tick the pages you want to extract." : "Every page was deleted, so there is nothing to export. Restore pages or start over.");
  return src.map((p) => ({ src: p.src, rot: p.rot }));
}
/** True when the plan would produce exactly the original document (nothing to do). */
export const isIdentity = (plan, pageCount) => plan.length === pageCount && plan.every((p, i) => p.src === i && p.rot === 0);

/** Builds the output document. `lib` is { PDFDocument, degrees } from pdf-lib (injected so this file stays dependency-free). */
export async function buildOrganized(lib, srcBytes, plan) {
  const { PDFDocument, degrees } = lib;
  const src = await PDFDocument.load(srcBytes);
  if (plan.some((p) => p.src < 0 || p.src >= src.getPageCount())) throw new Error("The plan refers to a page that does not exist.");
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, plan.map((p) => p.src));
  copied.forEach((page, i) => {
    const base = page.getRotation().angle || 0;
    page.setRotation(degrees(normRot(base + plan[i].rot)));
    out.addPage(page);
  });
  return out.save();
}
