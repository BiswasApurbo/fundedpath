/* Keeps the last good copy of pages and their code. Holds public pages only: profile data and files never pass through here. */
const PAGES = "fp-pages-1", CODE = "fp-code-1", CODE_LIMIT = 250;
const CORE = ["/", "/profile", "/scholarships", "/eligibility", "/tracker", "/documents", "/referees", "/statement", "/interview", "/costs", "/offers", "/visa"];
const codeOf = (html) => [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\\s)]+?\.(?:js|css|woff2)/g)].map((m) => m[0]))];

async function saveCode(urls) {
  const cache = await caches.open(CODE);
  await Promise.all(urls.map(async (u) => { if (!(await cache.match(u))) await cache.add(u).catch(() => undefined); }));
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - CODE_LIMIT)).map((k) => cache.delete(k)));
}
async function savePage(path) {
  const r = await fetch(path, { headers: { accept: "text/html" } });
  if (!r.ok) return;
  await (await caches.open(PAGES)).put(path, r.clone());
  await saveCode(codeOf(await r.text()));
}
self.addEventListener("install", (e) => {
  self.skipWaiting();
  // People who asked their browser to save data get only the pages they open.
  if (!navigator.connection?.saveData) e.waitUntil((async () => { for (const p of CORE) await savePage(p).catch(() => undefined); })());
});
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("fp-") && k !== PAGES && k !== CODE) await caches.delete(k); await self.clients.claim(); })()));

self.addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith((async () => { const hit = await caches.match(request); if (hit) return hit; const r = await fetch(request); if (r.ok) (await caches.open(CODE)).put(request, r.clone()); return r; })());
    return;
  }
  if (request.mode !== "navigate") return;
  // The network comes first, so facts and deadlines are never served from an old copy while online.
  e.respondWith((async () => {
    try {
      const r = await fetch(request);
      if (r.ok && !r.redirected) { const copy = r.clone(); e.waitUntil(caches.open(PAGES).then((c) => c.put(url.pathname, copy))); }
      return r;
    } catch {
      return (await caches.match(url.pathname, { cacheName: PAGES })) ?? new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>Offline</title><body style='font-family:system-ui;padding:3rem 1rem;text-align:center'><h1>This page was not saved</h1><p>Open it once while online. Your saved work is still here: <a href='/tracker'>open the tracker</a>.</p>", { status: 503, headers: { "content-type": "text/html" } });
    }
  })());
});
