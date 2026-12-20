import type { AffinityData, AffinityMovie, Mode, Neighbor } from "../types";
import { type Edition } from "./editions";
import { drawLegend, drawMap } from "./map";
import { HEIGHT, Sheet, WIDTH, textWidth, wrap } from "./sheet";

const LEFT = 54;
const RIGHT = WIDTH - LEFT;
const number = new Intl.NumberFormat("es", { maximumFractionDigits: 4 });
const decimal = new Intl.NumberFormat("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pad = (n: number) => String(n).padStart(2, "0");
const valid = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);
const percent = (n: number | null) => valid(n) ? `${decimal.format(n)}%` : "—";
const rating = (n: number) => valid(n) ? decimal.format(n) : "—";
const alias = (n: Neighbor) => `V${n.neighbor_rank}`;

export interface Issue { data: AffinityData; identity?: string; mode?: Mode }

function limit(lines: string[], count: number, maxWidth: number, size: number, weight: 400 | 700 = 400) {
  if (lines.length <= count) return lines;
  const visible = lines.slice(0,count);
  const last = [...visible[count-1]];
  while (last.length && textWidth(last.join("") + "…", size, weight) > maxWidth) last.pop();
  visible[count-1] = last.join("").trimEnd() + "…";
  return visible;
}

function block(sheet: Sheet, lines: string[], x: number, y: number, size: number, gap: number, weight: 400 | 700 = 400) {
  lines.forEach((line,i) => sheet.text(line,x,y+i*gap,size,{weight}));
}

function base(title: string, issue: Issue, edition: Edition, cover = false) {
  const background = cover ? edition.cover : edition.paper;
  const ink = cover ? edition.coverInk : edition.ink;
  const rule = cover ? edition.coverRule : edition.rule;
  const page = new Sheet(title,ink);
  page.rect(0,0,WIDTH,HEIGHT,background);
  if (cover && edition.id === "archive") {
    page.path("M0 659L921 61v51L0 714Z",{color:"#55356e"});
  } else if (edition.id === "printed") {
    page.path("M1048 0H1220L1400 114V180L1234 120 1138 232 934 144Z",{color:cover?"#d95550":"#dbe66b"});
    page.path("M934 144l204 88 96-112-90 126Z",{color:cover?"#7f3148":"#a8af53"});
  } else if (edition.id === "signal" && !cover) {
    page.path("M1001 0h399v163l-143-36-61-69Z",{color:"#3d2b50"});
    page.path("M1038 0h362v94l-114 6-182-60Z",{color:"#586960"});
    page.path("M1092 0h308v58l-144 8Z",{color:"#a0b585"});
  } else if (!cover) {
    page.path("M1209 0h191v86l-396 129Z",{color:"#b7a286"});
    page.path("M1209 0h69l-274 215Z",{color:"#dcc8a3"});
  }
  page.text("PEACH",LEFT,52,22,{weight:900});
  page.text("DOSSIER DE AFINIDADES",152,52,14,{weight:700});
  page.text(`${edition.name.toUpperCase()} / ROLLO ${pad(issue.data.current_user.roll_index+1)}`,808,52,15,{weight:700,align:"center"});
  page.rule(LEFT,68,RIGHT,rule);
  page.rule(LEFT,939,RIGHT,rule);
  page.text("PEACH",LEFT,962,14,{weight:900});
  if (issue.data.mock) page.text("DATOS DE DEMOSTRACIÓN",RIGHT,962,14,{weight:700,align:"right"});
  return page;
}

