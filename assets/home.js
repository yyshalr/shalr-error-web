const incidentList = document.querySelector("#incident-list");
const incidents = Array.from(incidentList.children);
for (let i = incidents.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [incidents[i], incidents[j]] = [incidents[j], incidents[i]];
}
incidentList.append(...incidents);
incidentList.scrollTo({ left: 0, behavior: "instant" });

const moreButton = document.querySelector(".incident-row .more");

function updateCardButton() {
  const lastOffset = incidentList.scrollWidth - incidentList.clientWidth;
  const atEnd = incidentList.scrollLeft >= lastOffset - 1;
  moreButton.hidden = lastOffset <= 1;
  moreButton.toggleAttribute("data-at-end", atEnd);
  moreButton.setAttribute("aria-label", atEnd ? "返回首张事故记录" : "查看更多事故记录");
}

moreButton.addEventListener("click", () => {
  if (moreButton.hasAttribute("data-at-end")) {
    incidentList.scrollTo({ left: 0 });
  } else {
    incidentList.scrollBy({ left: incidentList.clientWidth });
  }
});
incidentList.addEventListener("scroll", updateCardButton, { passive: true });
new ResizeObserver(updateCardButton).observe(incidentList);
updateCardButton();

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
