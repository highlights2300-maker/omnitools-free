// Cross-platform (Windows PowerShell safe) static build for Cloudflare.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
const run = (cmd, args, env = {}) => { const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...env } }); if (r.status !== 0) process.exit(r.status || 1); };
run("node", ["scripts/gen-lastmod.mjs"]);
run("node", ["scripts/copy-vendor.mjs"]);
fs.rmSync("out", { recursive: true, force: true });
run("npx", ["next", "build"], { DEPLOY_TARGET: "cloudflare" });
fs.copyFileSync("cloudflare/_headers", "out/_headers");
fs.copyFileSync("cloudflare/_redirects", "out/_redirects");
run("node", ["scripts/check-assets.mjs", "out"]);
console.log("\nStatic site ready in ./out  (deploy with: npx wrangler deploy)");