function cover(issue: Issue, e: Edition) {
  const d = issue.data, u = d.current_user, page = base("Tu universo",issue,e,true);
  const archive = e.id === "archive", printed = e.id === "printed";
  if (archive) {
    page.text("TU",LEFT,188,122,{weight:900});
    page.text("UNIVERSO.",LEFT,289,127,{weight:900});
  } else {
    if (e.id === "signal") {
      page.text("TU",LEFT,208,126,{weight:900});
      page.text("UNIVERSO.",LEFT+textWidth("TU",126,900)+27,208,126,{weight:900,color:e.coverAccent});
    } else {
      page.text("TU UNIVERSO.",LEFT,206,132,{weight:900});
    }
  }
  const identity = [u.name || u.label,issue.identity].filter(Boolean).join(" · ");
  block(page,limit(wrap(identity,790,21,700),1,790,21,700),LEFT,archive?323:249,21,25,700);

  const map = archive ? [54,342,758,458] : printed ? [462,270,884,535] : [437,268,909,531];
  const [mx,my,mw,mh] = map;
  if (printed) {
    page.path(`M${mx-10} ${my+14}l${mw} -19 16 ${mh+58}-${mw+14} -16Z`,{color:"#c9ad9c"});
  }
  drawMap(page,d,e,mx,my,mw,mh);
  drawLegend(page,e,mx,my+mh,mw);

  const rx = archive ? 870 : LEFT, rw = archive ? 476 : printed ? 372 : 342;
  const top = archive ? 364 : 340;
  if (printed) page.path(`M${rx-8} ${top-30}h177l-11 37h-166Z`,{color:e.highlight});
  page.text("TU ROLLO",rx,top,33,{weight:900});
  page.text("PELÍCULA",rx,top+29,14,{weight:700,color:e.coverAccent});
  page.text("AFINIDAD RELATIVA",rx+rw,top+29,14,{weight:700,color:e.coverAccent,align:"right"});
  const titleWidth = rw-98;
  const rows = d.movies.map(movie=>limit(wrap(movie.title,titleWidth,17,700),2,titleWidth,17,700));
  let y = top+39;
  d.movies.forEach((m,i) => {
    const h = rows[i].length > 1 ? 45 : 35;
    if (i===0 && archive) {
      page.rect(rx,y,rw,h,"#382646");
      page.rect(rx,y,4,h,e.highlight);
    }
    page.rule(rx,y,rx+rw,e.coverRule);
    page.text(pad(m.rank),rx+7,y+22,15,{weight:700,color:e.coverAccent});
    block(page,rows[i],rx+36,y+21,17,17,700);
    page.text(percent(m.afinidad_relativa),rx+rw,y+22,16,{weight:700,align:"right"});
    y+=h;
  });
  if (!d.movies.length) page.text("Este rollo está vacío.",rx,y+28,18);

  page.rule(LEFT,872,RIGHT,e.coverRule);
  const stats = [[u.n_ratings,"TUS NOTAS"],[d.similar_users.length,"VECINOS"],[d.movies.length,"PELÍCULAS"]] as const;
  stats.forEach(([value,label],i) => {
    const x = LEFT+i*165;
    page.text(pad(value),x,917,34,{weight:900});
    page.text(label,x+58,912,13,{weight:700});
  });
  const source = u.taste_profile_source === "positive_ratings" ? "GÉNEROS DE TUS NOTAS POSITIVAS" : "GÉNEROS DEL PERFIL ESTIMADO";
  page.text(source,RIGHT,894,13,{weight:700,color:e.coverAccent,align:"right"});
  const genres = u.taste_profile.slice(0,3).map(t=>`${t.genre} ${percent(t.weight)}`).join(" · ");
  page.text(genres || "Perfil de géneros no disponible",RIGHT,916,18,{weight:700,align:"right"});
  return page;
}

function evidenceNotice(page: Sheet, e: Edition, text: string) {
  page.rect(LEFT,873,RIGHT-LEFT,46,e.accent);
  page.text(text,LEFT+15,902,17,{color:e.paper,weight:700});
}

