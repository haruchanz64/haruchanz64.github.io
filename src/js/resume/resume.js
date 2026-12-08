import { bindModalDismiss, setButtonLoading } from "../core/dom.js";
import { DEFAULT_LOCALE, getTranslation, t } from "../core/i18n.js";
import { createPdfToolbarMarkup, mountPdfViewer, PDF_MODAL_CLASSES } from "../ui/pdf-preview.js";
import { buildAtsResumePdfBytes, formatCompanyForResume, formatDisplayUrl } from "./pdf-builder.js";

export {
  isResumeRequestAllowed,
  MIN_RESUME_PAGE_TIME_MS,
  RESUME_COOLDOWN_MS,
} from "./resume-guard.js";

import { escapeHtml, normalizeText, stripHtml } from "../core/text.js";

export { escapeHtml, formatCompanyForResume, formatDisplayUrl, normalizeText };

export const RESUME_FULL_NAME = "Aron Jake S. Radam";
export const RESUME_DEFAULT_LOCATION = "Metro Manila, Philippines";
export const RESUME_PDF_FILENAME = "Aron-Jake-S-Radam-Resume.pdf";
export const RESUME_REDACTED_PDF_FILENAME = "Resume-Redacted.pdf";
export const RESUME_REDACTED_PLACEHOLDER = "[Redacted]";

const PREFERRED_LINK_ORDER = ["LinkedIn", "GitHub"];
const PREFERRED_LINK_LABELS = new Set(PREFERRED_LINK_ORDER);

const RESUME_EXCLUDED_TOOLS = new Set(["Notion", "Antigravity", "Claude Code"]);

const RESUME_CORE_COMPETENCIES = {
  category: "Core Competencies",
  items: [
    "Software Engineering",
    "Full-Stack & Mobile Development",
    "Systems Architecture",
    "Object-Oriented Programming (OOP)",
    "REST APIs & Backend Architecture",
    "Database Design & Query Optimization",
    "Developer Tooling",
    "Quality Assurance (QA) & Regression Testing",
    "Performance Optimization",
    "Multiplayer Networking",
    "Gameplay Systems",
    "Technical Instruction",
  ],
};

const RESUME_SPOKEN_LANGUAGES = {
  category: "Spoken Languages",
  items: ["English (Fluent)", "Filipino (Native)"],
};

function curateResumeSkillGroup(category, items) {
  const normalizedCategory = category === "Languages" ? "Programming Languages" : category;

  if (normalizedCategory === "Tools & Software" || normalizedCategory === "Tools & Workflows") {
    const filtered = items.filter((item) => !RESUME_EXCLUDED_TOOLS.has(item));
    const curated = filtered.length > 0 ? [...filtered] : [...items];
    return { category: normalizedCategory, items: curated };
  }

  return { category: normalizedCategory, items };
}

function getElementEnglishText(el) {
  if (!el) return "";
  const i18nKey = el.getAttribute?.("data-i18n");
  if (i18nKey) {
    const translated = getTranslation(DEFAULT_LOCALE, i18nKey);
    if (translated !== i18nKey) return normalizeText(translated);
  }
  const i18nHtmlKey = el.getAttribute?.("data-i18n-html");
  if (i18nHtmlKey) {
    const translated = getTranslation(DEFAULT_LOCALE, i18nHtmlKey);
    if (translated !== i18nHtmlKey) return normalizeText(stripHtml(translated));
  }
  return normalizeText(el.textContent);
}

function getText(parent, selector) {
  const el = parent?.querySelector?.(selector);
  return getElementEnglishText(el);
}

