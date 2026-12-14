import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import {
  buildAtsCvHtml,
  buildAtsCvText,
  buildCvData,
  CV_COOLDOWN_MS,
  CV_DEFAULT_LOCATION,
  CV_EMAIL,
  CV_FULL_NAME,
  CV_PDF_FILENAME,
  escapeHtml,
  extractCvData,
  formatCompanyForCv,
  formatDisplayUrl,
  isCvRequestAllowed,
  MIN_CV_PAGE_TIME_MS,
  normalizeText,
  requestCv,
} from "../src/js/cv/cv.js";
import { buildAtsCvPdfBytes, toPdfSafeText, wrapPdfText } from "../src/js/cv/pdf-builder.js";
import {
  clampZoom,
  createPdfIframeMarkup,
  createPdfToolbarMarkup,
  formatZoomPercent,
  PDF_ZOOM_MAX,
  PDF_ZOOM_MIN,
} from "../src/js/ui/pdf-preview.js";

function createElement({
  textContent = "",
  attributes = {},
  dataset = {},
  childrenBySelector = {},
} = {}) {
  return {
    textContent,
    dataset,
    href: attributes.href || "",
    getAttribute(name) {
      return Object.hasOwn(attributes, name) ? attributes[name] : null;
    },
    querySelector(selector) {
      const list = childrenBySelector[selector];
      return list && list.length > 0 ? list[0] : null;
    },
    querySelectorAll(selector) {
      return childrenBySelector[selector] || [];
    },
  };
}

function createMockDocument() {
  const aboutSection = createElement({
    textContent: "SECRET_ABOUT_SECTION_TEXT",
  });

  const experienceSection = createElement({
    childrenBySelector: {
      ".experience-item": [
        createElement({
          childrenBySelector: {
            ".experience-role": [createElement({ textContent: "College Instructor" })],
            ".experience-date": [
              createElement({
                textContent: "July 2026 – Present · 5 mos",
                dataset: { dateRange: "July 2026 – Present" },
              }),
            ],
            ".experience-company": [
              createElement({ textContent: "University of Caloocan City · Part-Time" }),
            ],
            ".experience-location": [
              createElement({ textContent: "Caloocan City, Metro Manila, Philippines" }),
            ],
            ".experience-list li": [
              createElement({ textContent: "Teach game design theory and prototyping." }),
            ],
          },
        }),
        createElement({
          childrenBySelector: {
            ".experience-role": [createElement({ textContent: "Full-Stack Software Engineer" })],
            ".experience-date": [
              createElement({
                textContent: "August 2025 – December 2026",
                dataset: { dateRange: "August 2025 – December 2026" },
              }),
            ],
            ".experience-company": [
              createElement({ textContent: "PicStar Software OPC · Contract" }),
            ],
            ".experience-location": [
              createElement({ textContent: "Las Piñas, Metro Manila, Philippines" }),
            ],
            ".experience-list li": [
              createElement({
                textContent:
                  "Owned end-to-end architecture and development of PicStar as the sole engineer.",
              }),
            ],
          },
        }),
      ],
    },
  });

  const educationSection = createElement({
    childrenBySelector: {
      ".experience-item": [
        createElement({
          childrenBySelector: {
            ".experience-role": [
              createElement({
                textContent: "Bachelor of Science in Entertainment and Multimedia Computing",
              }),
            ],
            ".experience-major": [
              createElement({ textContent: "Programming and Interactive Systems" }),
            ],
            ".experience-date": [createElement({ textContent: "August 2021 – April 2025" })],
            ".experience-company": [createElement({ textContent: "University of Caloocan City" })],
            ".experience-location": [
              createElement({ textContent: "Caloocan City, Metro Manila, Philippines" }),
            ],
            ".experience-list li": [
              createElement({ textContent: "Relevant Coursework: Game Programming 1-3." }),
            ],
          },
        }),
      ],
    },
  });

  const contactSection = createElement({
    childrenBySelector: {
      ".social-links a": [
        createElement({
          attributes: {
            "aria-label": "GitHub",
            href: "https://github.com/haruchanz64",
          },
        }),
        createElement({
          attributes: {
            "aria-label": "LinkedIn",
            href: "https://www.linkedin.com/in/aronjakeradam/",
          },
        }),
        createElement({
          attributes: {
            "aria-label": "itch.io",
            href: "https://haruchanz64.itch.io",
          },
        }),
      ],
    },
  });

  const sections = {
    about: aboutSection,
    experience: experienceSection,
    education: educationSection,
    contact: contactSection,
  };

  return {
    getElementById(id) {
      return sections[id] || null;
    },
  };
}

