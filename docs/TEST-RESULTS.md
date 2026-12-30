# Test results (v0.4.0)

Run on 29 Dec 2026, Linux sandbox, Node 22, Chromium 1243 headless, enforced CSP, clean `npm run build`. Raw logs: `test-logs/final/` (this run), `test-logs/raw/` (earlier runs), `test-logs/v030-regressions/` (same tests against v0.3.0). Full `npm run release:check` output from the packaged extraction: `test-logs/final/release-check-clean-extract.log`.

| Step | Result |
|---|---|
| Lint | 0 errors, 16 warnings |
| Unit tests | 173/173 (csv-json, money, calc, ads policy, events + worker, card, tts, sw, engine integrity, ffmpeg-run, csp, zip names, organiser, i18n, notices) |
| engine-trust and `_headers` checks | up to date |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Static / SEO / headers / sitemap / ads-off | 17/17 (also 0 failures on the static build) |
| Privacy network test | 6/6 |
| Usage events | 9/9 |
| 45 tools x 2 viewports + axe | 90 checks, 0 failing, 0 axe violations |
| PDF merger + compressor | 5/5 |
| Text, developer, calculator tools | 41/41 |
| File, image, PDF, QR, password, colour | 27/27 |
| CSV/JSON through the page | 10/10 |
| Invoice/quote/receipt/proposal/contract | 19/19 |
| Business card | 11/11 |
| GIF maker (incl. deterministic cancel) | 16/16 |
| Calculators (exact money) | 62/62 |
| Service worker | 12/12 |
| Text to speech | 15/15 (**simulated** engine) |
| FFmpeg engine integrity in the browser | 33/33 (also on the static build) |
| Video trimmer (real ffmpeg.wasm) | 9/9 |
| Ads consent / kill switch (stub endpoints) | 47/47 |
| 14 media/functional tools | 124/124 |
| Search, related tools, /your-data | 25/25 |
| Adversarial (SVG, hostile images/PDFs, exhaustion, CSP) | 65/65 |
| PDF organiser | 39/39 |
| French localisation | 39/39 (also on the static build) |
| Lighthouse (home, organiser, /fr, word counter) | perf 93/91/96/96; a11y 100; best practices 96; SEO 100 |
| Cloudflare static build | passes (25 MiB and 20,000 file limits) |

## Not executed (never claim otherwise)
Firefox and WebKit (`npx playwright install firefox webkit` fails: cdn.playwright.dev and playwright.download.prss.microsoft.com return HTTP 403 here; logs in test-logs/final/install-*.log); physical devices; screen readers; real speech audio; background-remover and transcriber inference; real screen capture; real AdSense; a real Cloudflare deployment.

## Known limitation found by measurement
Noise remover: at 60% strength the hiss is 6.7 dB further below the tone than with the gate off, but the compressor narrows dynamic range, so overall hiss-to-tone (-34.2 dB) is slightly worse than the untouched input (-35.7 dB); at 95% it is -42.1 dB.
