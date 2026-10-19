// Writes app/lib/lastmod.json: the real last-modified date (YYYY-MM-DD) of every page's own source files,
// taken from git history. The sitemap reads that file.
//
// Run it with:  npm run lastmod   (it also runs automatically before `npm run build`).
// Rules:
//  - a page with uncommitted changes gets today's date;
//  - on a shallow clone (like some CI builds) git history is incomplete, so the script does nothing and
//    keeps the file that is already committed;
//  - it never fails the build.
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

try {
  if (git("rev-parse", "--is-inside-work-tree") !== "true") throw new Error("not a git repo");
  if (git("rev-parse", "--is-shallow-repository") === "true") {
    console.log("[lastmod] shallow clone, keeping the committed app/lib/lastmod.json");
    process.exit(0);
  }

  const today = new Date().toISOString().slice(0, 10);
  const pages = { "/": ["app/page.jsx"] };
  for (const name of ["about", "faq", "privacy", "terms", "contact", "document-desk", "media-studio", "business-kits", "quick-calculators", "everyday-tools", "guides"]) {
    if (existsSync(join("app", name))) pages[`/${name}`] = [`app/${name}`];
  }
  if (existsSync("app/tools")) {
    for (const d of readdirSync("app/tools")) {
      if (statSync(join("app/tools", d)).isDirectory()) pages[`/tools/${d}`] = [`app/tools/${d}`];
    }
  }
  if (existsSync("app/guides")) {
    for (const d of readdirSync("app/guides")) {
      if (statSync(join("app/guides", d)).isDirectory()) pages[`/guides/${d}`] = [`app/guides/${d}`];
    }
  }

  const out = {};
  for (const [url, paths] of Object.entries(pages)) {
    const dirty = git("status", "--porcelain", "--", ...paths);
    const last = git("log", "-1", "--format=%cs", "--", ...paths);
    const date = dirty ? today : last;
    if (date) out[url] = date;
  }
  writeFileSync("app/lib/lastmod.json", JSON.stringify(out, null, 2) + "\n");
  console.log(`[lastmod] wrote ${Object.keys(out).length} dates to app/lib/lastmod.json`);
} catch (e) {
  console.log(`[lastmod] skipped (${e.message}); keeping the existing app/lib/lastmod.json`);
}