function extractTimelineItems(doc, sectionId) {
  const section = doc.getElementById(sectionId);
  if (!section) return [];

  return Array.from(section.querySelectorAll(".experience-item")).map((item) => {
    const dateEl = item.querySelector(".experience-date");
    const hasI18nDate = Boolean(
      dateEl?.getAttribute?.("data-i18n") || dateEl?.getAttribute?.("data-i18n-html"),
    );
    return {
      title: getText(item, ".experience-role"),
      major: getText(item, ".experience-major"),
      date: normalizeText(
        hasI18nDate
          ? getElementEnglishText(dateEl)
          : dateEl?.dataset?.dateRange || getElementEnglishText(dateEl),
      ),
      organization: getText(item, ".experience-company"),
      location: getText(item, ".experience-location"),
      bullets: Array.from(item.querySelectorAll(".experience-list li"))
        .map((li) => getElementEnglishText(li))
        .filter(Boolean),
    };
  });
}

/**
 * Extract structured resume data from the portfolio DOM, explicitly excluding `#about`.
 * @param {Document} doc
 */
export function extractResumeData(doc = document) {
  const experience = extractTimelineItems(doc, "experience")
    .map(({ title, date, organization, location, bullets }) => ({
      role: title,
      date,
      company: organization,
      location,
      bullets,
    }))
    .filter((entry) => entry.role || entry.company);

  const location = RESUME_DEFAULT_LOCATION;

  const education = extractTimelineItems(doc, "education")
    .map(({ title, major, date, organization, location: eduLocation, bullets }) => ({
      degree: title,
      major,
      date,
      school: organization,
      location: eduLocation,
      bullets,
    }))
    .filter((entry) => entry.degree || entry.school);

  const skillsSection = doc.getElementById("skills");
  const skillTabs = skillsSection ? Array.from(skillsSection.querySelectorAll(".skill-tab")) : [];

  const skills = skillTabs
    .map((tab) => {
      const category = getElementEnglishText(tab);
      const targetId = tab.getAttribute("data-skill") || tab.getAttribute("aria-controls");
      const panel = targetId ? doc.getElementById(targetId) : null;
      const items = panel
        ? Array.from(panel.querySelectorAll(".skill-name"))
            .map((el) => getElementEnglishText(el))
            .filter(Boolean)
        : [];
      return curateResumeSkillGroup(category, items);
    })
    .filter((group) => group.category && group.items.length > 0);

  const langIdx = skills.findIndex((group) => group.category === "Programming Languages");
  if (langIdx !== -1) {
    skills.splice(langIdx + 1, 0, RESUME_CORE_COMPETENCIES);
  } else {
    skills.push(RESUME_CORE_COMPETENCIES);
  }

  skills.push(RESUME_SPOKEN_LANGUAGES);

  const contactSection = doc.getElementById("contact");
  const rawLinks = contactSection
    ? Array.from(contactSection.querySelectorAll(".social-links a"))
        .map((a) => ({
          label: normalizeText(a.getAttribute("aria-label") || a.textContent),
          url: normalizeText(a.getAttribute("href") || a.href),
        }))
        .filter((link) => link.label && link.url)
    : [];

  const preferredLinks = rawLinks
    .filter((l) => PREFERRED_LINK_LABELS.has(l.label))
    .sort((a, b) => PREFERRED_LINK_ORDER.indexOf(a.label) - PREFERRED_LINK_ORDER.indexOf(b.label));
  const links = preferredLinks.length > 0 ? preferredLinks : rawLinks;

  return {
    fullName: RESUME_FULL_NAME,
    location,
    links,
    experience,
    skills,
    education,
  };
}

