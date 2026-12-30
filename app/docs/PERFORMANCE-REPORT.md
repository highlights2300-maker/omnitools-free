# Performance report

**Method:** Lighthouse 12 (Chromium headless, default mobile emulation with simulated throttling) against the production build served from localhost, 29 Dec 2026. Raw JSON in `test-logs/lighthouse/`. This is lab data from a local server, not field data from Vercel or Cloudflare; real scores depend on the host and network. One run per page: scores vary by a few points between runs.

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Home | 94 | 100 | 100 | 100 | 2.7 s | 190 ms | 0 |
| /tools/pdf-merger | 96 | 100 | 100 | 100 | 2.5 s | 130 ms | 0 |
| /tools/background-remover | 95 | 100 | 100 | 100 | 2.1 s | 210 ms | 0 |
| /tools/invoice-generator | 96 | 100 | 100 | 100 | 2.1 s | 190 ms | 0 |
| /guides/how-to-merge-pdf-files | 98 | 100 | 100 | 100 | 1.7 s | 160 ms | 0 |

All five meet the 90 target. No exception needed.

## Lazy loading
Heavy libraries load only when needed: pdf-lib, pdf.js, jszip, qrcode (dynamic import also on the card designer), gif.js, ffmpeg (30.6 MiB loaded in 4 verified parts only when a media tool runs), imgly and transformers.js (only inside their tools). The home page does not load them.

## Not measured
Real-device performance, slow-network behaviour, the size of the first FFmpeg download on mobile data (30.6 MiB, then cached by the browser), memory use with very large files, Cloudflare edge performance.
