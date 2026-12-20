import type { Composition, Edition } from "./editions";

export interface TicketContent {
  name: string;
  identity: string;
  description: string;
  genres: string[];
}

const graphemes = new Intl.Segmenter("es", { granularity: "grapheme" });
const bodyFace = "Bahnschrift, Arial, sans-serif";
const monoFace = "Consolas, monospace";

export function paintTicket(ctx: CanvasRenderingContext2D, art: HTMLImageElement, edition: Edition,
                            content: TicketContent, tall: boolean) {
  const { width, height } = ctx.canvas;
  const composition = tall ? edition.tall : edition.wide;
  const [paper, ink, accent] = edition.palette;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  placeArt(ctx, art, composition);

  const [x, y, w, h] = composition.copy;
  const box = { left: x * width, top: y * height, width: w * width, height: h * height };
  const align = composition.align ?? "left";
  const origin = align === "right" ? box.left + box.width : align === "center" ? box.left + box.width / 2 : box.left;
  const serif = edition.face.includes("Georgia") || edition.face.startsWith("Times");
  const title = edition.uppercase ? content.identity.toLocaleUpperCase("es") : content.identity;
  const groups = [
    { value: content.name, face: monoFace, weight: 700, size: tall ? 28 : 23, leading: 1.2, color: ink, gap: 12 },
    { value: title, face: edition.face, weight: edition.weight, italic: edition.italic, size: tall ? 61 : 57, leading: 1.02, color: accent, gap: 13 },
    { value: content.description, face: serif ? "Georgia, serif" : bodyFace, weight: 400, size: tall ? 31 : 25, leading: 1.26, color: ink, gap: 13 },
    { value: content.genres.join("  ·  "), face: bodyFace, weight: 650, size: tall ? 24 : 20, leading: 1.25, color: ink, gap: 0 },
  ].filter(group => group.value);

  // Reduce the whole typographic scale before breaking a long title into more lines.
  let scale = 1;
  const lineLayout = () => groups.map(group => {
    const size = group.size * scale;
    const font = `${group.italic ? "italic " : ""}${group.weight} ${size}px ${group.face}`;
    ctx.font = font;
    return { ...group, font, size, lines: wrap(ctx, group.value, box.width), step: size * group.leading };
  });
  let layout = lineLayout();
  const occupied = () => layout.reduce((sum, group) => sum + group.lines.length * group.step + group.gap * scale, 0);
  while (occupied() > box.height && scale > .35) {
    scale *= .92;
    layout = lineLayout();
  }
  const free = Math.max(0, box.height - occupied());
  let top = box.top + (composition.anchor === "bottom" ? free : composition.anchor === "middle" ? free / 2 : 0);
  drawDetail(ctx, edition, box.left, box.left + box.width, top - 13, height, tall);
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  for (const group of layout) {
    ctx.font = group.font;
    ctx.fillStyle = group.color;
    for (const line of group.lines) {
      ctx.fillText(line, origin, top + group.size * .85);
      top += group.step;
    }
    top += group.gap * scale;
  }

  // The colophon lives on the text ground, independently of the artwork.
  ctx.font = `700 ${tall ? 16 : 15}px ${monoFace}`;
  ctx.fillStyle = ink;
  ctx.textBaseline = "middle";
  const brandY = composition.brandY != null ? composition.brandY * height : box.top + box.height + (tall ? 27 : 22);
  ctx.fillText("P E A C H", origin, Math.min(height - 23, brandY));
}

function placeArt(ctx: CanvasRenderingContext2D, image: HTMLImageElement, layout: Composition) {
  const { width, height } = ctx.canvas;
  const [x, y, w, h] = layout.art;
  const renderedWidth = w * width;
  const renderedHeight = h * height;
  const scale = Math.max(renderedWidth / image.naturalWidth, renderedHeight / image.naturalHeight);
  const cropWidth = renderedWidth / scale;
  const cropHeight = renderedHeight / scale;
  ctx.save();
  if (layout.cut) {
    ctx.beginPath();
    layout.cut.forEach(([u, v], i) => i ? ctx.lineTo(u * width, v * height) : ctx.moveTo(u * width, v * height));
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(image, (image.naturalWidth - cropWidth) / 2, (image.naturalHeight - cropHeight) / 2,
    cropWidth, cropHeight, x * width, y * height, renderedWidth, renderedHeight);
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, value: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of value.trim().split(/\s+/u)) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= width) { line = candidate; continue; }
    if (line) lines.push(line);
    line = "";
    for (const { segment } of graphemes.segment(word)) {
      if (line && ctx.measureText(line + segment).width > width) { lines.push(line); line = ""; }
      line += segment;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDetail(ctx: CanvasRenderingContext2D, edition: Edition, x: number, end: number, y: number,
                    height: number, tall: boolean) {
  ctx.fillStyle = edition.palette[2];
  const dash = (left: number, top: number, width: number, thickness: number) =>
    ctx.fillRect(left, top, width, thickness);
  switch (edition.rule) {
    case "slash": dash(end - 109, y, 109, 4); break;
    case "rail": dash(x - 22, y, 4, tall ? 308 : height * .63); break;
    case "studs":
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + 4 + i * 16, y, 3, 0, Math.PI * 2); ctx.fill(); }
      break;
    case "halo": dash(x, y, 50, 3); dash(x + 55, y, 12, 3); break;
    case "thread": dash(end - 86, y, 86, 2); break;
    case "weave":
      for (let i = 0; i < 5; i++) dash(x + 9 * i, y - i, 7, 5);
      break;
    case "folio": dash(x, y, 61, 2); break;
    case "shards": dash(x, y, 60, 5); dash(x + 65, y - 4, 21, 2); break;
    case "ribs": dash(x, y, end - x, 2); break;
    case "plane": dash(x, y, 96, 3); dash(x, y + 6, 31, 3); break;
  }
}