function drawProfiles(page: Sheet, d: AffinityData, e: Edition, x: number, y: number, w: number, horizontal: boolean) {
  page.text("PERFILES AFINES",x,y,27,{weight:900});
  const metric = d.metric_better === "higher" ? "mayor indica más cercanía" : "menor indica más cercanía";
  const source = d.current_user.taste_profile_source === "positive_ratings" ? "Tú" : "Tú (estimado)";
  page.text(`${d.metric_label} · ${metric}`,x,y+24,16);
  page.rect(x,y+35,10,10,e.near);
  page.rect(x+79,y+35,10,10,e.mine);
  page.text("Vecino",x+15,y+46,15,{color:e.ink,weight:700});
  page.text(source,x+94,y+46,15,{color:e.ink,weight:700});
  const mine = new Map(d.current_user.taste_profile.map(t=>[t.genre,t.weight]));
  if (!d.similar_users.length) page.text("Sin perfiles afines disponibles.",x,y+80,18);
  d.similar_users.forEach((n,i) => {
    const width = horizontal ? w/Math.max(d.similar_users.length,1) : w;
    const px = x + (horizontal ? width*i : 0);
    const py = y+56+(horizontal ? 0 : i*101);
    page.rule(px,py,px+width-10,e.rule);
    if (horizontal && i) page.path(`M${px-6} ${py}v105`,{stroke:e.rule,line:1});
    page.rect(px,py+8,29,22,e.near);
    page.text(alias(n),px+14.5,py+24,14,{weight:700,color:e.paper,align:"center"});
    page.text(`VECINO ${pad(n.neighbor_rank)}`,px+37,py+24,16,{weight:900});
    const proximity = valid(n.metric_value) ? ` · ${number.format(n.metric_value)}` : "";
    const totals = `${n.rating_counts} notas · ${n.n_positive} positivas${proximity}`;
    page.text(totals,px,py+46,horizontal?13:15);
    if (!n.taste_profile.length) page.text("Sin preferencias observadas",px,py+72,15);
    n.taste_profile.slice(0,horizontal?2:3).forEach((t,j) => {
      const by = py+56+j*14;
      const caption = horizontal ? Math.min(79,width*.3) : 116;
      const values = horizontal ? 94 : 119;
      const track = width-caption-values-13;
      const yours = mine.size ? mine.get(t.genre) ?? 0 : null;
      const bar = (offset: number, value: number, color: string) => {
        page.rect(px+caption,by+offset,track,3,e.rule);
        page.rect(px+caption,by+offset,Math.max(0,Math.min(value,100))*track/100,3,color);
      };
      const label = limit(wrap(t.genre,caption-5,13),1,caption-5,13)[0];
      page.text(label,px,by+9,13);
      bar(0,t.weight,e.near);
      if (yours!==null) bar(5,yours,e.mine);
      page.text(`${percent(t.weight)} / ${percent(yours)}`,px+width-10,by+9,horizontal?12:14,{align:"right"});
    });
  });
}

