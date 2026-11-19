(() => {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const pieces = [
    ["M0 0H61L46 49 0 72Z", -.035, -.065],
    ["M61 0H100V66L46 49Z", .03, -.075],
    ["M100 66V100H32L46 49Z", .035, .065],
    ["M32 100H0V72L46 49Z", -.025, .075],
  ];
  let svg;
  let components = [];

  function finish() {
    for (const item of components) item.classList.remove("is-assembling");
    components = [];
    svg?.remove();
    svg = null;
  }

  function assemble() {
    if (!motion.matches || svg) return;
    const selector = ".cover-head, .status-copy, .archive-link, .sheet-body, .masthead-inner, .line-sidebar ol, .directory, .stream article";
    components = [...document.querySelectorAll(selector)].filter(item => {
      const box = item.getBoundingClientRect();
      return box.height > 0 && box.top < innerHeight && box.bottom > 0 && !item.closest("[inert]");
    });
    if (!components.length) return;

    // All four pieces use the same easing so their shared edges meet at the same instant.
    const slide = (axis, from) => `<animate attributeName="${axis}" from="${from}" to="0" begin="indefinite" dur=".54s"
      calcMode="spline" keyTimes="0;1" keySplines=".22 .8 .32 1" fill="freeze"/>`;
    const masks = pieces.map(([path, dx, dy], i) => {
      const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${path}"/></svg>`;
      return `<feImage href="data:image/svg+xml,${encodeURIComponent(mask)}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="mask"/>
        <feComposite in="SourceGraphic" in2="mask" operator="in"/>
        <feOffset dx="${dx}" dy="${dy}" result="piece${i}">${slide("dx", dx)}${slide("dy", dy)}</feOffset>`;
    });
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
    svg.innerHTML = `<defs><filter id="entry-shards" primitiveUnits="objectBoundingBox" x="-5%" y="-10%" width="110%" height="120%">
      ${masks.join("")}<feMerge>${pieces.map((_, i) => `<feMergeNode in="piece${i}"/>`).join("")}</feMerge>
    </filter></defs>`;
    document.body.append(svg);
    for (const item of components) item.classList.add("is-assembling");
    svg.querySelector("animate").addEventListener("endEvent", finish, { once: true });
    for (const animation of svg.querySelectorAll("animate")) animation.beginElement();
  }

  assemble();
  window.addEventListener("pagehide", finish);
  window.addEventListener("pageshow", event => {
    // The SVG timeline resumes on the first rendered frame after a history restore.
    if (event.persisted) requestAnimationFrame(assemble);
  });
  motion.addEventListener("change", () => { if (!motion.matches) finish(); });
})();
