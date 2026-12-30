# Activating ads (owner steps, only after genuine AdSense approval)

Ads are **off** and the shipped CSP contains **no ad hosts**. Nothing in this repository activates ads, supplies a publisher ID, or configures consent for you.

1. Get real AdSense approval (Google's decision) and, for EEA/UK/Swiss visitors, configure a Google-certified consent platform in your own account.
2. Put your real publisher ID in `public/ads.txt` and the ad config (`app/lib/ads-config.js`); create real ad units. No placeholders are accepted by the policy code (`tests/ads-policy.test.mjs`).
3. **Allow the ad hosts in the CSP deliberately:** build with `QZ_CSP_ADS=live` (Vercel: `next.config.mjs` reads it at start; Cloudflare: run `QZ_CSP_ADS=live node scripts/gen-headers.mjs` and deploy the updated `cloudflare/_headers`). The hosts added are listed in `scripts/csp.mjs` (`AD_HOSTS_LIVE`). Without this step, the browser blocks every ad request.
4. Turn the flag on. The kill switch `public/ads-kill.json` disables ads without a rebuild.
5. Re-run `npm run release:check` and test with a real browser and your real consent banner. Ethical controls (no ads on privacy-sensitive tools, no ads before consent) are enforced by `AdBoundaryGuard` and tested by `tests/ads.e2e.mjs` against stub endpoints only.
Whether AdSense is halal is a religious judgement for you; nothing here claims it is.
