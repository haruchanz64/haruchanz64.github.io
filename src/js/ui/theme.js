import { readCachedAssetDataUrl, readStorageItem, writeStorageItem } from "../core/cache.js";
import { onDomReady } from "../core/dom.js";

export const THEME_STORAGE_KEY = "theme";
export const THEME_TRANSITION_MS = 420;
export const DARK_FAVICON_HREF = "/res/favicon_dark.ico";
export const LIGHT_FAVICON_HREF = "/res/favicon_light.ico";

export function getSavedTheme(storage = typeof localStorage !== "undefined" ? localStorage : null) {
  const val = readStorageItem(THEME_STORAGE_KEY, storage);
  return val === "dark" || val === "light" ? val : null;
}

export function saveTheme(
  theme,
  storage = typeof localStorage !== "undefined" ? localStorage : null,
) {
  writeStorageItem(THEME_STORAGE_KEY, theme, storage);
}

function getThemeToggleButtons(doc) {
  if (!doc) return [];
  const buttons = new Set();
  const primary = doc.getElementById?.("theme-toggle");
  if (primary) buttons.add(primary);
  doc.querySelectorAll?.("[data-theme-toggle]")?.forEach((btn) => {
    buttons.add(btn);
  });
  return [...buttons];
}

export function applyThemeState(isDark, doc = typeof document !== "undefined" ? document : null) {
  if (!doc) return;
  const root = doc.documentElement;

  root?.classList?.toggle("light-theme", !isDark);
  if (root?.style) {
    root.style.colorScheme = isDark ? "dark" : "light";
  }

  doc.querySelectorAll?.(".github-card").forEach((card) => {
    card.src = isDark
      ? card.src.replace("theme=light", "theme=dark")
      : card.src.replace("theme=dark", "theme=light");
  });

  const fallbackFavicon = isDark ? DARK_FAVICON_HREF : LIGHT_FAVICON_HREF;
  doc.querySelectorAll?.('link[rel*="icon"]').forEach((link) => {
    const targetHref =
      (isDark ? link.dataset?.faviconDark : link.dataset?.faviconLight) || fallbackFavicon;
    if (link.dataset) {
      link.dataset.originalHref = targetHref;
    }
    const cachedHref = readCachedAssetDataUrl(targetHref);
    link.setAttribute?.("href", cachedHref || targetHref);
  });

  const nextLabel = isDark ? "Switch to light mode" : "Switch to dark mode";
  for (const toggleBtn of getThemeToggleButtons(doc)) {
    toggleBtn.setAttribute("aria-label", nextLabel);
    toggleBtn.setAttribute("title", nextLabel);
    toggleBtn.setAttribute("aria-pressed", String(!isDark));
  }
}

export function animateThemeSwitch(
  isDark,
  {
    doc = typeof document !== "undefined" ? document : null,
    win = typeof window !== "undefined" ? window : null,
    triggerEl = null,
  } = {},
) {
  if (!doc) return;

  const prefersReducedMotion =
    win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

  if (!prefersReducedMotion && typeof doc.startViewTransition === "function") {
    try {
      const vw = win?.innerWidth || 1280;
      const vh = win?.innerHeight || 800;
      const rect = triggerEl?.getBoundingClientRect?.();
      const x = rect ? rect.left + rect.width * 0.5 : vw * 0.5;
      const y = rect ? rect.top + rect.height * 0.5 : 0;
      const endRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

      const transition = doc.startViewTransition(() => {
        applyThemeState(isDark, doc);
      });

      if (transition?.ready && typeof doc.documentElement?.animate === "function") {
        void transition.ready
          .then(() => {
            doc.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: THEME_TRANSITION_MS,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              },
            );
          })
          .catch(() => {
            // Ignore aborted view transitions.
          });
      }
      return;
    } catch {
      // Fall back to standard CSS transition below.
    }
  }

  applyThemeState(isDark, doc);
}

export function initThemeToggle({
  doc = typeof document !== "undefined" ? document : null,
  win = typeof window !== "undefined" ? window : null,
  storage = typeof localStorage !== "undefined" ? localStorage : null,
} = {}) {
  if (!win || !doc) return;

  const saved = getSavedTheme(storage);
  let isDark = saved ? saved === "dark" : true;
  applyThemeState(isDark, doc);

  for (const toggleBtn of getThemeToggleButtons(doc)) {
    if (!toggleBtn.dataset.themeBound) {
      toggleBtn.dataset.themeBound = "true";
      toggleBtn.addEventListener("click", () => {
        isDark = !isDark;
        saveTheme(isDark ? "dark" : "light", storage);
        animateThemeSwitch(isDark, { doc, win, triggerEl: toggleBtn });
      });
    }
  }
}

if (typeof window !== "undefined") {
  window.initThemeToggle = initThemeToggle;
  void onDomReady(initThemeToggle);
}
