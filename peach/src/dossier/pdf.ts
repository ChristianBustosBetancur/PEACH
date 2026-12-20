import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import { FONT_FILES, HEIGHT, WIDTH, makeCanvas, paintText, rasterArt, textWidth, type Sheet, type Text } from "./sheet";

const PAGE_WIDTH = 841.89;
const PAGE_HEIGHT = 595.28;
const SCALE = PAGE_WIDTH/WIDTH;
const vertical = (y: number) => PAGE_HEIGHT - y*PAGE_HEIGHT/HEIGHT;

function color(hex: string | undefined) {
  if (!hex) return undefined;
  const value = Number.parseInt(hex.slice(1),16);
  return rgb((value>>16&255)/255,(value>>8&255)/255,(value&255)/255);
}

function bitmapText(mark: Text) {
  const w = Math.ceil(textWidth(mark.value,mark.size,mark.weight))+8, h = Math.ceil(mark.size*1.8);
  const { canvas, context } = makeCanvas(w,h,3);
  paintText(context,{...mark,x:4,y:mark.size*1.25,align:"left"});
  const x = mark.x-(mark.align==="center"?(w-8)/2:mark.align==="right"?w-8:0)-4;
  return { canvas, x, y:mark.y-mark.size*1.25, w, h };
}

export async function dossierPdf(sheets: Sheet[], title: string) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(title);
  pdf.setCreator("PEACH");
  pdf.setLanguage("es");
  const fonts = await Promise.all(([400,700,900] as const).map(async weight => {
    const response = await fetch(FONT_FILES[weight]);
    if (!response.ok) throw new Error("No se pudo cargar la tipografía para el PDF");
    const font = await pdf.embedFont(await response.arrayBuffer(),{subset:true});
    return [weight,{ font, supported:new Set(font.getCharacterSet()) }] as const;
  }));
  const fontFor = new Map(fonts);
  for (const sheet of sheets) {
    const page = pdf.addPage([PAGE_WIDTH,PAGE_HEIGHT]);
    for (const mark of sheet.marks) {
      if (mark.kind === "art") {
        const art = await rasterArt(mark.url,mark.w,mark.h);
        const image = await pdf.embedPng(art.toDataURL("image/png"));
        page.drawImage(image,{x:mark.x*SCALE,y:vertical(mark.y+mark.h),width:mark.w*SCALE,height:mark.h*SCALE});
      } else if (mark.kind === "text") {
        const { font,supported } = fontFor.get(mark.weight)!;
        if ([...mark.value].some(char=>!supported.has(char.codePointAt(0)!))) {
          // Preserve names or film titles outside the packaged font's character set.
          const { canvas,x,y,w,h } = bitmapText(mark);
          const image = await pdf.embedPng(canvas.toDataURL("image/png"));
          page.drawImage(image,{x:x*SCALE,y:vertical(y+h),width:w*SCALE,height:h*SCALE});
        } else {
          const size = mark.size*SCALE;
          const advance = font.widthOfTextAtSize(mark.value,size);
          const x = mark.x*SCALE-(mark.align==="center"?advance/2:mark.align==="right"?advance:0);
          page.drawText(mark.value,{x,y:vertical(mark.y),size,font,color:color(mark.color)});
        }
      } else {
        const ink = { color:color(mark.color),borderColor:color(mark.stroke),borderWidth:mark.stroke ? (mark.line??1)*SCALE : 0 };
        if (mark.kind === "rect") page.drawRectangle({
          x:mark.x*SCALE,y:vertical(mark.y+mark.h),width:mark.w*SCALE,height:mark.h*SCALE,...ink,
        });
        else if (mark.kind === "ellipse") page.drawEllipse({
          x:mark.x*SCALE,y:vertical(mark.y),xScale:mark.rx*SCALE,yScale:mark.ry*SCALE,...ink,
        });
        else page.drawSvgPath(mark.d,{
          x:0,y:PAGE_HEIGHT,scale:SCALE,...ink,borderWidth:mark.stroke ? mark.line??1 : 0,borderDashArray:mark.dash,
        });
      }
    }
  }
  const bytes = await pdf.save();
  return new Blob([Uint8Array.from(bytes)],{type:"application/pdf"});
}