function drawMatrix(page: Sheet, d: AffinityData, e: Edition, x: number, y: number, w: number, horizontal: boolean) {
  const byMovie = new Map<string, Map<string,number>>();
  for (const edge of d.edges) {
    if (edge.type !== "neighbor-movie" || !valid(edge.rating) || edge.rating<4) continue;
    const votes = byMovie.get(edge.target) ?? new Map<string,number>();
    votes.set(edge.source,edge.rating);
    byMovie.set(edge.target,votes);
  }
  const counts = d.movies.map(m => d.similar_users.filter(n=>byMovie.get(`m:${m.movieId}`)?.has(n.id)).length);
  const max = Math.max(0,...counts);
  const neighbors = d.similar_users.length;
  const label = w*.55, cell = (w-label)/Math.max(1,neighbors+1);
  const rowH = horizontal?29:43;
  if (e.id === "printed") page.path(`M${x-7} ${y-28}h264l-12 36h-252Z`,{color:e.highlight});
  page.text("RESPALDO SOCIAL",x,y,27,{weight:900});
  page.text("PELÍCULA",x,y+32,14,{weight:700});
  d.similar_users.forEach((n,i)=>page.text(alias(n),x+label+(i+.5)*cell,y+32,14,{weight:700,align:"center"}));
  page.text("TOTAL",x+label+(neighbors+.5)*cell,y+32,14,{weight:700,align:"center"});
  d.movies.forEach((m,i) => {
    const row = y+40+i*rowH;
    page.rule(x,row,x+w,e.rule);
    page.text(pad(m.rank),x+4,row+19,14,{weight:700,color:e.accent});
    const lines = limit(wrap(m.title,label-39,15,700),horizontal?1:2,label-39,15,700);
    block(page,lines,x+32,row+(lines.length>1?16:20),15,16,700);
    d.similar_users.forEach((n,j) => {
      const note = byMovie.get(`m:${m.movieId}`)?.get(n.id);
      const cx = x+label+j*cell;
      if (note !== undefined) page.rect(cx+2,row+3,cell-4,rowH-6,e.highlight);
      page.text(note === undefined ? "—" : rating(note),cx+cell/2,row+(rowH+11)/2,15,{
        align:"center",weight:700,color:note === undefined?e.ink:"#24192a",
      });
    });
    const tx = x+label+neighbors*cell, highest = max>0 && counts[i]===max;
    if (highest) page.rect(tx+2,row+3,cell-4,rowH-6,e.accent);
    page.text(`${counts[i]}/${neighbors}`,tx+cell/2,row+(rowH+11)/2,15,{align:"center",weight:700,color:highest?e.paper:e.ink});
  });
  const end = y+40+d.movies.length*rowH;
  page.rule(x,end,x+w,e.rule);
  block(page,wrap("Guion: sin nota positiva registrada. Una celda con nota indica 4 o más. El total cuenta vecinos, no cambia el ranking.",w,15),x,end+23,15,18);
}

function connections(issue: Issue, e: Edition) {
  const page = base("Conexiones",issue,e);
  page.text("CONEXIONES.",LEFT,195,106,{weight:900});
  if (e.id === "archive") {
    page.rect(486,263,5,540,e.accent);
    drawProfiles(page,issue.data,e,LEFT,275,416,false);
    drawMatrix(page,issue.data,e,522,275,824,false);
  } else if (e.id === "printed") {
    page.rect(853,249,5,569,e.mine);
    drawMatrix(page,issue.data,e,LEFT,275,763,false);
    drawProfiles(page,issue.data,e,879,275,467,false);
  } else {
    drawMatrix(page,issue.data,e,LEFT,237,RIGHT-LEFT,true);
    drawProfiles(page,issue.data,e,LEFT,665,RIGHT-LEFT,true);
  }
  evidenceNotice(page,e,issue.mode==="genres"||issue.mode==="global"
    ? "Este rollo no tiene afinidades relativas. Las notas de los vecinos describen únicamente el respaldo social observado."
    : "La afinidad relativa describe tu ranking. Las notas de los vecinos aportan respaldo social complementario.");
  return page;
}

function filmEvidence(m: AffinityMovie) {
  const genres = m.genres.split("|").filter(g=>g && g!=="(no genres listed)").join(" · ");
  const overlap = m.taste_matches.map(t=>t.genre).join(" · ");
  const similar = m.similar_known[0];
  return [
    overlap ? `Coincide con tu perfil: ${overlap}` : genres ? `Géneros: ${genres}` : "Sin géneros disponibles.",
    similar ? `Película afín ya vista: ${similar.title} · tu nota ${rating(similar.your_rating)}` : "",
  ].filter(Boolean);
}

function neighborEvidence(n: Neighbor) {
  const shared = n.shared_positive_movies[0], discovery = n.unseen_positive_movies[0];
  return [
    ["EN COMÚN",shared ? `${shared.title} · tú ${rating(shared.your_rating)} / vecino ${rating(shared.their_rating)}` : "Sin notas positivas compartidas."],
    ["POR DESCUBRIR",discovery ? `${discovery.title} · vecino ${rating(discovery.rating)}` : "Sin sugerencias observadas."],
  ];
}

