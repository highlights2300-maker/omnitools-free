# Cost and profitability model

**Everything below the "Facts" section is a hypothetical scenario, not a forecast.** Nobody can know QuickZeta's real earnings before an ad network approves the site and real visitors see real ads.

## Facts (from your own data and public pricing as checked on 29 Dec 2026)
- Current traffic you reported: about 185 visitors and 223 page views in 30 days.
- Current recurring cost you reported: about 12 USD per year (domain). Hosting is the free tier of Vercel Hobby.
- Vercel Hobby is for personal, non-commercial use. Showing ads is commercial use, so the day ads go live the site must be on a plan that allows it. Two options: Cloudflare's free plan (Workers static assets; this repo is configured and verified for it) or a paid Vercel plan. Check the provider's current terms before switching.
- Cloudflare free plan limits that matter: 25 MiB per file and 20,000 files per deployment. The largest file in this build is 8.00 MiB (the FFmpeg engine is split into 8 MiB verified parts) and the build has 385 files.
- AdSense pays out only once your balance passes a threshold (100 USD at the time of writing; check your account).

## Formula
`monthly revenue = page views per month x RPM / 1000`, where RPM is revenue per thousand page views. RPM depends on country, topic, ad layout and consent rates. It can only be learned from your own AdSense reports.

## Scenarios (illustrative RPM values: 0.5, 2.0 and 5.0 USD)
Ads would run only on guide pages (tool pages never show ads), so only the share of page views that land on guides earns anything. The table assumes 20% of page views are guide pages.

| Page views / month | Guide views (20%) | Revenue at RPM 0.5 | at RPM 2.0 | at RPM 5.0 |
|---|---|---|---|---|
| 223 (today) | 45 | 0.02 | 0.09 | 0.22 |
| 1,000 | 200 | 0.10 | 0.40 | 1.00 |
| 10,000 | 2,000 | 1.00 | 4.00 | 10.00 |
| 50,000 | 10,000 | 5.00 | 20.00 | 50.00 |
| 100,000 | 20,000 | 10.00 | 40.00 | 100.00 |

(USD per month, before the payout threshold. Totals are plain multiplication so you can recompute them.)

## Reading the table honestly
- At today's traffic the revenue is a few cents a month. Ads cannot pay for anything yet; the work that moves the number is traffic and guides people actually want.
- The 12 USD per year domain costs 1 USD per month. At 20% guide views and RPM 2.0 you would need about 2,500 page views a month just to cover it.
- Keeping ads off the tool pages is a deliberate trade: it protects your privacy promise and lowers revenue. Putting ads inside tools would raise revenue and is not recommended.
- If you later move to a paid host, that cost needs a different, much higher traffic level to cover.

## Costs this release adds
None. No service was bought and no recurring charge was introduced. The analytics provider is selected by an environment variable and defaults to "none" outside Vercel.
