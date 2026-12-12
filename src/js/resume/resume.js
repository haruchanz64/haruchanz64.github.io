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
export const DEFAULT_RESUME_PROFILE = "mobile";
export const RESUME_PDF_FILENAME = "Aron-Jake-S-Radam-Mobile-Developer-Resume.pdf";

const PREFERRED_LINK_ORDER = ["LinkedIn", "GitHub"];
const PREFERRED_LINK_LABELS = new Set(PREFERRED_LINK_ORDER);

const RESUME_SPOKEN_LANGUAGES = {
  category: "Spoken Languages",
  items: ["English (Fluent)", "Filipino (Native)"],
};

const MOBILE_EXPERIENCE_BULLETS = {
  "Full-Stack Software Engineer": [
    "Architected and shipped PicStar, a cross-platform Flutter and Dart mobile application, as the sole engineer; built modular state management and reusable UI components for consistent Android behavior.",
    "Designed the Supabase/PostgreSQL data layer with RPC functions, Row-Level Security policies, composite and geospatial indexes, cursor pagination, Edge Functions, and image delivery optimization for real-time feeds and location filtering.",
    "Owned Android build signing, release verification, and Google Play deployment; the production app reached 100+ downloads.",
  ],
  "College Instructor": [
    "Teach object-oriented programming and software architecture through code reviews, live debugging, and C# development exercises.",
    "Guide learners through API, networking, and rapid-prototyping workflows, emphasizing maintainable implementations.",
  ],
  "Quality Assurance Analyst": [
    "Executed structured regression suites and release-validation checklists with engineers and designers to catch edge-case defects.",
    "Documented reproducible issues with environment details and verification steps to support reliable patch cycles.",
  ],
  "Software QA Tester": [
    "Reproduced state, physics, and input edge cases in development builds and recorded clear steps for engineering follow-up.",
    "Verified fixes and reported system stability, usability, and release-readiness findings across patch cycles.",
  ],
};

const GAMEPLAY_TOOLS_EXPERIENCE_BULLETS = {
  "College Instructor": [
    "Teach object-oriented programming, Unity/C# systems, AI, and networking through code reviews, live debugging, and technical critiques.",
    "Guide rapid prototyping and systems architecture exercises, emphasizing readable, maintainable implementations.",
  ],
  "Full-Stack Software Engineer": [
    "Delivered PicStar as a contract engagement, owning its Flutter client and Supabase/PostgreSQL backend through production release.",
  ],
  "Quality Assurance Analyst": [
    "Turned edge cases into deterministic reproduction steps and regression checks, partnering with engineers to verify fixes before release.",
    "Documented defects with environment context and clear expected-versus-actual behavior to improve debugging and build verification.",
  ],
  "Software QA Tester": [
    "Investigated state, physics, and input anomalies in development builds and provided concise reproduction reports.",
    "Verified fixes and delivered structured stability and release-readiness reports.",
  ],
};

export const RESUME_PROFILES = {
  mobile: {
    id: "mobile",
    label: "Mobile Developer",
    filename: "Aron-Jake-S-Radam-Mobile-Developer-Resume.pdf",
    headline: "Mobile Developer | Flutter & Dart | Supabase / PostgreSQL",
    summary:
      "Mobile developer with end-to-end production experience building and shipping a cross-platform Flutter application. Strong in Dart, modular client architecture, Supabase/PostgreSQL data services, release workflows, and production performance tuning.",
    skills: [
      { category: "Programming Languages", items: ["Dart", "C#", "SQL"] },
      {
        category: "Mobile & Backend",
        items: ["Flutter", "Supabase", "PostgreSQL", "REST APIs", "Edge Functions"],
      },
      {
        category: "Mobile Engineering",
        items: [
          "Cross-Platform App Architecture",
          "Reusable UI Components",
          "State Management",
          "API Integration",
          "Row-Level Security (RLS)",
          "Query, Image & Data Egress Optimization",
          "Android Release & Signing",
        ],
      },
      {
        category: "Tools",
        items: ["Git", "GitHub", "Android Studio", "VS Code", "JetBrains Rider", "Figma"],
      },
      RESUME_SPOKEN_LANGUAGES,
    ],
    experienceOrder: ["Full-Stack Software Engineer", "College Instructor", "Quality Assurance Analyst", "Software QA Tester"],
    experienceBullets: MOBILE_EXPERIENCE_BULLETS,
  },
  gameplaytools: {
    id: "gameplaytools",
    label: "Gameplay & Tools Developer",
    filename: "Aron-Jake-S-Radam-Gameplay-Tools-Developer-Resume.pdf",
    headline: "Gameplay & Tools Developer | Unity / C# | Editor & Runtime Systems",
    summary:
      "Gameplay and tools developer focused on Unity/C#. Built 11 open-source UPM packages spanning editor workflows, runtime systems, AI debugging, diagnostics, data pipelines, and simulation. Strong foundation in object-oriented design, technical instruction, and testable systems.",
    skills: [
      { category: "Programming Languages", items: ["C#", "SQL"] },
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
      { category: "Tools", items: ["Git", "GitHub", "JetBrains Rider", "Visual Studio", "Docker"] },
      RESUME_SPOKEN_LANGUAGES,
    ],
    selectedTools: [
      {
        name: "LevelDesignKit",
        description: "Unity editor placement suite with UI Toolkit palette, Scene View overlay, snapping, brushes, and Tilemap painting.",
      },
      {
        name: "CutsceneDirector",
        description: "Timeline orchestration with priority queues, dynamic actor binding, skip checkpoints, custom tracks, and a UI Toolkit workbench.",
      },
      {
        name: "UtilityAgents",
        description: "Utility AI runtime with response curves, a what-if simulator, and a live UI Toolkit debugger.",
      },
      {
        name: "DeveloperDiagnostics",
        description: "Runtime diagnostics with issue reporting, reproduction capture, and a typed command console stripped from release builds.",
      },
      {
        name: "DataSheets",
        description: "CSV/TSV/XLSX to ScriptableObject import, batch editing, C# class generation, and data export.",
      },
    ],
    experienceOrder: ["College Instructor", "Quality Assurance Analyst", "Software QA Tester", "Full-Stack Software Engineer"],
    experienceBullets: GAMEPLAY_TOOLS_EXPERIENCE_BULLETS,
  },
};

