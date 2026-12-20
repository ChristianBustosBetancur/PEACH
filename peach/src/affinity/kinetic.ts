import { byId, REDUCED_MOTION } from "../dom";

export const corePrism = `
  <path class="core-side" d="M-36 -26 27 -38 49 10 43 25 -17 43 -36 21Z"/>
  <path class="af-core core-face" d="M-36 -26 27 -38 43 12 -18 30Z"/>
  <path class="core-fold" d="M-36 -26 -18 30 43 12 -17 20Z"/>
  <path class="core-register" d="M-27 -21 -12 -24 M-26 -17 -18 -19 M23 11 33 8"/>
`;

const arms = [
  ["M0 0C-70 -6 -74 -56 -142 -58", -142, -58],
  ["M0 0C-65 14 -109 -13 -197 -13", -197, -13],
  ["M0 0C-62 21 -124 48 -168 43", -168, 43],
  ["M0 0C-34 36 -57 51 -100 75", -100, 75],
  ["M0 0C-19 -41 -39 -47 -52 -81", -52, -81],
  ["M0 0C14 -56 41 -66 74 -82", 74, -82],
  ["M0 0C57 -61 105 -30 155 -63", 155, -63],
  ["M0 0C90 -17 107 -42 207 -28", 207, -28],
  ["M0 0C48 25 134 -6 224 6", 224, 6],
  ["M0 0C62 -1 99 49 178 49", 178, 49],
  ["M0 0C25 32 73 39 95 71", 95, 71],
  ["M0 0C-15 25 -9 49 19 68", 19, 68],
] as const;

export function installAffinityMotion() {
  const portal = byId("afOpenBtn");
  const art = byId("afPortalArt");
  art.innerHTML = `
    <defs>
      <pattern id="portalGrain" width="7" height="7" patternUnits="userSpaceOnUse">
        <circle r="1" cx="1" cy="1" fill="#eaded2" opacity=".32"/>
      </pattern>
    </defs>
    <path class="portal-panel" d="M112 30 430 8 561 111 332 182 63 160 191 92Z"/>
    <path class="portal-panel-edge" d="M63 160 332 182 561 111 555 120 331 191 64 168Z"/>
    <path d="M371 29 616 17 630 72 404 107Z" fill="url(#portalGrain)" opacity=".67"/>
    <path class="portal-print" d="M139 42 179 40 M128 49 168 47 M119 56 159 54 M469 161 522 144 541 147"/>
    <g transform="translate(335 101)">
      <g class="portal-network">
        ${arms.map(([path, x, y], i) => `
          <g class="portal-arm ${i % 3 === 0 ? "portal-arm-accent" : ""}">
            <path d="${path}" class="portal-filament"/>
            <path d="${path}" class="portal-pulse kinetic-pulse" pathLength="100" style="--pulse-delay:-${i * .47}s"/>
            <path class="portal-terminal" transform="translate(${x} ${y}) rotate(${i * 19})" d="M-4 -4 4 -4 4 4 -4 4Z"/>
          </g>`).join("")}
        <path class="portal-branch" d="M-95 -34Q-102 -69 -112 -78 M127 -17Q160 -4 192 -7 M72 25Q101 23 125 29 M-96 32Q-125 66 -140 67"/>
        <g class="portal-core-position"><g class="portal-core">${corePrism}</g></g>
      </g>
    </g>`;

  portal.addEventListener("pointermove", event => {
    if (REDUCED_MOTION.matches || event.pointerType === "touch") return;
    const box = portal.getBoundingClientRect();
    portal.style.setProperty("--portal-x", `${(event.clientX - box.left - box.width / 2) / box.width * 27}px`);
    portal.style.setProperty("--portal-y", `${(event.clientY - box.top - box.height / 2) / box.height * 16}px`);
  });
  portal.addEventListener("pointerleave", () => {
    portal.style.removeProperty("--portal-x");
    portal.style.removeProperty("--portal-y");
  });

  const stage = byId("afStage");
  // Without intersection support the artwork remains static.
  if (typeof IntersectionObserver !== "undefined") {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle("kinetic-visible", entry.isIntersecting);
    }, { threshold: .06 });
    observer.observe(portal);
    observer.observe(stage);
  }
}

export async function activateAffinityPortal(open: () => Promise<void>) {
  const portal = byId("afOpenBtn");
  if (portal.classList.contains("portal-opening")) return;
  if (!REDUCED_MOTION.matches) {
    portal.classList.add("portal-opening");
    await new Promise(resolve => window.setTimeout(resolve, 155));
    portal.classList.remove("portal-opening");
  }
  if (byId("sc-resultado").classList.contains("on")) await open();
}
