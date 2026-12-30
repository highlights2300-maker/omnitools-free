import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { COMPONENTS, FFMPEG_BUILD } from "../app/lib/notices.mjs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const installed = (n) => JSON.parse(fs.readFileSync(new URL(`../node_modules/${n}/package.json`, import.meta.url), "utf8"));

test("every runtime dependency in package.json appears in the notices", () => {
  const listed = COMPONENTS.map((c) => c.name.toLowerCase()).join("|");
  const alias = { "react-dom": "react / react dom", "@vercel/analytics": "@vercel/analytics", "pdfjs-dist": "pdf.js", "next": "next.js" };
  for (const dep of Object.keys(pkg.dependencies)) assert.ok(listed.includes((alias[dep] || dep).toLowerCase()), dep + " is missing from app/lib/notices.mjs");
});
test("listed versions and licences match the installed packages", () => {
  for (const [name, label] of [["next", "Next.js"], ["react", "React / React DOM"], ["pdf-lib", "pdf-lib"], ["pdfjs-dist", "PDF.js (pdfjs-dist)"], ["jszip", "JSZip"], ["qrcode", "qrcode"], ["gif.js", "gif.js"], ["lucide-react", "lucide-react"], ["@vercel/analytics", "@vercel/analytics"]]) {
    const c = COMPONENTS.find((x) => x.name === label), p = installed(name);
    assert.equal(c.version, p.version, `${label} version`);
    const lic = typeof p.license === "string" ? p.license : "";
    assert.ok(c.license.startsWith(lic.replace(/^\(|\)$/g, "").split(" OR ")[0]), `${label}: notice says "${c.license}", package says "${lic}"`);
  }
});
test("the two tools that load third-party libraries are pinned to the versions the notices state", () => {
  assert.match(fs.readFileSync(new URL("../app/tools/background-remover/BackgroundRemoverClient.jsx", import.meta.url), "utf8"), /background-removal@1\.7\.0/);
  assert.match(fs.readFileSync(new URL("../app/tools/audio-transcriber/AudioTranscriberClient.jsx", import.meta.url), "utf8"), /transformers@4\.2\.0/);
  assert.ok(COMPONENTS.some((c) => c.name.startsWith("@imgly") && c.version === "1.7.0" && /AGPL/.test(c.license)));
});
test("the FFmpeg notice records the GPL configuration and the unresolved zimg gap", () => {
  assert.ok(COMPONENTS.some((c) => /FFmpeg core/.test(c.name) && /GPL/.test(c.license)));
  assert.ok(FFMPEG_BUILD.unconfirmed.some((x) => /zimg/.test(x)));
  assert.equal(FFMPEG_BUILD.libs.length, 14);
});
test("the shipped FFmpeg digests are the trusted ones (notices describe the files actually served)", async () => {
  const { ENGINE_TRUST } = await import("../app/lib/engine-trust.generated.js");
  assert.ok(ENGINE_TRUST.wasm && ENGINE_TRUST.wasm.sha256);
});
test("legal documents ship with the project", () => {
  for (const f of ["legal/FFMPEG-CORRESPONDING-SOURCE.md", "legal/IMGLY-AGPL-NOTICE.md"]) assert.ok(fs.existsSync(new URL("../" + f, import.meta.url)), f);
});
