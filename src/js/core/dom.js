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
