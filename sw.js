const APP_CACHE_NAME = "liedermappe-pwa-v5-3"; // Bei jedem Code-Update hochzählen (v3, v4, ...)
const SHEET_CACHE_NAME = "liedermappe-sheet-cache-v1";

const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./js/config.js",
  "./js/storage.js",
  "./js/chords.js",
  "./js/ui.js",
  "./js/import.js",
  "./js/editor.js",
  "./js/main.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              key !== APP_CACHE_NAME &&
              key !== SHEET_CACHE_NAME &&
              key.startsWith("liedermappe-pwa-")
          )
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);
  const isSheetCsv =
    requestUrl.hostname.includes("docs.google.com") &&
    requestUrl.pathname.includes("/export");

  if (isSheetCsv) {
    requestUrl.searchParams.delete("t");
    const cleanSheetUrl = requestUrl.toString();

    event.respondWith(
      fetch(event.request).catch(async () => {
        const cache = await caches.open(SHEET_CACHE_NAME);
        return (await cache.match(cleanSheetUrl)) || caches.match(event.request);
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok && requestUrl.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(APP_CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});