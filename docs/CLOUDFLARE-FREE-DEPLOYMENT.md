# Free commercial hosting on Cloudflare (verified build, owner steps)

## The blocker and how it was solved
The FFmpeg engine (`ffmpeg-core.wasm`) is 32,129,114 bytes (30.6 MiB), above Cloudflare's 25 MiB per-file limit. Options evaluated:
1. **A smaller FFmpeg build** - not available as a maintained, tested artifact for the trimmer, audio converter and slideshow features; building one would be an unverified custom compile. Rejected.
2. **A pinned external host** - adds a third-party dependency and a privacy and availability risk. Rejected.
3. **Split into verified parts (chosen)** - `scripts/split-wasm.mjs` cuts the file into four parts (8 MiB x3 + 6.64 MiB) plus `manifest.json` with the SHA-256 of the whole file and of each part. `app/lib/ffmpeg-loader.js` downloads the parts one by one with real byte progress, a stall timeout and cancel, checks every part's hash, retries a bad part once, and refuses to run anything that fails the check. Tested with a real trim and with a tampered part (`tests/video.e2e.mjs`).

## What was verified in this repo (`npm run build:cloudflare`)
- Static export into `./out`: 385 files (limit 20,000), largest file 8.00 MiB (limit 25 MiB), 40.9 MiB total.
- The four parts reassemble to exactly 32,129,114 bytes with the expected SHA-256; no unsplit wasm in `out/`.
- `_headers`, `ads.txt`, `sitemap.xml`, `robots.txt`, `404.html`, `index.html` present.
- The pdf, gif, privacy, events, text, card and documents suites were run against the exported site served by `tests/static-host-server.mjs`. **That server emulates a static host; it is not Cloudflare.** A real Cloudflare deployment has not been performed from here.

## Files
- `wrangler.jsonc` - assets directory `./out`, 404 page handling, trailing-slash behaviour.
- `cloudflare/_headers` - security headers, long cache for hashed assets, no-cache for `sw.js`, no-store for `ads-kill.json`.
- `cloudflare/_redirects` - redirect rules.
- `scripts/build-cloudflare.mjs` and `scripts/check-assets.mjs` - build and limit check.

## Owner steps (nothing here was done for you; no money is needed)
1. Create a free Cloudflare account. Do not enter payment details.
2. `npm ci && npm run build:cloudflare` (needs Node 20.9+).
3. `npx wrangler login` then `npx wrangler deploy`. You get a `*.workers.dev` address to test on first.
4. Test: home, a PDF merge, a video trim (downloads the engine parts), the offline page, `/guides`, `/ads-kill.json` shows `{"disabled": true}`.
5. **Only when you are happy,** attach `quickzeta.com` as a custom domain in the Cloudflare dashboard. This changes DNS and is your decision; moving a domain's nameservers affects email and everything else on it, so check existing records first.
6. Analytics: Cloudflare Web Analytics (free, no cookies) can be enabled in the dashboard; set `NEXT_PUBLIC_ANALYTICS=none` (the default off Vercel). The custom events recorded locally are not sent anywhere on this host; only page views are measured.

## Rollback
Cloudflare keeps previous versions of a Worker; use the dashboard "Rollback", or redeploy the previous git tag with `git checkout <tag> && npm ci && npm run build:cloudflare && npx wrangler deploy`. Keep the existing Vercel project untouched until the new host has run cleanly for a few days; DNS switching back is the rollback for the domain.

## Caveats
Service workers, caching headers and the large-asset download were tested on an emulated host and on Chromium only. Re-test on the real deployment. Cloudflare's limits (25 MiB, 20,000 files) were checked from their documentation on 29 Dec 2026 and can change.
