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

  function setMobileMenuOpen(open, { restoreFocus = false, focusFirstLink = false } = {}) {
    if (!mobileToggle || !mobileDrawer) return;
    mobileDrawer.hidden = !open;
    mobileToggle.setAttribute("aria-expanded", String(open));
    if (open && focusFirstLink) {
      mobileDrawer.querySelector(".mobile-nav-link")?.focus();
    } else if (!open && restoreFocus) {
      mobileToggle.focus();
    }
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", () => {
      const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
      setMobileMenuOpen(!isOpen, { focusFirstLink: !isOpen });
    });

    for (const link of mobileNavLinks) {
      link.addEventListener("click", () => setMobileMenuOpen(false));
    }

    document.addEventListener("click", (event) => {
      if (
        !mobileDrawer.hidden &&
        !mobileDrawer.contains(event.target) &&
        !mobileToggle.contains(event.target)
      ) {
        setMobileMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileDrawer.hidden) {
        setMobileMenuOpen(false, { restoreFocus: true });
      }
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
      const sectionHeight = section.offsetHeight;
      const sectionTop = section.offsetTop - 120;
      const sectionId = section.getAttribute("id");
      const navTargetId = SECTION_NAV_ALIAS[sectionId] || sectionId;
      const correspondingLink = document.querySelector(`.nav-link[href$="#${navTargetId}"]`);

      if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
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
