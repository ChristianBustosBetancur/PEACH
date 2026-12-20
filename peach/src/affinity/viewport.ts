import { byId } from "../dom";

type Point = { x: number; y: number };
type Contact = Point & { startX: number; startY: number };
const MAX_ZOOM = 4;
const clamp = (value: number, max: number) => Math.min(Math.max(0, value), max);

export function installAffinityViewport() {
  const svg = document.querySelector<SVGSVGElement>("#afSvg")!;
  const stage = byId("afStage");
  const zoomIn = byId<HTMLButtonElement>("afZoom");
  const zoomOut = byId<HTMLButtonElement>("afZoomOut");
  // Keep the artwork's original bounds as the invariant frame.
  const [, , width, height] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
  let x = 0, y = 0, scale = 1;
  let dragging = false;
  const contacts = new Map<number, Contact>();
  const center = { x: .5, y: .5 };

  function frame(nextScale: number, nextX: number, nextY: number) {
    scale = nextScale;
    x = clamp(nextX, width - width / scale);
    y = clamp(nextY, height - height / scale);
    svg.setAttribute("viewBox", `${x} ${y} ${width / scale} ${height / scale}`);
    stage.classList.toggle("is-zoomed", scale > 1);
    zoomIn.disabled = scale === MAX_ZOOM;
    zoomOut.disabled = scale === 1;
  }

  function fraction(point: Point) {
    const box = svg.getBoundingClientRect();
    return { x: (point.x - box.left) / box.width, y: (point.y - box.top) / box.height };
  }

  function zoom(multiplier: number, oldAnchor = center, newAnchor = oldAnchor) {
    const next = Math.max(1, Math.min(MAX_ZOOM, scale * multiplier));
    frame(next, x + width * (oldAnchor.x / scale - newAnchor.x / next),
      y + height * (oldAnchor.y / scale - newAnchor.y / next));
  }

  const reset = () => frame(1, 0, 0);
  byId("afFit").addEventListener("click", reset);
  zoomIn.addEventListener("click", () => zoom(1.4));
  zoomOut.addEventListener("click", () => zoom(1 / 1.4));

  svg.addEventListener("wheel", event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 300 : 1;
    const step = Math.max(-.45, Math.min(.45, -event.deltaY * unit * .003));
    zoom(Math.exp(step), fraction({ x: event.clientX, y: event.clientY }));
  }, { passive: false });

  svg.addEventListener("pointerdown", event => {
    if (event.button !== 0 || contacts.size === 2) return;
    if (contacts.size === 0) dragging = false;
    contacts.set(event.pointerId, {
      x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY,
    });
    // Capture on the original target so a tap can still activate its node.
    if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId);
    if (contacts.size === 2) dragging = true;
  });

  svg.addEventListener("pointermove", event => {
    const previous = contacts.get(event.pointerId);
    if (!previous) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!dragging && Math.hypot(point.x - previous.startX, point.y - previous.startY) < 6) return;
    dragging = true;
    svg.classList.add("is-dragging");
    const other = [...contacts.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(point.x - other.x, point.y - other.y);
      const midpoint = (p: Point) => fraction({ x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 });
      zoom(Math.max(1, after) / Math.max(1, before), midpoint(previous), midpoint(point));
    } else {
      zoom(1, fraction(previous), fraction(point));
    }
    contacts.set(event.pointerId, { ...previous, ...point });
  });

  function release(event: PointerEvent) {
    contacts.delete(event.pointerId);
    if (!contacts.size) svg.classList.remove("is-dragging");
  }
  svg.addEventListener("pointerup", release);
  svg.addEventListener("pointercancel", release);
  svg.addEventListener("lostpointercapture", release);
  svg.addEventListener("click", event => {
    if (!dragging || event.detail === 0) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  }, { capture: true });

  svg.addEventListener("keydown", event => {
    if (event.target !== svg || event.altKey || event.ctrlKey || event.metaKey) return;
    const dx = width / scale * .14, dy = height / scale * .14;
    switch (event.key) {
      case "+": case "=": zoom(1.4); break;
      case "-": zoom(1 / 1.4); break;
      case "Home": reset(); break;
      case "ArrowLeft": frame(scale, x - dx, y); break;
      case "ArrowRight": frame(scale, x + dx, y); break;
      case "ArrowUp": frame(scale, x, y - dy); break;
      case "ArrowDown": frame(scale, x, y + dy); break;
      default: return;
    }
    event.preventDefault();
  });

  svg.addEventListener("focusin", event => {
    const node = event.target;
    if (scale === 1 || !(node instanceof Element) || !node.matches(".af-node:focus-visible")) return;
    const box = node.getBoundingClientRect();
    const start = fraction({ x: box.left, y: box.top });
    const end = fraction({ x: box.right, y: box.bottom });
    const dx = start.x < .04 ? start.x - .04 : Math.max(0, end.x - .96);
    const dy = start.y < .04 ? start.y - .04 : Math.max(0, end.y - .96);
    frame(scale, x + dx * width / scale, y + dy * height / scale);
  });

  return reset;
}
