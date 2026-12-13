import { onDomReady, setButtonLoading } from "../core/dom.js";
import { i18nReady, t } from "../core/i18n.js";
import { detectSpam, recordSubmissionTime } from "./spam-detector.js";

const REQUEST_TIMEOUT_MS = 15000;
const TOAST_AUTO_HIDE_MS = 6000;
const TURNSTILE_ONLOAD_CALLBACK = "haruOnTurnstileLoad";
const TURNSTILE_SCRIPT_URL = `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=${TURNSTILE_ONLOAD_CALLBACK}`;

const CUSTOM_OPTION_VALUE = "__custom__";
const FREELANCE_SUBJECT_VALUE = "Freelance / Project Inquiry";
const JOB_SUBJECT_VALUE = "Job Opportunity / Interview";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_COMPANY_LENGTH = 120;
const MAX_ROLE_LENGTH = 120;
const MAX_REFERENCE_URL_LENGTH = 300;
const MAX_BUDGET_LENGTH = 60;
const MAX_TIMELINE_LENGTH = 60;

const SUBJECT_LOCALE_KEYS = {
  "Freelance / Project Inquiry": "contact.form.subjects.freelance",
  "Job Opportunity / Interview": "contact.form.subjects.job",
  "Software / Teaching Collaboration": "contact.form.subjects.collab",
  "General Question": "contact.form.subjects.general",
};

const BUDGET_LOCALE_KEYS = {
  "Under $500": "contact.form.budgets.under500",
  "$500 – $2,000": "contact.form.budgets.500to2000",
  "$2,000 – $5,000": "contact.form.budgets.2000to5000",
  "$5,000+": "contact.form.budgets.over5000",
  "Not sure yet": "contact.form.budgets.unsure",
};

const TIMELINE_LOCALE_KEYS = {
  ASAP: "contact.form.timelines.asap",
  "1–3 months": "contact.form.timelines.oneToThree",
  "3+ months": "contact.form.timelines.threePlus",
  Flexible: "contact.form.timelines.flexible",
};

const ROLE_LOCALE_KEYS = {
  "Gameplay Programmer": "contact.workbench.rolePresets.gameplay",
  "Tools Programmer": "contact.workbench.rolePresets.tools",
  "Gameplay & Tools Programmer": "contact.workbench.rolePresets.gameplayTools",
  "Unity Systems Engineer": "contact.workbench.rolePresets.systems",
};

const pageLoadedAt = Date.now();
let firstInteractionAt = null;
let hasInteracted = false;
let toastTimer = null;
let turnstileActive = false;
let turnstileLoadStarted = false;
let turnstileWidgetId = null;
let turnstileToken = "";
let triggerTurnstileLoad = null;

const workbenchState = {
  selectedSubject: "",
  selectedBudget: "",
  selectedTimeline: "",
  selectedRolePreset: "",
  companyOpen: false,
  referenceUrlOpen: false,
  sent: false,
};

function showToast(toast, message, type) {
  if (!toast) return;
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }

  toast.textContent = message;
  toast.classList.remove("success", "error");
  if (type) {
    toast.classList.add(type);
  }

  if (type === "success") {
    toastTimer = setTimeout(() => {
      toast.textContent = "";
      toast.classList.remove("success", "error");
      toastTimer = null;
    }, TOAST_AUTO_HIDE_MS);
  }
}

/**
 * Check whether a string is a valid http:// or https:// URL.
 * @param {string} value
 * @returns {boolean}
 */
export function isValidHttpUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

/**
 * Validate contact inquiry field values and return localized message keys for invalid fields.
 * @param {{
 *   name: string,
 *   email: string,
 *   company?: string,
 *   referenceUrl?: string,
 *   selectedSubject: string,
 *   customSubject: string,
 *   selectedBudget?: string,
 *   customBudget?: string,
 *   selectedTimeline?: string,
 *   customTimeline?: string,
 *   role?: string,
 *   message: string,
 * }} fields
 * @returns {Array<{ field: "name" | "email" | "company" | "referenceUrl" | "subjectSelect" | "subjectCustom" | "budgetCustom" | "timelineCustom" | "role" | "message", messageKey: string }>}
 */