describe("cv helpers", () => {
  it("normalizes whitespace and escapes HTML", () => {
    assert.equal(normalizeText("  Hello\n\t world  "), "Hello world");
    assert.equal(escapeHtml('<a & "b">'), "&lt;a &amp; &quot;b&quot;&gt;");
  });

  it("formats display URLs, mailto links, and company employment qualifiers cleanly", () => {
    assert.equal(formatDisplayUrl("mailto:radam.aronjake@gmail.com"), "radam.aronjake@gmail.com");
    assert.equal(
      formatDisplayUrl("https://www.linkedin.com/in/aronjakeradam/"),
      "linkedin.com/in/aronjakeradam",
    );
    assert.equal(
      formatCompanyForCv("PicStar Software OPC · Contract"),
      "PicStar Software OPC (Contract)",
    );
    assert.equal(
      formatCompanyForCv("University of Caloocan City · Part-Time"),
      "University of Caloocan City (Part-Time)",
    );
    assert.equal(formatCompanyForCv("GridLock-Games Studio"), "GridLock-Games Studio");
  });

  it("gates CV requests against untrusted, rushed, or rapid-repeat triggers", () => {
    assert.equal(
      isCvRequestAllowed({ isTrusted: false, elapsedMs: 5000, hasInteracted: true }),
      false,
    );
    assert.equal(
      isCvRequestAllowed({ isTrusted: true, elapsedMs: 5000, hasInteracted: false }),
      false,
    );
    assert.equal(
      isCvRequestAllowed({
        isTrusted: true,
        elapsedMs: MIN_CV_PAGE_TIME_MS - 1,
        hasInteracted: true,
      }),
      false,
    );
    assert.equal(
      isCvRequestAllowed({
        isTrusted: true,
        elapsedMs: MIN_CV_PAGE_TIME_MS,
        hasInteracted: true,
        lastTriggeredAt: 1000,
        now: 1000 + CV_COOLDOWN_MS - 1,
      }),
      false,
    );
    assert.equal(
      isCvRequestAllowed({
        isTrusted: true,
        elapsedMs: MIN_CV_PAGE_TIME_MS + 100,
        hasInteracted: true,
        lastTriggeredAt: 1000,
        now: 1000 + CV_COOLDOWN_MS + 1,
      }),
      true,
    );
  });
});

