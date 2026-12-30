# VERDICT - v0.4.0

**Every gate that can be reached inside this sandbox was reached, and every suite passed with 0 failures. Some items cannot be closed by me and are listed below; they are not hidden and not counted as passed.**

## Reached (evidence in docs/TEST-RESULTS.md and test-logs/final)
- 45 tools (44 + the new PDF organiser). 42 verified by independent readers (ffprobe, ffmpeg, Pillow, pdf-lib, pdf.js, jsQR); screen recorder pipeline-verified.
- The 14 previously unverified tools now have real functional tests (media.e2e 124/124). The tests found and fixed real bugs: a failed FFmpeg job returned the previous output; the noise-remover strength slider did nothing; wrong-type files were silently ignored; hostile SVG tainted the canvas; duplicate zip names overwrote each other; a 300k-row CSV froze the tab; a hydration error on `/your-data`.
- CSV/JSON lossless parser; FFmpeg assets hash-verified; ads isolated (47/47); exact money; enforced CSP with 0 violations; adversarial suite 65/65; French routes 39/39 (also on the static build); search, related links and `/your-data` 25/25.
- Unit 173/173; lint 0 errors (16 warnings); `npm audit --omit=dev` 0 vulnerabilities; matrix 90/90 with 0 axe violations; Lighthouse 91-96 performance, 100 accessibility, 96 best practices, 100 SEO (4 pages, lab data); Cloudflare static build passes limits and static-host tests.
- New regressions fail on v0.3.0 (logs in test-logs/v030-regressions): CSV 12, ads 10, calc 40, engine tamper, media 16 (then crash), site 1, adversarial 26. The organiser, French and notices suites fail on v0.3.0 trivially because the routes do not exist.

## NOT reached or not mine to close (honest list)
1. **Model inference** for the audio transcriber and background remover was not tested (model hosts are unreachable here). Only their refusal and failure/retry paths are verified.
2. **Real screen capture** (OS permission prompt) was not tested; a synthetic stream feeds the real recorder pipeline.
3. **Firefox and WebKit not run**: playwright download hosts return 403. **No physical devices, no screen readers.** Owner checks are in OWNER-GUIDE.
4. **Integrity of jsDelivr code** (imgly, transformers.js) is not enforced; they are version-pinned and limited by the CSP. `script-src` keeps `'unsafe-inline'`.
5. **Legal decisions are yours:** imgly 1.7.0 is AGPL-3.0 (keep and publish source, buy a licence, or remove/replace; MODNet Apache-2.0 proposed, not shipped); the FFmpeg binary is GPL, and the exact corresponding source has one unresolved item (zimg is in the binary but not in the upstream build file). H.264/H.265/MP3 patents unreviewed.
6. **French is AI-drafted**, needs native review; widgets translated for 2 of 45 tools; legal pages English only; `<html lang>` is set after hydration.
7. About-page facts, domain email, real AdSense approval, certified consent platform: yours (docs/ABOUT-PAGE-FACTS-NEEDED.md, docs/ADS-ACTIVATION.md). Ads remain off. AdSense approval is Google's decision and is not predicted.
8. The optional analytics Worker is written and unit-tested but not deployed.

## Gates
| Gate | Status |
|---|---|
| Security | met for what is testable here; residuals in item 4 |
| Privacy | met for tested tools; two model-download tools described honestly, inference untested |
| Functionality | 42 verified, 1 pipeline-verified, 2 inference-blocked, 0 failing |
| Accessibility (automated) | met; manual and screen reader not done |
| Performance | met on 4 pages (lab data) |
| Licensing | technical work done; legal decisions pending (item 5) |
| Cross-browser | Chromium only (item 3) |
| AdSense readiness | architecture met and tested; About facts and approval are the owner's |
