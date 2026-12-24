import { onDomReady } from "./core/dom.js";

if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      for (const reg of regs) {
        void reg.unregister();
      }
    })
    .catch(() => {});
}

const CHUNK_RELOAD_KEY = "haru_chunk_reload_attempted";
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    try {
      if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === "true") return;
      sessionStorage.setItem(CHUNK_RELOAD_KEY, "true");
    } catch {
      return;
    }
    event.preventDefault();
    window.location.reload();
  });
}

async function initPortfolio() {
  const results = await Promise.allSettled([
    import("./contact/contact.js"),
    import("./ui/url-hash-manager.js"),
    import("./ui/nav.js"),
    import("./projects/github.js"),
    import("./ui/experience-duration.js"),
  ]);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Failed to initialize portfolio module:", result.reason);
    }
  }

  try {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

void onDomReady(() => {
  void initPortfolio();
});
