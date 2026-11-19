const filters = document.querySelector(".categories");
const records = [...document.querySelectorAll("#records article")];
const directory = document.querySelector(".line-sidebar");

function wrapForFolding(content, tagName) {
  const row = document.createElement(tagName);
  const inner = document.createElement("div");
  row.className = "fold-row";
  content.before(row);
  row.append(inner);
  inner.append(content);
  return row;
}

const postRows = records.map(record => wrapForFolding(record, "div"));
const entries = records.map((record, i) => {
  const link = document.createElement("a");
  link.href = "#" + record.id;
  const label = document.createElement("span");
  label.className = "line-label";
  const index = document.createElement("span");
  index.className = "line-index";
  index.setAttribute("aria-hidden", "true");
  index.textContent = String(i + 1).padStart(2, "0");
  const title = document.createElement("span");
  title.className = "line-title";
  title.textContent = record.querySelector("h2").textContent;
  link.title = title.textContent;
  label.append(index, title);
  link.append(label);
  return wrapForFolding(link, "li");
});
directory.querySelector("ol").append(...entries);
directory.hidden = false;
for (const category of ["全部", "小Linux", "Live2D", "网站/前端", "硬件拆解", "其他"]) {
  const count = category === "全部" ? records.length : records.filter(post => post.dataset.category === category).length;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = category;
  button.setAttribute("aria-controls", "records");
  button.setAttribute("aria-pressed", String(category === "全部"));
  const total = document.createElement("span");
  total.textContent = count;
  total.setAttribute("aria-hidden", "true");
  button.append(total);
  button.addEventListener("click", () => {
    for (const option of filters.querySelectorAll(":scope > button")) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    records.forEach((record, i) => {
      const excluded = category !== "全部" && record.dataset.category !== category;
      for (const row of [postRows[i], entries[i]]) {
        row.inert = excluded;
        row.ariaHidden = excluded ? "true" : null;
      }
    });
  });
  filters.append(button);
}
filters.hidden = false;

const incidentDialog = document.querySelector(".incident-modal");
let openedFrom;

document.getElementById("records").addEventListener("click", event => {
  const link = event.target.closest("a.record-link");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || typeof incidentDialog.showModal !== "function") return;
  event.preventDefault();
  openedFrom = link;
  const detailFrame = document.createElement("iframe");
  detailFrame.title = link.textContent;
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
