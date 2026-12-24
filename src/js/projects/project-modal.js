import { t } from "../core/i18n.js";
import { escapeHtml } from "../core/text.js";
import { openCaseStudyModal } from "../ui/case-study.js";
import { closeDialogAnimated, wireModalDialog } from "../ui/dialog-utils.js";
import { formatReleaseDate } from "./github-config.js";

let activeDialog = null;
let lastTriggerEl = null;

export function closeProjectModal({ restoreFocus = true } = {}) {
  if (!activeDialog) return;
  const dialog = activeDialog;
  const triggerToRestore = restoreFocus ? lastTriggerEl : null;

  if (dialog.open) {
    void closeDialogAnimated(dialog).then(() => {
      if (triggerToRestore && typeof triggerToRestore.focus === "function") {
        triggerToRestore.focus();
      }
    });
  } else {
    dialog.remove();
    activeDialog = null;
    lastTriggerEl = null;
  }
}

/**
 * Open a native modal `<dialog>` project breakdown for a Game Project or Unity Tool.
 * @param {{
 *   kind: "game" | "tool" | "featured",
 *   title: string,
 *   url: string,
 *   image?: string,
 *   role?: string,
 *   engine?: string,
 *   team?: string,
 *   focus?: string,
 *   summary?: string,
 *   highlights?: string[],
 *   stack?: string[],
 *   releasedAt?: string,
 *   caseStudyUrl?: string,
 * }} details
 * @param {HTMLElement | null} [triggerEl]
 */