function notes(issue: Issue, e: Edition) {
  const pages: Sheet[] = [];
  const printed = e.id === "printed";
  const filmX = printed?555:LEFT, filmW = printed?791:756, neighborX = printed?LEFT:849, neighborW = printed?466:497;
  const col = (filmW-20)/2, headingY = 267, top = 287, bottom = 851;
  const films = issue.data.movies.map(m => {
    const title = wrap(m.title,col-39,18,700);
    const evidence = filmEvidence(m).flatMap(line=>wrap(line,col-39,15));
    return { m,title,evidence,h:Math.max(75,20*title.length+18*evidence.length+17) };
  });
  const neighbors = issue.data.similar_users.map(n => {
    const groups = neighborEvidence(n).map(([label,copy])=>({ label, lines:wrap(copy,neighborW-48,16) }));
    return { n,groups,h:Math.max(86,21*groups.length+groups.reduce((sum,g)=>sum+18*g.lines.length,0)+8) };
  });
  let f = 0, n = 0;
  do {
    const page = base(pages.length ? "Pistas · continuación" : "Pistas",issue,e);
    page.text(pages.length ? "PISTAS / CONT." : "PISTAS.",LEFT,195,106,{weight:900});
    if (f<films.length || !films.length) page.text("COINCIDENCIAS EN TU ROLLO",filmX,headingY,25,{weight:900});
    if (n<neighbors.length || !neighbors.length) page.text("EN COMÚN / POR DESCUBRIR",neighborX,headingY,25,{weight:900});
    for (let column=0;column<2;column++) {
      let y = top;
      const x = filmX+column*(col+20);
      // Five entries in each column on the standard issue. Continue on a new sheet if titles take more space.
      for (let count=0;f<films.length && count<5;count++) {
        const entry = films[f];
        if (y!==top && y+entry.h>bottom) break;
        const title = limit(entry.title,12,col-39,18,700);
        const evidence = limit(entry.evidence,11,col-39,15);
        page.rule(x,y,x+col,e.rule);
        page.text(pad(entry.m.rank),x,y+20,15,{color:e.accent,weight:700});
        block(page,title,x+32,y+20,18,20,700);
        block(page,evidence,x+32,y+20+20*title.length,15,18);
        y+=entry.h;
        f++;
      }
    }
    let y = top;
    while (n<neighbors.length) {
      const entry = neighbors[n];
      if (y!==top && y+entry.h>bottom) break;
      page.rule(neighborX,y,neighborX+neighborW,e.rule);
      page.rect(neighborX,y+9,31,23,e.near);
      page.text(alias(entry.n),neighborX+15.5,y+25,14,{color:e.paper,weight:700,align:"center"});
      let line = y+19;
      for (const group of entry.groups) {
        page.text(group.label,neighborX+41,line,13,{color:e.accent,weight:700});
        const visible = limit(group.lines,10,neighborW-48,16);
        block(page,visible,neighborX+41,line+18,16,18);
        line+=21+18*visible.length;
      }
      y+=entry.h;
      n++;
    }
    if (!films.length) page.text("Sin películas en este rollo.",filmX,top+26,17);
    if (!neighbors.length) page.text("Sin vecinos disponibles.",neighborX,top+26,17);
    evidenceNotice(page,e,issue.mode==="genres"||issue.mode==="global"
      ? "El orden corresponde al modo elegido. Las coincidencias del perfil y las notas observadas se muestran por separado."
      : "El orden surge de tu perfil y los factores de película. Géneros y películas afines describen coincidencias observables.");
    pages.push(page);
  } while (f<films.length || n<neighbors.length);
  return pages;
}

export function composeIssue(issue: Issue, edition: Edition) {
  const pages = [cover(issue,edition),connections(issue,edition),...notes(issue,edition)];
  pages.forEach((page,i)=>page.text(`${pad(i+1)} / ${pad(pages.length)}`,RIGHT,52,16,{weight:700,align:"right"}));
  return pages;
}
