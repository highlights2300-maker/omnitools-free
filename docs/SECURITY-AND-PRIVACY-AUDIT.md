# Security and privacy audit (v0.4.0)

## Verified (with the test that proves it)
| Area | Result | Evidence |
|---|---|---|
| Dependencies | `npm audit --omit=dev`: 0 advisories (Next 16.5.3, pdfjs-dist 6.5.438) | release-check step |
| No file or text leaves the browser | 5 text tools, then file tools, PDF, image, QR, GIF, video, document and card suites, all recording every request: 0 third-party requests (positive control proves the detector works) | privacy.e2e, tools-files, docs, card, gif, video suites, matrix (44 pages) |
| Self-hosted engines | PDF.js worker, gif.js, FFmpeg wrapper and the FFmpeg core (4 verified parts) are served from our own origin | video.e2e, gif.e2e |
| Integrity of the 30 MB engine | Per-part and whole-file SHA-256 checked; one tampered part is re-downloaded; a permanently tampered part blocks use and offers no download | video.e2e |
| Formula injection | CSV export can prefix `=,+,-,@` cells with an apostrophe (opt-in) | csv-json tests, csv-ui.e2e |
| Prototype pollution via `__proto__`, `constructor` keys | Fixed in JSON->CSV (found by the UI test), safe in CSV->JSON | csv-json tests, csv-ui.e2e |
| QR Wi-Fi payload injection | `; : , " \` are escaped | tools-files |
| Service worker | Same-origin GET only, allow-listed pages/static, never caches `/_vercel/`, `/api/`, ads, analytics, range requests or query URLs; deletes only its own `quickzeta-` caches | sw.unit (5) and sw.e2e (12) |
| Ads cannot bypass consent or the kill switch | Exhaustive combination test plus browser tests: off by default; consent required; kill file fails closed; tools never show ads | ads-policy.test, ads.e2e |
| Analytics cannot carry private data | Allow-listed event names and tool slugs only; extra fields dropped | events.test, events.e2e |
| Headers | nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy, `object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`, HSTS on the Cloudflare config | static-checks |
| XSS surface | JSON-LD output escapes `<`; user text is rendered through React (no `dangerouslySetInnerHTML` of user input). No dedicated XSS payload test was written | code review only |

## Added in v0.4.0
| Area | Result | Evidence |
|---|---|---|
| Content-Security-Policy | Enforced on Vercel and in `cloudflare/_headers` (one source, `scripts/csp.mjs`): `default-src 'self'`, `frame-src 'none'`, `object-src 'none'`, `img-src 'self' data: blob:`, `connect-src` limited to self, jsDelivr, Hugging Face and the imgly model host. No ad hosts. Every suite ran under it with 0 violations | csp.test 6 |
| FFmpeg integrity | Every engine asset hash-verified against a build-time trust file and run from blob URLs; tampered parts blocked | engine-integrity.test 16, engine.e2e 33 |
| Hostile input | SVG with foreignObject in 9 image tools (canvas taint now handled), 5 hostile-image cases x 6 tools, fake PDFs in 4 PDF tools, duplicate and `../` zip names, 300k-row CSV, huge JSON/text/diff inputs | adversarial.e2e 65/65 (26 checks fail on v0.3.0) |
| Limits | Type and size checks with plain reasons (`app/lib/limits.mjs`); cancel on long jobs | media.e2e, adversarial.e2e |
| Failed job output | A failed FFmpeg job no longer returns the previous job's file | ffmpeg-run.test 4 |

**Residuals after v0.4.0:** `script-src` still needs `'unsafe-inline'` (static export has no nonces); the background remover and audio transcriber execute pinned-version code from jsDelivr without integrity checks; model inference for those two tools could not be tested here. The list below is the v0.3.0 history; items 1, 3 and 5 are now partly addressed by the table above.

## Known gaps (not hidden)
1. **No script-src / connect-src CSP.** Next's inline bootstrap scripts need `'unsafe-inline'` or nonces, and two tools still load code from jsDelivr. A strict policy was not enabled because it could break tools and could not be tested against those downloads here.
2. **Two tools download code and models at runtime** (background remover: imgly from jsDelivr plus model files; audio transcriber: transformers.js from jsDelivr plus a Whisper model from Hugging Face). Versions are pinned in the URLs but **no Subresource Integrity or hash check exists**; the sandbox blocks these hosts so the downloads could not be tested at all. To close the gap, self-host the files (they are large) or add hash checks.
3. **Untrusted file parsing** (PDF, images, audio, video) is done by pdf-lib, pdf.js, the browser and ffmpeg.wasm, in the visitor's own browser. Malicious or huge files were not fuzzed; there are no per-tool size limits except CSV (10 MB) and GIF (60 frames). A very large file can freeze a tab (denial of service to the visitor only).
4. **ZIP traversal and decompression bombs:** the file archiver and PDF splitter only create zips (entry names checked safe); no tool extracts archives, so these attacks do not apply to current features.
5. **SVG:** images are decoded by the browser into canvas; SVG scripts do not run in that path. No adversarial SVG test.
6. **Service worker** was tested only in Chromium.
7. **Clipboard and download APIs** depend on browser permissions; failures are caught but only some paths are tested.

## Privacy statements checked against behaviour
Privacy page now describes: no ads running, consent-gated ads on guides only, event measurement (names only), local data and `/your-data`, TTS voices default on-device with explicit opt-in for online voices (tested with a simulated engine), the two CDN-downloaded tools. "Processed locally" claims were reviewed per tool; the two download-model tools say so on the page and in the privacy policy.
