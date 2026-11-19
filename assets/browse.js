const filters = document.querySelector(".categories");
const records = [...document.querySelectorAll("#records article")];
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
    for (const record of records) {
      record.hidden = category !== "全部" && record.dataset.category !== category;
    }
    window.scrollTo(0, 0);
  });
  filters.append(button);
}
filters.hidden = false;
