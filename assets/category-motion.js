// Selection motion adapted from React Bits Gooey Nav. See licenses/react-bits.txt.
(() => {
  const filters = document.querySelector("[data-category-motion]");
  const controls = [...filters.querySelectorAll(":scope > button")];
  const buttons = controls.filter(button => button.hasAttribute("aria-pressed"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const count = 12;
  let selected = buttons.find(button => button.getAttribute("aria-pressed") === "true");
  let hovered = null;
  let departure;
  let drops = [];
  let svg, ink, frame;

  function updateHover() {
    const visible = hovered && hovered !== selected;
    if (visible) {
      const opacity = getComputedStyle(filters, "::before").opacity;
      filters.toggleAttribute("data-hover-glide", Number(opacity) > .01);
      filters.style.setProperty("--hover-x", hovered.offsetLeft + "px");
      filters.style.setProperty("--hover-y", hovered.offsetTop + "px");
      filters.style.setProperty("--hover-w", hovered.offsetWidth + "px");
      filters.style.setProperty("--hover-h", hovered.offsetHeight + "px");
    }
    filters.toggleAttribute("data-hover", !!visible);
  }

  function clearHover() {
    hovered = null;
    updateHover();
  }

  filters.addEventListener("pointerover", event => {
    if (event.pointerType === "touch") return clearHover();
    const button = event.target.closest("button");
    const next = buttons.includes(button) && !button.disabled ? button : null;
    if (next === hovered) return;
    hovered = next;
    updateHover();
  });
  filters.addEventListener("pointerleave", clearHover);
  filters.addEventListener("pointercancel", clearHover);

  // Adjacent rounded segments form one pill at rest and separate in flight.
  function segment(button, i) {
    const height = button.offsetHeight;
    const span = (button.offsetWidth - height) / count;
    return {
      x: button.offsetLeft + height / 2 + (i + .5) * span,
      y: button.offsetTop + height / 2,
      w: height + span,
      h: height
    };
  }

  function finish() {
    cancelAnimationFrame(frame);
    svg?.remove();
    ink?.remove();
    drops = [];
    svg = ink = null;
    filters.classList.remove("is-flowing");
  }

  function start(newButton) {
    cancelAnimationFrame(frame);
    if (!drops.length) {
      const ns = "http://www.w3.org/2000/svg";
      svg = document.createElementNS(ns, "svg");
      svg.classList.add("goo-mask");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = `<defs>
        <filter id="category-merge" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5"/>
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8.5"/>
        </filter>
        <mask id="category-liquid" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <g filter="url(#category-merge)" fill="white"></g>
        </mask>
      </defs>`;
      const shapes = svg.querySelector("g");
      drops = Array.from({ length: count }, (_, i) => {
        const rect = document.createElementNS(ns, "rect");
        shapes.append(rect);
        return { rect, position: departure[i] };
      });
      ink = document.createElement("div");
      ink.className = filters.className + " goo-ink";
      ink.inert = true;
      ink.setAttribute("aria-hidden", "true");
      ink.style.mask = "url(#category-liquid)";
      filters.append(svg, ink);
      filters.classList.add("is-flowing");
    }
    // Mask the original button typography along with its background so every
    // label stays readable while the liquid crosses it.
    ink.replaceChildren(...controls.map(button => button.cloneNode(true)));
    const paths = drops.map(({ position }, i) => {
      const to = segment(newButton, i);
      const spread = Math.min(32, Math.hypot(to.x - position.x, to.y - position.y) * .3);
      const bend = () => (Math.random() * 2 - 1) * spread;
      return {
        from: position, to, x1: position.x + bend(), y1: position.y + bend(),
        x2: to.x + bend(), y2: to.y + bend(),
        delay: Math.random() * 85, duration: 400 + Math.random() * 180
      };
    });
    const startTime = performance.now();
    function draw(now) {
      let moving = false;
      drops.forEach((drop, i) => {
        const { from, to, x1, y1, x2, y2, delay, duration } = paths[i];
        const t = Math.min(1, Math.max(0, (now - startTime - delay) / duration));
        const p = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        const u = 1 - p;
        const bezier = (a, b, c, d) => u ** 3 * a + 3 * u ** 2 * p * b + 3 * u * p ** 2 * c + p ** 3 * d;
        const scale = 1 - .58 * Math.sin(Math.PI * t);
        const w = (u * from.w + p * to.w) * scale;
        const h = (u * from.h + p * to.h) * scale;
        const x = bezier(from.x, x1, x2, to.x);
        const y = bezier(from.y, y1, y2, to.y);
        drop.position = { x, y, w, h };
        drop.rect.setAttribute("x", x - w / 2);
        drop.rect.setAttribute("y", y - h / 2);
        drop.rect.setAttribute("width", w);
        drop.rect.setAttribute("height", h);
        drop.rect.setAttribute("rx", Math.min(w, h) / 2);
        moving ||= t < 1;
      });
      if (moving) frame = requestAnimationFrame(draw);
      else finish();
    }
    draw(startTime);
  }

  // Read the outgoing pill before the new bold label can rewrap the mobile rows.
  filters.addEventListener("click", event => {
    if (!drops.length && !reduced.matches && buttons.includes(event.target.closest("button"))) {
      departure = Array.from({ length: count }, (_, i) => segment(selected, i));
    }
  }, true);
  filters.addEventListener("click", event => {
    const next = event.target.closest("button");
    if (!buttons.includes(next) || next === selected) return;
    selected = next;
    updateHover();
    if (!reduced.matches) start(next);
  });
  window.addEventListener("resize", () => {
    finish();
    if (hovered && !hovered.matches(":hover")) hovered = null;
    updateHover();
  });
  reduced.addEventListener("change", finish);
})();
