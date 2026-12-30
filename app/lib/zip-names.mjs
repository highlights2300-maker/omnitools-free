// Safe, unique entry names for a ZIP built from user-chosen files.
//  - strips any directory part, "..", control characters and leading dots/slashes so an extractor can never be led outside its folder
//  - keeps names unique ("a.txt", "a (2).txt") because the ZIP library silently overwrites a repeated name, which would lose a file
export function safeEntryNames(names) {
  const used = new Set();
  return names.map((raw) => {
    let n = String(raw ?? "").replace(/[\\/]+/g, "_").replace(/[\u0000-\u001f\u007f]/g, "").replace(/^\.+/, "").replace(/\.\.+/g, ".").trim();
    if (!n) n = "file";
    let out = n, i = 2;
    const dot = n.lastIndexOf(".");
    const stem = dot > 0 ? n.slice(0, dot) : n, ext = dot > 0 ? n.slice(dot) : "";
    while (used.has(out.toLowerCase())) out = `${stem} (${i++})${ext}`;
    used.add(out.toLowerCase());
    return out;
  });
}
