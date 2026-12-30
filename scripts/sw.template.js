// QuickZeta service worker (generated into public/sw.js by scripts/copy-vendor.mjs).
// BUILD_ID changes on every build, so every release gets a fresh cache and old
// QuickZeta caches are removed. Caches that do not start with "quickzeta-" (for
// example the speech-model cache created by a library) are never touched.
//
// What it does and does not do:
//  - Handles only same-origin GET requests. Never cross-origin: that keeps advertising,
//    consent and analytics requests (and CDN/model downloads) entirely out of the cache.
//  - Never touches requests with a Range header (media/model downloads): the browser
//    handles them directly, so partial (206) responses are never cached or mixed up.
//  - Pages: network first, falling back to the cached copy of that page, then /offline.html.
//    Only allow-listed page paths are cached, and never URLs with a query string.
//  - Static files: cache first for hashed /_next/static files, /vendor/ and icons;
//    /ffmpeg/ files are cached per release. Everything else is passed through untouched.
//  - Each runtime cache is capped (MAX_ENTRIES) and quota errors are swallowed.

const BUILD_ID = "__BUILD_ID__";
const PREFIX = "quickzeta-";
const CACHE_NAME = PREFIX + BUILD_ID;
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [OFFLINE_URL, "/icon-192.png", "/icon-512.png"];
const MAX_ENTRIES = 120;

const PAGE_ALLOW = [/^\/$/, /^\/(about|contact|faq|privacy|terms)$/, /^\/(document-desk|media-studio|business-kits|quick-calculators|everyday-tools)$/, /^\/tools\/[a-z0-9-]+$/, /^\/guides(\/[a-z0-9-]+)?$/];
const STATIC_ALLOW = [/^\/_next\/static\//, /^\/vendor\//, /^\/ffmpeg\//, /^\/(icon-192|icon-512|icon-maskable-512|apple-touch-icon)\.png$/, /^\/icon\.svg$/];

function shouldHandle(url, request, origin) {
  if (request.method !== "GET") return "none";
  if (url.origin !== origin) return "none";
  if (request.headers.has("range")) return "none";
  if (url.pathname.startsWith("/_vercel/") || url.pathname.startsWith("/api/")) return "none";
  if (request.mode === "navigate") {
    if (url.search) return "none";
    return PAGE_ALLOW.some((re) => re.test(url.pathname)) ? "page" : "none";
  }
  return STATIC_ALLOW.some((re) => re.test(url.pathname)) ? "static" : "none";
}

function cacheable(response) {
  return !!response && response.status === 200 && response.type === "basic";
}

function ownCachesToDelete(keys, current) {
  return keys.filter((k) => k.startsWith(PREFIX) && k !== current);
}

async function put(request, response) {
  try {
    if (!cacheable(response)) return;
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response);
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - MAX_ENTRIES; i++) await cache.delete(keys[i]);
  } catch (e) {
    // quota or storage errors must never affect the page
  }
}

if (typeof self !== "undefined" && self.addEventListener) {
  self.addEventListener("install", (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)));
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(ownCachesToDelete(keys, CACHE_NAME).map((k) => caches.delete(k))))
        .then(() => self.clients.claim())
    );
  });

  self.addEventListener("message", (event) => {
    if (event.data === "QZ_VERSION" && event.source) event.source.postMessage({ type: "QZ_VERSION", build: BUILD_ID });
  });

  self.addEventListener("fetch", (event) => {
    const { request } = event;
    const kind = shouldHandle(new URL(request.url), request, self.location.origin);
    if (kind === "none") return; // browser handles it normally

    if (kind === "page") {
      event.respondWith(
        fetch(request)
          .then((response) => {
            if (response.headers.get("content-type")?.includes("text/html")) event.waitUntil(put(request, response.clone()));
            return response;
          })
          .catch(async () => {
            const cached = await caches.match(request, { ignoreSearch: false });
            if (cached) return cached;
            const offline = await caches.match(OFFLINE_URL);
            if (offline) return offline;
            return new Response("<!DOCTYPE html><html><body><p>You are offline and this page has not been saved yet. Reconnect and try again.</p></body></html>", {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            });
          })
      );
      return;
    }

    // static: cache first, then network (and remember it)
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            event.waitUntil(put(request, response.clone()));
            return response;
          })
      )
    );
  });
}

if (typeof module !== "undefined") module.exports = { shouldHandle, cacheable, ownCachesToDelete, PREFIX, PAGE_ALLOW, STATIC_ALLOW };
