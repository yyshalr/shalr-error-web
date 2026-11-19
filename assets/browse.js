const filters = document.querySelector(".categories");
const records = [...document.querySelectorAll("#records article")];
const directory = document.querySelector(".line-sidebar");
const entries = records.map((record, i) => {
  const item = document.createElement("li");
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
  item.append(link);
  return item;
});
directory.querySelector("ol").append(...entries);
directory.hidden = false;
const counts = new Map([["全部", records.length]]);
for (const { dataset } of records) {
  counts.set(dataset.category, (counts.get(dataset.category) || 0) + 1);
}

for (const [category, count] of counts) {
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
    for (const option of filters.children) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    records.forEach((record, i) => {
      record.hidden = category !== "全部" && record.dataset.category !== category;
      entries[i].hidden = record.hidden;
    });
    window.scrollTo(0, 0);
  });
  filters.append(button);
}
filters.hidden = false;