export function validateContactFields({
  name,
  email,
  company = "",
  referenceUrl = "",
  selectedSubject,
  customSubject,
  selectedBudget = "",
  customBudget = "",
  selectedTimeline = "",
  customTimeline = "",
  role = "",
  message,
}) {
  const errors = [];

  if (!name.trim()) {
    errors.push({ field: "name", messageKey: "contact.toast.enterName" });
  }
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.push({ field: "email", messageKey: "contact.toast.invalidEmail" });
  }
  if (company.trim().length > MAX_COMPANY_LENGTH) {
    errors.push({ field: "company", messageKey: "contact.toast.fieldTooLong" });
  }
  const trimmedReferenceUrl = referenceUrl.trim();
  if (trimmedReferenceUrl) {
    if (trimmedReferenceUrl.length > MAX_REFERENCE_URL_LENGTH) {
      errors.push({ field: "referenceUrl", messageKey: "contact.toast.fieldTooLong" });
    } else if (!isValidHttpUrl(trimmedReferenceUrl)) {
      errors.push({ field: "referenceUrl", messageKey: "contact.toast.invalidUrl" });
    }
  }
  if (!selectedSubject) {
    errors.push({ field: "subjectSelect", messageKey: "contact.toast.selectSubject" });
  } else if (selectedSubject === CUSTOM_OPTION_VALUE && !customSubject.trim()) {
    errors.push({ field: "subjectCustom", messageKey: "contact.toast.enterCustomSubject" });
  }
  if (selectedSubject === FREELANCE_SUBJECT_VALUE) {
    if (selectedBudget === CUSTOM_OPTION_VALUE) {
      const trimmedBudget = customBudget.trim();
      if (!trimmedBudget) {
        errors.push({ field: "budgetCustom", messageKey: "contact.toast.enterCustomBudget" });
      } else if (trimmedBudget.length > MAX_BUDGET_LENGTH) {
        errors.push({ field: "budgetCustom", messageKey: "contact.toast.fieldTooLong" });
      }
    }
    if (selectedTimeline === CUSTOM_OPTION_VALUE) {
      const trimmedTimeline = customTimeline.trim();
      if (!trimmedTimeline) {
        errors.push({ field: "timelineCustom", messageKey: "contact.toast.enterCustomTimeline" });
      } else if (trimmedTimeline.length > MAX_TIMELINE_LENGTH) {
        errors.push({ field: "timelineCustom", messageKey: "contact.toast.fieldTooLong" });
      }
    }
  }
  if (role.trim().length > MAX_ROLE_LENGTH) {
    errors.push({ field: "role", messageKey: "contact.toast.fieldTooLong" });
  }
  if (!message.trim()) {
    errors.push({ field: "message", messageKey: "contact.toast.enterMessage" });
  }

  return errors;
}

/**
 * Resolve final string values for subject, budget, timeline, and role from interactive selections.
 * @param {{
 *   selectedSubject: string,
 *   customSubject?: string,
 *   selectedBudget?: string,
 *   customBudget?: string,
 *   selectedTimeline?: string,
 *   customTimeline?: string,
 *   selectedRolePreset?: string,
 *   customRole?: string,
 * }} state
 * @returns {{ subject: string, budget: string, timeline: string, role: string }}
 */
export function resolveContactSelection({
  selectedSubject,
  customSubject = "",
  selectedBudget = "",
  customBudget = "",
  selectedTimeline = "",
  customTimeline = "",
  selectedRolePreset = "",
  customRole = "",
}) {
  const subject =
    selectedSubject === CUSTOM_OPTION_VALUE ? customSubject.trim() : selectedSubject.trim();

  const budget =
    selectedSubject === FREELANCE_SUBJECT_VALUE
      ? (selectedBudget === CUSTOM_OPTION_VALUE ? customBudget : selectedBudget).trim()
      : "";

  const timeline =
    selectedSubject === FREELANCE_SUBJECT_VALUE
      ? (selectedTimeline === CUSTOM_OPTION_VALUE ? customTimeline : selectedTimeline).trim()
      : "";

  const role =
    selectedSubject === JOB_SUBJECT_VALUE
      ? (selectedRolePreset === CUSTOM_OPTION_VALUE ? customRole : selectedRolePreset).trim()
      : "";

  return { subject, budget, timeline, role };
}

/**
 * Format the plain-text email preview matching the Worker payload format.
 * @param {{
 *   name?: string,
 *   email?: string,
 *   company?: string,
 *   role?: string,
 *   referenceUrl?: string,
 *   budget?: string,
 *   timeline?: string,
 *   subject?: string,
 *   message?: string,
 * }} fields
 * @returns {string}
 */
