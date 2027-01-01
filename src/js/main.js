import "./contact/contact.js";
import "./ui/url-hash-manager.js";
import "./ui/nav.js";
import "./ui/experience-duration.js";
import { onDomReady } from "./core/dom.js";

void onDomReady(() => {
  const footerYear = document.getElementById("footer-year");
  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }
});

if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      for (const reg of regs) {
        void reg.unregister();
      }
    })
    .catch(() => {});
}