function renderResumeArticleHtml({
  title,
  date,
  major = "",
  org = "",
  location = "",
  bullets = [],
}) {
  const metaParts = [org, location].filter(Boolean).map(escapeHtml);
  const bulletsHtml = bullets.length
    ? `<ul>${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
    : "";

  return `
        <article class="resume-item">
          <div class="item-header">
            <h3 class="item-title">${escapeHtml(title)}</h3>
            <span class="item-date">${escapeHtml(date)}</span>
          </div>
          ${major ? `<div class="item-subtitle">${escapeHtml(major)}</div>` : ""}
          ${metaParts.length ? `<div class="item-subtitle">${metaParts.join(" | ")}</div>` : ""}
          ${bulletsHtml}
        </article>`;
}

/**
 * Build a clean, single-column, ATS-friendly HTML resume document.
 * @param {ReturnType<typeof extractResumeData>} data
 * @returns {string}
 */
export function buildAtsResumeHtml(data) {
  const contactParts = [];
  if (data.location) {
    contactParts.push(escapeHtml(data.location));
  }
  for (const link of data.links || []) {
    contactParts.push(
      `<a href="${escapeHtml(link.url)}">${escapeHtml(formatDisplayUrl(link.url))}</a>`,
    );
  }

  const experienceHtml = (data.experience || [])
    .map((item) =>
      renderResumeArticleHtml({
        title: item.role,
        date: item.date,
        org: formatCompanyForResume(item.company),
        location: item.location,
        bullets: item.bullets,
      }),
    )
    .join("");

  const skillsHtml = (data.skills || [])
    .map(
      (group) =>
        `<p class="skill-row"><strong>${escapeHtml(group.category)}:</strong> ${escapeHtml(
          group.items.join(", "),
        )}</p>`,
    )
    .join("");

  const educationHtml = (data.education || [])
    .map((item) =>
      renderResumeArticleHtml({
        title: item.degree,
        date: item.date,
        major: item.major,
        org: item.school,
        location: item.location,
        bullets: item.bullets,
      }),
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(data.fullName)} - Resume</title>
  <style>
    @page {
      size: A4;
      margin: 0.6in;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10pt;
      line-height: 1.45;
      color: #111111;
      background: #ffffff;
      margin: 0;
      padding: 0.6in;
      max-width: 8.5in;
      margin-left: auto;
      margin-right: auto;
    }
    @media print {
      body {
        padding: 0;
        max-width: none;
      }
    }
    header {
      margin-bottom: 12pt;
      border-bottom: 1.5pt solid #111111;
      padding-bottom: 8pt;
    }
    h1 {
      font-size: 18pt;
      margin: 0 0 3pt 0;
      letter-spacing: 0.2pt;
    }
    .headline {
      font-size: 10.5pt;
      font-weight: bold;
      margin: 0 0 4pt 0;
    }
    .contact-line {
      font-size: 9.5pt;
      color: #222222;
      margin: 0;
    }
    .contact-line a {
      color: #111111;
      text-decoration: none;
    }
    section {
      margin-bottom: 12pt;
    }
    h2 {
      font-size: 10.5pt;
      text-transform: uppercase;
      letter-spacing: 0.6pt;
      border-bottom: 1pt solid #333333;
      padding-bottom: 2pt;
      margin: 0 0 6pt 0;
    }
    .resume-item {
      margin-bottom: 8pt;
      break-inside: avoid;
    }
    .item-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12pt;
    }
    .item-title {
      font-size: 10pt;
      font-weight: bold;
      margin: 0;
    }
    .item-date {
      font-size: 9.5pt;
      white-space: nowrap;
    }
    .item-subtitle {
      font-size: 9.5pt;
      font-style: italic;
      margin: 1pt 0 3pt 0;
    }
    ul {
      margin: 2pt 0 0 0;
      padding-left: 16pt;
    }
    li {
      margin-bottom: 2.5pt;
    }
    .skill-row {
      margin: 0 0 3.5pt 0;
    }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(data.fullName)}</h1>
    ${data.headline ? `<p class="headline">${escapeHtml(data.headline)}</p>` : ""}
    ${contactParts.length ? `<p class="contact-line">${contactParts.join(" | ")}</p>` : ""}
  </header>
  <main>
    ${experienceHtml ? `<section aria-labelledby="sec-exp"><h2 id="sec-exp">Work Experience</h2>${experienceHtml}</section>` : ""}
    ${skillsHtml ? `<section aria-labelledby="sec-skills"><h2 id="sec-skills">Technical Skills</h2>${skillsHtml}</section>` : ""}
    ${educationHtml ? `<section aria-labelledby="sec-edu"><h2 id="sec-edu">Education</h2>${educationHtml}</section>` : ""}
  </main>
</body>
</html>`;
}

/**
 * Build a plain-text ATS-friendly resume.
 * @param {ReturnType<typeof extractResumeData>} data
 * @returns {string}
 */