export function formatEmailPreview({
  name = "",
  email = "",
  company = "",
  role = "",
  referenceUrl = "",
  budget = "",
  timeline = "",
  subject = "",
  message = "",
}) {
  const lines = [`Name: ${name.trim() || "(required)"}`, `Email: ${email.trim() || "(required)"}`];
  if (company.trim()) lines.push(`Company / Organization: ${company.trim()}`);
  if (role.trim()) lines.push(`Role / Position: ${role.trim()}`);
  if (referenceUrl.trim()) lines.push(`Reference Link: ${referenceUrl.trim()}`);
  if (budget.trim()) lines.push(`Estimated Budget: ${budget.trim()}`);
  if (timeline.trim()) lines.push(`Timeline: ${timeline.trim()}`);
  lines.push(`Subject: ${subject.trim() || "(topic)"}`, "", message.trim() || "(your note)");
  return lines.join("\n");
}

function getErrorEl(fieldEl) {
  const errorId = fieldEl?.getAttribute?.("aria-describedby");
  return errorId ? document.getElementById(errorId) : null;
}

function setFieldError(fieldEl, message) {
  if (!fieldEl) return;
  fieldEl.setAttribute("aria-invalid", "true");
  fieldEl.closest?.(".form-field")?.classList.add("is-invalid");
  const errorEl = getErrorEl(fieldEl);
  if (errorEl) {
    errorEl.textContent = message;
  }
}

function clearFieldError(fieldEl) {
  if (!fieldEl) return;
  fieldEl.removeAttribute("aria-invalid");
  const wrapper = fieldEl.closest?.(".form-field");
  if (wrapper && !wrapper.querySelector?.('[aria-invalid="true"]')) {
    wrapper.classList.remove("is-invalid");
  }
  const errorEl = getErrorEl(fieldEl);
  if (errorEl) {
    errorEl.textContent = "";
  }
}

function clearAllFieldErrors(container) {
  if (!container) return;
  container.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
    el.removeAttribute("aria-invalid");
  });
  container.querySelectorAll(".form-field.is-invalid").forEach((el) => {
    el.classList.remove("is-invalid");
  });
  container.querySelectorAll(".form-error").forEach((el) => {
    el.textContent = "";
  });
}

function getTurnstileSiteKey(widgetEl) {
  const attrKey = widgetEl?.dataset?.sitekey?.trim() || "";
  if (attrKey) return attrKey;
  if (typeof import.meta !== "undefined" && import.meta.env?.VITE_TURNSTILE_SITE_KEY) {
    return String(import.meta.env.VITE_TURNSTILE_SITE_KEY).trim();
  }
  return "";
}

function setTurnstileError(message) {
  const errorEl = document.getElementById("turnstile-error");
  if (errorEl) {
    errorEl.textContent = message;
  }
}

function resetTurnstileWidget() {
  turnstileToken = "";
  document.getElementById("turnstile-wrapper")?.classList.remove("is-interactive");
  if (turnstileWidgetId !== null && typeof window !== "undefined" && window.turnstile?.reset) {
    try {
      window.turnstile.reset(turnstileWidgetId);
    } catch {
      // Ignore widget reset errors if Turnstile has not finished initializing.
    }
  }
}

function initTurnstile() {
  const wrapper = document.getElementById("turnstile-wrapper");
  const widgetEl = document.getElementById("turnstile-widget");
  if (!wrapper || !widgetEl) return;

  const siteKey = getTurnstileSiteKey(widgetEl);
  if (!siteKey) return;

  turnstileActive = true;

  const workbench = document.getElementById("contact-workbench");
  const observeTarget = document.getElementById("contact") || workbench || wrapper;
  let observer = null;

  const renderWidget = () => {
    if (!window.turnstile?.render || turnstileWidgetId !== null) return;
    const isLight = document.documentElement.classList.contains("light-theme");
    turnstileWidgetId = window.turnstile.render(widgetEl, {
      sitekey: siteKey,
      theme: isLight ? "light" : "dark",
      appearance: "interaction-only",
      "before-interactive-callback"() {
        wrapper.classList.add("is-interactive");
      },
      "after-interactive-callback"() {
        wrapper.classList.remove("is-interactive");
      },
      callback(token) {
        turnstileToken = token || "";
        wrapper.classList.remove("is-interactive");
        setTurnstileError("");
      },
      "expired-callback"() {
        turnstileToken = "";
      },
      "error-callback"() {
        turnstileToken = "";
      },
    });
  };

  const attachInteractionTriggers = () => {
    workbench?.addEventListener("focusin", loadTurnstile);
    workbench?.addEventListener("pointerdown", loadTurnstile);
  };

  const cleanupTriggers = () => {
    observer?.disconnect();
    observer = null;
    workbench?.removeEventListener("focusin", loadTurnstile);
    workbench?.removeEventListener("pointerdown", loadTurnstile);
  };

  function loadTurnstile() {
    if (turnstileLoadStarted) return;
    turnstileLoadStarted = true;
    cleanupTriggers();
    wrapper.hidden = false;

    if (window.turnstile?.render) {
      renderWidget();
      return;
    }

    window[TURNSTILE_ONLOAD_CALLBACK] = renderWidget;

    if (!document.querySelector(`script[src="${TURNSTILE_SCRIPT_URL}"]`)) {
      const script = document.createElement("script");
      script.src = TURNSTILE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.addEventListener("error", () => {
        script.remove();
        turnstileLoadStarted = false;
        attachInteractionTriggers();
      });
      document.head.appendChild(script);
    }
  }

  triggerTurnstileLoad = loadTurnstile;

  if (typeof IntersectionObserver !== "function") {
    loadTurnstile();
    return;
  }

  attachInteractionTriggers();

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        loadTurnstile();
      }
    },
    { rootMargin: "200px 0px", threshold: 0 },
  );
  observer.observe(observeTarget);
}

