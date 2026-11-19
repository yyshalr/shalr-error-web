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
