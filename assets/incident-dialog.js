const incidentDialog = document.querySelector(".incident-modal");
let openedFrom;

if (typeof incidentDialog.showModal === "function") {
  for (const link of document.querySelectorAll("a.record-link")) link.setAttribute("aria-haspopup", "dialog");
}

document.addEventListener("click", event => {
  const link = event.target.closest("a.record-link");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || typeof incidentDialog.showModal !== "function") return;
  event.preventDefault();
  openedFrom = link;
  const detailFrame = document.createElement("iframe");
  detailFrame.title = link.textContent.trim() || document.getElementById(link.getAttribute("aria-labelledby"))?.textContent || "事故详情";
  detailFrame.src = link.href;
  incidentDialog.append(detailFrame);
  incidentDialog.showModal();
});

incidentDialog.addEventListener("click", event => {
  if (event.target === incidentDialog) incidentDialog.close();
});

// Escape inside the detail document doesn't reach the surrounding dialog.
window.addEventListener("message", event => {
  if (incidentDialog.open && event.data === "close-incident" &&
      event.source === incidentDialog.querySelector("iframe")?.contentWindow) incidentDialog.close();
});

incidentDialog.addEventListener("close", () => {
  incidentDialog.querySelector("iframe")?.remove();
  openedFrom?.focus({ preventScroll: true });
});
