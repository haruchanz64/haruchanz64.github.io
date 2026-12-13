import { closeDialogAnimated, wireModalDialog } from "./dialog-utils.js";

/**
 * Opens the `@haruchanz64` origin modal `<dialog>` when clicking any `.haru-trigger` button.
 * Uses event delegation on `document` so triggers in both `#hero` and `#about`
 * work reliably even after locale switches replace `about.p1Html`.
 */
function initAboutHandleModal() {
  const modal = document.getElementById("haru-origin-modal");
  if (!modal || typeof modal.showModal !== "function") return;

  const closeBtn = modal.querySelector(".haru-modal-close");

  const syncExpandedState = () => {
    const expanded = String(modal.open);
    for (const trigger of document.querySelectorAll(".haru-trigger")) {
      trigger.setAttribute("aria-expanded", expanded);
    }
  };

  const openModal = () => {
    if (modal.open) return;
    modal.removeAttribute("data-closing");
    modal.showModal();
    syncExpandedState();
  };

  const closeModal = () => {
    void closeDialogAnimated(modal);
  };

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.(".haru-trigger");
    if (trigger) {
      openModal();
    }
  });

  closeBtn?.addEventListener("click", closeModal);
  modal.addEventListener("close", () => {
    modal.returnValue = "";
    modal.removeAttribute("data-closing");
    syncExpandedState();
  });

  wireModalDialog(modal, closeModal);
}

initAboutHandleModal();
