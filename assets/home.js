const incidentList = document.querySelector("#incident-list");
const incidents = Array.from(incidentList.children);
for (let i = incidents.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [incidents[i], incidents[j]] = [incidents[j], incidents[i]];
}
incidentList.append(...incidents);

const incidentSection = document.querySelector("#incidents");
const incidentBody = incidentList.parentElement;
const listFooter = incidentBody.querySelector(".list-foot");
const moreButton = listFooter.querySelector(".more");
const recordCount = listFooter.querySelector(".record-count");
let previewCount = incidents.length;

function showIncidents(expanded) {
  const visible = expanded ? incidents.length : previewCount;
  incidents.forEach((item, index) => { item.hidden = index >= visible; });
  moreButton.setAttribute("aria-expanded", String(expanded));
  moreButton.textContent = expanded ? "收起记录" : "点击查看更多";
  recordCount.textContent = `已显示 ${visible} / ${incidents.length} 条`;
}

function fitIncidents() {
  const scrollTop = incidentBody.scrollTop;
  // Measure at the width the collapsed list will have, without a scrollbar.
  incidentBody.style.overflowY = "hidden";
  incidents.forEach(item => { item.hidden = false; });
  listFooter.hidden = true;
  previewCount = incidents.length;
  if (previewCount > 1 && incidentBody.scrollHeight > incidentSection.clientHeight) {
    listFooter.hidden = false;
    let overflow = incidentBody.scrollHeight - incidentSection.clientHeight;
    while (previewCount > 1 && overflow > 0) {
      previewCount--;
      overflow -= incidents[previewCount].getBoundingClientRect().height;
    }
  }
  showIncidents(!listFooter.hidden && moreButton.getAttribute("aria-expanded") === "true");
  incidentBody.style.removeProperty("overflow-y");
  incidentBody.scrollTop = scrollTop;
}

moreButton.addEventListener("click", () => showIncidents(moreButton.getAttribute("aria-expanded") === "false"));
new ResizeObserver(fitIncidents).observe(incidentSection);
document.fonts.ready.then(fitIncidents);

const film = document.querySelector("#film");
const sound = document.querySelector(".sound");
const motion = matchMedia("(prefers-reduced-motion: reduce)");

function respectMotionPreference() {
  if (motion.matches) {
    film.autoplay = false;
    film.pause();
  }
}
respectMotionPreference();
motion.addEventListener("change", respectMotionPreference);

function updateSound() {
  const label = film.muted ? "开启声音" : "静音";
  sound.setAttribute("aria-label", label);
  sound.title = label;
  sound.classList.toggle("audible", !film.muted);
}
sound.addEventListener("click", () => {
  film.muted = !film.muted;
  if (!film.muted && film.paused) film.play().catch(() => { film.muted = true; });
});
film.addEventListener("volumechange", updateSound);
sound.hidden = false;
updateSound();
