import { onDomReady } from "../core/dom.js";

function initNav() {
  const navLinkItems = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll("section[id]");
  const currentSectionLabel = document.querySelector(".nav-current-section");
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-nav-drawer");

  function setMobileMenuOpen(open, { restoreFocus = false } = {}) {
    if (!mobileToggle || !mobileDrawer) return;
    mobileDrawer.hidden = !open;
    mobileToggle.setAttribute("aria-expanded", String(open));
    if (!open && restoreFocus) {
      mobileToggle.focus();
    }
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", () => {
      const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
      setMobileMenuOpen(!isOpen);
    });

    for (const link of mobileDrawer.querySelectorAll(".mobile-nav-link")) {
      link.addEventListener("click", () => setMobileMenuOpen(false));
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileDrawer.hidden) {
        setMobileMenuOpen(false, { restoreFocus: true });
      }
    });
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
      for (const link of navLinkItems) {
        link.classList.remove("active");
      }
      const sectionLinks = [...navLinkItems].filter((link) => {
        const href = link.getAttribute("href");
        return href?.includes("#");
      });
      const lastSectionLink = sectionLinks[sectionLinks.length - 1];
      if (lastSectionLink) lastSectionLink.classList.add("active");
      updateCurrentSectionLabel(lastSectionLink);
      return;
    }

    let matchedLink = null;
    sections.forEach((section) => {
      const sectionHeight = section.offsetHeight;
      const sectionTop = section.offsetTop - 120;
      const sectionId = section.getAttribute("id");
      const correspondingLink = document.querySelector(`.nav-link[href$="#${sectionId}"]`);

      if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
        for (const link of navLinkItems) {
          link.classList.remove("active");
        }
        if (correspondingLink) {
          correspondingLink.classList.add("active");
          matchedLink = correspondingLink;
        }
      }
    });

    if (!matchedLink) {
      for (const link of navLinkItems) {
        link.classList.remove("active");
      }
    }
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
