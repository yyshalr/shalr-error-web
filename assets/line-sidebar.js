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
  let scrollFrame = 0;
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

  function stopSlide() {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
  }

  nav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || reducedMotion.matches) return;

    event.preventDefault();
    stopSlide();
    const from = scrollY;
    // Let the browser set the fragment, focus and history, then animate from the original position.
    location.assign(link.hash);
    const distance = Math.abs(scrollY - from);
    if (distance < 1) return;
    scrollTo(0, from);

    const post = posts[links.indexOf(link)];
    const root = document.documentElement;
    const duration = Math.min(520, 260 + distance * .12);
    let started;
    function slide(now) {
      if (location.hash !== link.hash || post.closest("[inert]")) return;
      started ??= now;
      const t = reducedMotion.matches ? 1 : Math.min(1, (now - started) / duration);
      // Peak speed one third of the way through the animation, then ease to a stop.
      const eased = t * t * (6 - 8 * t + 3 * t * t);
      const top = scrollY + post.getBoundingClientRect().top - masthead.offsetHeight;
      const to = Math.min(top, root.scrollHeight - root.clientHeight);
      scrollTo(0, from + (to - from) * eased);
      scrollFrame = t < 1 ? requestAnimationFrame(slide) : 0;
    }
    scrollFrame = requestAnimationFrame(slide);
  });
  for (const type of ["wheel", "pointerdown", "keydown", "pagehide"]) {
    window.addEventListener(type, stopSlide, { passive: true });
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