export function buildAtsResumeText(data) {
  const lines = [data.fullName];
  if (data.headline) lines.push(data.headline);

  const contactParts = [];
  if (data.location) contactParts.push(data.location);
  for (const link of data.links || []) {
    contactParts.push(formatDisplayUrl(link.url));
  }
  if (contactParts.length) lines.push(contactParts.join(" | "));

  if (data.experience?.length) {
    lines.push("", "WORK EXPERIENCE", "===============");
    for (const item of data.experience) {
      lines.push(`${item.role}${item.date ? ` (${item.date})` : ""}`);
      const meta = [formatCompanyForResume(item.company), item.location]
        .filter(Boolean)
        .join(" | ");
      if (meta) lines.push(meta);
      for (const bullet of item.bullets || []) {
        lines.push(`- ${bullet}`);
      }
      lines.push("");
    }
  }

  if (data.skills?.length) {
    lines.push("TECHNICAL SKILLS", "================");
    for (const group of data.skills) {
      lines.push(`${group.category}: ${group.items.join(", ")}`);
    }
    lines.push("");
  }

  if (data.education?.length) {
    lines.push("EDUCATION", "=========");
    for (const item of data.education) {
      lines.push(`${item.degree}${item.date ? ` (${item.date})` : ""}`);
      if (item.major) lines.push(item.major);
      const meta = [item.school, item.location].filter(Boolean).join(" | ");
      if (meta) lines.push(meta);
      for (const bullet of item.bullets || []) {
        lines.push(`- ${bullet}`);
      }
    }
  }

  return `${lines.join("\n").trim()}\n`;
}

/**
 * Scrub inline PII (emails, URLs, phone numbers, and known personal identifiers) from free text.
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function scrubPiiText(value) {
  const text = String(value ?? "");
  if (!text) return "";

  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, RESUME_REDACTED_PLACEHOLDER)
    .replace(/https?:\/\/[^\s)]+/gi, RESUME_REDACTED_PLACEHOLDER)
    .replace(/\bwww\.[^\s)]+/gi, RESUME_REDACTED_PLACEHOLDER)
    .replace(/(?:\+?\d[\d\s().-]{6,}\d)/g, RESUME_REDACTED_PLACEHOLDER)
    .replace(/\bAron\s+Jake(?:\s+S\.)?\s+Radam\b/gi, RESUME_REDACTED_PLACEHOLDER)
    .replace(/\bharuchanz64\b/gi, RESUME_REDACTED_PLACEHOLDER)
    .replace(/\bMetro\s+Manila\b/gi, RESUME_REDACTED_PLACEHOLDER)
    .replace(/\bCaloocan(?:\s+City)?\b/gi, RESUME_REDACTED_PLACEHOLDER)
    .replace(/\bPhilippines\b/gi, RESUME_REDACTED_PLACEHOLDER);
}

function redactCompanyName(company) {
  const parts = String(company ?? "")
    .split(/\s*·\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return "[Redacted Employer]";
  const [, qualifier] = parts;
  return qualifier ? `[Redacted Employer] · ${qualifier}` : "[Redacted Employer]";
}

/**
 * Return a deep-cloned, PII-free copy of structured resume data.
 * @param {ReturnType<typeof extractResumeData>} data
 * @returns {ReturnType<typeof extractResumeData>}
 */
export function redactResumeData(data) {
  const source = data || {};
  return {
    ...source,
    fullName: RESUME_REDACTED_PLACEHOLDER,
    headline: source.headline ? scrubPiiText(source.headline) : source.headline,
    location: "",
    links: [],
    experience: (source.experience || []).map((item) => ({
      ...item,
      role: scrubPiiText(item.role),
      company: redactCompanyName(item.company),
      location: "",
      bullets: (item.bullets || []).map((bullet) => scrubPiiText(bullet)),
    })),
    skills: (source.skills || []).map((group) => ({
      ...group,
      items: [...(group.items || [])],
    })),
    education: (source.education || []).map((item) => ({
      ...item,
      degree: scrubPiiText(item.degree),
      major: item.major ? scrubPiiText(item.major) : item.major,
      school: "[Redacted Institution]",
      location: "",
      bullets: (item.bullets || []).map((bullet) => scrubPiiText(bullet)),
    })),
    ...(Array.isArray(source.projects)
      ? {
          projects: source.projects.map((project) => ({
            ...project,
            description: scrubPiiText(project.description),
            links: [],
          })),
        }
      : {}),
  };
}

