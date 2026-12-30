// The single source of truth for QuickZeta's Content-Security-Policy.
// Used by next.config.mjs (Vercel / next start) and checked against cloudflare/_headers by tests/csp.test.mjs.
//
// Why each allowance exists (nothing is allowed "just in case"):
//  - script-src 'unsafe-inline'   Next.js emits inline bootstrap scripts; a nonce/hash policy needs per-request rendering,
//                                 which a static export cannot do. This is the main residual weakness (documented).
//  - 'wasm-unsafe-eval'           WebAssembly: the FFmpeg engine (self-hosted) and the ONNX runtime used by two tools.
//  - blob:                        FFmpeg's wrapper and worker are hash-verified and then run from blob: URLs.
//  - https://cdn.jsdelivr.net     The background remover and audio transcriber import pinned library versions from here.
//  - huggingface / staticimgly    Model files for those two tools (see docs/LICENSES-AND-DEPENDENCIES.md).
// Ad hosts are NOT in the shipped policy: ads are disabled. Activating ads is a deliberate, documented step (docs/ADS-ACTIVATION.md).
export const AD_HOSTS_LIVE = [
  "https://pagead2.googlesyndication.com", "https://*.googlesyndication.com", "https://googleads.g.doubleclick.net",
  "https://*.g.doubleclick.net", "https://tpc.googlesyndication.com", "https://www.google.com", "https://fundingchoicesmessages.google.com",
];
export const AD_HOSTS_TEST = ["https://ad-stub.invalid"];

// Optional owner-deployed events endpoint (cloudflare/analytics-worker). Only its single origin is ever added, and only when configured.
export function eventsOrigin(env = process.env) {
  if (env.NEXT_PUBLIC_ANALYTICS !== "cloudflare-events" || !env.NEXT_PUBLIC_EVENTS_URL) return "";
  try { const u = new URL(env.NEXT_PUBLIC_EVENTS_URL); return u.protocol === "https:" ? u.origin : ""; } catch { return ""; }
}
export function buildCsp({ ads = "none" } = {}) {
  const adHosts = ads === "live" ? AD_HOSTS_LIVE : ads === "test" ? AD_HOSTS_TEST : [];
  const adScript = adHosts.join(" ");
  const d = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", "blob:", "https://cdn.jsdelivr.net", adScript],
    "worker-src": ["'self'", "blob:"],
    "connect-src": ["'self'", "blob:", "data:", "https://cdn.jsdelivr.net", "https://huggingface.co", "https://*.huggingface.co", "https://*.hf.co",
      "https://staticimgly.com", "https://*.staticimgly.com", adScript, eventsOrigin()],
    "img-src": ["'self'", "data:", "blob:", ads === "live" ? "https://*.googlesyndication.com https://*.g.doubleclick.net https://www.google.com" : ""],
    "media-src": ["'self'", "blob:", "data:"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "font-src": ["'self'", "data:"],
    "frame-src": [ads === "live" ? "https://googleads.g.doubleclick.net https://*.googlesyndication.com https://tpc.googlesyndication.com" : "'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(d).map(([k, v]) => `${k} ${v.filter(Boolean).join(" ")}`).join("; ");
}
export const ADS_MODE = process.env.NEXT_PUBLIC_QZ_ADS === "1" ? "test" : process.env.QZ_CSP_ADS === "live" ? "live" : "none";
