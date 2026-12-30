# Things only you (or a third party) can do

1. **About page facts and a domain email:** fill `app/lib/site-config.js`. Needed for trust and for AdSense.
2. **Decide the host** before turning ads on: Vercel Hobby is non-commercial; Cloudflare free build is ready (`CLOUDFLARE-FREE-DEPLOYMENT.md`). Attaching your domain changes DNS: your call.
3. **Search Console:** resubmit the sitemap (now includes /guides); request indexing for guides and top tools.
4. **AdSense:** apply only after content and About are stronger. In the account configure a certified consent platform, category blocking (see the ethical guide) and the Ad review center. Ad unit ids go into `app/lib/ads-config.js`. Google decides approval.
5. **Licences:** read the `@imgly/background-removal` LICENSE and decide whether the tool can stay if you earn income; add a notice page for the GPL FFmpeg engine with a link to its source; consider whether H.264/H.265/MP3 patent licensing affects you.
6. **Real devices and Safari/Firefox:** nothing has been tested on physical phones or on Firefox/WebKit.
7. **Legal review** of Terms, Privacy and the contract template if you rely on them.
8. **Real Cloudflare deployment and domain move** (optional).
9. **Reel/short videos and community posting** from your own accounts.
