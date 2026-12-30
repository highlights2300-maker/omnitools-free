# AUDIT-FINDINGS (stage 1)

| ID | Area | Severity | Finding | Fix / status | Evidence |
|---|---|---|---|---|---|
| F-01 | Dependencies | Critical | Next.js 16.2.10 had many advisories (middleware bypass, cache confusion, SSRF in rewrites, DoS…) | Upgraded to 16.5.3 — fixed | `npm audit --omit=dev` = 0 |
| F-02 | PDF tools | High | pdfjs-dist 6.1.x: malicious PDF can run JavaScript (GHSA-hq66-cqwq-w95j) | Upgraded to 6.5.438 — fixed | audit = 0; PDF e2e passes |
| F-03 | Trust claim | High | "0 files sent to a server" counter only inspected fetch/XHR bodies; blind to sendBeacon/WebSocket/forms/workers | Removed; explanation + real test with positive control | tests/privacy.e2e.mjs |
| F-04 | Public claim | High | Privacy page said the site "is supported by Google AdSense" and described ad cookies; no ad script exists and `ADS_ENABLED=false` | Rewritten to "not currently showing ads" | privacy page; static check finds no ad strings |
| F-05 | Public claim | Medium | "Last updated" showed the build date, changing on every deploy | Fixed date | privacy page |
| F-06 | Privacy disclosure | Medium | CDN section was vague ("a public CDN"); models come from jsDelivr/unpkg/Hugging Face; TTS may use online browser voices | Named the hosts; added TTS note | privacy page |
| F-07 | Headers | Medium | No security headers at all (`next.config.mjs` empty) | Added conservative set; full script-src CSP deliberately NOT enforced (cannot test CDN downloads here) | static check |
| F-08 | Supply chain | Medium | 8 CDN script/model loads (unpkg, jsDelivr) with version pins but no SRI; PDF.js worker was one of them | PDF.js worker self-hosted; **others still open** (gif.js, ffmpeg UMD, imgly, transformers) | grep of app/ |
| F-09 | Hosting | High | ffmpeg-core.wasm is 30.6 MiB > Cloudflare 25 MiB limit; Vercel Hobby is non-commercial only | Documented, owner decision needed | docs/CLOUDFLARE-FREE-DEPLOYMENT.md |
| F-10 | Ads | Low | Ad switch was a constant inside a component | Central config with allowlist/emergency disable | app/lib/ads-config.js |
| F-11 | Service worker | Low | Old cache name could keep stale assets | Bumped to quickzeta-v4 | public/sw.js |

## Open, not yet investigated
Licences of FFmpeg build / imgly model / Whisper model; SBOM; accessibility scan; Lighthouse; memory leaks; per-tool correctness beyond the earlier-rewritten tools; PDF Splitter/Watermarker/Image-to-PDF/Archiver/CSV, image tools, business-card bleed, invoice math tests; consent management; analytics events; French.
