import { onDomReady } from "../core/dom.js";

function initNav() {
  const navLinkItems = document.querySelectorAll(".nav-link");
  const mobileNavLinks = document.querySelectorAll(".mobile-nav-link");
  const sections = document.querySelectorAll("section[id]");
  const currentSectionLabel = document.querySelector(".nav-current-section");
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-nav-drawer");

  const SECTION_NAV_ALIAS = {
    education: "experience",
  };

  if (mobileToggle && mobileDrawer && typeof mobileDrawer.showModal === "function") {
    const scroller = mobileDrawer.querySelector(".nav-drawer-scroller");
    const sheet = mobileDrawer.querySelector(".nav-drawer-sheet");
    const closeBtn = document.getElementById("mobile-menu-close");

    async function openDrawer() {
      if (mobileDrawer.open) return;
      mobileDrawer.showModal();

      if (scroller && !window.CSS?.supports?.("scroll-initial-target", "nearest")) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }

      scroller?.scrollTo({ left: 0, behavior: "auto" });
    }

    function closeDrawer() {
      if (!mobileDrawer.open) return;
      if (scroller) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
      } else {
        mobileDrawer.close();
      }
    }

    function onDrawerOpened() {
      mobileToggle.setAttribute("aria-expanded", "true");
    }

    function onDrawerClosed() {
      if (mobileDrawer.open) {
        mobileDrawer.close();
      }
      mobileToggle.setAttribute("aria-expanded", "false");
    }

    if (scroller && sheet && typeof IntersectionObserver !== "undefined") {
      const visibleThreshold = Math.min(1, 1 / Math.max(window.innerWidth || 320, 1));
      const drawerObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries.at(-1);
          if (!entry) return;
          if (entry.intersectionRatio < visibleThreshold) onDrawerClosed();
          if (entry.intersectionRatio === 1) onDrawerOpened();
        },
        { root: mobileDrawer, threshold: [visibleThreshold, 1] },
      );
      drawerObserver.observe(sheet);

      if (!window.CSS?.supports?.("animation-timeline", "scroll()")) {
        scroller.addEventListener(
          "scroll",
          () => {
            const width = sheet.offsetWidth || 1;
            const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
            mobileDrawer.style.setProperty("--drawer-backdrop", String(ratio));
          },
          { passive: true },
        );
      }
    }

    mobileToggle.addEventListener("click", () => {
      if (mobileDrawer.open) {
        closeDrawer();
      } else {
        void openDrawer();
      }
    });

    closeBtn?.addEventListener("click", closeDrawer);

    for (const link of mobileNavLinks) {
      link.addEventListener("click", closeDrawer);
    }

    mobileDrawer.addEventListener("click", (event) => {
      if (sheet && !sheet.contains(event.target)) {
        closeDrawer();
      }
    });

    mobileDrawer.addEventListener("cancel", (event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    });

    mobileDrawer.addEventListener("close", () => {
      mobileToggle.setAttribute("aria-expanded", "false");
    });
  }

  function setActiveNavHref(activeHref) {
    for (const link of [...navLinkItems, ...mobileNavLinks]) {
      const isMatch = Boolean(activeHref && link.getAttribute("href") === activeHref);
      link.classList.toggle("active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }

  function updateCurrentSectionLabel(activeLink) {
    if (!currentSectionLabel) return;
    const label = activeLink ? activeLink.textContent.trim() : "";
    currentSectionLabel.textContent = label;
    currentSectionLabel.classList.toggle("visible", Boolean(label));
  }

  function highlightNavOnScroll() {
    const scrollY = window.pageYOffset;
    const pageBottom = document.documentElement.scrollHeight - window.innerHeight;

    if (pageBottom > 0 && scrollY >= pageBottom - 5) {
      const sectionLinks = [...navLinkItems].filter((link) => {
        const href = link.getAttribute("href");
        return href?.includes("#");
      });
      const lastSectionLink = sectionLinks[sectionLinks.length - 1];
      setActiveNavHref(lastSectionLink?.getAttribute("href") || null);
      updateCurrentSectionLabel(lastSectionLink);
      return;
    }

    let matchedLink = null;
    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      const sectionHeight = rect.height;
      const sectionTop = rect.top + scrollY - 120;
      const sectionId = section.getAttribute("id");
      const navTargetId = SECTION_NAV_ALIAS[sectionId] || sectionId;
      const correspondingLink = document.querySelector(`.nav-link[href$="#${navTargetId}"]`);

      if (sectionHeight > 0 && scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
        if (correspondingLink) {
          matchedLink = correspondingLink;
        }
      }
    });

    setActiveNavHref(matchedLink?.getAttribute("href") || null);
    updateCurrentSectionLabel(matchedLink);
  }

  let ticking = false;
  function scheduleNavSync() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      highlightNavOnScroll();
      ticking = false;
    });
  }

  window.addEventListener("scroll", scheduleNavSync, { passive: true });
  window.addEventListener("resize", scheduleNavSync, { passive: true });
  window.addEventListener("load", scheduleNavSync, { once: true });
  window.addEventListener("pageshow", scheduleNavSync);

  highlightNavOnScroll();
}

window.initNav = initNav;

void onDomReady(initNav);
