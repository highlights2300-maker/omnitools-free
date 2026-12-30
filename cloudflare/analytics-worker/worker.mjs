// OPTIONAL aggregated-events endpoint for Cloudflare Workers + KV (free plan). NOT deployed by default; nothing in the site calls it unless the owner
// deploys it and builds with NEXT_PUBLIC_ANALYTICS=cloudflare-events and NEXT_PUBLIC_EVENTS_URL=<worker url>.
// It stores ONLY counters keyed "YYYY-MM-DD|event|tool". No IP address, user agent, cookie, identifier, filename or content is read or stored.
import { buildEvent } from "../../app/lib/privacy-events.mjs";
import { TOOL_SLUGS } from "../../app/lib/tool-slugs.mjs";

const MAX_BODY = 512;
const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...extra } });

export function counterKey(date, ev) {
  return `c|${date}|${ev.name}|${ev.props.tool}${ev.props.to ? "|" + ev.props.to : ""}`;
}

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || "https://quickzeta.com";
    const cors = { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", vary: "origin" };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ error: "method" }, 405, cors);
    if (request.headers.get("origin") !== origin) return json({ error: "origin" }, 403, cors);
    const text = await request.text();
    if (text.length > MAX_BODY) return json({ error: "size" }, 413, cors);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: "json" }, 400, cors); }
    // buildEvent drops anything outside the allow-lists; any extra fields in body.props are ignored because it rebuilds the payload.
    const ev = buildEvent(body?.name, body?.props, TOOL_SLUGS);
    if (!ev) return json({ error: "not-allowed" }, 422, cors);
    const key = counterKey(new Date().toISOString().slice(0, 10), ev);
    const n = parseInt((await env.COUNTERS.get(key)) || "0", 10) || 0;
    await env.COUNTERS.put(key, String(n + 1), { expirationTtl: 60 * 60 * 24 * 400 });
    return json({ ok: true }, 202, cors);
  },
};
