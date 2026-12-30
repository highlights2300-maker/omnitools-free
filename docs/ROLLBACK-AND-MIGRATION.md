# Backup, rollback and migration

## Before you deploy v0.3.0
1. Tag the current production commit: `git tag pre-0.3.0 && git push --tags`.
2. Keep the previous zip (v0.2.0 and v4) somewhere safe; verify with `SHA256SUMS.txt`.
3. In Vercel, note the current production deployment; any previous deployment can be promoted from the dashboard.

## Rolling back
- **Vercel:** Deployments -> choose the previous one -> "Promote to Production" (instant, no code change).
- **Git:** `git revert <commit>` or redeploy the tag `pre-0.3.0`.
- **Browsers that already have the new service worker:** the worker only handles allow-listed same-origin pages and static files and checks for a new version on every visit (`/sw.js` is served with no-cache). After a rollback, visitors pick up the old worker on their next visit; it deletes only caches whose names start with `quickzeta-`.
- **Ads kill:** set `public/ads-kill.json` to `{"disabled": true}`.

## Migrating Vercel -> Cloudflare
See `CLOUDFLARE-FREE-DEPLOYMENT.md`. Run both in parallel on separate addresses first. Only then point the domain, and keep the Vercel project for rollback for at least a week.

## Local data
Visitors' pinned tools, recent tools, usage counters and ad choice live in their own browsers (see `/your-data`). Key names are unchanged from earlier versions, so an upgrade or a rollback does not lose them.
