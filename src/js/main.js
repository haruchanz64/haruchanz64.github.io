import "./core/i18n.js";
import {
  cacheAllDocumentAssets,
  cacheAssetUrl,
  cacheImageElement,
  registerAssetCacheServiceWorker,
} from "./core/cache.js";
import { isMaintenanceMode, onDomReady, setButtonLoading } from "./core/dom.js";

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

let resumeModulePromise = null;

function loadResumeModule() {
  if (!resumeModulePromise) {
    resumeModulePromise = import("./resume/resume.js");
  }
  return resumeModulePromise;
}

function initResumeTrigger(isResumeRequestAllowed) {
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
    const trigger = event.target.closest?.("[data-request-resume]");
    if (!trigger) return;
    event.preventDefault();

    if (trigger.disabled || trigger.getAttribute?.("aria-busy") === "true") {
      return;
    }

    const now = Date.now();
    if (
      !isResumeRequestAllowed({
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
      const { requestResume } = await loadResumeModule();
      const profile = trigger.getAttribute?.("data-resume-profile") || undefined;
      await requestResume(trigger, profile ? { profile } : undefined);
    } finally {
      setButtonLoading(trigger, false);
    }
  });
}

async function initPortfolio() {
  const results = await Promise.allSettled([
    import("./contact/contact.js"),
    import("./resume/resume-guard.js"),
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
  const resumeGuardMod = results[1].status === "fulfilled" ? results[1].value : null;

  if (resumeGuardMod?.isResumeRequestAllowed) {
    initResumeTrigger(resumeGuardMod.isResumeRequestAllowed);
  }
  if (contactMod?.sendEmail) {
    window.sendEmail = contactMod.sendEmail;
  }
  window.requestResume = async (triggerEl = null, options = {}) => {
    const { requestResume } = await loadResumeModule();
    return requestResume(triggerEl, options);
  };

  try {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

if (isMaintenanceMode()) {
  void onDomReady(() => {
    const maintenanceView = document.getElementById("maintenance-view");
    if (maintenanceView) {
      maintenanceView.hidden = false;
      maintenanceView.inert = false;
    }
    document.querySelectorAll("#maintenance-view img[src]").forEach((img) => {
      void cacheImageElement(img);
    });
    document.querySelectorAll('link[rel*="icon"][href]').forEach((link) => {
      const href = link.dataset?.originalHref || link.getAttribute("href");
      if (href) {
        void cacheAssetUrl(href);
      }
      for (const variantHref of [link.dataset?.faviconDark, link.dataset?.faviconLight]) {
        if (variantHref && variantHref !== href) {
          void cacheAssetUrl(variantHref);
        }
      }
    });
  });
} else {
  void onDomReady(() => {
    const maintenanceView = document.getElementById("maintenance-view");
    if (maintenanceView) {
      maintenanceView.hidden = true;
      maintenanceView.inert = true;
    }
    void initPortfolio();
    void cacheAllDocumentAssets(document);
  });
}
