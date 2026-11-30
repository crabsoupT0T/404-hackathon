const CACHE = "future-frequency-v3";
const SHELL = "/offline-shell";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll([
        "/",
        "/favicon.svg",
        "/radio-bed.mp3",
        "/still-there.mp3",
        "/future-self.mp3",
        "/radio-static.mp3",
        "/help-channel.mp3",
      ]);
      const missing = await fetch("/offline-carrier");
      await cache.put(SHELL, missing);
    })(),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkThenCache(request, true));
    return;
  }

  event.respondWith(networkThenCache(request, false));
});

async function networkThenCache(request, navigation) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.status !== 0) cache.put(request, response.clone());
    return response;
  } catch {
    const hit = await cache.match(request);
    if (hit) return hit;
    if (navigation) {
      const shell = await cache.match(SHELL);
      if (shell) return shell;
      const home = await cache.match("/");
      if (home) return home;
    }
    return new Response("Offline. The carrier is still cached after one visit.", {
      status: 503,
      headers: { "content-type": "text/plain" },
    });
  }
}