function getElements() {
  return {
    workbench: document.getElementById("contact-workbench"),
    intentStage: document.getElementById("contact-intent-stage"),
    briefEmpty: document.getElementById("contact-brief-empty"),
    briefStage: document.getElementById("contact-brief-stage"),
    sentState: document.getElementById("contact-sent-state"),
    sentSummary: document.getElementById("contact-sent-summary"),
    anotherBtn: document.getElementById("contact-another-btn"),
    stepStatus: document.getElementById("contact-step-status"),
    resetBtn: document.getElementById("contact-reset-btn"),
    customSubjectWrap: document.getElementById("contact-custom-subject-wrap"),
    subjectCustom: document.getElementById("subject-custom"),
    freelanceFields: document.getElementById("freelance-fields"),
    budgetCustomWrap: document.getElementById("budget-custom-wrap"),
    budgetCustom: document.getElementById("budget-custom"),
    timelineCustomWrap: document.getElementById("timeline-custom-wrap"),
    timelineCustom: document.getElementById("timeline-custom"),
    jobFields: document.getElementById("job-fields"),
    roleCustomWrap: document.getElementById("role-custom-wrap"),
    role: document.getElementById("role"),
    name: document.getElementById("name"),
    email: document.getElementById("email"),
    toggleCompanyBtn: document.getElementById("toggle-company-btn"),
    companySlot: document.getElementById("company-slot"),
    company: document.getElementById("company"),
    toggleReferenceBtn: document.getElementById("toggle-reference-btn"),
    referenceUrlSlot: document.getElementById("reference-url-slot"),
    referenceUrl: document.getElementById("reference-url"),
    briefSummary: document.getElementById("contact-brief-summary"),
    message: document.getElementById("message"),
    counter: document.getElementById("message-char-count"),
    payloadOutput: document.getElementById("contact-payload-output"),
    payloadDetails: document.getElementById("contact-payload-preview"),
    submitBtn: document.getElementById("submit-btn"),
    toast: document.getElementById("form-toast"),
    botField: document.getElementById("contact-bot-field"),
  };
}

function localizeValue(value, keyMap, fallback = "") {
  if (!value) return fallback;
  const key = keyMap[value];
  return key ? t(key) : value;
}

function syncChipGroup(selector, datasetKey, activeValue) {
  document.querySelectorAll(selector).forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset[datasetKey] === activeValue));
  });
}

