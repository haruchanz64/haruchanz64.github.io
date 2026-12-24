import bundledGithubProjects from "../../data/github-projects.json" with { type: "json" };
import { onDomReady } from "../core/dom.js";
import { formatReleaseDate } from "./github-config.js";
import { renderProjectGrid } from "./projects-shared.js";

function mapRepoItem(repo) {
  const topics = Array.isArray(repo.topics) ? repo.topics.filter(Boolean) : [];
  const tags = topics.length > 0 ? topics.slice(0, 3) : repo.language ? [repo.language] : [];

  return {
    url: repo.html_url,
    title: repo.name,
    dateTime: repo.released_at || "",
    dateLabel: formatReleaseDate(repo.released_at),
    description: repo.description || "No description provided.",
    tags,
    cueLabel: "GitHub ↗",
  };
}

function initGithubProjects() {
  const grid = document.getElementById("tools-grid");
  if (!grid) return;

  const projects = Array.isArray(bundledGithubProjects) ? bundledGithubProjects : null;
  if (!projects) {
    const failedEl = document.createElement("p");
    failedEl.className = "text-text-secondary font-mono text-sm";
    failedEl.textContent = "Unable to load projects.";
    grid.replaceChildren(failedEl);
    return;
  }

  renderProjectGrid({
    grid,
    items: projects,
    emptyMessage: "No projects found.",
    mapItem: mapRepoItem,
  });

  const countEl = document.getElementById("tools-count");
  if (countEl) {
    countEl.textContent = `${projects.length} ${projects.length === 1 ? "tool" : "tools"}`;
  }
}

export const githubProjectsReady = onDomReady(initGithubProjects);