export function openProjectModal(details, triggerEl = null) {
  if (typeof document === "undefined" || !details) return;

  if (activeDialog) {
    activeDialog.remove();
    activeDialog = null;
  }

  lastTriggerEl = triggerEl || document.activeElement;

  const isGame = details.kind === "game";
  const categoryLabel = isGame ? t("projects.gameProjects") : t("projects.systemsTools");
  const breakdownHeading = isGame
    ? t("projects.modal.designBreakdown")
    : t("projects.modal.technicalHighlights");
  const primaryCtaLabel = isGame
    ? t("projects.modal.playOnItch")
    : t("projects.modal.viewOnGithub");
  const closeLabel = t("projects.modal.close");

  const formattedRelease = details.releasedAt ? formatReleaseDate(details.releasedAt) : "";

  const metaRows = [
    details.role ? { label: t("projects.modal.role"), value: details.role } : null,
    details.engine ? { label: t("projects.modal.engine"), value: details.engine } : null,
    details.team ? { label: t("projects.modal.scope"), value: details.team } : null,
    formattedRelease ? { label: t("projects.modal.released"), value: formattedRelease } : null,
  ].filter(Boolean);

  const metaColsClass = metaRows.length === 4 ? "sm:grid-cols-2" : "sm:grid-cols-3";
  const metaHtml = metaRows.length
    ? `<dl class="grid grid-cols-1 ${metaColsClass} gap-3 py-3.5 border-y border-border/80 mb-5 m-0">
        ${metaRows
          .map(
            (row) => `<div>
              <dt class="font-mono text-xs text-text-muted mb-0.5">${escapeHtml(row.label)}</dt>
              <dd class="m-0 text-sm font-medium text-text-primary leading-[1.4]">${escapeHtml(row.value)}</dd>
            </div>`,
          )
          .join("")}
      </dl>`
    : "";

  const imageHtml = details.image
    ? `<img src="${escapeHtml(details.image)}" alt="${escapeHtml(details.title)}" width="640" height="360" class="w-full aspect-video object-cover rounded-[4px] mb-5 border border-border/60" />`
    : "";

  const highlightsHtml =
    Array.isArray(details.highlights) && details.highlights.length > 0
      ? `<div class="mb-5">
          <h3 class="font-mono text-xs text-text-muted font-medium mb-2.5">${escapeHtml(breakdownHeading)}</h3>
          <ul class="list-disc pl-5 m-0 flex flex-col gap-2 text-sm leading-[1.65] text-text-secondary text-justify [&_li::marker]:text-text-muted">
            ${details.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>`
      : "";

  const stackHtml =
    Array.isArray(details.stack) && details.stack.length > 0
      ? `<div class="mb-1">
          <h3 class="font-mono text-xs text-text-muted font-medium mb-1.5">${escapeHtml(t("projects.modal.techStack"))}</h3>
          <p class="m-0 font-mono text-xs leading-relaxed text-text-primary">${details.stack.map((item) => escapeHtml(item)).join(" · ")}</p>
        </div>`
      : "";

  const caseStudyBtnHtml = details.caseStudyUrl
    ? `<button type="button" class="project-modal-case-study w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-11 rounded-brand bg-transparent text-accent border border-accent px-4 py-2.5 font-display font-semibold text-[0.88rem] cursor-pointer transition-all duration-300 ease-in-out hover:bg-accent hover:text-accent-fg">${escapeHtml(t("education.items.0.caseStudy"))}</button>`
    : "";

  const archGuideUrl =
    !isGame && details.url && details.url.startsWith("https://github.com/")
      ? `${details.url.replace(/\/$/, "")}/blob/main/Documentation~/ARCHITECTURE.md`
      : "";
  const archGuideBtnHtml = archGuideUrl
    ? `<a href="${escapeHtml(archGuideUrl)}" target="_blank" rel="noopener noreferrer" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-11 rounded-brand bg-transparent text-accent border border-accent px-4 py-2.5 no-underline font-display font-semibold text-[0.88rem] transition-all duration-300 ease-in-out hover:bg-accent hover:text-accent-fg">Architecture Guide <span aria-hidden="true">&#8599;</span></a>`
    : "";

  const dialog = document.createElement("dialog");
  dialog.id = "project-detail-modal";
  dialog.setAttribute("closedby", "any");
  dialog.setAttribute("aria-labelledby", "project-modal-title");
  dialog.className =
    "workbench-dialog bg-card-bg text-text-primary border border-border rounded-brand w-[min(640px,calc(100vw-2rem))] max-w-none max-h-[calc(100dvh-2rem)] m-auto p-0 shadow-[0_16px_40px_rgba(0,0,0,0.22)] overflow-hidden";

  dialog.innerHTML = `
    <div class="flex flex-col max-h-[calc(100dvh-2rem)]">
      <div class="flex items-start justify-between gap-4 px-5 py-4 border-b border-border/80 shrink-0">
        <div class="min-w-0">
          <p class="m-0 mb-1 font-mono text-xs text-text-muted">${escapeHtml(categoryLabel)}${details.focus ? ` · ${escapeHtml(details.focus)}` : ""}</p>
          <h2 id="project-modal-title" class="m-0 text-lg font-display font-bold text-text-primary leading-[1.25]">${escapeHtml(details.title)}</h2>
        </div>
        <button
          type="button"
          autofocus
          class="project-modal-close inline-flex items-center justify-center size-11 bg-transparent border-none text-text-secondary text-[1.6rem] leading-none cursor-pointer rounded-[4px] transition-[color,background-color] duration-150 ease-in-out hover:text-text-primary hover:bg-bg-tertiary focus-visible:text-text-primary focus-visible:bg-bg-tertiary shrink-0"
          aria-label="${escapeHtml(closeLabel)}"
        >&times;</button>
      </div>
      <div class="px-5 py-5 text-left overflow-y-auto overscroll-contain">
        ${imageHtml}
        ${metaHtml}
        ${details.summary ? `<p class="mt-0 mb-5 text-sm leading-[1.7] text-text-secondary text-justify">${escapeHtml(details.summary)}</p>` : ""}
        ${highlightsHtml}
        ${stackHtml}
      </div>
      <div class="flex flex-wrap items-center justify-end gap-3 px-5 py-3.5 border-t border-border/80 shrink-0">
        ${caseStudyBtnHtml}
        ${archGuideBtnHtml}
        ${
          details.url
            ? `<a href="${escapeHtml(details.url)}" target="_blank" rel="noopener noreferrer" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-11 rounded-brand bg-accent text-accent-fg no-underline font-display font-semibold text-sm px-4 py-2.5 transition-colors duration-150 ease-in-out hover:bg-accent-secondary hover:text-bg-primary">${escapeHtml(primaryCtaLabel)} <span aria-hidden="true">&#8599;</span></a>`
            : ""
        }
      </div>
    </div>
  `;

  const closeBtn = dialog.querySelector(".project-modal-close");
  const caseStudyBtn = dialog.querySelector(".project-modal-case-study");

  closeBtn?.addEventListener("click", () => {
    void closeDialogAnimated(dialog);
  });

  if (caseStudyBtn && details.caseStudyUrl) {
    caseStudyBtn.addEventListener("click", () => {
      const originTrigger = lastTriggerEl;
      dialog.close();
      openCaseStudyModal(details.caseStudyUrl, originTrigger);
    });
  }

  dialog.addEventListener("close", () => {
    dialog.returnValue = "";
    if (activeDialog === dialog) {
      activeDialog = null;
      lastTriggerEl = null;
    }
    dialog.remove();
  });

  wireModalDialog(dialog, () => {
    void closeDialogAnimated(dialog);
  });

  document.body.appendChild(dialog);
  activeDialog = dialog;
  dialog.showModal();
}