function updateLiveBriefAndPreview() {
  const els = getElements();
  if (!els.workbench) return;

  const { subject, budget, timeline, role } = resolveContactSelection({
    selectedSubject: workbenchState.selectedSubject,
    customSubject: els.subjectCustom?.value ?? "",
    selectedBudget: workbenchState.selectedBudget,
    customBudget: els.budgetCustom?.value ?? "",
    selectedTimeline: workbenchState.selectedTimeline,
    customTimeline: els.timelineCustom?.value ?? "",
    selectedRolePreset: workbenchState.selectedRolePreset,
    customRole: els.role?.value ?? "",
  });

  if (els.briefSummary) {
    const displaySubject =
      workbenchState.selectedSubject === CUSTOM_OPTION_VALUE
        ? subject || t("contact.workbench.topics.custom")
        : localizeValue(workbenchState.selectedSubject, SUBJECT_LOCALE_KEYS);

    const displayBudget =
      workbenchState.selectedBudget === CUSTOM_OPTION_VALUE
        ? budget
        : localizeValue(workbenchState.selectedBudget, BUDGET_LOCALE_KEYS);

    const displayTimeline =
      workbenchState.selectedTimeline === CUSTOM_OPTION_VALUE
        ? timeline
        : localizeValue(workbenchState.selectedTimeline, TIMELINE_LOCALE_KEYS);

    const displayRole =
      workbenchState.selectedRolePreset === CUSTOM_OPTION_VALUE
        ? role
        : localizeValue(workbenchState.selectedRolePreset, ROLE_LOCALE_KEYS);

    let summaryText = t("contact.workbench.summaryBase", { subject: displaySubject });
    if (workbenchState.selectedSubject === JOB_SUBJECT_VALUE && displayRole) {
      summaryText = t("contact.workbench.summaryRole", {
        subject: displaySubject,
        role: displayRole,
      });
    } else if (workbenchState.selectedSubject === FREELANCE_SUBJECT_VALUE) {
      if (displayBudget && displayTimeline) {
        summaryText = t("contact.workbench.summaryFreelanceBoth", {
          subject: displaySubject,
          budget: displayBudget,
          timeline: displayTimeline,
        });
      } else if (displayBudget) {
        summaryText = t("contact.workbench.summaryFreelanceBudget", {
          subject: displaySubject,
          budget: displayBudget,
        });
      } else if (displayTimeline) {
        summaryText = t("contact.workbench.summaryFreelanceTimeline", {
          subject: displaySubject,
          timeline: displayTimeline,
        });
      }
    }
    els.briefSummary.textContent = summaryText;
  }

  if (els.payloadOutput) {
    els.payloadOutput.textContent = formatEmailPreview({
      name: els.name?.value ?? "",
      email: els.email?.value ?? "",
      company: workbenchState.companyOpen ? (els.company?.value ?? "") : "",
      role,
      referenceUrl: workbenchState.referenceUrlOpen ? (els.referenceUrl?.value ?? "") : "",
      budget,
      timeline,
      subject,
      message: els.message?.value ?? "",
    });
  }
}

function syncWorkbenchUI({ focusTarget = null } = {}) {
  const els = getElements();
  if (!els.workbench) return;

  const hasIntent = Boolean(workbenchState.selectedSubject);
  const isCustomSubject = workbenchState.selectedSubject === CUSTOM_OPTION_VALUE;
  const isFreelance = workbenchState.selectedSubject === FREELANCE_SUBJECT_VALUE;
  const isJob = workbenchState.selectedSubject === JOB_SUBJECT_VALUE;

  syncChipGroup("[data-intent-option]", "intentOption", workbenchState.selectedSubject);
  syncChipGroup("[data-budget-option]", "budgetOption", workbenchState.selectedBudget);
  syncChipGroup("[data-timeline-option]", "timelineOption", workbenchState.selectedTimeline);
  syncChipGroup("[data-role-option]", "roleOption", workbenchState.selectedRolePreset);

  if (els.intentStage) {
    els.intentStage.hidden = workbenchState.sent;
  }
  if (els.briefEmpty) {
    els.briefEmpty.hidden = workbenchState.sent || hasIntent;
  }
  if (els.briefStage) {
    els.briefStage.hidden = workbenchState.sent || !hasIntent;
  }
  if (els.sentState) {
    els.sentState.hidden = !workbenchState.sent;
  }
  if (els.resetBtn) {
    els.resetBtn.hidden = workbenchState.sent || !hasIntent;
  }
  if (els.stepStatus) {
    const statusKey = workbenchState.sent
      ? "contact.workbench.statusSent"
      : hasIntent
        ? "contact.workbench.statusReady"
        : "contact.workbench.statusChoose";
    els.stepStatus.textContent = t(statusKey);
  }

  if (els.customSubjectWrap) {
    els.customSubjectWrap.hidden = !isCustomSubject;
    if (!isCustomSubject && els.subjectCustom) {
      els.subjectCustom.value = "";
      clearFieldError(els.subjectCustom);
    }
  }

  if (els.freelanceFields) {
    els.freelanceFields.hidden = !isFreelance;
    if (!isFreelance) {
      workbenchState.selectedBudget = "";
      workbenchState.selectedTimeline = "";
      if (els.budgetCustom) {
        els.budgetCustom.value = "";
        clearFieldError(els.budgetCustom);
      }
      if (els.timelineCustom) {
        els.timelineCustom.value = "";
        clearFieldError(els.timelineCustom);
      }
    }
  }

  if (els.budgetCustomWrap) {
    const showCustomBudget = isFreelance && workbenchState.selectedBudget === CUSTOM_OPTION_VALUE;
    els.budgetCustomWrap.hidden = !showCustomBudget;
    if (!showCustomBudget && els.budgetCustom) {
      els.budgetCustom.value = "";
      clearFieldError(els.budgetCustom);
    }
  }

  if (els.timelineCustomWrap) {
    const showCustomTimeline =
      isFreelance && workbenchState.selectedTimeline === CUSTOM_OPTION_VALUE;
    els.timelineCustomWrap.hidden = !showCustomTimeline;
    if (!showCustomTimeline && els.timelineCustom) {
      els.timelineCustom.value = "";
      clearFieldError(els.timelineCustom);
    }
  }

  if (els.jobFields) {
    els.jobFields.hidden = !isJob;
    if (!isJob) {
      workbenchState.selectedRolePreset = "";
      if (els.role) {
        els.role.value = "";
        clearFieldError(els.role);
      }
    }
  }

  if (els.roleCustomWrap) {
    const showCustomRole = isJob && workbenchState.selectedRolePreset === CUSTOM_OPTION_VALUE;
    els.roleCustomWrap.hidden = !showCustomRole;
    if (!showCustomRole && els.role) {
      els.role.value = "";
      clearFieldError(els.role);
    }
  }

  if (els.toggleCompanyBtn && els.companySlot) {
    els.toggleCompanyBtn.setAttribute("aria-expanded", String(workbenchState.companyOpen));
    els.companySlot.hidden = !workbenchState.companyOpen;
    if (!workbenchState.companyOpen && els.company) {
      els.company.value = "";
      clearFieldError(els.company);
    }
  }

  if (els.toggleReferenceBtn && els.referenceUrlSlot) {
    els.toggleReferenceBtn.setAttribute("aria-expanded", String(workbenchState.referenceUrlOpen));
    els.referenceUrlSlot.hidden = !workbenchState.referenceUrlOpen;
    if (!workbenchState.referenceUrlOpen && els.referenceUrl) {
      els.referenceUrl.value = "";
      clearFieldError(els.referenceUrl);
    }
  }

  updateLiveBriefAndPreview();

  if (focusTarget) {
    focusTarget.focus();
  }
}

