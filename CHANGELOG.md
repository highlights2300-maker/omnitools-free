# Changelog

## 0.4.0 - 29 Dec 2026 (see docs/VERDICT.md)
Added: PDF organiser (tool 45); French site (`/fr`, all 45 tools, hreflang, sitemap); `/open-source` notices page, `legal/` FFmpeg and imgly documents; enforced CSP (single source `scripts/csp.mjs`); hash-verified FFmpeg engine; shared limits and plain-language refusals; optional aggregated-events Worker (not deployed); docs ANALYTICS, ADS-ACTIVATION, ABOUT-PAGE-FACTS-NEEDED, FRENCH-LOCALISATION.
Fixed (found by new tests): failed FFmpeg job returned the previous output; noise-remover strength had no effect; wrong-type files silently ignored; hostile SVG tainted canvas; zip duplicate names overwrote and `../` names kept; CSV 300k rows froze the tab; hydration error on /your-data; lossless CSV/JSON; exact calculator money; ads isolation; percentage text.
Tests: media (124), site (25), adversarial (65), organiser (39), French (39), engine, calc, ads and more; unit 173. Weak GIF-cancel and word-counter assertions replaced.

## 0.3.0 - 29 Dec 2026 (final consolidated update; see docs/VERDICT.md for which gates were reached)

Fixed (found by the new tests)
- Unit converter: mile, ounce and pound factors were rounded (1609.34, 0.0283495, 0.453592); now exact definitions.
- Image format converter: BMP output was a PNG with a .bmp name; now a real 24-bit BMP. Silent browser fallbacks are refused. Switching format can no longer download the previous format.
- PDF watermarker: the rotated text was placed off-centre and clipped (only "ATERM" of a 17-character watermark remained on a small page); now centred and shrunk to fit; unsupported characters give a clear message.
- Password generator: every selected character class is guaranteed; ambiguous set now includes I; unbiased shuffle; clipboard errors caught.
- Invoice, quote, receipt, proposal: money is computed in whole cents with BigInt (float rounding errors such as 0.15 x 10% = 0.01 are gone); fixed locale to avoid hydration mismatch.
- CSV/JSON: new tested conversion library (quotes, ragged rows, duplicate headers, BOM, formula protection, 10 MB limit); JSON->CSV no longer loses a `__proto__` column.
- QR Wi-Fi codes escape `; : , " \`.
- Lorem generator hydration error (random text during render) fixed with a seeded generator.
- GIF maker rewritten: local pinned encoder, timeouts, cancel, stale-result protection, URL cleanup.
- Text to speech: on-device voices by default, opt-in for online voices, no silent fallback.
- Service worker rewritten (allow-list, no ads/analytics caching, safe cleanup, tested upgrade and offline paths).
- Removed about 4,900 lines of unreachable duplicate tool code from the home page (all 44 cards link to their own pages).
- Accessibility: 0 axe violations on all 44 pages (was: contrast on 44, labels on 19, select names on 7, 2 more).

New
- Business card designer: bleed (0.125 in), safe area, trim/safe guides in preview, US and 85x55 mm sizes, optional QR on the back, print-ready PDF with TrimBox/BleedBox.
- FFmpeg core split into 4 hash-verified parts (largest 8 MiB) so the site fits Cloudflare's 25 MiB limit; real trim tested. FFmpeg wrapper now self-hosted.
- Cloudflare static build (`npm run build:cloudflare`), `_headers`, `_redirects`, `wrangler.jsonc`, asset-limit check.
- Consent-aware ad architecture (off by default): policy function, consent store, banner, remote kill file, private-page deny-list, allow-list; stub-endpoint tests.
- Privacy-preserving usage events and analytics provider switch; `/your-data` page (view, export, import, delete local data).
- `/guides` with 10 original guides (Article + FAQ schema) and sitemap entries.
- Tests: money, ads policy and consent, events, card geometry, CSV UI, text tools, file tools, documents, business card, ads, events (e2e), 44-tool matrix with axe.
- Docs: traceability, tool matrix, security/privacy audit, licences + SBOM, performance, accessibility, SEO, ads checklist, ethical guide, cost model, growth plan, rollback, owner guide.

Lint: `react/no-unescaped-entities` is configured to ignore apostrophes (valid in JSX text, 440 hits) and still forbids `>` and `}`; tests/scripts/docs and generated folders are not linted.

## 0.2.0 — 29 Dec 2026 (stage 1 of the master prompt; NOT the full release)

Security
- Next.js 16.2.10 → 16.5.3 (fixes the advisories `npm audit` rated critical, incl. middleware bypass, cache confusion, SSRF in rewrites).
- pdfjs-dist 6.1.x → 6.5.438 (fixes GHSA-hq66-cqwq-w95j, arbitrary JavaScript execution when opening a malicious PDF; affects PDF Compressor and the homepage PDF tool).
- Transitive fixes via `npm audit fix` (postcss, sharp, nanoid, semver, source-map-js). `npm audit --omit=dev` now reports 0.
- Security headers added in `next.config.mjs`: nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy, and a conservative CSP (`object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`). `X-Powered-By` removed.
- PDF.js worker is now served from our own origin (`/vendor/pdfjs/`, copied from node_modules at build) instead of unpkg.com.

Privacy and honesty
- Removed the "0 files sent to a server" live counter (it only watched fetch/XHR bodies and could read 0 while data left by sendBeacon, WebSocket, form post or worker). Replaced with a plain explanation and a link to the privacy policy. Deleted `app/lib/network-monitor.js`.
- Privacy policy rewritten to match the code: no ads are running and no ad script exists; cookies section corrected; the real list of CDN-downloaded libraries/models; text-to-speech remote-voice note; fixed "last updated" date (was the build date).
- Central, off-by-default ad configuration in `app/lib/ads-config.js` (allowlist, emergency disable, publisher id from `ads.txt`). `AdSlot` reads it.

Tests (new, all executed — see docs/TEST-RESULTS.md)
- `npm run release:check` runs build, audit, header/SEO/sitemap/ads-off checks, a privacy network test with a positive control, and PDF merger + compressor end-to-end tests with independent output verification.

Earlier in this branch (already delivered in v4): About/Contact/Organization data, metadata and social images, JSON-LD on all tool pages, breadcrumbs, sitemap lastmod, rewritten cropper/collage/signature/percentage/age/diff/word-counter/JSON tools.
