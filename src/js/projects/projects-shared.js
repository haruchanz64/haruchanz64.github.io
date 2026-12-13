import { readCache, writeCache } from "../core/cache.js";

const PROJECT_LIST_CLASS =
  "project-list flex flex-col divide-y divide-border border-t border-b border-border";
const PROJECT_ROW_CLASS =
  "project-row group flex flex-col desktop:flex-row desktop:items-stretch desktop:justify-between gap-4 desktop:gap-8 py-5 px-3 transition-colors duration-150 ease-in-out w-full max-w-full no-underline text-inherit text-left font-main cursor-pointer hover:bg-bg-secondary/60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2";
const PROJECT_ROW_THUMB_CLASS =
  "w-full desktop:w-44 aspect-video object-cover rounded-[4px] border border-border shrink-0";
const PROJECT_INFO_CLASS = "w-full min-w-0 flex-1 flex flex-col text-left";
const PROJECT_META_ROW_CLASS = "flex items-center justify-between gap-2 mb-2 min-w-0";
const PROJECT_CATEGORY_CLASS =
  "font-mono text-[0.68rem] font-medium uppercase tracking-[0.08em] text-text-muted truncate";
const PROJECT_DATE_CLASS =
  "font-mono text-[0.7rem] tabular-nums text-text-muted whitespace-nowrap shrink-0";
const PROJECT_ROW_TITLE_CLASS =
  "font-display text-[1.15rem] leading-[1.25] tracking-[-0.015em] font-bold mb-1.5 text-text-primary group-hover:text-accent transition-colors duration-150 wrap-break-word";
const PROJECT_ROW_DESC_CLASS = "text-[0.88rem] leading-[1.6] text-text-secondary mb-3 max-w-[64ch]";
const PROJECT_ROW_TAGS_CLASS = "flex flex-wrap gap-1.5";
const PROJECT_TAG_CLASS =
  "font-mono text-[0.68rem] leading-tight px-2 py-0.5 rounded-[4px] bg-bg-tertiary border border-border text-text-secondary whitespace-nowrap";
const PROJECT_ROW_SIDE_CLASS =
  "flex flex-row desktop:flex-col items-center desktop:items-end justify-between gap-3 shrink-0";
const PROJECT_CUE_CLASS =
  "font-mono text-[0.74rem] font-medium text-text-muted whitespace-nowrap transition-colors duration-150 ease-in-out group-hover:text-accent";

function appendBreakableTitle(element, title) {
  const parts = String(title ?? "").split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/);
  parts.forEach((part, index) => {
    if (index > 0) {
      element.appendChild(document.createElement("wbr"));
    }
    element.appendChild(document.createTextNode(part));
  });
}

function createInteractiveItem({ onSelect, url, className }) {
  const el = onSelect ? document.createElement("button") : document.createElement("a");
  if (onSelect) {
    el.type = "button";
    el.setAttribute("aria-haspopup", "dialog");
    el.addEventListener("click", () => onSelect(el));
  } else {
    el.href = url;
    el.target = "_blank";
    el.rel = "noopener noreferrer";
  }
  el.className = className;
  return el;
}

/**
 * Render a list of project items into `grid` as a plain divided list (`.project-list` / `.project-row`).
 * @template T
 * @param {{
 *   grid: HTMLElement,
 *   items: T[],
 *   emptyMessage: string,
 *   append?: boolean,
 *   mapItem: (item: T) => {
 *     url: string,
 *     title: string,
 *     description: string,
 *     image?: string,
 *     imageAlt?: string,
 *     cueLabel?: string,
 *     onImage?: (img: HTMLImageElement) => void,
 *     onSelect?: (triggerEl: HTMLElement) => void,
 *   },
 * }} options
 * @returns {HTMLElement[]}
 */
