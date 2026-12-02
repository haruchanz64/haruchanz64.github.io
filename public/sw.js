const CACHE_NAME = "haru-portfolio-assets-v4";

const CACHEABLE_EXTERNAL_ORIGINS = new Set([
  "https://cdn.jsdelivr.net",
  "https://fonts.googleapis.com",
  "https://fonts.gstatic.com",
]);

const PRECACHE_URLS = [
  "/res/profile_photo_dark.webp",
  "/res/profile_photo_light.webp",
  "/res/favicon_dark.ico",
  "/res/favicon_light.ico",
  "/res/icon.webp",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/csharp/csharp-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/dart/dart-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/flutter/flutter-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/unity/unity-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/supabase/supabase-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/androidstudio/androidstudio-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/antigravity/antigravity-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/claudecode/claudecode-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/figma/figma-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/git/git-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/github/github-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/rider/rider-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/notion/notion-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postman/postman-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/trello/trello-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/visualstudio/visualstudio-original.svg",
  "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vscode/vscode-original.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            fetch(url, { mode: url.startsWith("http") ? "cors" : "same-origin" })
              .then((res) => {
                if (res && (res.ok || res.type === "opaque")) {
                  return cache.put(url, res);
                }
              })
              .catch(() => {}),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return;

  const isSameOrigin = url.origin === self.location.origin;
  if (!isSameOrigin && !CACHEABLE_EXTERNAL_ORIGINS.has(url.origin)) return;

  const isHtmlRequest =
    isSameOrigin &&
    (request.mode === "navigate" ||
      request.destination === "document" ||
      url.pathname === "/" ||
      url.pathname.endsWith(".html"));

  if (isHtmlRequest) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const networkRes = await fetch(request, { cache: "no-cache" });
          if (networkRes?.ok) {
            cache.put(request, networkRes.clone()).catch(() => {});
          }
          return networkRes;
        } catch (err) {
          const cached =
            (await cache.match(request)) || (await cache.match("/index.html")) || (await cache.match("/"));
          if (cached) return cached;
          throw err;
        }
      }),
    );
    return;
  }

  const isHashedAsset = isSameOrigin && url.pathname.startsWith("/assets/");

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) {
        if (!isHashedAsset) {
          event.waitUntil(
            fetch(request)
              .then((networkRes) => {
                if (networkRes && (networkRes.ok || networkRes.type === "opaque")) {
                  return cache.put(request, networkRes.clone());
                }
              })
              .catch(() => {}),
          );
        }
        return cached;
      }

      const networkRes = await fetch(request);
      if (networkRes && (networkRes.ok || networkRes.type === "opaque")) {
        cache.put(request, networkRes.clone()).catch(() => {});
      }
      return networkRes;
    }),
  );
});
