# SEO and content audit

Checked automatically (`tests/static-checks.mjs`, all passing): unique title under 60 characters and description under 160 on every page, canonical URLs, exactly one H1, robots.txt allows crawling and lists the sitemap, sitemap lists every page (tools, hubs, guides) and each URL returns 200, ads.txt present, no ad script on any page.

Added this release: `/guides` plus 10 guides with Article and FAQ structured data and a visible review date and author line ("The QuickZeta team": no personal name was supplied and none was invented); footer links to Guides on the main page types; guides in the sitemap.

## Why AdSense said "low value content" and what addresses it
The tool pages are useful but mostly short explanations around a widget. Google judges whether a site has substantial original content beyond the tools. The guides are a first step; they are 440-610 words, practical and tied to the tools, but 10 short articles are still thin for a new site. Realistic next steps: more guides based on real questions, an About page with a real name and background (`app/lib/site-config.js`), a few months of steady organic traffic, no empty or placeholder pages. None of this guarantees approval.

## Not verified
Indexing and ranking (needs Search Console), Core Web Vitals field data, how Google renders the pages, hreflang (single language).
