import { byId } from "./dom";
import { assignedEdition, EDITIONS, type Edition } from "./tickets/editions";
import { paintTicket, type TicketContent } from "./tickets/paint";

const artUrls = import.meta.glob<string>("./assets/tickets/*.webp", { eager: true, query: "?url", import: "default" });
const images = new Map<string, Promise<HTMLImageElement>>();

let content: TicketContent | undefined;
let current: Edition;
let renderVersion = 0;
let ready = false;

export function showCarnet(next: TicketContent) {
  if (content?.name !== next.name) current = assignedEdition(next.name);
  content = next;
  byId("cName").textContent = next.name;
  byId("cIdentity").textContent = next.identity;
  byId("cDesc").textContent = next.description;
  byId("cGenres").textContent = next.genres.join(" · ");
  const picker = byId<HTMLSelectElement>("ticketEdition");
  if (!picker.options.length) {
    const groups = new Map<string, HTMLOptGroupElement>();
    for (const edition of EDITIONS) {
      let group = groups.get(edition.family);
      if (!group) {
        group = document.createElement("optgroup");
        group.label = edition.family;
        picker.append(group);
        groups.set(edition.family, group);
      }
      group.append(new Option(edition.name, edition.id));
    }
  }
  picker.value = current.id;
  void renderCarnet();
}

export function installCarnet() {
  const figure = byId("carnet");
  byId<HTMLSelectElement>("ticketEdition").addEventListener("change", event => {
    const id = (event.currentTarget as HTMLSelectElement).value;
    const edition = EDITIONS.find(option => option.id === id);
    if (!edition || !content) return;
    current = edition;
    void renderCarnet();
  });
  if (typeof ResizeObserver !== "undefined") {
    let wasTall: boolean | undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === 0) return;
      const tall = isTall();
      if (wasTall === tall) return;
      wasTall = tall;
      if (content) void renderCarnet();
    });
    observer.observe(figure);
  }
}

function isTall() {
  return byId("carnet").clientWidth < 660;
}

function getArt(id: string) {
  let pending = images.get(id);
  if (!pending) {
    const url = artUrls[`./assets/tickets/${id}.webp`];
    if (!url) return Promise.reject(new Error("Arte no disponible"));
    const image = new Image();
    image.src = url;
    pending = image.decode().then(() => image).catch(error => {
      images.delete(id);
      throw error;
    });
    images.set(id, pending);
  }
  return pending;
}

async function renderCarnet() {
  if (!content) return;
  const version = ++renderVersion;
  const profile = content;
  const edition = current;
  const tall = isTall();
  const figure = byId("carnet");
  const canvas = byId<HTMLCanvasElement>("ticketCanvas");
  const button = byId<HTMLButtonElement>("downloadTicket");
  const notice = byId("ticketNotice");
  const picker = byId<HTMLSelectElement>("ticketEdition");
  figure.dataset.edition = edition.id;
  ready = false;
  button.disabled = true;
  notice.textContent = "";
  if (typeof CanvasRenderingContext2D === "undefined") return;
  picker.disabled = false;
  try {
    const art = await getArt(edition.id);
    if (version !== renderVersion) return;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas no disponible");
    canvas.width = tall ? 800 : 1440;
    canvas.height = tall ? 1000 : 620;
    paintTicket(context, art, edition, profile, tall);
    figure.classList.add("has-art");
    ready = true;
    button.disabled = false;
  } catch {
    if (version !== renderVersion) return;
    figure.classList.remove("has-art");
    notice.textContent = "No se pudo cargar la edición. Puedes elegir otra.";
  }
}

export function downloadCarnet() {
  if (!ready || !content) return;
  const version = renderVersion;
  const canvas = byId<HTMLCanvasElement>("ticketCanvas");
  const name = content.name.toLocaleLowerCase("es").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/gu, "");
  canvas.toBlob(blob => {
    if (!blob || version !== renderVersion) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `carnet-peach-${name || "cinefilo"}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
}
