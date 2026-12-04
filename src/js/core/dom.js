/**
 * Run `callback` once the DOM is ready (or immediately if already parsed).
 * Returns a Promise resolving with `callback`'s return value.
 * @template T
 * @param {() => T | Promise<T>} callback
 * @returns {Promise<T | undefined>}
 */
export function onDomReady(callback) {
  if (typeof document === "undefined") {
    return Promise.resolve(undefined);
  }
  if (document.readyState === "loading") {
    return new Promise((resolve) => {
      document.addEventListener("DOMContentLoaded", () => resolve(callback()), {
        once: true,
      });
    });
  }
  return Promise.resolve(callback());
}

/**
 * Return true when maintenance mode is enabled on the document root (`data-maintenance="true"`).
 * @param {Document | null} [doc]
 * @returns {boolean}
 */
export function isMaintenanceMode(doc = typeof document !== "undefined" ? document : null) {
  return doc?.documentElement?.dataset?.maintenance === "true";
}

/**
 * Toggle disabled, `aria-busy`, and `.btn-text` / `.btn-spinner` visibility on a button.
 * @param {HTMLElement | null | undefined} button
 * @param {boolean} isLoading
 */
export function setButtonLoading(button, isLoading) {
  if (!button) return;
  const btnText = button.querySelector?.(".btn-text");
  const spinner = button.querySelector?.(".btn-spinner");

  button.disabled = isLoading;
  button.setAttribute?.("aria-busy", String(isLoading));
  if (btnText) btnText.style.display = isLoading ? "none" : "inline";
  if (spinner) spinner.style.display = isLoading ? "inline" : "none";
}

function getFocusableElements(container) {
  if (!container?.querySelectorAll) return [];
  const selectors =
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll(selectors)).filter(
    (el) => !el.hasAttribute("hidden") && el.offsetParent !== null,
  );
}

/**
 * Attach close-button, backdrop-click, Escape-key, and Tab focus-trap handlers to a modal overlay.
 * @param {{
 *   modal: HTMLElement,
 *   closeButton?: Element | null,
 *   isOpen: () => boolean,
 *   onClose: () => void,
 *   attachEscape?: boolean,
 * }} options
 */
export function bindModalDismiss({
  modal,
  closeButton = null,
  isOpen,
  onClose,
  attachEscape = true,
}) {
  closeButton?.addEventListener("click", onClose);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      onClose();
    }
  });
  modal.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !isOpen()) return;
    const focusable = getFocusableElements(modal);
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (
      event.shiftKey &&
      (document.activeElement === first || !modal.contains(document.activeElement))
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  if (attachEscape) {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        onClose();
      }
    });
  }
}
