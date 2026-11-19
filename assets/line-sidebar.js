// React Bits Line Sidebar, adapted to native links. See licenses/react-bits.txt.
(() => {
  const nav = document.querySelector(".line-sidebar");
  const links = [...nav.querySelectorAll("a")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const proximity = links.map(() => 0);
  const current = links.map(() => 0);
  let frame = 0;
  let lastFrame = 0;

  function paint(now) {
    const elapsed = Math.min(now - lastFrame, 50);
    const step = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 100);
    lastFrame = now;
    let moving = false;
    links.forEach((link, i) => {
      const selected = link.matches("[aria-current], :focus-visible");
      const target = selected ? 1 : proximity[i];
      const next = current[i] + (target - current[i]) * step;
      current[i] = Math.abs(target - next) < .0015 ? target : next;
      link.style.setProperty("--effect", current[i].toFixed(4));
      moving ||= current[i] !== target;
    });
    frame = moving ? requestAnimationFrame(paint) : 0;
  }

  function schedule() {
    if (frame) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(paint);
  }

  function reset() {
    proximity.fill(0);
    schedule();
  }

  nav.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || reducedMotion.matches) return;
    links.forEach((link, i) => {
      const rect = link.getBoundingClientRect();
      const distance = Math.abs(event.clientY - rect.top - rect.height / 2);
      const p = Math.max(0, 1 - distance / 100);
      proximity[i] = p * p * (3 - 2 * p);
    });
    schedule();
  });
  nav.addEventListener("pointerleave", reset);
  nav.addEventListener("focusin", schedule);
  nav.addEventListener("focusout", schedule);
  function syncLocation() {
    for (const link of links) {
      if (link.hash === location.hash) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    schedule();
  }
  window.addEventListener("hashchange", syncLocation);
  reducedMotion.addEventListener("change", reset);
  syncLocation();
})();
