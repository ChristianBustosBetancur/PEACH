import type { AffinityData } from "../types";
import { editionArt, type Edition } from "./editions";
import { Sheet } from "./sheet";

const positions = {
  archive: [[200,295], [[342,120],[402,190],[341,285],[399,379],[351,472]],
    [[660,97],[790,117],[685,170],[804,220],[665,259],[758,303],[644,347],[794,397],[699,475],[567,440]]],
  printed: [[485,302], [[330,188],[605,185],[326,345],[644,346],[481,419]],
    [[233,102],[340,105],[549,99],[686,90],[210,291],[217,406],[754,291],[764,397],[384,508],[582,512]]],
  signal: [[442,297], [[285,212],[390,167],[538,187],[595,297],[468,408]],
    [[166,201],[218,141],[327,104],[473,107],[652,160],[734,227],[725,342],[629,427],[540,488],[355,461]]],
} as const;

export function drawMap(sheet: Sheet, data: AffinityData, edition: Edition, x: number, y: number, w: number, h: number) {
  const [self, neighbors, films] = positions[edition.id];
  const point = ([a, b]: readonly number[]) => ({ x: x + a * w / 900, y: y + b * h / 580 });
  const nodes = new Map([["me", point(self)]]);
  data.similar_users.forEach((n,i) => { if (neighbors[i]) nodes.set(n.id, point(neighbors[i])); });
  data.movies.forEach((m,i) => { if (films[i]) nodes.set(`m:${m.movieId}`, point(films[i])); });

  sheet.art(x, y, w, h, editionArt(edition.id));
  const edges = [...data.edges].sort((a,b) => Number(a.type === "neighbor-movie") - Number(b.type === "neighbor-movie"));
  for (const edge of edges) {
    const a = nodes.get(edge.source), b = nodes.get(edge.target);
    if (!a || !b) continue;
    const social = edge.type === "neighbor-movie";
    const color = social ? edition.mapSocial : edge.type === "user-neighbor" ? edition.mapNear : edition.mapFilm;
    const d = `M${a.x} ${a.y}Q${(a.x+b.x)/2} ${(a.y+b.y)/2-(social?31:0)} ${b.x} ${b.y}`;
    const dash = social ? [4,5] : undefined;
    if (edition.id === "printed") sheet.path(d, { stroke:social?"#c0fff5":"#ead7ae", line:4, dash });
    sheet.path(d, { stroke:color, line:social?2.2:1.45, dash });
  }
  const number = (s: string, x: number, y: number) => sheet.text(s,x,y,13,{ color:"#251726", weight:700, align:"center" });
  for (const m of data.movies) {
    const p = nodes.get(`m:${m.movieId}`);
    if (!p) continue;
    sheet.ellipse(p.x,p.y+5,16,15,{color:"#a28179"});
    sheet.ellipse(p.x,p.y,16,15,{color:"#f7e6c8"});
    sheet.ellipse(p.x,p.y,12,11,{stroke:"#b89883"});
    number(String(m.rank).padStart(2,"0"),p.x,p.y+4);
  }
  for (const n of data.similar_users) {
    const p = nodes.get(n.id);
    if (!p) continue;
    const {x:a,y:b} = p;
    sheet.path(`M${a} ${b-18}l20 13v14l-20 13-20-13v-14Z`,{color:"#286d7e"});
    sheet.path(`M${a} ${b-18}l20 13-20 15-20-15Z`,{color:"#78e4de"});
    number(`V${n.neighbor_rank}`,a,b+2);
  }
  const {x:a,y:b} = point(self);
  sheet.path(`M${a-30} ${b-21}l53-11 13 40-8 13-48 12-14-16Z`,{color:"#788c24"});
  sheet.path(`M${a-30} ${b-21}l53-11 11 43-54 11Z`,{color:"#e4ff67"});
  number("TÚ",a,b+2);
}

export function drawLegend(sheet: Sheet, edition: Edition, x: number, y: number, w: number) {
  const printed = edition.id === "printed";
  sheet.rect(x,y,w,31,printed?"#e9d5af":"#312039");
  const ink = printed?"#251b28":"#fbe9ce";
  const items = [
    ["Tú","#e4ff67",46],["Vecinos","#78e4de",76],["Películas",printed?"#987764":"#f7e6c8",86],
    ["Afinidad relativa",edition.mapFilm,133],["Cercanía",edition.mapNear,86],["Nota ≥ 4",edition.mapSocial,84],
  ] as const;
  let pos = x+12;
  items.forEach(([label,color,span],index) => {
    if (index<2) sheet.rect(pos,y+11,9,9,color);
    else if (index===2) sheet.ellipse(pos+4,y+16,4.5,4.5,{color});
    else sheet.path(`M${pos} ${y+16}h15`,{stroke:color,line:2,dash:index===5?[4,3]:undefined});
    sheet.text(label,pos+(index<3?15:20),y+20,13,{color:ink,weight:700});
    pos+=span;
  });
}
