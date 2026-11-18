const incidentList = document.querySelector("#incident-list");
const incidents = Array.from(incidentList.children);
for (let i = incidents.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [incidents[i], incidents[j]] = [incidents[j], incidents[i]];
}
incidentList.append(...incidents);

function initPreview(list, button, count) {
  const items = Array.from(list.children);
  const limit = 2;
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

initPreview(incidentList, document.querySelector(".incidents .more"), document.querySelector(".record-count"));
const chains = document.querySelectorAll(".chain");
const selected = Math.floor(Math.random() * chains.length);
chains.forEach((chain, index) => { chain.hidden = index !== selected; });
const timeline = chains[selected].querySelector("ol");
const chainButton = document.querySelector("#chain-preview .more");
chainButton.setAttribute("aria-controls", timeline.id);
initPreview(timeline, chainButton);

const film = document.querySelector("#film");
const player = document.querySelector(".player");
const sound = player.querySelector(".sound");
const playback = player.querySelector(".playback");
const time = player.querySelector(".time");
const motion = matchMedia("(prefers-reduced-motion: reduce)");

function respectMotionPreference() {
  if (motion.matches) {
    film.autoplay = false;
    film.pause();
  }
}
respectMotionPreference();
motion.addEventListener("change", respectMotionPreference);

function label(button, text) {
  button.setAttribute("aria-label", text);
  button.title = text;
}
function syncControls() {
  label(playback, film.paused ? "播放影片" : "暂停影片");
  label(sound, film.muted ? "开启声音" : "静音");
  playback.classList.toggle("playing", !film.paused);
  sound.classList.toggle("audible", !film.muted);
}
function clock(seconds) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map(value => String(value).padStart(2, "0")).join(":");
}
function updateTime() {
  if (Number.isFinite(film.duration)) {
    time.textContent = `${clock(film.currentTime)} / ${clock(film.duration)}`;
  }
}
function useNativePlayer() {
  film.controls = true;
  player.hidden = true;
}
playback.addEventListener("click", () => {
  if (film.paused) film.play().catch(useNativePlayer);
  else film.pause();
});
sound.addEventListener("click", () => { film.muted = !film.muted; });
for (const event of ["play", "pause", "volumechange"]) film.addEventListener(event, syncControls);
film.addEventListener("timeupdate", updateTime);
film.addEventListener("loadedmetadata", updateTime);
film.addEventListener("error", useNativePlayer);
film.controls = false;
player.hidden = false;
syncControls();
updateTime();