describe("extractCvData", () => {
  it("extracts unified CV data with Email/LinkedIn/GitHub links, single experience list, and excludes #about", () => {
    const data = extractCvData(createMockDocument());
    assert.equal(data.fullName, CV_FULL_NAME);
    assert.equal(data.location, CV_DEFAULT_LOCATION);
    assert.equal(data.filename, CV_PDF_FILENAME);
    assert.equal(data.summary, undefined);
    assert.equal(data.references, undefined);
    assert.equal(data.selectedTools, undefined);
    assert.deepEqual(
      data.links.map((l) => l.label),
      ["Email", "LinkedIn", "GitHub"],
    );
    assert.equal(data.links[0].url, `mailto:${CV_EMAIL}`);
    assert.deepEqual(
      data.experience.map((e) => e.role),
      ["College Instructor", "Full-Stack Software Engineer"],
    );
    assert.equal(data.experience[1].date, "August 2025 – December 2026");
    assert.ok(data.skills.some((g) => g.category === "Unity & Tooling"));
    assert.ok(data.skills.some((g) => g.category === "Mobile & Backend"));
    assert.ok(data.skills.some((g) => g.category === "Spoken Languages"));
    assert.equal(JSON.stringify(data).includes("SECRET_ABOUT_SECTION_TEXT"), false);
  });

  it("always pulls English text from en_us.json when data-i18n attributes are present", () => {
    const doc = createElement({});
    const expSection = createElement({
      childrenBySelector: {
        ".experience-item": [
          createElement({
            childrenBySelector: {
              ".experience-role": [
                createElement({
                  textContent: "Filipino Role",
                  attributes: { "data-i18n": "experience.items.0.role" },
                }),
              ],
              ".experience-date": [
                createElement({
                  textContent: "Hulyo 2026 – Kasalukuyan",
                  attributes: { "data-i18n": "experience.items.0.date" },
                }),
              ],
              ".experience-company": [
                createElement({
                  textContent: "UCC",
                  attributes: { "data-i18n": "experience.items.0.company" },
                }),
              ],
              ".experience-location": [
                createElement({
                  textContent: "Caloocan",
                  attributes: { "data-i18n": "experience.items.0.location" },
                }),
              ],
              ".experience-list li": [
                createElement({
                  textContent: "Nagtuturo",
                  attributes: { "data-i18n": "experience.items.0.b0" },
                }),
              ],
            },
          }),
        ],
      },
    });
    const eduSection = createElement({
      childrenBySelector: {
        ".experience-item": [
          createElement({
            childrenBySelector: {
              ".experience-role": [
                createElement({
                  textContent: "Degree",
                  attributes: { "data-i18n": "education.items.0.degree" },
                }),
              ],
              ".experience-date": [
                createElement({
                  textContent: "Agosto 2021 – Abril 2025",
                  attributes: { "data-i18n": "education.items.0.date" },
                }),
              ],
              ".experience-company": [
                createElement({
                  textContent: "UCC",
                  attributes: { "data-i18n": "education.items.0.school" },
                }),
              ],
              ".experience-list li": [
                createElement({
                  textContent: "Mga Kurso",
                  attributes: { "data-i18n": "education.items.0.b0" },
                }),
              ],
            },
          }),
        ],
      },
    });

    const localizedDoc = {
      ...doc,
      getElementById(id) {
        if (id === "experience") return expSection;
        if (id === "education") return eduSection;
        return null;
      },
    };

    const data = extractCvData(localizedDoc);
    assert.equal(data.experience[0].role, "College Instructor");
    assert.equal(data.experience[0].date, "July 2026 – Present");
    assert.equal(data.education[0].date, "August 2021 – April 2025");
    assert.match(data.education[0].bullets[0], /^Relevant Coursework:/);
  });
});

describe("buildAtsCvHtml and buildAtsCvText", () => {
  it("renders Work Experience, Technical Skills, and Education with email in header and without summary, tools, or references", () => {
    const data = extractCvData(createMockDocument());
    const html = buildAtsCvHtml(data);
    const text = buildAtsCvText(data);

    assert.ok(html.includes("<title>Aron Jake S. Radam - Curriculum Vitae</title>"));
    assert.ok(html.includes("<h1>Aron Jake S. Radam</h1>"));
    assert.ok(html.includes(`mailto:${CV_EMAIL}`));
    assert.ok(html.includes("Work Experience"));
    assert.ok(html.includes("Technical Skills"));
    assert.ok(html.includes("Education"));
    assert.equal(html.includes("Professional Summary"), false);
    assert.equal(html.includes("Selected Tools"), false);
    assert.equal(html.includes("Character References"), false);
    assert.equal(html.includes("haruchanz64.github.io"), false);

    assert.ok(text.includes("WORK EXPERIENCE"));
    assert.ok(text.includes("TECHNICAL SKILLS"));
    assert.ok(text.includes("EDUCATION"));
    assert.ok(text.includes(CV_EMAIL));
    assert.equal(text.includes("PROFESSIONAL SUMMARY"), false);
    assert.equal(text.includes("SELECTED TOOLS"), false);
    assert.equal(text.includes("CHARACTER REFERENCES"), false);
    assert.equal(text.includes("haruchanz64.github.io"), false);
  });
});

