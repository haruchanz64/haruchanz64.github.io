import bundledGithubProjects from "../../data/github-projects.json" with { type: "json" };
import { onDomReady } from "../core/dom.js";
import { i18nReady, t } from "../core/i18n.js";
import { formatReleaseDate } from "./github-config.js";
import { resolveFeaturedProjectDetails, resolveToolDetails } from "./project-details.js";
import { openProjectModal } from "./project-modal.js";
import { renderProjectGrid } from "./projects-shared.js";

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
    const failedMessage = t("projects.failedToLoad");
    grid.innerHTML = `<p class="col-span-full text-text-secondary">${failedMessage}</p>`;
    return;
  }

  renderProjectGrid({
    grid,
    items: projects,
    emptyMessage: t("projects.noneFound"),
    mapItem: mapRepoItem,
  });
}

export const githubProjectsReady = onDomReady(initGithubProjects);
