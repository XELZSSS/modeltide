const SW_VERSION = "dev-local";
const CACHE_NAME = `modeltide-${SW_VERSION}`;

// The value `vite dev` serves verbatim; `build/sw-version.ts` overwrites it from src/shared/config/api.ts in the build.
const API_PREFIX = "/api";

const OTHER_CACHE_MAX = 100;

const PRECACHE_SHELL = [];

// @generated-from src/shared/pwa.ts by build/sw-version.ts — do not edit by hand
const PRECACHE_URLS = [...PRECACHE_SHELL];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") void self.skipWaiting();
});

/** The URL this request may be answered from our cache, or null when it has to go straight to the network. */
function cacheableUrl(request) {
  if (request.method !== "GET") return null;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return null;
  }
  if (url.origin !== self.location.origin) return null;
  if (url.pathname === API_PREFIX || url.pathname.startsWith(`${API_PREFIX}/`)) return null;
  if (url.pathname === "/sw.js") return null;
  return url;
}

function isImmutableAsset(pathname) {
  return pathname.startsWith("/assets/");
}

/** A 200 answer is not proof of a file: Pages answers a path no asset matched with the SPA shell, and an HTML body kept
 * under an asset URL is read as a module script on the next load, forever, because `/assets/*` entries are immutable. */
function storable(res) {
  if (!res || !res.ok) return false;
  return !(res.headers.get("content-type") || "").includes("html");
}

async function handleNavigation(event) {
  try {
    return await fetch(event.request);
  } catch {
    const shell = await caches.match("/", { ignoreSearch: true });
    if (shell) return shell;
    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function handleAsset(event) {
  const { request } = event;
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  // An entry a previous deploy stored as HTML is dropped rather than served: that is the stale copy a reader cannot
  // clear from the page itself.
  if (cached && storable(cached)) return cached;
  if (cached) await cache.delete(request);
  try {
    const res = await fetch(request);
    if (storable(res)) event.waitUntil(cache.put(request, res.clone()).catch(() => {}));
    return res;
  } catch {
    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

const PROTECTED_PATHS = new Set(PRECACHE_URLS);

function isTrimmable(request) {
  const { pathname } = new URL(request.url);
  return !PROTECTED_PATHS.has(pathname) && !isImmutableAsset(pathname);
}

async function trimOtherCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= OTHER_CACHE_MAX) return;
  const trimmable = keys.filter(isTrimmable);
  if (trimmable.length <= OTHER_CACHE_MAX) return;
  await Promise.all(trimmable.slice(0, trimmable.length - OTHER_CACHE_MAX).map((k) => cache.delete(k)));
}

async function writeAndTrim(cache, request, response) {
  await cache.put(request, response).catch(() => {});
  await trimOtherCache(cache).catch(() => {});
}

async function handleOther(event) {
  const { request } = event;
  const cache = await caches.open(CACHE_NAME);
  try {
    const res = await fetch(request);
    if (storable(res)) event.waitUntil(writeAndTrim(cache, request, res.clone()));
    return res;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = cacheableUrl(request);
  if (!url) return;
  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event));
  } else if (isImmutableAsset(url.pathname)) {
    event.respondWith(handleAsset(event));
  } else {
    event.respondWith(handleOther(event));
  }
});
