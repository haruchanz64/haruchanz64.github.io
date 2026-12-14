import { bindModalDismiss, setButtonLoading } from "../core/dom.js";
import { DEFAULT_LOCALE, getTranslation, t } from "../core/i18n.js";
import { escapeHtml, normalizeText, stripHtml } from "../core/text.js";
import { createPdfToolbarMarkup, mountPdfViewer, PDF_MODAL_CLASSES } from "../ui/pdf-preview.js";
import { buildAtsCvPdfBytes, formatCompanyForCv, formatDisplayUrl } from "./pdf-builder.js";

export {
  CV_COOLDOWN_MS,
  isCvRequestAllowed,
  MIN_CV_PAGE_TIME_MS,
} from "./cv-guard.js";

export { escapeHtml, formatCompanyForCv, formatDisplayUrl, normalizeText };

export const CV_FULL_NAME = "Aron Jake S. Radam";
export const CV_DEFAULT_LOCATION = "Metro Manila, Philippines";
export const CV_EMAIL = "radam.aronjake@gmail.com";
export const CV_PDF_FILENAME = "Aron-Jake-S-Radam-CV.pdf";

const PREFERRED_LINK_ORDER = ["Email", "LinkedIn", "GitHub"];
const PREFERRED_LINK_LABELS = new Set(PREFERRED_LINK_ORDER);

export const CV_SKILLS = [
  { category: "Programming Languages", items: ["C#", "Dart", "SQL"] },
  {
    category: "Unity & Tooling",
    items: [
      "Unity Editor & Runtime",
      "UI Toolkit",
      "Unity Package Manager (UPM)",
      "Playables & Timeline",
      "Scene View Extensions",
      "ScriptableObjects & Data Pipelines",
    ],
  },
  {
    category: "Gameplay & Systems",
    items: [
      "Gameplay & AI Systems",
      "Editor Extensions",
      "Runtime Diagnostics",
      "Simulation & Balancing",
      "Automated Data Workflows",
      "Build Verification",
    ],
  },
  {
    category: "Mobile & Backend",
    items: [
      "Flutter",
      "Supabase",
      "PostgreSQL",
      "REST APIs",
      "Edge Functions",
      "Row-Level Security (RLS)",
      "Android Release & Signing",
    ],
  },
  {
    category: "Tools",
    items: [
      "Git",
      "GitHub",
      "JetBrains Rider",
      "Visual Studio",
      "VS Code",
      "Android Studio",
      "Docker",
      "Figma",
    ],
  },
  {
    category: "Spoken Languages",
    items: ["English (Fluent)", "Filipino (Native)"],
  },
];

/**
 * Assemble a unified Philippines-first CV data object from base experience, education, and links.
 * @param {{
 *   fullName?: string,
 *   location?: string,
 *   links?: Array<{ label?: string, url: string }>,
 *   experience?: Array<{ role: string, date: string, company?: string, location?: string, bullets?: string[] }>,
 *   education?: Array<{ degree?: string, major?: string, date?: string, school: string, location?: string, bullets?: string[] }>,
 * }} baseData
 */
