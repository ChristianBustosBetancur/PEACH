import regular from "@fontsource/archivo/files/archivo-latin-400-normal.woff?url";
import bold from "@fontsource/archivo/files/archivo-latin-700-normal.woff?url";
import black from "@fontsource/archivo/files/archivo-latin-900-normal.woff?url";
import { esc } from "../dom";

export const WIDTH = 1400;
export const HEIGHT = 990;
export const FAMILY = "Peach Archivo";
export const FONT_FILES = { 400: regular, 700: bold, 900: black };
type Weight = keyof typeof FONT_FILES;
export type Text = { kind: "text"; x: number; y: number; value: string; size: number;
  weight: Weight; color: string; align: "left" | "center" | "right" };
type Ink = { color?: string; stroke?: string; line?: number; dash?: number[] };
export type Mark = Text
  | ({ kind: "rect"; x: number; y: number; w: number; h: number } & Ink)
  | ({ kind: "ellipse"; x: number; y: number; rx: number; ry: number } & Ink)
  | ({ kind: "path"; d: string } & Ink)
  | { kind: "art"; x: number; y: number; w: number; h: number; url: string };

let fontLoad: Promise<unknown> | undefined;
export function loadFonts() {
  fontLoad ??= Promise.all(Object.entries(FONT_FILES).map(async ([weight, url]) => {
    const face = new FontFace(FAMILY, `url("${url}")`, { weight });
    document.fonts.add(await face.load());
  })).catch(error => { fontLoad = undefined; throw error; });
  return fontLoad;
}

let measure: CanvasRenderingContext2D | null;
function font(weight: Weight, size: number) {
  return `${weight} ${size}px "${FAMILY}", Arial, sans-serif`;
}
export function textWidth(value: string, size: number, weight: Weight) {
  measure ||= document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("No se pudo medir el texto del dossier");
  measure.font = font(weight, size);
  return measure.measureText(value).width;
}

export function wrap(value: string, width: number, size: number, weight: Weight = 400) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size, weight) <= width) { line = next; continue; }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && textWidth(line + char, size, weight) > width) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export class Sheet {
  readonly marks: Mark[] = [];
  constructor(readonly title: string, readonly ink: string) {}

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.marks.push({ kind: "rect", x, y, w, h, color });
  }
  ellipse(x: number, y: number, rx: number, ry: number, ink: Ink) {
    this.marks.push({ kind: "ellipse", x, y, rx, ry, ...ink });
  }
  path(d: string, ink: Ink) { this.marks.push({ kind: "path", d, ...ink }); }
  rule(x: number, y: number, end: number, color: string, line = 1) {
    this.path(`M${x} ${y}H${end}`, { stroke: color, line });
  }
  text(value: string, x: number, y: number, size: number, options: Partial<Pick<Text, "weight" | "color" | "align">> = {}) {
    this.marks.push({ kind: "text", value, x, y, size, weight: 400, color: this.ink, align: "left", ...options });
  }
  art(x: number, y: number, w: number, h: number, url: string) {
    this.marks.push({ kind: "art", x, y, w, h, url });
  }
}

export function previewSvg(sheet: Sheet) {
  const content = sheet.marks.map(mark => {
    if (mark.kind === "art") return `<image href="${esc(mark.url)}" x="${mark.x}" y="${mark.y}" width="${mark.w}" height="${mark.h}" preserveAspectRatio="none"/>`;
    if (mark.kind === "text") {
      const anchor = { left: "start", center: "middle", right: "end" }[mark.align];
      return `<text x="${mark.x}" y="${mark.y}" fill="${mark.color}" font-size="${mark.size}" font-weight="${mark.weight}" text-anchor="${anchor}">${esc(mark.value)}</text>`;
    }
    const ink = `fill="${mark.color ?? "none"}" stroke="${mark.stroke ?? "none"}" stroke-width="${mark.line ?? 1}"${mark.dash ? ` stroke-dasharray="${mark.dash.join(" ")}"` : ""}`;
    if (mark.kind === "rect") return `<rect x="${mark.x}" y="${mark.y}" width="${mark.w}" height="${mark.h}" ${ink}/>`;
    if (mark.kind === "ellipse") return `<ellipse cx="${mark.x}" cy="${mark.y}" rx="${mark.rx}" ry="${mark.ry}" ${ink}/>`;
    return `<path d="${mark.d}" ${ink}/>`;
  }).join("");
  return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="group" aria-label="${esc(sheet.title)}" font-family="${FAMILY},Arial,sans-serif"><title>${esc(sheet.title)}</title>${content}</svg>`;
}

export function makeCanvas(w: number, h: number, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El navegador no pudo crear el lienzo");
  context.scale(scale, scale);
  return { canvas, context };
}

export async function rasterArt(url: string, w: number, h: number, scale = 2) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const { canvas, context } = makeCanvas(w, h, scale);
  context.drawImage(image, 0, 0, w, h);
  return canvas;
}

export function paintText(context: CanvasRenderingContext2D, mark: Text) {
  context.font = font(mark.weight, mark.size);
  context.textAlign = mark.align;
  context.fillStyle = mark.color;
  context.fillText(mark.value, mark.x, mark.y);
}

export async function posterPng(sheet: Sheet) {
  const { canvas, context } = makeCanvas(WIDTH, HEIGHT, 2.5);
  for (const mark of sheet.marks) {
    if (mark.kind === "art") {
      context.drawImage(await rasterArt(mark.url, mark.w, mark.h, 2.5), mark.x, mark.y, mark.w, mark.h);
    } else if (mark.kind === "text") {
      paintText(context, mark);
    } else {
      const path = new Path2D(mark.kind === "path" ? mark.d : undefined);
      if (mark.kind === "rect") path.rect(mark.x, mark.y, mark.w, mark.h);
      if (mark.kind === "ellipse") path.ellipse(mark.x, mark.y, mark.rx, mark.ry, 0, 0, 2 * Math.PI);
      if (mark.color) { context.fillStyle = mark.color; context.fill(path); }
      if (mark.stroke) {
        context.strokeStyle = mark.stroke;
        context.lineWidth = mark.line ?? 1;
        context.setLineDash(mark.dash ?? []);
        context.stroke(path);
      }
    }
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob =>
    blob ? resolve(blob) : reject(new Error("No se pudo guardar el póster")), "image/png"));
}
