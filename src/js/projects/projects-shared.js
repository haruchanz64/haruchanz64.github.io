const PROJECT_LIST_CLASS =
  "project-list flex flex-col divide-y divide-border/80 border-t border-b border-border/80";
const PROJECT_ROW_CLASS =
  "project-row group flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 sm:gap-6 py-4 px-0 sm:px-2 sm:-mx-2 rounded-[4px] transition-colors duration-150 ease-in-out w-full max-w-full bg-transparent border-0 no-underline text-inherit text-left font-main hover:bg-bg-secondary/70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2";
const PROJECT_INFO_CLASS = "w-full min-w-0 flex-1 flex flex-col text-left";
const PROJECT_DATE_CLASS =
  "font-mono text-xs tabular-nums text-text-muted whitespace-nowrap shrink-0";
const PROJECT_ROW_TITLE_CLASS =
  "font-display text-base leading-[1.3] tracking-[-0.015em] font-bold mb-1 text-text-primary group-hover:text-accent transition-colors duration-150 wrap-break-word";
const PROJECT_ROW_DESC_CLASS = "text-sm leading-[1.6] text-text-secondary mb-2 last:mb-0";
const PROJECT_ROW_TAGS_CLASS = "font-mono text-xs text-text-muted m-0";
const PROJECT_ROW_SIDE_CLASS =
  "flex flex-row sm:flex-col items-baseline sm:items-end justify-between gap-2 shrink-0";
const PROJECT_CUE_CLASS =
  "font-mono text-xs text-text-muted whitespace-nowrap transition-colors duration-150 ease-in-out group-hover:text-accent";

function appendBreakableTitle(element, title) {
  const parts = String(title ?? "").split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/);
  parts.forEach((part, index) => {
    if (index > 0) {
      element.appendChild(document.createElement("wbr"));
    }
    element.appendChild(document.createTextNode(part));
  });
}

/**
 * Render a list of project items into `grid` as a plain divided list of direct links.
 * @template T
 * @param {{
 *   grid: HTMLElement,
 *   items: T[],
 *   emptyMessage: string,
 *   mapItem: (item: T) => {
 *     url: string,
 *     title: string,
 *     description: string,
 *     dateTime?: string,
 *     dateLabel?: string,
 *     tags?: string[],
 *     cueLabel?: string,
 *   },
 * }} options
 * @returns {HTMLAnchorElement[]}
 */
export function renderProjectGrid({ grid, items, emptyMessage, mapItem }) {
  if (!Array.isArray(items) || items.length === 0) {
    const emptyEl = document.createElement("p");
    emptyEl.className = "text-text-secondary font-mono text-sm py-4";
    emptyEl.textContent = emptyMessage;
    grid.replaceChildren(emptyEl);
    return [];
  }

  const listContainer = document.createElement("div");
  listContainer.className = PROJECT_LIST_CLASS;

  const rendered = items.map((item) => {
    const { url, title, description, dateLabel, dateTime, tags, cueLabel } = mapItem(item);

    const entry = document.createElement("a");
    entry.href = url;
    entry.target = "_blank";
    entry.rel = "noopener noreferrer";
    entry.className = PROJECT_ROW_CLASS;

    const info = document.createElement("div");
    info.className = PROJECT_INFO_CLASS;

    const titleEl = document.createElement("h3");
    titleEl.className = PROJECT_ROW_TITLE_CLASS;
    appendBreakableTitle(titleEl, title);
    info.appendChild(titleEl);

    const descEl = document.createElement("p");
    descEl.className = PROJECT_ROW_DESC_CLASS;
    descEl.textContent = description;
    info.appendChild(descEl);

    if (Array.isArray(tags) && tags.length > 0) {
      const tagsEl = document.createElement("p");
      tagsEl.className = PROJECT_ROW_TAGS_CLASS;
      tagsEl.textContent = tags.slice(0, 3).join(" · ");
      info.appendChild(tagsEl);
    }

    entry.appendChild(info);

    if (dateLabel || cueLabel) {
      const side = document.createElement("div");
      side.className = PROJECT_ROW_SIDE_CLASS;
      if (dateLabel) {
        const timeEl = document.createElement("time");
        timeEl.className = PROJECT_DATE_CLASS;
        if (dateTime) timeEl.setAttribute("datetime", dateTime);
        timeEl.textContent = dateLabel;
        side.appendChild(timeEl);
      }
      if (cueLabel) {
        const cue = document.createElement("span");
        cue.className = PROJECT_CUE_CLASS;
        cue.textContent = cueLabel;
        cue.setAttribute("aria-hidden", "true");
        side.appendChild(cue);
      }
      entry.appendChild(side);
    }

    listContainer.appendChild(entry);
    return entry;
  });

  grid.replaceChildren(listContainer);
  return rendered;
}