describe("buildAtsCvPdfBytes", () => {
  it("normalizes punctuation and wraps text", () => {
    assert.equal(
      toPdfSafeText("August 2025 – December 2026 · Contract"),
      "August 2025 - December 2026 | Contract",
    );
    const wrapped = wrapPdfText("One two three four five six seven eight nine ten", 90, 10, false);
    assert.ok(wrapped.length > 1);
  });

  it("generates a valid PDF 1.4 Curriculum Vitae with clickable Email/LinkedIn/GitHub links and WinAnsi encoding", () => {
    const data = extractCvData(createMockDocument());
    const bytes = buildAtsCvPdfBytes(data);
    const pdfText = new TextDecoder().decode(bytes);

    assert.ok(pdfText.startsWith("%PDF-1.4\n"));
    assert.ok(pdfText.endsWith("%%EOF\n"));
    assert.ok(pdfText.includes("/Title (Aron Jake S. Radam - Curriculum Vitae)"));
    assert.ok(pdfText.includes("/BaseFont /Helvetica"));
    assert.ok(pdfText.includes(`/URI (mailto:${CV_EMAIL})`));
    assert.ok(pdfText.includes("/URI (https://www.linkedin.com/in/aronjakeradam/)"));
    assert.ok(pdfText.includes("/URI (https://github.com/haruchanz64)"));
    assert.equal(pdfText.includes("haruchanz64.github.io"), false);
    assert.ok(pdfText.includes("(WORK EXPERIENCE) Tj"));
    assert.ok(pdfText.includes("(TECHNICAL SKILLS) Tj"));
    assert.ok(pdfText.includes("(EDUCATION) Tj"));
    assert.equal(pdfText.includes("(PROFESSIONAL SUMMARY) Tj"), false);
    assert.equal(pdfText.includes("(SELECTED TOOLS"), false);
    assert.equal(pdfText.includes("(CHARACTER REFERENCES) Tj"), false);
    // ñ is octal 361 in WinAnsiEncoding
    assert.ok(pdfText.includes("Las Pi\\361as"));
  });

  it("renders the real portfolio en_us.json data cleanly across 1 to 2 A4 pages", async () => {
    const enRaw = await readFile(new URL("../src/locales/en_us.json", import.meta.url), "utf8");
    const en = JSON.parse(enRaw);
    const experience = Object.keys(en.experience.items)
      .sort((a, b) => Number(a) - Number(b))
      .map((key) => {
        const item = en.experience.items[key];
        const bullets = Object.keys(item)
          .filter((k) => /^b\d+$/.test(k))
          .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
          .map((k) => item[k]);
        return {
          role: item.role,
          date: item.date,
          company: item.company,
          location: item.location,
          bullets,
        };
      });
    const edu = en.education.items["0"];
    const cvData = buildCvData({
      links: [
        { label: "LinkedIn", url: "https://www.linkedin.com/in/aronjakeradam/" },
        { label: "GitHub", url: "https://github.com/haruchanz64" },
      ],
      experience,
      education: [
        {
          degree: edu.degree,
          major: edu.major,
          date: edu.date,
          school: edu.school,
          location: edu.location,
          bullets: [edu.b0],
        },
      ],
    });

    const pdfText = new TextDecoder().decode(buildAtsCvPdfBytes(cvData));
    const countMatch = /\/Count (\d+)/.exec(pdfText);
    assert.ok(countMatch);
    const pageCount = Number(countMatch[1]);
    assert.ok(pageCount >= 1 && pageCount <= 2, `Expected 1-2 pages, got ${pageCount}`);
    assert.ok(pdfText.includes("PicStar Software OPC \\(Contract\\)"));
    assert.ok(pdfText.includes("August 2025 - December 2026"));
  });
});

