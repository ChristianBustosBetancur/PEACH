const SCENE_STEP: Record<string,number>={ "sc-portada":0,"sc-modo":1,"sc-vistas":2,"sc-calificar":2,
  "sc-generos":2,"sc-revelando":3,"sc-resultado":3,"sc-afinidades":3 };
export function show(id: string, keepScroll: boolean | number = false){
  const previous = document.querySelector(".scene.on");
  const carryFocus = previous?.contains(document.activeElement);
  const next = byId(id);
  document.querySelectorAll(".scene").forEach(s=>s.classList.remove("on"));
  next.classList.add("on");
  const step=SCENE_STEP[id];
  document.querySelectorAll<HTMLElement>(".frame").forEach(f=>{
    const s=Number(f.dataset.s);
    f.classList.toggle("done",s<step);
    f.classList.toggle("now",s===step);
    if (s===step) f.setAttribute("aria-current","step");
    else f.removeAttribute("aria-current");
  });
  if (carryFocus && previous !== next) {
    const heading = next.querySelector<HTMLElement>("h1,h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
  }
  if(!keepScroll) window.scrollTo({top:0,behavior:REDUCED_MOTION.matches?"auto":"smooth"});
}
export function esc(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, character =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}
export const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error("Falta el elemento #" + id);
  return element as T;
}
