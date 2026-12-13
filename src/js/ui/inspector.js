import { onDomReady } from "../core/dom.js";

const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Keeps the hero grid at the inspector's fully expanded height so collapsing or
 * expanding its sections never shifts the headline or the sections below.
 */
function initInspectorLayoutLock() {
  const aside = document.querySelector("#hero aside");
  const row = aside?.parentElement;
  if (!aside || !row) return;

  const sections = Array.from(aside.querySelectorAll(":scope > details"));
  const desktop = window.matchMedia?.(DESKTOP_QUERY);

  function lockHeight() {
    row.style.minHeight = "";
    if (!desktop?.matches) return;

    const wasOpen = sections.map((section) => section.open);
    let maxHeight = row.offsetHeight;
    for (const target of sections) {
      for (const section of sections) {
        section.open = section === target;
      }
      maxHeight = Math.max(maxHeight, row.offsetHeight);
    }
    sections.forEach((section, index) => {
      section.open = wasOpen[index];
    });
    row.style.minHeight = `${maxHeight}px`;
  }

  if (
    typeof HTMLDetailsElement !== "undefined" &&
    !Object.hasOwn(HTMLDetailsElement.prototype, "name")
  ) {
    for (const section of sections) {
      section.addEventListener("toggle", () => {
        if (!section.open) return;
        for (const other of sections) {
          if (other !== section && other.open) {
            other.open = false;
          }
        }
      });
    }
  }

  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    lockHeight();
  });
  document.fonts?.ready.then(lockHeight);
  lockHeight();
}

void onDomReady(initInspectorLayoutLock);
