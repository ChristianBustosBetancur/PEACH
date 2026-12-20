import { S } from "./state";

const W = 1080;
const H = 608;
const palette = { purple: "#5114d9", ink: "#1b151d", paper: "#fff4de", acid: "#e8fa70" };

export function downloadCarnet() {
  const result = S.result;
  if (!result) return;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d");
  if (!context) return;
  const { identity, meta } = result;

  context.fillStyle = palette.purple;
  context.fillRect(0, 0, W, H);
  context.fillStyle = palette.ink;
  context.beginPath();
  [[875,0],[W,0],[W,H],[714,H],[908,398],[838,273]].forEach(([x,y], i) => {
    if (i === 0) context.moveTo(x,y);
    else context.lineTo(x,y);
  });
  context.closePath();
  context.fill();

  context.fillStyle = palette.acid;
  context.font = "20px Consolas, monospace";
  context.fillText("PEACH / CARNET DE CINÉFILO", 54, 59);
  context.fillText((identity.name || S.name).toUpperCase(), 54, 95);

  context.fillStyle = palette.paper;
  context.font = '900 58px "Arial Black", Arial, sans-serif';
  const afterTitle = writeLines(context, identity.identity.toUpperCase(), 54, 163, 755, 62);
  context.font = "24px Bahnschrift, Arial, sans-serif";
  const afterDescription = writeLines(context, identity.description, 54, afterTitle + 8, 735, 31);

  context.font = "17px Consolas, monospace";
  let chipX = 54;
  let chipY = afterDescription + 12;
  for (const [i, tag] of [...identity.favorite_genres, ...identity.top_tags.slice(0, 6)].entries()) {
    const width = context.measureText(tag).width + 18;
    if (chipX + width > 737) { chipX = 54; chipY += 33; }
    if (chipY > H - 60) break;
    const color = i < identity.favorite_genres.length ? palette.acid : palette.paper;
    context.strokeStyle = context.fillStyle = color;
    context.strokeRect(chipX, chipY - 18, width, 26);
    context.fillText(tag, chipX + 9, chipY);
    chipX += width + 7;
  }

  context.fillStyle = palette.paper;
  context.font = "16px Consolas, monospace";
  context.fillText(`SVD truncada k=${meta.k} · λ=${meta.lambda_reg} · ${S.source}`, 54, H - 30);
  const link = document.createElement("a");
  const name = (identity.name || "cinefilo").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");
  link.download = `carnet-peach-${name}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function writeLines(context: CanvasRenderingContext2D, text: string, x: number, y: number,
                    width: number, lineHeight: number) {
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (line && context.measureText(next).width > width) {
      context.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else line = next;
  }
  context.fillText(line, x, y);
  return y + lineHeight;
}
