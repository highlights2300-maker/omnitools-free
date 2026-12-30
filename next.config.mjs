/** @type {import('next').NextConfig} */

import { buildCsp, ADS_MODE } from "./scripts/csp.mjs";

// Security headers. The Content-Security-Policy comes from scripts/csp.mjs (one source of truth, also checked against
// cloudflare/_headers by tests/csp.test.mjs). Every allowance there is explained.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    value: buildCsp({ ads: ADS_MODE }),
  },
  {
    // Camera, microphone and screen capture stay available to this site only
    // (screen recorder / future tools); geolocation, payment, USB etc. are off.
    key: "Permissions-Policy",
    value:
      "camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=(), usb=(), serial=(), accelerometer=(), gyroscope=(), magnetometer=()",
  },
];

// DEPLOY_TARGET=cloudflare builds a fully static site into ./out (headers/redirects then come from
// cloudflare/_headers and cloudflare/_redirects). Default (Vercel) keeps next start/headers().
const isStatic = process.env.DEPLOY_TARGET === "cloudflare";

const nextConfig = {
  poweredByHeader: false,
  // Lets the automated ads tests build an ads-enabled copy into a separate folder without touching the real build.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // Analytics provider: "vercel" automatically when building on Vercel, otherwise "none" (e.g. Cloudflare), unless overridden.
  env: {
    NEXT_PUBLIC_ANALYTICS: process.env.NEXT_PUBLIC_ANALYTICS || (process.env.VERCEL ? "vercel" : "none"),
  },
  ...(isStatic ? { output: "export", images: { unoptimized: true } } : {}),
  ...(isStatic
    ? {}
    : {
        async headers() {
          return [
            { source: "/:path*", headers: securityHeaders },
            // The service worker script must always be re-checked so releases reach visitors.
            { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }] },
            { source: "/ads-kill.json", headers: [{ key: "Cache-Control", value: "no-store" }] },
          ];
        },
      }),
};

export default nextConfig;