function resetWorkbenchState({ focusIntent = false } = {}) {
  const els = getElements();
  workbenchState.selectedSubject = "";
  workbenchState.selectedBudget = "";
  workbenchState.selectedTimeline = "";
  workbenchState.selectedRolePreset = "";
  workbenchState.companyOpen = false;
  workbenchState.referenceUrlOpen = false;
  workbenchState.sent = false;
  firstInteractionAt = null;
  hasInteracted = false;

  for (const inputEl of [
    els.name,
    els.email,
    els.company,
    els.referenceUrl,
    els.subjectCustom,
    els.budgetCustom,
    els.timelineCustom,
    els.role,
    els.message,
  ]) {
    if (inputEl) inputEl.value = "";
  }

  if (els.payloadDetails) {
    els.payloadDetails.open = false;
  }

  clearAllFieldErrors(els.workbench);
  showToast(els.toast, "", "");
  setTurnstileError("");

  if (els.counter && els.message) {
    const maxLen = els.message.getAttribute("maxlength") || "1000";
    els.counter.textContent = `0 / ${maxLen}`;
  }

  resetTurnstileWidget();
  const firstIntentBtn = focusIntent ? document.querySelector("[data-intent-option]") : null;
  syncWorkbenchUI({ focusTarget: firstIntentBtn });
}

