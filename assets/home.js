const incidentList = document.querySelector("#incident-list");
const incidents = Array.from(incidentList.children);
for (let i = incidents.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [incidents[i], incidents[j]] = [incidents[j], incidents[i]];
}
incidentList.append(...incidents);
// Static-page adaptation of React Bits Accordion Gallery (see assets/licenses/react-bits.txt).
const panelButtons = incidents.map(panel => panel.querySelector(".gallery-toggle"));
const openRatio = .52;
incidentList.style.setProperty("--open-grow", openRatio * (incidents.length - 1) / (1 - openRatio));

function openPanel(index) {
  incidents.forEach((panel, i) => {
    const active = i === index;
    const distance = index - i;
    panel.classList.toggle("is-open", active);
    panel.style.setProperty("--drift", Math.max(-1.5, Math.min(1.5, distance)) * 3 + "%");
    panelButtons[i].setAttribute("aria-expanded", String(active));
    panel.querySelector(".gallery-caption").setAttribute("aria-hidden", String(!active));
  });
}

panelButtons.forEach((button, i) => {
  button.hidden = false;
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") openPanel(i);
  });
  button.addEventListener("focus", () => openPanel(i));
  button.addEventListener("click", () => openPanel(i));
  button.addEventListener("keydown", event => {
    const direction = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    panelButtons[(i + direction + incidents.length) % incidents.length].focus();
  });
});
openPanel(Math.min(2, incidents.length - 1));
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
