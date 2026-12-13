let supportsDisplayTransition;

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }

  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransition;
}

export function supportsTopLayerExit() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.CSS?.supports?.("overlay", "auto")) &&
    canTransitionDisplay()
  );
}

/**
 * Closes a native `<dialog>` with a top-layer exit animation fallback on browsers
 * that do not support `overlay` + discrete `display` transitions (e.g. Firefox/Safari).
 * @param {HTMLDialogElement} dialog
 */
export async function closeDialogAnimated(dialog) {
  if (!dialog?.open) return;

  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute("data-closing")) return;
    dialog.setAttribute("data-closing", "");
    const animations =
      typeof dialog.getAnimations === "function" ? dialog.getAnimations({ subtree: true }) : [];
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) return;
    dialog.removeAttribute("data-closing");
  }

  if (dialog.open) {
    dialog.close();
  }
}

/**
 * Attaches light-dismiss fallback (when `closedby` is unsupported) and animated
 * `cancel` interception to a modal `<dialog closedby="any">`.
 * @param {HTMLDialogElement} dialog
 * @param {() => void} [onDismiss]
 */
export function wireModalDialog(dialog, onDismiss = () => closeDialogAnimated(dialog)) {
  if (!dialog) return;

  if (
    typeof HTMLDialogElement !== "undefined" &&
    !("closedBy" in HTMLDialogElement.prototype) &&
    dialog.getAttribute("closedby") === "any"
  ) {
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (event) => {
      pressedOutside = isOutside(event);
    });
    dialog.addEventListener("pointerup", (event) => {
      if (pressedOutside && isOutside(event)) {
        pressedOutside = false;
        onDismiss();
      }
    });
  }

  dialog.addEventListener("cancel", (event) => {
    if (!supportsTopLayerExit() && event.cancelable) {
      event.preventDefault();
      onDismiss();
    }
  });
}