export function renderProjectGrid({ grid, items, emptyMessage, append = false, mapItem }) {
  if (!Array.isArray(items) || items.length === 0) {
    if (!append) {
      const emptyEl = document.createElement("p");
      emptyEl.className = "col-span-full text-text-secondary font-mono text-sm py-4";
      emptyEl.textContent = emptyMessage;
      grid.replaceChildren(emptyEl);
    }
    return [];
  }

  if (!append) {
    grid.replaceChildren();
  }

  let listContainer = grid.querySelector(".project-list");
  if (!listContainer) {
    listContainer = document.createElement("div");
    listContainer.className = PROJECT_LIST_CLASS;
    grid.appendChild(listContainer);
  }

  const rendered = [];

  items.forEach((item) => {
    const {
      url,
      title,
      description,
      category,
      dateLabel,
      dateTime,
      tags,
      image,
      imageAlt,
      cueLabel,
      onImage,
      onSelect,
    } = mapItem(item);

    const entry = createInteractiveItem({
      onSelect,
      url,
      className: PROJECT_ROW_CLASS,
    });

    if (image) {
      const img = document.createElement("img");
      img.src = image;
      img.alt = imageAlt || title;
      img.width = 640;
      img.height = 360;
      img.className = PROJECT_ROW_THUMB_CLASS;
      img.loading = "lazy";
      entry.appendChild(img);
      onImage?.(img);
    }

    const info = document.createElement("div");
    info.className = PROJECT_INFO_CLASS;

    if (category) {
      const metaRow = document.createElement("div");
      metaRow.className = PROJECT_META_ROW_CLASS;
      const categoryEl = document.createElement("span");
      categoryEl.className = PROJECT_CATEGORY_CLASS;
      categoryEl.textContent = category;
      metaRow.appendChild(categoryEl);
      info.appendChild(metaRow);
    }

    const titleEl = document.createElement("h3");
    titleEl.className = PROJECT_ROW_TITLE_CLASS;
    appendBreakableTitle(titleEl, title);
    info.appendChild(titleEl);

    const descEl = document.createElement("p");
    descEl.className = PROJECT_ROW_DESC_CLASS;
    descEl.textContent = description;
    info.appendChild(descEl);

    if (Array.isArray(tags) && tags.length > 0) {
      const tagsEl = document.createElement("div");
      tagsEl.className = PROJECT_ROW_TAGS_CLASS;
      for (const tag of tags.slice(0, 3)) {
        const tagEl = document.createElement("span");
        tagEl.className = PROJECT_TAG_CLASS;
        tagEl.textContent = tag;
        tagsEl.appendChild(tagEl);
      }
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
    rendered.push(entry);
    if (window.observeReveal) window.observeReveal(entry);
  });

  return rendered;
}

/**
 * Load array data from fresh cache, falling back to `fetchPrimary`, stale cache, and optional `fetchFallback`.
 * @template T
 * @param {{
 *   cacheKey: string,
 *   ttlMs: number,
 *   fetchPrimary: () => Promise<T[]>,
 *   fetchFallback?: () => Promise<T[]>,
 *   label: string,
 * }} options
 * @returns {Promise<T[] | null>}
 */
export async function loadCachedList({ cacheKey, ttlMs, fetchPrimary, fetchFallback, label }) {
  const cached = readCache(cacheKey, ttlMs);
  if (Array.isArray(cached) && cached.length > 0) {
    return cached;
  }

  try {
    const items = await fetchPrimary();
    if (!Array.isArray(items)) {
      throw new Error("Expected array response");
    }
    if (items.length > 0) {
      writeCache(cacheKey, items);
      return items;
    }

    const stale = readCache(cacheKey, ttlMs, true);
    if (Array.isArray(stale) && stale.length > 0) {
      return stale;
    }

    if (fetchFallback) {
      const fallback = await fetchFallback();
      if (Array.isArray(fallback) && fallback.length > 0) {
        writeCache(cacheKey, fallback);
        return fallback;
      }
    }
    return items;
  } catch (err) {
    console.warn(`${label} unavailable, checking fallback:`, err.message);
    const stale = readCache(cacheKey, ttlMs, true);
    if (Array.isArray(stale) && stale.length > 0) {
      return stale;
    }

    if (fetchFallback) {
      try {
        const fallback = await fetchFallback();
        if (Array.isArray(fallback) && fallback.length > 0) {
          writeCache(cacheKey, fallback);
          return fallback;
        }
      } catch (fallbackErr) {
        console.error(`Failed to load ${label}:`, fallbackErr);
      }
    } else {
      console.error(`Failed to load ${label}:`, err);
    }
    return null;
  }
}
