"use client";
// Single entry point for usage events. Where an event goes depends on NEXT_PUBLIC_ANALYTICS ("none" | "vercel" | "cloudflare").
// With "none" nothing leaves the browser. Counters kept for the visitor's own "Your data" panel never leave the device.
import { buildEvent } from "./privacy-events.mjs";
import { TOOL_SLUGS } from "./tool-slugs.mjs";

export const PROVIDER = process.env.NEXT_PUBLIC_ANALYTICS || "none";
const USAGE_KEY = "qz:usage:v1";

function bumpLocal(name, tool) {
  try {
    const u = JSON.parse(window.localStorage.getItem(USAGE_KEY) || "{}");
    u.days = Array.from(new Set([...(u.days || []), new Date().toISOString().slice(0, 10)])).slice(-60);
    u.tools = u.tools || {};
    const t = (u.tools[tool] = u.tools[tool] || {});
    t[name] = (t[name] || 0) + 1;
    window.localStorage.setItem(USAGE_KEY, JSON.stringify(u));
  } catch { /* storage unavailable: counters are optional */ }
}

export function track(name, props) {
  if (typeof window === "undefined") return;
  const ev = buildEvent(name, props, TOOL_SLUGS);
  if (!ev) return;
  bumpLocal(ev.name, ev.props.tool);
  // Test hook: lets automated tests observe exactly what would be sent. Does nothing unless a test installs it.
  if (typeof window.__QZ_EVENT_SINK === "function") window.__QZ_EVENT_SINK(ev);
  if (PROVIDER === "vercel") {
    import("@vercel/analytics").then((m) => m.track(ev.name, ev.props)).catch(() => {});
  }
  if (PROVIDER === "cloudflare-events" && process.env.NEXT_PUBLIC_EVENTS_URL) {
    // Owner-deployed aggregate counter (cloudflare/analytics-worker). Only the allow-listed { name, props } built above is sent: no cookies, no credentials.
    try { fetch(process.env.NEXT_PUBLIC_EVENTS_URL, { method: "POST", credentials: "omit", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify(ev) }).catch(() => {}); } catch { /* ignore */ }
  }
  // "cloudflare" Web Analytics has no custom-event API: pageviews only, so nothing else is sent.
}

export function readLocalUsage() {
  try { return JSON.parse(window.localStorage.getItem(USAGE_KEY) || "{}"); } catch { return {}; }
}
export function clearLocalUsage() {
  try { window.localStorage.removeItem(USAGE_KEY); } catch { /* ignore */ }
}
