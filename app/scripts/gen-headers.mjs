// Rewrites the Content-Security-Policy line of cloudflare/_headers from scripts/csp.mjs. `--check` only verifies (used by tests/release-check).
import fs from "node:fs";
import { buildCsp } from "./csp.mjs";
const f = new URL("../cloudflare/_headers", import.meta.url);
const text = fs.readFileSync(f, "utf8");
const want = "  Content-Security-Policy: " + buildCsp({ ads: "none" });
const next = text.replace(/^  Content-Security-Policy: .*$/m, want).replace(", bluetooth=()", "");
if (process.argv.includes("--check")) { if (next !== text) { console.error("cloudflare/_headers is out of date: run node scripts/gen-headers.mjs"); process.exit(1); } console.log("cloudflare/_headers matches scripts/csp.mjs"); }
else { fs.writeFileSync(f, next); console.log("cloudflare/_headers updated"); }
