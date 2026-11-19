for (const link of document.querySelectorAll('.hero button[role="link"]')) {
  link.addEventListener("click", () => location.assign(link.dataset.href));
}

const incidentList = document.querySelector("#incident-list");
const incidents = Array.from(incidentList.children);
for (let i = incidents.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [incidents[i], incidents[j]] = [incidents[j], incidents[i]];
}
// Static-page adaptation of React Bits Accordion Gallery (see assets/licenses/react-bits.txt).
const moreIncidents = document.querySelector(".more-incidents");
const pagination = document.querySelector(".gallery-pages");
const categoryButtons = document.querySelectorAll(".filter-strip > button[aria-pressed]");
const pageSize = 5;
const openRatio = .52;
let filteredPanels = incidents;
let currentPage = -1;
let visiblePanels = [];

function openPanel(index) {
  visiblePanels.forEach((panel, i) => {
    const active = i === index;
    const distance = index - i;
    panel.classList.toggle("is-open", active);
    panel.style.setProperty("--drift", Math.max(-1.5, Math.min(1.5, distance)) * 3 + "%");
    panel.querySelector(".gallery-toggle").setAttribute("aria-expanded", String(active));
    panel.querySelector(".gallery-caption").setAttribute("aria-hidden", String(!active));
  });
}

incidents.forEach(panel => {
  const button = panel.querySelector(".gallery-toggle");
  const activate = () => openPanel(visiblePanels.indexOf(panel));
  button.hidden = false;
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") activate();
  });
  button.addEventListener("focus", activate);
  button.addEventListener("click", activate);
  button.addEventListener("keydown", event => {
    const direction = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    const count = visiblePanels.length;
    const index = visiblePanels.indexOf(panel);
    visiblePanels[(index + direction + count) % count].querySelector(".gallery-toggle").focus();
  });
});

function showPage(page) {
  if (page === currentPage) return;
  currentPage = page;
  visiblePanels = filteredPanels.slice(page * pageSize, (page + 1) * pageSize);
  incidentList.replaceChildren(...visiblePanels);
  const gaps = Math.max(0, visiblePanels.length - 1);
  incidentList.style.setProperty("--gap-count", gaps);
  incidentList.style.setProperty("--open-grow", Math.max(1, openRatio * gaps / (1 - openRatio)));
  openPanel(Math.min(2, visiblePanels.length - 1));
  Array.from(pagination.children).forEach((dot, i) => {
    dot.setAttribute("aria-current", i === page ? "page" : "false");
  });
  const pageCount = pagination.childElementCount;
  moreIncidents.title = pageCount > 1 ? `查看第 ${(page + 1) % pageCount + 1} 页` : "已显示全部记录";
}

function showCategory(category) {
  filteredPanels = category === "全部" ? incidents : incidents.filter(panel => panel.dataset.category === category);
  const pageCount = Math.ceil(filteredPanels.length / pageSize);
  pagination.replaceChildren();
  for (let i = 0; i < pageCount; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `第 ${i + 1} 页，共 ${pageCount} 页`);
    dot.setAttribute("aria-controls", incidentList.id);
    dot.addEventListener("click", () => showPage(i));
    pagination.append(dot);
  }
  pagination.hidden = pageCount === 0;
  moreIncidents.disabled = pageCount <= 1;
  currentPage = -1;
  showPage(0);
}

categoryButtons.forEach(button => {
  button.disabled = false;
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    categoryButtons.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
    showCategory(button.textContent);
  });
});
moreIncidents.addEventListener("click", () => showPage((currentPage + 1) % pagination.childElementCount));
showCategory("全部");
incidentList.classList.add("is-ready");

const film = document.querySelector("#film");
const sound = document.querySelector(".sound");
const soundPath = sound.querySelector(".sound-state");
const mutedShape = soundPath.getAttribute("d");
const audibleShape = "M16 9Q19 12 16 15M18 6Q24 12 18 18";
const soundIcon = Morphicons.createMorph(soundPath, film.muted ? mutedShape : audibleShape, { reducedMotion: "user" });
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
  soundIcon.morphTo(film.muted ? mutedShape : audibleShape);
}
sound.addEventListener("click", () => {
  film.muted = !film.muted;
  if (!film.muted && film.paused) film.play().catch(() => { film.muted = true; });
});
film.addEventListener("volumechange", updateSound);
sound.hidden = false;
updateSound();
