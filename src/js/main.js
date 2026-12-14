import "./core/i18n.js";
import { cacheAllDocumentAssets, registerAssetCacheServiceWorker } from "./core/cache.js";
import { onDomReady, setButtonLoading } from "./core/dom.js";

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

let cvModulePromise = null;

function loadCvModule() {
  if (!cvModulePromise) {
    cvModulePromise = import("./cv/cv.js");
  }
  return cvModulePromise;
}

function initCvTrigger(isCvRequestAllowed) {
  const pageLoadedAt = Date.now();
  let hasInteracted = false;
  let lastTriggeredAt = 0;

  const markHumanInteraction = (event) => {
    if (event.isTrusted) {
      hasInteracted = true;
    }
  };

  for (const eventName of ["pointermove", "pointerdown", "keydown", "touchstart", "scroll"]) {
    document.addEventListener(eventName, markHumanInteraction, { passive: true, capture: true });
  }

  document.addEventListener("click", async (event) => {
    const trigger = event.target.closest?.("[data-request-cv]");
    if (!trigger) return;
    event.preventDefault();

    if (trigger.disabled || trigger.getAttribute?.("aria-busy") === "true") {
      return;
    }

    const now = Date.now();
    if (
      !isCvRequestAllowed({
        isTrusted: event.isTrusted === true,
        elapsedMs: now - pageLoadedAt,
        hasInteracted: hasInteracted || event.detail > 0,
        lastTriggeredAt,
        now,
      })
    ) {
      return;
    }

    lastTriggeredAt = now;
    setButtonLoading(trigger, true);
    try {
      const { requestCv } = await loadCvModule();
      await requestCv(trigger);
    } finally {
      setButtonLoading(trigger, false);
    }
  });
}

async function initPortfolio() {
  const results = await Promise.allSettled([
    import("./contact/contact.js"),
    import("./cv/cv-guard.js"),
    import("./ui/observer.js"),
    import("./ui/url-hash-manager.js"),
    import("./ui/nav.js"),
    import("./ui/inspector.js"),
    import("./projects/github.js"),
    import("./projects/itch.js"),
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
  const cvGuardMod = results[1].status === "fulfilled" ? results[1].value : null;

  if (cvGuardMod?.isCvRequestAllowed) {
    initCvTrigger(cvGuardMod.isCvRequestAllowed);
  }
  if (contactMod?.sendEmail) {
    window.sendEmail = contactMod.sendEmail;
  }
  window.requestCv = async (triggerEl = null) => {
    const { requestCv } = await loadCvModule();
    return requestCv(triggerEl);
  };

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
