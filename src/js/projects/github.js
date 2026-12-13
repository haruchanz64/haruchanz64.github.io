import bundledGithubProjects from "../../data/github-projects.json" with { type: "json" };
import { onDomReady } from "../core/dom.js";
import { i18nReady, t } from "../core/i18n.js";
import { formatReleaseDate } from "./github-config.js";
import { resolveFeaturedProjectDetails, resolveToolDetails } from "./project-details.js";
import { openProjectModal } from "./project-modal.js";
import { renderProjectGrid } from "./projects-shared.js";

const FILTER_CHIP_CLASS =
  "tools-filter-chip inline-flex items-center gap-1.5 min-h-11 desktop:min-h-9 px-3 py-1.5 rounded-[4px] border border-border bg-bg-tertiary font-mono text-xs text-text-secondary transition-colors duration-150 hover:border-accent hover:text-accent aria-[pressed=true]:border-accent aria-[pressed=true]:bg-accent/10 aria-[pressed=true]:text-accent aria-[pressed=true]:font-semibold";

function mapRepoItem(repo) {
  const details = resolveToolDetails(repo);
  return {
    url: repo.html_url,
    title: repo.name,
    category: details.category,
    dateTime: details.releasedAt,
    dateLabel: formatReleaseDate(details.releasedAt),
    description:
      details.cardDescription || repo.description || details.summary || t("projects.noDescription"),
    tags: details.cardTags,
    cueLabel: t("projects.viewBreakdown"),
    onSelect: (triggerEl) => openProjectModal(details, triggerEl),
  };
}

function updateToolsCount(countEl, shown, total) {
  if (!countEl) return;
  countEl.textContent = t("projects.toolsCount", { shown, total });
}

function renderFilterBar({ filterBar, categories, activeCategory, onSelect }) {
  if (!filterBar) return;
  if (categories.length <= 1) {
    filterBar.replaceChildren();
    return;
  }

  const options = [
    { id: "all", label: t("projects.filterAll") },
    ...categories.map((category) => ({ id: category, label: category })),
  ];

  const buttons = options.map((option) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = FILTER_CHIP_CLASS;
    btn.dataset.category = option.id;
    btn.setAttribute("aria-pressed", String(option.id === activeCategory));
    btn.textContent = option.label;
    btn.addEventListener("click", () => onSelect(option.id));
    return btn;
  });

  filterBar.replaceChildren(...buttons);
}

async function initGithubProjects() {
  await i18nReady;

  document.querySelectorAll("[data-open-featured-project]").forEach((trigger) => {
    const projectId = trigger.getAttribute("data-open-featured-project");
    const details = resolveFeaturedProjectDetails(projectId);
    if (!details) return;
    trigger.addEventListener("click", () => openProjectModal(details, trigger));
  });

  const grid = document.getElementById("tools-grid");
  if (!grid) return;

  const projects = Array.isArray(bundledGithubProjects) ? bundledGithubProjects : null;

  if (!projects) {
    const failedEl = document.createElement("p");
    failedEl.className = "col-span-full text-text-secondary font-mono text-sm";
    failedEl.textContent = t("projects.failedToLoad");
    grid.replaceChildren(failedEl);
    return;
  }

  const filterBar = document.getElementById("tools-filter-bar");
  const countEl = document.getElementById("tools-count");
  const enriched = projects.map((repo) => ({
    repo,
    category: resolveToolDetails(repo).category || "",
  }));

  const categories = [...new Set(enriched.map((entry) => entry.category).filter(Boolean))];
  let activeCategory = "all";

  const applyFilter = (nextCategory, { animate = false } = {}) => {
    activeCategory = nextCategory;
    const filtered =
      activeCategory === "all"
        ? projects
        : enriched.filter((entry) => entry.category === activeCategory).map((entry) => entry.repo);

    const updateDom = () => {
      renderProjectGrid({
        grid,
        items: filtered,
        emptyMessage: t("projects.noneFound"),
        mapItem: mapRepoItem,
      });
      updateToolsCount(countEl, filtered.length, projects.length);
      if (filterBar) {
        for (const btn of filterBar.querySelectorAll("button[data-category]")) {
          btn.setAttribute("aria-pressed", String(btn.dataset.category === activeCategory));
        }
      }
    };

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (animate && !reducedMotion && typeof document.startViewTransition === "function") {
      document.startViewTransition(updateDom);
    } else {
      updateDom();
    }
  };

  renderFilterBar({
    filterBar,
    categories,
    activeCategory,
    onSelect: (category) => {
      if (category === activeCategory) return;
      applyFilter(category, { animate: true });
    },
  });

  applyFilter("all", { animate: false });
}

export const githubProjectsReady = onDomReady(initGithubProjects);
