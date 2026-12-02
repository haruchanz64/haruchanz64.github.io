import { bindModalDismiss } from "../core/dom.js";

/**
 * Opens the `@haruchanz64` origin modal when clicking any `.haru-trigger` button.
 * Uses event delegation on `document` so triggers in both `#hero` and `#about`
 * work reliably even after locale switches replace `about.p1Html`.
 */
function initAboutHandleModal() {
  const modal = document.getElementById("haru-origin-modal");
  if (!modal) return;

  const closeBtn = modal.querySelector(".haru-modal-close");
  let lastTrigger = null;

  const syncExpandedState = () => {
    const expanded = String(!modal.hidden);
    for (const trigger of document.querySelectorAll(".haru-trigger")) {
      trigger.setAttribute("aria-expanded", expanded);
    }
  };

  const openModal = (trigger) => {
    lastTrigger = trigger || null;
    modal.hidden = false;
    document.documentElement.classList.add("modal-open");
    syncExpandedState();
    closeBtn?.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove("modal-open");
    syncExpandedState();
    lastTrigger?.focus();
    lastTrigger = null;
  };

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.(".haru-trigger");
    if (trigger) {
      openModal(trigger);
    }
  });

  bindModalDismiss({
    modal,
    closeButton: closeBtn,
    isOpen: () => !modal.hidden,
    onClose: closeModal,
  });
}

initAboutHandleModal();
