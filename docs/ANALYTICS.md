# Analytics: what is counted, where, and who can see it

## Two different things
| | Local counters ("Your data" page) | Owner-visible analytics |
|---|---|---|
| Stored | In the visitor's own browser (`localStorage` key `qz:usage:v1`) | Only if you enable a provider |
| Seen by | Only that visitor, on `/your-data` (can export or delete) | You |
| Leaves the device | Never | Only the allow-listed event (below) |
| Default | Always on (it is what powers "your most-used tools") | **Off** outside Vercel (`NEXT_PUBLIC_ANALYTICS=none`) |

## The event architecture (unchanged)
All events pass through `app/lib/privacy-events.mjs`. Only 8 event names and the 45 known tool slugs are accepted; the payload is `{tool}` (plus `{to}` for related-tool clicks). Anything else is **dropped, not cleaned**, so file names, file contents, text, passwords, e-mail addresses and numbers can never be sent. `tests/events.test.mjs` and `tests/events.e2e.mjs` prove this with canary strings.

## Providers (`NEXT_PUBLIC_ANALYTICS`)
- `none` - nothing leaves the browser (default on Cloudflare/local).
- `vercel` - Vercel Web Analytics page views + the allow-listed events (default on Vercel). Disclosed in the privacy policy.
- `cloudflare` - Cloudflare Web Analytics beacon, page views only (set up in the Cloudflare dashboard; no code change).
- `cloudflare-events` - **optional, new, not deployed.** `cloudflare/analytics-worker/` is a Worker that stores only daily counters keyed `date|event|tool` in a KV namespace (free plan). It re-validates every event with the same allow-list, reads no IP/user-agent/cookie/header, rejects other origins and bodies over 512 bytes, and expires keys after 400 days. Tests: `tests/events-worker.test.mjs` (5) with a fake KV. To use it you must (a) create a KV namespace in your Cloudflare account, (b) deploy the Worker, (c) build with `NEXT_PUBLIC_ANALYTICS=cloudflare-events NEXT_PUBLIC_EVENTS_URL=https://<your-worker>`. The CSP then adds that single https origin to `connect-src` (`scripts/csp.mjs`, tested). Nothing was deployed or bought. Cloudflare's free-plan limits apply (KV writes are limited per day); read the counters in the Cloudflare dashboard or with `wrangler kv key list`.

## Honest limits
Counters are not unique visitors and cannot be: there is deliberately no identifier. Before enabling any provider, make sure the privacy policy matches (it already describes Vercel; add a line for the Worker if you deploy it). No artificial traffic was generated.
