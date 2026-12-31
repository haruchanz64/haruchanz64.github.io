import "./contact/contact.js";
import "./ui/url-hash-manager.js";
import "./ui/nav.js";
import "./ui/experience-duration.js";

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
