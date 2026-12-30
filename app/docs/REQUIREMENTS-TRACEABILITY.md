# Requirements traceability (v0.4.0)

Statuses: **IV** = implemented and verified; **INV** = implemented but not independently verified; **F** = failed; **NI** = not implemented; **EXT** = external owner action required (only for things that truly cannot be done in code).

| # | Requirement (v0.3.0 prompt) | Status | Evidence / note |
|---|---|---|---|
| 1 | CSV/JSON: duplicate headers, ragged rows, bad quotes, `__proto__`, nested JSON, escaping, BOM, formula options, size limit, round trips | IV | 27 unit tests + 10 UI checks; two bugs found and fixed (`__proto__` in JSON->CSV) |
| 2 | GIF maker: cancel, retry, stale results, frame verification, timing/loop | IV | gif.e2e 16/16 + Pillow; cancel test now deterministic (CPU-throttled; asserts "Cancelled" and no late download; 3 consecutive runs passed) |
| 3 | Service worker rewrite and tests (offline, online, update, failed network, cleanup) | IV | sw.unit 5, sw.e2e 12; Chromium only |
| 4 | Text to speech: on-device default, informed opt-in, no silent remote fallback, tests | IV for logic with a SIMULATED engine; real audio/voices INV | tts.unit 6, tts.e2e 15 |
| 5 | Business card bleed/print | IV | card.e2e 11 |
| 6 | PDF organiser (reorder/rotate/delete/extract/preview/export) | IV | Tool #45 (the site now has 45 tools: the previous 44 plus the organiser): organizer.e2e 39/39, pdf-organize unit 9 |
| 7 | Image / audio / video tools verified | IV for all except model inference (audio transcriber, background remover) and real screen capture | media.e2e 124/124 with ffprobe/Pillow/ffmpeg readers; see TOOL-VALIDATION-MATRIX |
| 8 | Timers and calculators | IV | media.e2e (controlled clock), calc.e2e 62, calc.test; exact decimal money |
| 9 | Responsive layouts, mobile | IV for 375 px and 1280 px emulation on all 45; no real devices | matrix 90/90 |
| 10 | Premium UI | INV | No design-quality metric exists; visual review only |
| 11 | Accessibility | IV (automated); screen readers NI | 0 axe violations on 45 pages x 2 viewports; axe on 7 French pages |
| 12 | Search / related tools | IV | site.e2e 25/25: search, 141 related links on 45 pages, none self-referencing |
| 13 | Local-data manager | IV | site.e2e: pin, export, delete, import, malformed import, persistence; fixed a hydration error the test found |
| 14 | Privacy-friendly analytics events | IV | events.test 6, events.e2e 9; provider "none" off Vercel |
| 15 | Original SEO guides (8-12) | IV for existence, rendering, schema, sitemap | 10 guides, 440-610 words each; static-checks verifies titles/descriptions/sitemap. Quality of content is a judgement for you and Google |
| 16 | French localisation | IV for structure and behaviour; **EXT** native-speaker review | i18n unit 10, i18n.e2e 39/39 (also on the static build). See FRENCH-LOCALISATION: widgets translated for 2/45 tools, legal pages English, AI-drafted text |
| 17 | Dependency and licence review, SBOM, notices | IV for inventory, `/open-source`, FFmpeg source offer; **EXT** legal decisions | imgly 1.7.0 is AGPL-3.0 (decision needed); FFmpeg binary is GPL; zimg source gap unresolved; notices.test 6 |
| 18 | Consent infrastructure, ad safeguards, kill switch, allow-list, private-tool protection | IV | ads-policy.test 15, ads.e2e 26. Not a certified CMP (EXT) |
| 19 | Cloudflare deployment: configs, headers, redirects, rollback; asset limits | IV for build/limits; emulated host only | `npm run build:cloudflare`; real deployment not done (EXT) |
| 20 | FFmpeg 32 MB vs 25 MiB limit | IV | 4 verified parts, largest 8 MiB; real trim tested |
| 21 | Retention measurements without manipulating bounce | IV | events; docs/ORGANIC-GROWTH-PLAN |
| 22 | Ethics: ad category blocking guidance, no halal claim | IV (documented) | ETHICAL-MONETISATION-GUIDE; account settings are EXT |
| 23 | Security: CSP, integrity, XSS, ZIP/SVG, resource exhaustion | IV with documented residuals | enforced CSP (0 violations in all suites); FFmpeg hash-verified; adversarial.e2e 65/65; residuals: `unsafe-inline` scripts, pinned jsDelivr code for two tools without SRI |
| 24 | Verification matrix, all 45 tools | 42 IV, 1 pipeline-verified, 2 inference-blocked | TOOL-VALIDATION-MATRIX |
| 25 | Clean install, build, lint, unit, integration, e2e | IV for Chromium; Firefox and WebKit **NI** (playwright download hosts return 403 here) | test-logs/final |
| 26 | Lighthouse >= 90 | IV | performance 91-96, accessibility 100, best practices 96, SEO 100 on 4 pages (home, organiser, /fr, word counter); lab data |
| 27 | Profitability model, growth plan, Reel scripts | IV (documents) | scenarios are hypothetical |
| 28 | Deliverables (changelog, matrices, logs, SBOM, checklists, guides, verdict, checksums) | IV | in the archive |
| 29 | Real-device testing reported separately | NI | none performed |
| 30 | Do not purchase, change DNS, add recurring costs | IV | none done |
