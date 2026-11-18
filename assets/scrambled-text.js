// Static adaptation of React Bits' Scrambled Text for the three cover lines.
(() => {
  const copy = document.querySelector(".status-copy");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const glyphs = [];
  const radius = 100;
  const duration = 1200;
  let frame = 0;

  for (const line of copy.children) {
    const source = document.createElement("span");
    source.className = "scramble-source";
    source.textContent = line.textContent;
    const visual = document.createElement("span");
    visual.setAttribute("aria-hidden", "true");
    for (const char of source.textContent) {
      const element = document.createElement("span");
      element.className = "scramble-glyph";
      element.dataset.char = char;
      visual.append(element);
      glyphs.push({ element, start: 0, end: 0, nextChange: 0 });
    }
    line.replaceChildren(source, visual);
  }

  function paint(now) {
    frame = 0;
    let pending = false;
    for (const glyph of glyphs) {
      if (now >= glyph.end || motion.matches) {
        glyph.element.removeAttribute("data-scramble");
        continue;
      }
      pending = true;
      if (now >= glyph.start && now >= glyph.nextChange) {
        glyph.element.dataset.scramble = Math.random() < .5 ? "." : ":";
        glyph.nextChange = now + 85;
      }
    }
    if (pending) frame = requestAnimationFrame(paint);
  }

  function scramble(glyph, start, length) {
    glyph.start = start;
    glyph.end = start + length;
    if (!frame) frame = requestAnimationFrame(paint);
  }

  const intro = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    intro.disconnect();
    if (motion.matches) return;
    const now = performance.now();
    glyphs.forEach((glyph, i) => {
      scramble(glyph, now, 250 + duration * (.75 * i / glyphs.length + .25 * Math.random()));
    });
  });
  intro.observe(copy);

  function respondToPointer(event) {
    if (motion.matches || (event.type === "pointerdown" && event.button !== 0)) return;
    const now = performance.now();
    const scale = copy.getBoundingClientRect().width / copy.offsetWidth;
    for (const glyph of glyphs) {
      const rect = glyph.element.getBoundingClientRect();
      const distance = Math.hypot(event.clientX - rect.x - rect.width / 2,
        event.clientY - rect.y - rect.height / 2) / scale;
      if (event.type === "pointerdown") {
        scramble(glyph, now + distance * 1.5, duration * .55);
      } else if (distance < radius) {
        scramble(glyph, now, duration * (1 - distance / radius));
      }
    }
  }

  copy.addEventListener("pointermove", respondToPointer, { passive: true });
  copy.addEventListener("pointerdown", respondToPointer, { passive: true });
  motion.addEventListener("change", () => {
    if (!motion.matches) return;
    cancelAnimationFrame(frame);
    for (const glyph of glyphs) glyph.end = 0;
    paint(performance.now());
  });
})();
