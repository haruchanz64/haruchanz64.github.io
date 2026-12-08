const isHomePage =
  window.location.pathname === "/" || window.location.pathname.endsWith("/index.html");

function getScrollBehavior() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "auto" : "smooth";
}

function clearUrlHash() {
  if (!window.location.hash) return;
  window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
}

function scrollToSection(id) {
  if (!id) return false;
  const section = document.getElementById(id);
  if (!section) return false;
  section.scrollIntoView({ behavior: getScrollBehavior() });
  return true;
}

document.querySelectorAll('a[href^="#"], a[href^="/index.html#"]').forEach((anchor) => {
  const rawHref = anchor.getAttribute("href");
  if (!rawHref || rawHref === "#") return;
  if (rawHref.startsWith("/index.html#") && !isHomePage) return;

  anchor.addEventListener("click", (event) => {
    const targetId = rawHref.split("#")[1];
    if (scrollToSection(targetId)) {
      event.preventDefault();
      clearUrlHash();
    }
  });
});

if (window.location.hash) {
  const initialId = window.location.hash.slice(1);
  if (scrollToSection(initialId)) {
    clearUrlHash();
  }
}

window.addEventListener("hashchange", () => {
  if (!window.location.hash) return;
  const targetId = window.location.hash.slice(1);
  if (scrollToSection(targetId)) {
    clearUrlHash();
  }
});
