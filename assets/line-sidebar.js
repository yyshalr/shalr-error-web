// React Bits Line Sidebar, adapted to native links. See licenses/react-bits.txt.
(() => {
  const nav = document.querySelector(".line-sidebar");
  const links = [...nav.querySelectorAll("a")];
  const posts = links.map(link => document.getElementById(link.hash.slice(1)));
  const masthead = document.querySelector(".masthead");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const proximity = links.map(() => 0);
  const current = links.map(() => 0);
  let frame = 0;
  let lastFrame = 0;
  let needsScrollSync = true;
  let activeLink;

  function syncCurrentPost() {
    const top = masthead.getBoundingClientRect().bottom;
    const root = document.documentElement;
    // The final post may be too short to reach the sticky header.
    const atEnd = scrollY > 0 && scrollY + root.clientHeight >= root.scrollHeight - 1;
    let nearest;
    let distance = Infinity;
    posts.forEach((post, i) => {
      if (post.closest("[inert]")) return;
      const gap = Math.abs(post.getBoundingClientRect().top - top);
      if (atEnd || gap < distance) {
        nearest = links[i];
        distance = gap;
      }
    });
    if (nearest === activeLink) return;
    activeLink?.removeAttribute("aria-current");
    nearest?.setAttribute("aria-current", "location");
    activeLink = nearest;
  }

  function paint(now) {
    if (needsScrollSync) {
      syncCurrentPost();
      needsScrollSync = false;
    }
    const elapsed = Math.min(now - lastFrame, 50);
    const step = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 100);
    lastFrame = now;
    let moving = false;
    links.forEach((link, i) => {
      const target = link === activeLink ? 1 : proximity[i];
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
  function queueScrollSync() {
    needsScrollSync = true;
    schedule();
  }
  window.addEventListener("scroll", queueScrollSync, { passive: true });
  window.addEventListener("resize", queueScrollSync);
  window.addEventListener("pageshow", queueScrollSync);
  document.querySelector(".categories").addEventListener("click", queueScrollSync);
  new ResizeObserver(queueScrollSync).observe(document.getElementById("records"));
  reducedMotion.addEventListener("change", reset);
  schedule();
})();
