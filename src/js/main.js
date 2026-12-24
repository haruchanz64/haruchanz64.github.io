import "./core/i18n.js";
import { cacheAllDocumentAssets, registerAssetCacheServiceWorker } from "./core/cache.js";
import { onDomReady } from "./core/dom.js";

registerAssetCacheServiceWorker();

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
    import("./ui/about-handle.js"),
    import("./ui/case-study.js"),
  ]);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Failed to initialize portfolio module:", result.reason);
    }
  }

  const contactMod = results[0].status === "fulfilled" ? results[0].value : null;
  if (contactMod?.sendEmail) {
    window.sendEmail = contactMod.sendEmail;
  }

  try {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

void onDomReady(() => {
  void initPortfolio();
  void cacheAllDocumentAssets(document);
});
