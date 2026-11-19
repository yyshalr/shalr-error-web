(() => {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const selector = [
    ".brand, .status-label, .status-copy > *, .film, .sound, .archive-link",
    ".section-head > *, .filter-strip > button, .gallery-panel > img, .gallery-pages button",
    ".gallery-caption h3, .gallery-caption h3 + div > p, .record-meta span, .record-stamp",
    ".about-columns > img, .about-copy p, .wordmark, .masthead nav a, .line-sidebar a",
    ".directory h1, .intro, .categories > button, .byline > *, .stream article > :not(.byline)",
  ].join(", ");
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
    components = [...document.querySelectorAll(selector)].filter(item => {
      const box = item.getBoundingClientRect();
      return box.height > 0 && box.top < innerHeight && box.bottom > 0 &&
        !item.closest("[inert]") && getComputedStyle(item).visibility === "visible";
    });
    if (!components.length) return;

    // Neutral gray holds the picture still. Red values on either side of it shift rectangular bands left or right.
    const map = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" shape-rendering="crispEdges">
      <rect width="100" height="100" fill="#808080"/>
      <path fill="#ed8080" d="M0 13h55v4H0z M61 13h30v4H61z M9 44h76v5H9z M0 78h44v6H0z M87 66h8v7h-8z"/>
      <path fill="#168080" d="M17 17h48v3H17z M0 30h32v8H0z M42 54h58v3H42z M24 75h62v3H24z M65 87h18v5H65z"/>
      <path fill="#b28080" d="M52 6h12v6H52z M7 54h7v7H7z M0 64h52v3H0z M71 37h23v4H71z"/>
    </svg>`;
    const displace = (result, values) => `<feDisplacementMap in="SourceGraphic" in2="blocks" xChannelSelector="R" yChannelSelector="G" result="${result}">
      <animate attributeName="scale" values="${values}" keyTimes="0;.25;.48;.72;1" calcMode="discrete" begin="indefinite" dur=".48s" fill="freeze"/>
    </feDisplacementMap>`;
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
    svg.innerHTML = `<defs><filter id="entry-glitch" color-interpolation-filters="sRGB" x="-5%" y="0%" width="110%" height="100%">
      <feImage href="data:image/svg+xml,${encodeURIComponent(map)}" x="-5%" y="0%" width="110%" height="100%" preserveAspectRatio="none" result="blocks"/>
      ${displace("signal", "42;-22;13;4;0")}
      ${displace("fringe", "53;-30;18;6;0")}
      <feColorMatrix in="signal" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cyan"/>
      <feColorMatrix in="fringe" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/>
      <feBlend in2="cyan" mode="screen" result="picture"/>
      <feComposite in="signal" in2="fringe" operator="out"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 .86  0 0 0 0 .94  0 0 0 1 0" result="cyanEdge"/>
      <feComposite in="fringe" in2="signal" operator="out"/>
      <feColorMatrix values="0 0 0 0 .95  0 0 0 0 .10  0 0 0 0 .76  0 0 0 1 0" result="magentaEdge"/>
      <feMerge><feMergeNode in="picture"/><feMergeNode in="cyanEdge"/><feMergeNode in="magentaEdge"/></feMerge>
    </filter></defs>`;
    document.body.append(svg);
    for (const item of components) item.classList.add("is-assembling");
    svg.querySelector("animate").addEventListener("endEvent", finish, { once: true });
    for (const animation of svg.querySelectorAll("animate")) animation.beginElement();
  }

  requestAnimationFrame(assemble);
  window.addEventListener("pagehide", finish);
  window.addEventListener("pageshow", event => {
    // The SVG timeline resumes on the first rendered frame after a history restore.
    if (event.persisted) requestAnimationFrame(assemble);
  });
  motion.addEventListener("change", () => { if (!motion.matches) finish(); });
})();
