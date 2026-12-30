# Ethical monetisation guide (owner actions)

This guide is practical, not a religious ruling. **No ad network can guarantee that every ad shown is halal, and this project does not claim that Google AdSense is.** What you can do is reduce the chance of ads you object to, keep them away from the tools, and be able to switch everything off in minutes.

## What the code already guarantees (tested)
- Ads are off in the shipped build. Nothing from an ad network is loaded.
- When switched on later, ads can appear only on guide article pages. Tool pages, the home page, privacy, terms and the business-kit pages can never show ads, even if someone adds them to the allow-list.
- Nothing loads until the visitor presses "Allow ads". "Decline" is the same size and is remembered. The choice can be withdrawn at any time and the page reloads without ads.
- Two kill switches: `ADS_EMERGENCY_DISABLE` in `app/lib/ads-config.js` (needs a redeploy) and `public/ads-kill.json` (`{"disabled": true}`, no code change; also treated as "off" if the file is missing, unreadable or malformed).
- No artificial impressions, clicks or traffic are produced anywhere. The test suite replaces the ad network with a local stub.

## What only you can do in your AdSense account (after approval)
1. **Blocking controls -> Sensitive categories.** Block the categories you object to. Consider at least: Gambling and betting, Sexual and reproductive health / sexually suggestive content, Dating, Alcohol, Dieting and weight loss, Get-rich-quick, and Cryptocurrency. For Finance, review the sub-categories: interest-based credit cards, loans and "payday" products can be blocked as a group.
2. **Blocking controls -> General categories.** Switch off whole categories that are hard to police one ad at a time.
3. **Ad review center.** Keep it on and review ads before they are shown if your account offers it; block advertisers or URLs that slip through.
4. **Personalised ads.** Offer non-personalised ads where the law requires a choice, and use Google's certified consent management platform for visitors in the EEA, UK and Switzerland. The built-in banner is a simple local choice; it is **not** a certified consent platform and is not enough on its own for those regions.
5. **Check regularly.** Browse the guides pages in a private window from a few countries and note what is shown. Add anything you dislike to the block list. Keep a dated log.
6. **Know the limits.** Category labels are assigned by the advertiser and Google's systems. Some ads will be mislabelled. You cannot see them in advance, which is why the kill switch matters.

## Alternatives if you decide ads are not acceptable
Direct sponsorship of a guide by a business you choose; an optional "buy me a coffee" link; affiliate links for products you would genuinely recommend (disclosed); or paid templates. Each has its own rules and none is built into this release.

## Marketing rules this project follows
No fake reviews or ratings, no invented user numbers, no pretending a tool does something it does not. Where a tool has a trade-off (for example PDF compression turning text into pictures) the page says so.
