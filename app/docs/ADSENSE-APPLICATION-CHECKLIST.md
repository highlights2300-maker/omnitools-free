# AdSense application checklist

Status key: DONE = implemented and verified in this repo. OWNER = only you can do it. GOOGLE = Google decides.

## Content and site quality (the "low value content" rejections)
| Item | Status |
|---|---|
| 45 working tools, each with an explanation, steps, limits and related tools | DONE |
| 10 original guides under /guides (about 440-610 words each), with Article and FAQ structured data, author line and review date | DONE (guides are modest in length; more depth and more guides will help) |
| About, Contact, Privacy, Terms pages; privacy policy matches the code | DONE |
| Real author or business name and country on the About page | OWNER: fill `app/lib/site-config.js` (never provided; nothing was invented) |
| A working contact address on your own domain | OWNER |
| Site has real visitors and some search traffic | OWNER / time. Do not buy traffic. |
| Site is reachable without errors; sitemap submitted | DONE locally; OWNER to resubmit in Search Console |
| No copied or thin text; every page has one H1, a title under 60 characters and a description under 160 | DONE (checked by `tests/static-checks.mjs`) |

## Technical
| Item | Status |
|---|---|
| `ads.txt` with your publisher id | DONE (`pub-4888254554218740`, taken from the existing file) |
| Ads off by default; allow-list; private-page deny-list; remote kill file; consent-aware loader; tested | DONE (`tests/ads.e2e.mjs`, `tests/ads-policy.test.mjs`) |
| Ad slot labelled "Advertisement", no layout shift from empty slots | DONE (slot renders nothing until allowed) |
| Certified consent platform for EEA/UK/Switzerland | OWNER (configure in AdSense Privacy & messaging; do not rely on the built-in banner there) |
| Real ad unit ids | OWNER after approval: add to `AD_UNITS` |
| Hosting plan that allows commercial use | OWNER decision before enabling ads (Vercel Hobby is non-commercial; Cloudflare free build is ready) |

## How to switch ads on (only after approval)
1. Set up consent in AdSense. 2. Put real unit ids into `AD_UNITS`; set `ADS_ENABLED = true`; list `ADS_ALLOWED_PATHS = ["/guides/"]` in `app/lib/ads-config.js`. 3. Change `public/ads-kill.json` to `{"disabled": false}`. 4. Deploy and test in a private window. 5. Keep the kill file handy.
To switch off in minutes: set `{"disabled": true}` in `public/ads-kill.json` and deploy (or set `ADS_EMERGENCY_DISABLE = true`).

## Things not to do
Do not click your own ads, ask others to, buy traffic, or hide ads inside tools. Do not apply again until the content and About page are strengthened; repeated rejections do not help.