export function buildCvData(baseData = {}) {
  const linkMap = new Map();
  const emailLink = { label: "Email", url: `mailto:${CV_EMAIL}` };
  linkMap.set(formatDisplayUrl(emailLink.url).toLowerCase(), emailLink);

  for (const link of baseData.links || []) {
    if (!link?.url) continue;
    const key = formatDisplayUrl(link.url).toLowerCase();
    if (!linkMap.has(key)) {
      linkMap.set(key, { label: link.label || "", url: link.url });
    }
  }

  const allLinks = Array.from(linkMap.values());
  const preferredLinks = allLinks
    .filter((l) => PREFERRED_LINK_LABELS.has(l.label))
    .sort((a, b) => PREFERRED_LINK_ORDER.indexOf(a.label) - PREFERRED_LINK_ORDER.indexOf(b.label));
  const links = preferredLinks.length > 0 ? preferredLinks : allLinks;

  return {
    fullName: baseData.fullName || CV_FULL_NAME,
    filename: CV_PDF_FILENAME,
    location: baseData.location || CV_DEFAULT_LOCATION,
    links,
    experience: (baseData.experience || []).map((entry) => ({
      role: entry.role || "",
      date: entry.date || "",
      company: entry.company || "",
      location: entry.location || "",
      bullets: [...(entry.bullets || [])],
    })),
    skills: CV_SKILLS.map((group) => ({
      category: group.category,
      items: [...group.items],
    })),
    education: (baseData.education || []).map((entry) => ({
      ...entry,
      bullets: [...(entry.bullets || [])],
    })),
  };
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
 * Extract structured CV data from the portfolio DOM, explicitly excluding `#about`.
 * @param {Document} [doc]
 */
export function extractCvData(doc = document) {
  const experience = extractTimelineItems(doc, "experience")
    .map(({ title, date, organization, location, bullets }) => ({
      role: title,
      date,
      company: organization,
      location,
      bullets,
    }))
    .filter((entry) => entry.role || entry.company);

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

  const contactSection = doc.getElementById("contact");
  const rawLinks = contactSection
    ? Array.from(contactSection.querySelectorAll(".social-links a"))
        .map((a) => ({
          label: normalizeText(a.getAttribute("aria-label") || a.textContent),
          url: normalizeText(a.getAttribute("href") || a.href),
        }))
        .filter((link) => link.label && link.url)
    : [];

  return buildCvData({
    fullName: CV_FULL_NAME,
    location: CV_DEFAULT_LOCATION,
    links: rawLinks,
    experience,
    education,
  });
}

function renderCvArticleHtml({ title, date, major = "", org = "", location = "", bullets = [] }) {
  const metaParts = [org, location].filter(Boolean).map(escapeHtml);
  const bulletsHtml = bullets.length
    ? `<ul>${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
    : "";

  return `
        <article class="cv-item">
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
 * Build a clean, single-column, ATS-friendly HTML Curriculum Vitae document.
 * @param {ReturnType<typeof extractCvData>} data
 * @returns {string}
 */
export function buildAtsCvHtml(data) {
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
      renderCvArticleHtml({
        title: item.role,
        date: item.date,
        org: formatCompanyForCv(item.company),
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
      renderCvArticleHtml({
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
  <title>${escapeHtml(data.fullName)} - Curriculum Vitae</title>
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
    .cv-item {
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
 * Build a plain-text ATS-friendly Curriculum Vitae.
 * @param {ReturnType<typeof extractCvData>} data
 * @returns {string}
 */
export function buildAtsCvText(data) {
  const lines = [data.fullName];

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
      const meta = [formatCompanyForCv(item.company), item.location].filter(Boolean).join(" | ");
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
 * Build an ATS-friendly PDF File/Blob from extracted CV data.
 * @param {ReturnType<typeof extractCvData>} data
 * @param {string} [filename]
 * @returns {Blob}
 */
export function buildAtsCvPdfBlob(data, filename = data?.filename || CV_PDF_FILENAME) {
  const bytes = buildAtsCvPdfBytes(data);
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

function closeCvModal() {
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
 * Build the ATS-friendly PDF Curriculum Vitae from the current portfolio DOM (excluding `#about`)
 * and display it in an accessible in-page preview modal with a manual Download CV button.
 * @param {HTMLElement | null} [triggerEl]
 */
export async function requestCv(triggerEl = null) {
  if (typeof document === "undefined") return null;

  const ownsLoading = Boolean(triggerEl && triggerEl.getAttribute?.("aria-busy") !== "true");
  if (ownsLoading) {
    setButtonLoading(triggerEl, true);
  }

  try {
    // Allow the browser to paint the loading spinner before PDF generation.
    await yieldToPaint();

    const activeData = extractCvData(document);
    const activeFilename = activeData.filename;
    const pdfBlob = buildAtsCvPdfBlob(activeData, activeFilename);
    const pdfUrl = URL.createObjectURL(pdfBlob);

    if (activeModal) {
      closeCvModal();
    }

    activePdfUrl = pdfUrl;
    lastTriggerEl = triggerEl || document.activeElement;

    const modalTitle = t("contact.form.cvModalTitle", { name: activeData.fullName });
    const safeTitle = escapeHtml(modalTitle);
    const safeFilename = escapeHtml(activeFilename);
    const safeUrl = escapeHtml(pdfUrl);
    const safeDownloadLabel = escapeHtml(t("contact.form.downloadCv"));
    const safeCloseLabel = escapeHtml(t("contact.form.closeCvPreview"));

    const overlay = document.createElement("div");
    overlay.id = "cv-modal";
    overlay.className = PDF_MODAL_CLASSES.overlay;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "cv-modal-title");

    overlay.innerHTML = `
      <div class="${PDF_MODAL_CLASSES.dialog}">
        <div class="${PDF_MODAL_CLASSES.header}">
          <div class="min-w-0 flex-1 order-1">
            <h2 id="cv-modal-title" class="${PDF_MODAL_CLASSES.title}">${safeTitle}</h2>
          </div>
          <button type="button" class="${PDF_MODAL_CLASSES.closeBtn} order-2 sm:order-3" aria-label="${safeCloseLabel}">&times;</button>
          <div class="${PDF_MODAL_CLASSES.controls} w-full sm:w-auto order-3 sm:order-2">
            <a class="${PDF_MODAL_CLASSES.downloadBtn}" href="${safeUrl}" download="${safeFilename}">${safeDownloadLabel}</a>
          </div>
        </div>
        ${createPdfToolbarMarkup({ pdfUrl, allowPrint: true, allowOpenInTab: true })}
        <div class="${PDF_MODAL_CLASSES.frameWrap}"></div>
      </div>
    `;

    bindModalDismiss({
      modal: overlay,
      closeButton: overlay.querySelector(".pdf-modal-close"),
      isOpen: () => Boolean(activeModal),
      onClose: closeCvModal,
      attachEscape: !escapeListenerAttached,
    });
    escapeListenerAttached = true;

    document.body.appendChild(overlay);
    document.documentElement?.classList?.add("modal-open");
    activeModal = overlay;

    const wrap = overlay.querySelector(".pdf-preview-frame-wrap");
    if (wrap) {
      activeViewerCleanup = mountPdfViewer({
        overlay,
        dialog: overlay.querySelector(".pdf-modal-dialog"),
        container: wrap,
        toolbar: overlay.querySelector(".pdf-viewer-toolbar"),
        pdfUrl,
        title: modalTitle,
        isOpen: () => Boolean(activeModal),
      });
    }

    overlay.querySelector(".pdf-modal-close")?.focus?.();

    return {
      data: activeData,
      pdfUrl: activePdfUrl,
      filename: activeFilename,
    };
  } finally {
    if (ownsLoading) {
      setButtonLoading(triggerEl, false);
    }
  }
}
