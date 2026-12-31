import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { formatReleaseDate } from "./src/js/projects/github-config.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBreakableTitleHtml(title) {
  return String(title ?? "")
    .split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/)
    .map(escapeHtml)
    .join("<wbr>");
}

function renderProjectsHtml(projects) {
  if (!Array.isArray(projects) || projects.length === 0) {
    return '<p class="text-text-secondary font-mono text-sm py-4">No projects found.</p>';
  }

  const rows = projects
    .map((repo) => {
      const topics = Array.isArray(repo.topics) ? repo.topics.filter(Boolean) : [];
      const tags = topics.length > 0 ? topics.slice(0, 3) : repo.language ? [repo.language] : [];
      const dateTime = repo.released_at || "";
      const dateLabel = formatReleaseDate(repo.released_at);
      const description = repo.description || "No description provided.";
      const tagsHtml =
        tags.length > 0
          ? `<p class="font-mono text-xs text-text-muted m-0">${escapeHtml(tags.join(" · "))}</p>`
          : "";
      const timeHtml = dateLabel
        ? `<time class="font-mono text-xs tabular-nums text-text-muted whitespace-nowrap shrink-0"${dateTime ? ` datetime="${escapeHtml(dateTime)}"` : ""}>${escapeHtml(dateLabel)}</time>`
        : "";

      return [
        `<a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="project-row group flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 sm:gap-6 py-4 px-0 sm:px-2 sm:-mx-2 rounded-[4px] transition-colors duration-150 ease-in-out w-full max-w-full bg-transparent border-0 no-underline text-inherit text-left font-main hover:bg-bg-secondary/70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2">`,
        `<div class="w-full min-w-0 flex-1 flex flex-col text-left">`,
        `<h3 class="font-display text-base leading-[1.3] tracking-[-0.015em] font-bold mb-1 text-text-primary group-hover:text-accent transition-colors duration-150 wrap-break-word">${formatBreakableTitleHtml(repo.name)}</h3>`,
        `<p class="text-sm leading-[1.6] text-text-secondary mb-2">${escapeHtml(description)}</p>`,
        tagsHtml,
        `</div>`,
        `<div class="flex flex-row sm:flex-col items-baseline sm:items-end justify-between gap-2 shrink-0">`,
        timeHtml,
        `<span class="font-mono text-xs text-text-muted whitespace-nowrap transition-colors duration-150 ease-in-out group-hover:text-accent" aria-hidden="true">GitHub ↗</span>`,
        `</div>`,
        `</a>`,
      ].join("");
    })
    .join("");

  return `<div class="project-list flex flex-col divide-y divide-border/80 border-t border-b border-border/80">${rows}</div>`;
}

function prerenderProjectsPlugin() {
  return {
    name: "prerender-projects",
    transformIndexHtml(html) {
      if (!html.includes('id="tools-grid"')) return html;

      const projectsPath = resolve(__dirname, "src/data/github-projects.json");
      const projects = JSON.parse(readFileSync(projectsPath, "utf8"));
      const countLabel = `${projects.length} ${projects.length === 1 ? "tool" : "tools"}`;
      const gridHtml = renderProjectsHtml(projects);

      return html
        .replace(
          /(<span id="tools-count"[^>]*>)[\s\S]*?(<\/span>)/,
          `$1${escapeHtml(countLabel)}$2`,
        )
        .replace(/(<div id="tools-grid">)[\s\S]*?(<\/div>)/, `$1${gridHtml}$2`);
    },
  };
}

function minifyHtmlPlugin() {
  return {
    name: "minify-html",
    transformIndexHtml(html) {
      return html
        .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
        .replace(/>\s+</g, "><")
        .replace(/\s{2,}/g, " ")
        .trim();
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [tailwindcss(), prerenderProjectsPlugin(), minifyHtmlPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        notFound: resolve(__dirname, "404.html"),
        maintenance: resolve(__dirname, "maintenance.html"),
      },
    },
  },
});