describe("requestCv modal and async loading", () => {
  it("toggles loading state and opens #cv-modal without a profile switcher", async () => {
    const prevDocument = globalThis.document;
    const prevCreateObjectURL = URL.createObjectURL;
    const prevRevokeObjectURL = URL.revokeObjectURL;

    const btnText = { style: { display: "inline" } };
    const btnSpinner = { style: { display: "none" } };
    const attrs = new Map();
    const triggerEl = {
      disabled: false,
      setAttribute(name, value) {
        attrs.set(name, value);
      },
      getAttribute(name) {
        return attrs.get(name) ?? null;
      },
      querySelector(selector) {
        if (selector === ".btn-text") return btnText;
        if (selector === ".btn-spinner") return btnSpinner;
        return null;
      },
    };

    const appended = [];
    const baseDoc = createMockDocument();
    const closeBtn = { addEventListener() {}, focus() {} };
    const modalStub = {
      id: "",
      className: "",
      innerHTML: "",
      setAttribute() {},
      addEventListener() {},
      remove() {},
      querySelector(selector) {
        if (selector === ".pdf-modal-close") return closeBtn;
        return null;
      },
    };

    globalThis.document = {
      ...baseDoc,
      activeElement: null,
      body: {
        style: { overflow: "" },
        appendChild(el) {
          appended.push(el);
        },
      },
      createElement() {
        return modalStub;
      },
      addEventListener() {},
    };
    URL.createObjectURL = () => "blob:mock-cv";
    URL.revokeObjectURL = () => {};

    try {
      const pending = requestCv(triggerEl);

      assert.equal(triggerEl.disabled, true);
      assert.equal(triggerEl.getAttribute("aria-busy"), "true");
      assert.equal(btnText.style.display, "none");
      assert.equal(btnSpinner.style.display, "inline");

      const result = await pending;
      assert.equal(result.pdfUrl, "blob:mock-cv");
      assert.equal(result.filename, CV_PDF_FILENAME);
      assert.equal(modalStub.id, "cv-modal");
      assert.equal(appended.length, 1);
      assert.equal(modalStub.innerHTML.includes("data-resume-profile-switch"), false);
      assert.ok(modalStub.innerHTML.includes(`download="${CV_PDF_FILENAME}"`));
      assert.ok(modalStub.innerHTML.includes('role="toolbar"'));
      assert.ok(modalStub.innerHTML.includes('data-pdf-action="print"'));
      assert.ok(modalStub.innerHTML.includes('data-pdf-action="open-tab"'));

      assert.equal(triggerEl.disabled, false);
      assert.equal(triggerEl.getAttribute("aria-busy"), "false");
      assert.equal(btnText.style.display, "inline");
      assert.equal(btnSpinner.style.display, "none");
    } finally {
      globalThis.document = prevDocument;
      URL.createObjectURL = prevCreateObjectURL;
      URL.revokeObjectURL = prevRevokeObjectURL;
    }
  });
});

describe("pdf preview viewer controls", () => {
  it("clamps zoom values and formats zoom percentages", () => {
    assert.equal(clampZoom(0.1), PDF_ZOOM_MIN);
    assert.equal(clampZoom(9), PDF_ZOOM_MAX);
    assert.equal(clampZoom(1.25), 1.25);
    assert.equal(clampZoom(Number.NaN), 1);
    assert.equal(formatZoomPercent(1), "100%");
    assert.equal(formatZoomPercent(1.75), "175%");
  });

  it("renders accessible toolbar controls and respects optional print/open-in-tab flags", () => {
    const cvBar = createPdfToolbarMarkup({
      pdfUrl: "blob:cv",
      allowPrint: true,
      allowOpenInTab: true,
    });
    assert.ok(cvBar.includes('role="toolbar"'));
    assert.ok(cvBar.includes('data-pdf-action="prev-page"'));
    assert.ok(cvBar.includes('data-pdf-action="next-page"'));
    assert.ok(cvBar.includes('data-pdf-action="zoom-out"'));
    assert.ok(cvBar.includes('data-pdf-action="zoom-in"'));
    assert.ok(cvBar.includes('data-pdf-action="fit-width"'));
    assert.ok(cvBar.includes('data-pdf-action="fullscreen"'));
    assert.ok(cvBar.includes('data-pdf-action="print"'));
    assert.ok(cvBar.includes('data-pdf-action="open-tab"'));

    const caseStudyBar = createPdfToolbarMarkup({
      pdfUrl: "/docs/trash-frenzy-case-study.pdf",
      allowPrint: false,
      allowOpenInTab: false,
    });
    assert.ok(caseStudyBar.includes('data-pdf-action="fullscreen"'));
    assert.ok(caseStudyBar.includes('data-pdf-action="zoom-in"'));
    assert.equal(caseStudyBar.includes('data-pdf-action="print"'), false);
    assert.equal(caseStudyBar.includes('data-pdf-action="open-tab"'), false);

    const iframeMarkup = createPdfIframeMarkup("/docs/test.pdf", "Test PDF");
    assert.ok(iframeMarkup.includes("#toolbar=1"));
  });
});