/**
 * Resolve a requested resume profile (`"mobile"` or `"gameplaytools"`),
 * falling back to `?resume=` in `window.location.search` or `DEFAULT_RESUME_PROFILE`.
 * @param {string | null | undefined} [profile]
 * @returns {"mobile" | "gameplaytools"}
 */
export function resolveResumeProfile(profile) {
  const normalized = String(profile ?? "")
    .trim()
    .toLowerCase();
  const aliases = { software: "mobile", gamedev: "gameplaytools", "gameplay-tools": "gameplaytools" };
  const requested = aliases[normalized] || normalized;
  if (requested && Object.hasOwn(RESUME_PROFILES, requested)) {
    return requested;
  }
  if (typeof window !== "undefined" && window.location?.search) {
    const param = new URLSearchParams(window.location.search).get("resume");
    const paramNorm = String(param ?? "")
      .trim()
      .toLowerCase();
    const paramProfile = aliases[paramNorm] || paramNorm;
    if (paramProfile && Object.hasOwn(RESUME_PROFILES, paramProfile)) {
      return paramProfile;
    }
  }
  return DEFAULT_RESUME_PROFILE;
}

/**
 * Apply role-specific headline, 2-line summary, rewritten impact bullets,
 * and ATS-targeted skills to a base resume data object.
 * @param {{
 *   fullName?: string,
 *   location?: string,
 *   links?: Array<{ label?: string, url: string }>,
 *   experience?: Array<{ role: string, date: string, company?: string, location?: string, bullets?: string[] }>,
 *   education?: Array<{ degree?: string, major?: string, date?: string, school: string, location?: string, bullets?: string[] }>,
 * }} baseData
 * @param {string} [profile]
 */
