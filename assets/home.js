for (const link of document.querySelectorAll('.hero button[role="link"]')) {
  link.addEventListener("click", () => location.assign("#" + link.getAttribute("aria-controls")));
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
const pageSize = 5;
const pageCount = Math.ceil(incidents.length / pageSize);
const openRatio = .52;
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

incidents.forEach((panel, i) => {
  const button = panel.querySelector(".gallery-toggle");
  const index = i % pageSize;
  button.hidden = false;
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") openPanel(index);
  });
  button.addEventListener("focus", () => openPanel(index));
  button.addEventListener("click", () => openPanel(index));
  button.addEventListener("keydown", event => {
    const direction = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    const count = visiblePanels.length;
    visiblePanels[(index + direction + count) % count].querySelector(".gallery-toggle").focus();
  });
});

function showPage(page) {
  if (page === currentPage) return;
  currentPage = page;
  visiblePanels = incidents.slice(page * pageSize, (page + 1) * pageSize);
  incidentList.replaceChildren(...visiblePanels);
  const gaps = Math.max(0, visiblePanels.length - 1);
  incidentList.style.setProperty("--gap-count", gaps);
  incidentList.style.setProperty("--open-grow", Math.max(1, openRatio * gaps / (1 - openRatio)));
  openPanel(Math.min(2, visiblePanels.length - 1));
  Array.from(pagination.children).forEach((dot, i) => {
    dot.setAttribute("aria-current", i === page ? "page" : "false");
  });
  moreIncidents.title = pageCount > 1 ? `查看第 ${(page + 1) % pageCount + 1} 页` : "已显示全部记录";
}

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
moreIncidents.addEventListener("click", () => showPage((currentPage + 1) % pageCount));
showPage(0);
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
