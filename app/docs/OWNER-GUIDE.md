# Owner guide (plain steps)

## Run it locally (PowerShell, from `C:\Users\Admin\Desktop\omnitools-free`)
```
npm ci
npm run dev        # http://localhost:3000
npm run build ; npm run start
```
## Run every check
Needs Chromium (`npx playwright install chromium`), Python 3 with Pillow, ffmpeg/ffprobe and poppler (`pdftotext`) on PATH. Then `npm run release:check`. The log shows PASS/FAIL per step. At the time of writing one step fails because the media tools test file does not exist (see VERDICT).

## Deploy
- Vercel (current): push to GitHub as before; nothing else changes. Analytics keep working because the build detects Vercel.
- Cloudflare (free, commercial use allowed): see `CLOUDFLARE-FREE-DEPLOYMENT.md`.

## Before turning ads on
Read `ADSENSE-APPLICATION-CHECKLIST.md` and `ETHICAL-MONETISATION-GUIDE.md`. Ads stay off until you change `app/lib/ads-config.js` **and** `public/ads-kill.json`.

## Files you edit
`app/lib/site-config.js` (name, country, background, contact, launch year), `app/guides/guides-data.js` (guides), `app/lib/ads-config.js` (ads), `public/ads-kill.json` (kill switch).

## v0.4.0 owner checklist
1. Read `docs/VERDICT.md` (what is and is not proven).
2. Legal decisions: `legal/IMGLY-AGPL-NOTICE.md` and `legal/FFMPEG-CORRESPONDING-SOURCE.md`. Nothing was bought, relicensed or deployed.
3. Fill `app/lib/site-config.js` (`docs/ABOUT-PAGE-FACTS-NEEDED.md`).
4. Ask a native French speaker to review `app/lib/i18n/fr-tools.mjs` and `ui.mjs`.
5. Manual checks I could not do: (a) real Firefox and Safari: open 5 tools each, run the video trimmer and audio converter; (b) a real phone: PDF organiser drag/rotate, camera-roll upload, GIF maker; (c) screen recorder: allow the real permission prompt, record 5 s, play the file; (d) background remover and audio transcriber on a real connection (first use downloads models); (e) printing a contract and a business card; (f) a screen reader pass (NVDA/VoiceOver) on the home page and one tool.
6. Ads stay off until real approval: `docs/ADS-ACTIVATION.md`.