export function applyResumeProfile(baseData, profile = DEFAULT_RESUME_PROFILE) {
  const profileId = resolveResumeProfile(profile);
  const config = RESUME_PROFILES[profileId];

  const experience = (baseData.experience || []).map((entry) => {
    const overrideBullets = config.experienceBullets[entry.role];
    return {
      ...entry,
      bullets: overrideBullets ? [...overrideBullets] : [...(entry.bullets || [])],
    };
  });
  const order = new Map(config.experienceOrder.map((role, index) => [role, index]));
  experience.sort(
    (a, b) =>
      (order.get(a.role) ?? Number.MAX_SAFE_INTEGER) -
      (order.get(b.role) ?? Number.MAX_SAFE_INTEGER),
  );

  return {
    fullName: baseData.fullName || RESUME_FULL_NAME,
    profile: profileId,
    filename: config.filename,
    headline: config.headline,
    summary: config.summary,
    location: baseData.location || RESUME_DEFAULT_LOCATION,
    links: [...(baseData.links || [])],
    experience,
    skills: config.skills.map((group) => ({
      category: group.category,
      items: [...group.items],
    })),
    selectedTools: (config.selectedTools || []).map((tool) => ({ ...tool })),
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
 * Extract structured resume data from the portfolio DOM, explicitly excluding `#about`,
 * and apply the requested role profile (`"mobile"` or `"gameplaytools"`).
 * @param {Document} doc
 * @param {{ profile?: string }} [options]
 */
export function extractResumeData(doc = document, { profile } = {}) {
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

  return applyResumeProfile(
    {
      fullName: RESUME_FULL_NAME,
      location,
      links,
      experience,
      education,
    },
    profile,
  );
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
  const selectedToolsHtml = (data.selectedTools || [])
    .map(
      (tool) => `
        <article class="resume-item">
          <h3 class="item-title">${escapeHtml(tool.name)}</h3>
          <p class="item-subtitle">${escapeHtml(tool.description)}</p>
        </article>`,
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
    .summary {
      font-size: 9.8pt;
      margin: 0 0 10pt 0;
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
    ${data.summary ? `<p class="summary">${escapeHtml(data.summary)}</p>` : ""}
    ${selectedToolsHtml ? `<section aria-labelledby="sec-tools"><h2 id="sec-tools">Selected Tools</h2>${selectedToolsHtml}</section>` : ""}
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
  if (data.summary) lines.push("", data.summary);

  if (data.selectedTools?.length) {
    lines.push("", "SELECTED TOOLS", "==============");
    for (const tool of data.selectedTools) {
      lines.push(tool.name, `- ${tool.description}`, "");
    }
  }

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
 * Build an ATS-friendly PDF File/Blob from extracted resume data.
 * @param {ReturnType<typeof extractResumeData>} data
 * @param {string} [filename]
 * @returns {Blob}
 */
export function buildAtsResumePdfBlob(data, filename = data?.filename || RESUME_PDF_FILENAME) {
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
 * and display it in an accessible in-page preview modal with a role profile switcher
 * (`mobile` | `gameplaytools`) and a manual Download Resume button.
 * @param {HTMLElement | null} [triggerEl]
 * @param {{ profile?: string }} [options]
 */
export async function requestResume(triggerEl = null, { profile } = {}) {
  if (typeof document === "undefined") return null;

  const ownsLoading = Boolean(triggerEl && triggerEl.getAttribute?.("aria-busy") !== "true");
  if (ownsLoading) {
    setButtonLoading(triggerEl, true);
  }

  try {
    // Allow the browser to paint the loading spinner before PDF generation.
    await yieldToPaint();

    let activeProfile = resolveResumeProfile(profile);
    let activeData = extractResumeData(document, { profile: activeProfile });
    let activeFilename = activeData.filename;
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
    const safeProfileSwitchAriaLabel = escapeHtml(t("contact.form.profileSwitchAriaLabel"));
    const safeMobileLabel = escapeHtml(t("contact.form.profileMobile"));
    const safeGameplayToolsLabel = escapeHtml(t("contact.form.profileGameplayTools"));

    const profileBtnClass = (isActive) =>
      `inline-flex items-center justify-center min-h-[34px] px-2.5 py-1 rounded-[5px] border-none font-mono text-[0.75rem] leading-none cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${
        isActive
          ? "bg-accent text-bg-primary font-semibold"
          : "bg-transparent text-text-secondary hover:text-text-primary"
      }`;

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
            <div class="inline-flex items-center gap-0.5 rounded-[6px] border border-border bg-bg-tertiary p-0.5" role="group" aria-label="${safeProfileSwitchAriaLabel}" data-resume-profile-switch>
              <button type="button" data-resume-profile="mobile" aria-pressed="${activeProfile === "mobile" ? "true" : "false"}" class="${profileBtnClass(activeProfile === "mobile")}">${safeMobileLabel}</button>
              <button type="button" data-resume-profile="gameplaytools" aria-pressed="${activeProfile === "gameplaytools" ? "true" : "false"}" class="${profileBtnClass(activeProfile === "gameplaytools")}">${safeGameplayToolsLabel}</button>
            </div>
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

    const profileButtons = Array.from(overlay.querySelectorAll?.("[data-resume-profile]") || []);
    for (const btn of profileButtons) {
      btn.addEventListener?.("click", () => {
        const nextProfile = resolveResumeProfile(btn.getAttribute?.("data-resume-profile"));
        if (nextProfile === activeProfile) return;

        activeProfile = nextProfile;
        activeData = extractResumeData(document, { profile: activeProfile });
        activeFilename = activeData.filename;

        const nextBlob = buildAtsResumePdfBlob(activeData, activeFilename);
        const nextUrl = URL.createObjectURL(nextBlob);
        const prevUrl = activePdfUrl;
        activePdfUrl = nextUrl;
        if (prevUrl) {
          URL.revokeObjectURL(prevUrl);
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

        for (const otherBtn of profileButtons) {
          const isSelected = otherBtn.getAttribute?.("data-resume-profile") === activeProfile;
          otherBtn.setAttribute?.("aria-pressed", isSelected ? "true" : "false");
          if (otherBtn.className !== undefined) {
            otherBtn.className = profileBtnClass(isSelected);
          }
        }

        mountViewer(nextUrl, modalTitle);
      });
    }

    overlay.querySelector(".resume-modal-close")?.focus?.();

    return {
      data: activeData,
      pdfUrl: activePdfUrl,
      filename: activeFilename,
      profile: activeProfile,
    };
  } finally {
    if (ownsLoading) {
      setButtonLoading(triggerEl, false);
    }
  }
}
