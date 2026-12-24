import { onDomReady, setButtonLoading } from "../core/dom.js";

const REQUEST_TIMEOUT_MS = 15000;
const TOAST_AUTO_HIDE_MS = 6000;
const TURNSTILE_ONLOAD_CALLBACK = "haruOnTurnstileLoad";
const TURNSTILE_SCRIPT_URL = `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=${TURNSTILE_ONLOAD_CALLBACK}`;

const DEFAULT_SUBJECT = "Portfolio Message";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 160;
const MAX_MESSAGE_LENGTH = 1000;

let toastTimer = null;
let turnstileActive = false;
let turnstileLoadStarted = false;
let turnstileWidgetId = null;
let turnstileToken = "";
let triggerTurnstileLoad = null;

/**
 * Validate the 3-field contact form.
 * Returns an array of `{ field, message }` objects in form order.
 * @param {{ name?: string, email?: string, message?: string }} fields
 * @returns {Array<{ field: "name" | "email" | "message", message: string }>}
 */
export function validateContactFields({ name = "", email = "", message = "" } = {}) {
  const errors = [];
  const trimmedName = String(name).trim();
  const trimmedEmail = String(email).trim();
  const trimmedMessage = String(message).trim();

  if (!trimmedName) {
    errors.push({ field: "name", message: "Please enter your name." });
  } else if (trimmedName.length > MAX_NAME_LENGTH) {
    errors.push({ field: "name", message: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` });
  }

  if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.push({ field: "email", message: "Please enter a valid email address." });
  } else if (trimmedEmail.length > MAX_EMAIL_LENGTH) {
    errors.push({
      field: "email",
      message: `Email must be ${MAX_EMAIL_LENGTH} characters or fewer.`,
    });
  }

  if (!trimmedMessage) {
    errors.push({ field: "message", message: "Please enter a message." });
  } else if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    errors.push({
      field: "message",
      message: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
    });
  }

  return errors;
}

function showToast(toast, message, type) {
  if (!toast) return;
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }

  toast.textContent = message;
  toast.classList.remove("success", "error");
  if (type) toast.classList.add(type);

  if (type === "success") {
    toastTimer = setTimeout(() => {
      toast.textContent = "";
      toast.classList.remove("success", "error");
      toastTimer = null;
    }, TOAST_AUTO_HIDE_MS);
  }
}

function setFieldError(input, message) {
  if (!input) return;
  const errorId = input.dataset?.error;
  const errorEl = errorId ? document.getElementById(errorId) : null;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  if (errorEl) errorEl.textContent = message || "";
}

function setTurnstileError(message) {
  const errorEl = document.getElementById("turnstile-error");
  if (errorEl) errorEl.textContent = message || "";
}

function getTurnstileSiteKey(widgetEl) {
  const envKey = typeof import.meta !== "undefined" ? import.meta.env?.VITE_TURNSTILE_SITE_KEY : "";
  return (envKey || widgetEl?.dataset?.sitekey || "").trim();
}

function resetTurnstileWidget() {
  turnstileToken = "";
  if (turnstileWidgetId !== null && typeof window !== "undefined" && window.turnstile?.reset) {
    try {
      window.turnstile.reset(turnstileWidgetId);
    } catch {
      // Ignore reset errors if Turnstile has not finished initializing.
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
    turnstileWidgetId = window.turnstile.render(widgetEl, {
      sitekey: siteKey,
      theme: "dark",
      appearance: "interaction-only",
      callback(token) {
        turnstileToken = token || "";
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
    form: document.getElementById("contact-form"),
    sentState: document.getElementById("contact-sent-state"),
    sentSummary: document.getElementById("contact-sent-summary"),
    anotherBtn: document.getElementById("contact-another-btn"),
    resetBtn: document.getElementById("contact-reset-btn"),
    name: document.getElementById("name"),
    email: document.getElementById("email"),
    message: document.getElementById("message"),
    counter: document.getElementById("message-char-count"),
    submitBtn: document.getElementById("submit-btn"),
    toast: document.getElementById("form-toast"),
    botField: document.getElementById("contact-bot-field"),
  };
}

function updateCounter(els) {
  if (!els.counter || !els.message) return;
  els.counter.textContent = `${els.message.value.length} / ${MAX_MESSAGE_LENGTH}`;
}

function syncResetVisibility(els) {
  if (!els.resetBtn) return;
  const hasContent = Boolean(
    els.name?.value.trim() || els.email?.value.trim() || els.message?.value.trim(),
  );
  els.resetBtn.hidden = !hasContent || Boolean(els.sentState && !els.sentState.hidden);
}

function showSentState(els, name) {
  if (els.form) els.form.hidden = true;
  if (els.sentState) els.sentState.hidden = false;
  if (els.sentSummary) {
    els.sentSummary.textContent = `Thanks, ${name}. Your message has been sent and I'll reply as soon as I can.`;
  }
  syncResetVisibility(els);
  els.anotherBtn?.focus();
}

function resetForm(els, { focusName = false } = {}) {
  els.form?.reset();
  setFieldError(els.name, "");
  setFieldError(els.email, "");
  setFieldError(els.message, "");
  setTurnstileError("");
  showToast(els.toast, "", "");
  resetTurnstileWidget();
  updateCounter(els);
  if (els.form) els.form.hidden = false;
  if (els.sentState) els.sentState.hidden = true;
  syncResetVisibility(els);
  if (focusName) els.name?.focus();
}

function initFormControls() {
  const els = getElements();
  if (!els.form) return;

  const fields = [
    ["name", els.name],
    ["email", els.email],
    ["message", els.message],
  ];

  for (const [key, input] of fields) {
    if (!input) continue;
    input.addEventListener("input", () => {
      setFieldError(input, "");
      if (key === "message") updateCounter(els);
      syncResetVisibility(els);
    });
    input.addEventListener("blur", () => {
      if (!input.value.trim()) return;
      const errors = validateContactFields({
        name: els.name?.value ?? "",
        email: els.email?.value ?? "",
        message: els.message?.value ?? "",
      });
      const fieldError = errors.find((err) => err.field === key);
      setFieldError(input, fieldError?.message || "");
    });
  }

  els.resetBtn?.addEventListener("click", () => resetForm(els, { focusName: true }));
  els.anotherBtn?.addEventListener("click", () => resetForm(els, { focusName: true }));
  els.form.addEventListener("submit", sendEmail);

  updateCounter(els);
  syncResetVisibility(els);
  initTurnstile();
}

/**
 * Handles contact form submission via /api/contact.
 * @param {Event} [event]
 */
export async function sendEmail(event) {
  event?.preventDefault?.();

  const els = getElements();
  if (!els.workbench || !els.submitBtn || !els.toast || els.submitBtn.disabled) {
    return;
  }

  setFieldError(els.name, "");
  setFieldError(els.email, "");
  setFieldError(els.message, "");
  setTurnstileError("");

  const fieldMap = {
    name: els.name,
    email: els.email,
    message: els.message,
  };

  const errors = validateContactFields({
    name: els.name?.value ?? "",
    email: els.email?.value ?? "",
    message: els.message?.value ?? "",
  });

  if (errors.length > 0) {
    showToast(els.toast, errors[0].message, "error");
    for (const err of errors) {
      setFieldError(fieldMap[err.field], err.message);
    }
    fieldMap[errors[0].field]?.focus();
    return;
  }

  const name = els.name.value.trim();
  const email = els.email.value.trim();
  const message = els.message.value.trim();
  const honeypot = els.botField?.value.trim() || "";

  if (honeypot) {
    showSentState(els, name);
    return;
  }

  const turnstileField = els.workbench.querySelector('input[name="cf-turnstile-response"]');
  const resolvedToken = turnstileToken || turnstileField?.value?.trim() || "";
  if (turnstileActive && !resolvedToken) {
    triggerTurnstileLoad?.();
    const msg = "Please complete the security check before sending.";
    showToast(els.toast, msg, "error");
    setTurnstileError(msg);
    document.getElementById("turnstile-wrapper")?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
    return;
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    showToast(els.toast, "You appear to be offline. Please check your connection.", "error");
    return;
  }

  if (import.meta.env.DEV && window.location.port !== "8787") {
    showToast(els.toast, "Contact submission is disabled in Vite dev mode.", "error");
    return;
  }

  showToast(els.toast, "", "");
  setButtonLoading(els.submitBtn, true);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const payload = new URLSearchParams();
    payload.set("name", name);
    payload.set("email", email);
    payload.set("subject", DEFAULT_SUBJECT);
    payload.set("message", message);
    if (resolvedToken) {
      payload.set("cf-turnstile-response", resolvedToken);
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

    resetForm(els);
    showSentState(els, name);
  } catch (err) {
    console.error("Contact submission error:", err);
    let errorMsg = "Something went wrong while sending your message. Please try again.";
    if (err.name === "AbortError") {
      errorMsg = "The request timed out. Please try again.";
    } else if (err.status === 403) {
      errorMsg = "Security verification failed. Please try again.";
      resetTurnstileWidget();
    } else if (err.status === 404 || err.status === 405) {
      errorMsg = `Contact endpoint unavailable (${err.status}).`;
    } else if (err.status >= 500) {
      errorMsg = `Server error (${err.status}). Please try again later.`;
    }
    showToast(els.toast, errorMsg, "error");
    els.toast.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } finally {
    clearTimeout(timeoutId);
    setButtonLoading(els.submitBtn, false);
  }
}

void onDomReady(initFormControls);