function initFormControls() {
  const els = getElements();
  if (!els.workbench) return;

  const markInteraction = (event) => {
    if (event?.target?.name === "bot-field") return;
    if (!hasInteracted) {
      hasInteracted = true;
      firstInteractionAt = Date.now();
    }
  };

  els.workbench.addEventListener("focusin", markInteraction);
  els.workbench.addEventListener("input", markInteraction);
  els.workbench.addEventListener("pointerdown", markInteraction);

  if (els.message && els.counter) {
    const maxLen = els.message.getAttribute("maxlength") || "1000";
    const updateCounter = () => {
      els.counter.textContent = `${els.message.value.length} / ${maxLen}`;
    };
    els.message.addEventListener("input", updateCounter);
    updateCounter();
  }

  document.querySelectorAll("[data-intent-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      markInteraction();
      const option = btn.dataset.intentOption || "";
      workbenchState.selectedSubject = option;
      workbenchState.sent = false;
      clearFieldError(els.subjectCustom);
      showToast(els.toast, "", "");
      syncWorkbenchUI({
        focusTarget: option === CUSTOM_OPTION_VALUE ? els.subjectCustom : null,
      });
    });
  });

  document.querySelectorAll("[data-budget-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      markInteraction();
      const option = btn.dataset.budgetOption || "";
      const isDeselect = workbenchState.selectedBudget === option;
      workbenchState.selectedBudget = isDeselect ? "" : option;
      clearFieldError(els.budgetCustom);
      syncWorkbenchUI({
        focusTarget: !isDeselect && option === CUSTOM_OPTION_VALUE ? els.budgetCustom : null,
      });
    });
  });

  document.querySelectorAll("[data-timeline-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      markInteraction();
      const option = btn.dataset.timelineOption || "";
      const isDeselect = workbenchState.selectedTimeline === option;
      workbenchState.selectedTimeline = isDeselect ? "" : option;
      clearFieldError(els.timelineCustom);
      syncWorkbenchUI({
        focusTarget: !isDeselect && option === CUSTOM_OPTION_VALUE ? els.timelineCustom : null,
      });
    });
  });

  document.querySelectorAll("[data-role-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      markInteraction();
      const option = btn.dataset.roleOption || "";
      const isDeselect = workbenchState.selectedRolePreset === option;
      workbenchState.selectedRolePreset = isDeselect ? "" : option;
      clearFieldError(els.role);
      syncWorkbenchUI({
        focusTarget: !isDeselect && option === CUSTOM_OPTION_VALUE ? els.role : null,
      });
    });
  });

  els.toggleCompanyBtn?.addEventListener("click", () => {
    markInteraction();
    workbenchState.companyOpen = !workbenchState.companyOpen;
    syncWorkbenchUI({ focusTarget: workbenchState.companyOpen ? els.company : null });
  });

  els.toggleReferenceBtn?.addEventListener("click", () => {
    markInteraction();
    workbenchState.referenceUrlOpen = !workbenchState.referenceUrlOpen;
    syncWorkbenchUI({ focusTarget: workbenchState.referenceUrlOpen ? els.referenceUrl : null });
  });

  els.resetBtn?.addEventListener("click", () => {
    resetWorkbenchState({ focusIntent: true });
  });

  els.anotherBtn?.addEventListener("click", () => {
    resetWorkbenchState({ focusIntent: true });
  });

  for (const fieldEl of [
    els.name,
    els.email,
    els.company,
    els.referenceUrl,
    els.subjectCustom,
    els.budgetCustom,
    els.timelineCustom,
    els.role,
    els.message,
  ]) {
    fieldEl?.addEventListener("input", () => {
      clearFieldError(fieldEl);
      updateLiveBriefAndPreview();
    });
  }

  els.submitBtn?.addEventListener("click", sendEmail);

  syncWorkbenchUI();
  void i18nReady.then(() => {
    syncWorkbenchUI();
  });
  initTurnstile();
}

void onDomReady(initFormControls);

/**
 * Handles contact inquiry submission via /api/contact with inline validation, timeout, and accessible feedback.
 * @param {Event} [e]
 */