/**
 * Build an ATS-friendly PDF File/Blob from extracted resume data.
 * @param {ReturnType<typeof extractResumeData>} data
 * @param {string} [filename]
 * @returns {Blob}
 */
export function buildAtsResumePdfBlob(data, filename = RESUME_PDF_FILENAME) {
  const bytes = buildAtsResumePdfBytes(data);
  if (typeof File === "function") {
    return new File([bytes], filename, { type: "application/pdf" });
  }
  return new Blob([bytes], { type: "application/pdf" });
}

let activeModal = null;
let activePdfUrl = null;
let activeViewerCleanup = null;
let lastTriggerEl = null;
let escapeListenerAttached = false;

function closeResumeModal() {
  if (!activeModal) return;
  activeViewerCleanup?.();
  activeViewerCleanup = null;
  activeModal.remove();
  activeModal = null;
  if (activePdfUrl) {
    URL.revokeObjectURL(activePdfUrl);
    activePdfUrl = null;
  }
  document.documentElement?.classList?.remove("modal-open");
  if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
    lastTriggerEl.focus();
  }
  lastTriggerEl = null;
}

function yieldToPaint() {
  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    return new Promise((resolve) => {
      window.requestAnimationFrame(() => setTimeout(resolve, 0));
    });
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Build the ATS-friendly PDF resume from the current portfolio DOM (excluding `#about`)
 * and display it in an accessible in-page preview modal with a manual Download Resume button
 * and a public Redact PII toggle.
 * @param {HTMLElement | null} [triggerEl]
 * @param {{ redacted?: boolean }} [options]
 */
export async function requestResume(triggerEl = null, { redacted = false } = {}) {
  if (typeof document === "undefined") return null;

  const ownsLoading = Boolean(triggerEl && triggerEl.getAttribute?.("aria-busy") !== "true");
  if (ownsLoading) {
    setButtonLoading(triggerEl, true);
  }

  try {
    // Allow the browser to paint the loading spinner before PDF generation.
    await yieldToPaint();

    const rawData = extractResumeData(document);
    let isRedacted = Boolean(redacted);
    let activeData = isRedacted ? redactResumeData(rawData) : rawData;
    let activeFilename = isRedacted ? RESUME_REDACTED_PDF_FILENAME : RESUME_PDF_FILENAME;
    const pdfBlob = buildAtsResumePdfBlob(activeData, activeFilename);
    const pdfUrl = URL.createObjectURL(pdfBlob);

    if (activeModal) {
      closeResumeModal();
    }

    activePdfUrl = pdfUrl;
    lastTriggerEl = triggerEl || document.activeElement;

    const modalTitle = t("contact.form.resumeModalTitle", { name: activeData.fullName });
    const safeTitle = escapeHtml(modalTitle);
    const safeFilename = escapeHtml(activeFilename);
    const safeUrl = escapeHtml(pdfUrl);
    const safeDownloadLabel = escapeHtml(t("contact.form.downloadResume"));
    const safeCloseLabel = escapeHtml(t("contact.form.closeResumePreview"));
    const safeRedactLabel = escapeHtml(t("contact.form.redactPii"));
    const safeRedactAriaLabel = escapeHtml(t("contact.form.redactPiiAriaLabel"));

    const overlay = document.createElement("div");
    overlay.id = "resume-modal";
    overlay.className = PDF_MODAL_CLASSES.overlay;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "resume-modal-title");

    overlay.innerHTML = `
      <div class="${PDF_MODAL_CLASSES.dialog}">
        <div class="${PDF_MODAL_CLASSES.header}">
          <div>
            <h2 id="resume-modal-title" class="${PDF_MODAL_CLASSES.title}">${safeTitle}</h2>
          </div>
          <div class="${PDF_MODAL_CLASSES.controls}">
            <button type="button" role="switch" aria-checked="${isRedacted ? "true" : "false"}" aria-label="${safeRedactAriaLabel}" data-resume-redact-toggle class="${PDF_MODAL_CLASSES.toolBtn}${isRedacted ? " border-accent text-accent" : ""}">${safeRedactLabel}</button>
            <a class="${PDF_MODAL_CLASSES.downloadBtn}" href="${safeUrl}" download="${safeFilename}">${safeDownloadLabel}</a>
            <button type="button" class="${PDF_MODAL_CLASSES.closeBtn}" aria-label="${safeCloseLabel}">&times;</button>
          </div>
        </div>
        ${createPdfToolbarMarkup({ pdfUrl, allowPrint: true, allowOpenInTab: true })}
        <div class="${PDF_MODAL_CLASSES.frameWrap}"></div>
      </div>
    `;

    bindModalDismiss({
      modal: overlay,
      closeButton: overlay.querySelector(".resume-modal-close"),
      isOpen: () => Boolean(activeModal),
      onClose: closeResumeModal,
      attachEscape: !escapeListenerAttached,
    });
    escapeListenerAttached = true;

    document.body.appendChild(overlay);
    document.documentElement?.classList?.add("modal-open");
    activeModal = overlay;

    const wrap = overlay.querySelector(".resume-preview-frame-wrap");
    const mountViewer = (url, title) => {
      if (!wrap) return;
      activeViewerCleanup?.();
      activeViewerCleanup = mountPdfViewer({
        overlay,
        dialog: overlay.querySelector(".pdf-modal-dialog"),
        container: wrap,
        toolbar: overlay.querySelector(".pdf-viewer-toolbar"),
        pdfUrl: url,
        title,
        isOpen: () => Boolean(activeModal),
      });
    };

    mountViewer(pdfUrl, modalTitle);

    const redactBtn = overlay.querySelector("[data-resume-redact-toggle]");
    redactBtn?.addEventListener?.("click", () => {
      isRedacted = !isRedacted;
      activeData = isRedacted ? redactResumeData(rawData) : rawData;
      activeFilename = isRedacted ? RESUME_REDACTED_PDF_FILENAME : RESUME_PDF_FILENAME;

      const nextBlob = buildAtsResumePdfBlob(activeData, activeFilename);
      const nextUrl = URL.createObjectURL(nextBlob);
      const prevUrl = activePdfUrl;
      activePdfUrl = nextUrl;
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
      }

      const nextTitle = t("contact.form.resumeModalTitle", { name: activeData.fullName });
      const titleEl = overlay.querySelector("#resume-modal-title");
      if (titleEl) {
        titleEl.textContent = nextTitle;
      }

      const downloadLink = overlay.querySelector(".resume-download-btn");
      if (downloadLink) {
        downloadLink.href = nextUrl;
        downloadLink.download = activeFilename;
        downloadLink.setAttribute?.("href", nextUrl);
        downloadLink.setAttribute?.("download", activeFilename);
      }

      const openTabLink = overlay.querySelector('[data-pdf-action="open-tab"]');
      if (openTabLink) {
        openTabLink.href = nextUrl;
        openTabLink.setAttribute?.("href", nextUrl);
      }

      redactBtn.setAttribute?.("aria-checked", isRedacted ? "true" : "false");
      redactBtn.classList?.toggle?.("border-accent", isRedacted);
      redactBtn.classList?.toggle?.("text-accent", isRedacted);

      mountViewer(nextUrl, nextTitle);
    });

    overlay.querySelector(".resume-modal-close")?.focus?.();

    return {
      data: activeData,
      pdfUrl: activePdfUrl,
      filename: activeFilename,
      redacted: isRedacted,
    };
  } finally {
    if (ownsLoading) {
      setButtonLoading(triggerEl, false);
    }
  }
}
