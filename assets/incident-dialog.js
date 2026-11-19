const incidentDialog = document.querySelector(".incident-modal");
const reduceIncidentMotion = matchMedia("(prefers-reduced-motion: reduce)");
let openedFrom;
let transition;
let closing = false;

function morphIncident(card, change) {
  transition?.skipTransition();
  if (!document.startViewTransition || reduceIncidentMotion.matches || !card?.isConnected) {
    change();
    return;
  }
  document.querySelector(".incident-origin")?.classList.remove("incident-origin");
  card.classList.add("incident-origin");
  const next = document.startViewTransition(change);
  transition = next;
  next.finished.finally(() => {
    if (transition !== next) return;
    card.classList.remove("incident-origin");
    transition = null;
  });
}

reduceIncidentMotion.addEventListener("change", () => {
  if (reduceIncidentMotion.matches) transition?.skipTransition();
});

if (typeof incidentDialog.showModal === "function") {
  for (const link of document.querySelectorAll("a.record-link")) link.setAttribute("aria-haspopup", "dialog");
}

document.addEventListener("click", event => {
  const link = event.target.closest("a.record-link");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || typeof incidentDialog.showModal !== "function") return;
  event.preventDefault();
  if (openedFrom) return;
  openedFrom = link;
  const detailFrame = document.createElement("iframe");
  detailFrame.title = link.textContent.trim() || document.getElementById(link.getAttribute("aria-labelledby"))?.textContent || "事故详情";
  detailFrame.src = link.href;
  incidentDialog.append(detailFrame);
  morphIncident(link.closest("article"), () => {
    incidentDialog.showModal();
    // Escape can make a pointer-opened link match :focus-visible when the dialog restores focus.
    if (event.detail > 0) {
      link.setAttribute("data-pointer-return", "");
      link.addEventListener("blur", () => link.removeAttribute("data-pointer-return"), { once: true });
    }
  });
});

function closeIncident() {
  if (!incidentDialog.open || closing) return;
  closing = true;
  morphIncident(openedFrom?.closest("article"), () => incidentDialog.close());
}

for (const type of ["submit", "cancel"]) {
  incidentDialog.addEventListener(type, event => {
    event.preventDefault();
    closeIncident();
  });
}
incidentDialog.addEventListener("click", event => {
  if (event.target === incidentDialog) closeIncident();
});

// Escape inside the detail document doesn't reach the surrounding dialog.
window.addEventListener("message", event => {
  if (incidentDialog.open && event.data === "close-incident" &&
      event.source === incidentDialog.querySelector("iframe")?.contentWindow) closeIncident();
});

incidentDialog.addEventListener("close", () => {
  incidentDialog.querySelector("iframe")?.remove();
  openedFrom?.focus({ preventScroll: true });
  openedFrom = null;
  closing = false;
});