export async function sendEmail(e) {
  e?.preventDefault?.();

  const els = getElements();
  const btn = els.submitBtn;
  const toast = els.toast;

  if (!els.workbench || !btn || !toast || btn.disabled) {
    return;
  }

  const customRoleValue =
    workbenchState.selectedRolePreset === CUSTOM_OPTION_VALUE
      ? (els.role?.value ?? "")
      : workbenchState.selectedRolePreset;

  const fieldElements = {
    name: els.name,
    email: els.email,
    company: els.company,
    referenceUrl: els.referenceUrl,
    subjectSelect: document.querySelector("[data-intent-option]"),
    subjectCustom: els.subjectCustom,
    budgetCustom: els.budgetCustom,
    timelineCustom: els.timelineCustom,
    role: els.role,
    message: els.message,
  };

  clearAllFieldErrors(els.workbench);

  const validationErrors = validateContactFields({
    name: els.name?.value ?? "",
    email: els.email?.value ?? "",
    company: workbenchState.companyOpen ? (els.company?.value ?? "") : "",
    referenceUrl: workbenchState.referenceUrlOpen ? (els.referenceUrl?.value ?? "") : "",
    selectedSubject: workbenchState.selectedSubject,
    customSubject: els.subjectCustom?.value ?? "",
    selectedBudget: workbenchState.selectedBudget,
    customBudget: els.budgetCustom?.value ?? "",
    selectedTimeline: workbenchState.selectedTimeline,
    customTimeline: els.timelineCustom?.value ?? "",
    role: customRoleValue,
    message: els.message?.value ?? "",
  });

  if (validationErrors.length > 0) {
    const firstMsg = t(validationErrors[0].messageKey);
    showToast(toast, firstMsg, "error");
    for (const { field, messageKey } of validationErrors) {
      setFieldError(fieldElements[field], t(messageKey));
    }
    fieldElements[validationErrors[0].field]?.focus();
    return;
  }

  const turnstileResponseField = els.workbench.querySelector('input[name="cf-turnstile-response"]');
  const resolvedTurnstileToken = turnstileToken || turnstileResponseField?.value?.trim() || "";
  if (turnstileActive && !resolvedTurnstileToken) {
    triggerTurnstileLoad?.();
    const turnstileMsg = t("contact.toast.turnstileRequired");
    showToast(toast, turnstileMsg, "error");
    setTurnstileError(turnstileMsg);
    document.getElementById("turnstile-wrapper")?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
    return;
  }

  const name = (els.name?.value ?? "").trim();
  const email = (els.email?.value ?? "").trim();
  const company = workbenchState.companyOpen ? (els.company?.value ?? "").trim() : "";
  const referenceUrl = workbenchState.referenceUrlOpen
    ? (els.referenceUrl?.value ?? "").trim()
    : "";
  const message = (els.message?.value ?? "").trim();
  const { subject, budget, timeline, role } = resolveContactSelection({
    selectedSubject: workbenchState.selectedSubject,
    customSubject: els.subjectCustom?.value ?? "",
    selectedBudget: workbenchState.selectedBudget,
    customBudget: els.budgetCustom?.value ?? "",
    selectedTimeline: workbenchState.selectedTimeline,
    customTimeline: els.timelineCustom?.value ?? "",
    selectedRolePreset: workbenchState.selectedRolePreset,
    customRole: els.role?.value ?? "",
  });

  const honeypot = els.botField ? els.botField.value : "";
  const spamCheck = detectSpam({
    honeypot,
    name,
    email,
    company,
    role,
    subject,
    message,
    timing: { pageLoadedAt, firstInteractionAt, hasInteracted },
    storage: window.localStorage,
  });

  if (spamCheck.blocked) {
    if (spamCheck.silent) {
      workbenchState.sent = true;
      if (els.sentSummary) {
        els.sentSummary.textContent = t("contact.workbench.sentSummary", { name, subject });
      }
      syncWorkbenchUI({ focusTarget: els.anotherBtn });
    } else {
      showToast(toast, spamCheck.userMessage, "error");
    }
    return;
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    showToast(toast, t("contact.toast.offline"), "error");
    return;
  }

  // Vite dev server returns 200 OK for POST without processing the Worker endpoint.
  if (import.meta.env.DEV && window.location.port !== "8787") {
    showToast(toast, t("contact.toast.devMode"), "error");
    return;
  }

  showToast(toast, "", "");
  setButtonLoading(btn, true);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const payload = new URLSearchParams();
    payload.set("name", name);
    payload.set("email", email);
    payload.set("subject", subject);
    payload.set("message", message);
    if (honeypot) payload.set("bot-field", honeypot);

    for (const [key, val] of Object.entries({ company, referenceUrl, budget, timeline, role })) {
      if (val) {
        payload.set(key, val);
      }
    }

    if (resolvedTurnstileToken) {
      payload.set("cf-turnstile-response", resolvedTurnstileToken);
    }

    const contactEndpoint =
      window.location.hostname.endsWith(".workers.dev") || window.location.port === "8787"
        ? "/api/contact"
        : "https://haruchanz64-portfolio.haruchanz64.workers.dev/api/contact";

    const response = await fetch(contactEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: payload.toString(),
      signal: controller.signal,
    });

    if (!response.ok) {
      const statusError = new Error(`Request failed with status ${response.status}`);
      statusError.status = response.status;
      throw statusError;
    }

    recordSubmissionTime(window.localStorage);
    const displaySubject =
      workbenchState.selectedSubject === CUSTOM_OPTION_VALUE
        ? subject
        : localizeValue(workbenchState.selectedSubject, SUBJECT_LOCALE_KEYS, subject);
    if (els.sentSummary) {
      els.sentSummary.textContent = t("contact.workbench.sentSummary", {
        name,
        subject: displaySubject,
      });
    }
    resetWorkbenchState();
    workbenchState.sent = true;
    syncWorkbenchUI({ focusTarget: els.anotherBtn });
  } catch (err) {
    console.error("Contact inquiry submission error:", err);
    let errorMsg = t("contact.toast.genericError");

    if (err.name === "AbortError") {
      errorMsg = t("contact.toast.timeout");
    } else if (err.status === 403) {
      errorMsg = t("contact.toast.turnstileFailed");
      resetTurnstileWidget();
    } else if (err.status === 404 || err.status === 405) {
      errorMsg = t("contact.toast.endpointUnavailable", { status: err.status });
    } else if (err.status >= 500) {
      errorMsg = t("contact.toast.serverError", { status: err.status });
    }

    showToast(toast, errorMsg, "error");
    toast.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } finally {
    clearTimeout(timeoutId);
    setButtonLoading(btn, false);
  }
}
