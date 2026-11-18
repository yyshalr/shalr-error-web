const incidentList = document.querySelector("#incident-list");
const incidents = Array.from(incidentList.children);
for (let i = incidents.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [incidents[i], incidents[j]] = [incidents[j], incidents[i]];
}
incidentList.append(...incidents);

function initPreview(list, button, limit, count) {
  const items = Array.from(list.children);
  function show(expanded) {
    items.forEach((item, index) => { item.hidden = !expanded && index >= limit; });
    button.setAttribute("aria-expanded", String(expanded));
    button.textContent = expanded ? "收起记录" : "点击查看更多";
    if (count) {
      const visible = expanded ? items.length : Math.min(limit, items.length);
      count.textContent = `已显示 ${visible} / ${items.length} 条`;
      count.hidden = false;
    }
  }
  show(false);
  button.hidden = items.length <= limit;
  button.addEventListener("click", () => show(button.getAttribute("aria-expanded") === "false"));
}

initPreview(incidentList, document.querySelector(".incidents .more"), 3, document.querySelector(".record-count"));
const chains = document.querySelectorAll(".chain");
const selected = Math.floor(Math.random() * chains.length);
chains.forEach((chain, index) => { chain.hidden = index !== selected; });
const timeline = chains[selected].querySelector("ol");
const chainButton = document.querySelector("#chain-preview .more");
chainButton.setAttribute("aria-controls", timeline.id);
initPreview(timeline, chainButton, 4);

const nav = document.querySelector(".section-nav");
const sheets = Array.from(document.querySelectorAll(".sheet"));
const navLinks = nav.querySelectorAll('a:not(.site-name)');

function updateCurrentSection() {
  const top = nav.offsetHeight + 1;
  const current = sheets.find(section => section.getBoundingClientRect().bottom > top) ?? sheets.at(-1);
  for (const link of navLinks) {
    if (link.hash === "#" + current.id) {
      if (!link.hasAttribute("aria-current")) link.setAttribute("aria-current", "location");
    } else if (link.hasAttribute("aria-current")) {
      link.removeAttribute("aria-current");
    }
  }
}
window.addEventListener("scroll", updateCurrentSection, { passive: true });
window.addEventListener("resize", updateCurrentSection);
window.addEventListener("pageshow", updateCurrentSection);
updateCurrentSection();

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
