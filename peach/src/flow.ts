import { byId, show, esc } from "./dom";
import { S } from "./state";
import { API } from "./api";
import { renderResult } from "./results";
import { afReset } from "./affinity/controller";
import type { Mode, Movie } from "./types";
export function enterCinema(){
  const n=byId<HTMLInputElement>("userName").value.trim();
  const err=byId("errName");
  byId<HTMLInputElement>("userName").setAttribute("aria-invalid",String(!n));
  if(!n){ err.classList.add("on"); byId<HTMLInputElement>("userName").focus(); return; }
  err.classList.remove("on");
  S.name=n;
  byId("modoName").textContent=n;
  show("sc-modo");
}

/* ---------- elección de modo ---------- */
export function chooseMode(mode: Mode){
  S.mode=mode;
  if(mode==="svd"){
    S.offset=0; S.selected.clear(); S.ratings.clear();
    byId("movieGrid").innerHTML="";
    updateSelCount(); loadBlock();
    show("sc-vistas");
  }else if(mode==="genres"){
    prepGenresScene("Sala B","Elige hasta 5 géneros. Te recomendaremos lo mejor "+
      "valorado dentro de ellos, y definen tu identidad cinéfila.",true);
    show("sc-generos");
  }else{
    project();
  }
}

/* ---------- cartelera (bloques de 10) ---------- */
let loadingBlock = false;
export async function loadBlock(){
  if (loadingBlock) return;
  const session = S.session;
  const more = byId<HTMLButtonElement>("btnMore");
  const info = byId("blockInfo");
  let data;
  loadingBlock = true;
  more.disabled = true;
  try {
    data = await API.onboarding(S.offset);
  } catch {
    if (session === S.session) {
      info.textContent = "No se cargó el bloque. Puedes volver a intentarlo.";
      more.disabled = false;
    }
    return;
  } finally {
    if (session === S.session) loadingBlock = false;
  }
  if (session !== S.session) return;
  const grid=byId("movieGrid");
  data.movies.forEach(m=>{
    const b=document.createElement("button");
    b.className="mcard"; b.type="button"; b.dataset.id=String(m.movieId);
    if(S.selected.has(m.movieId)) b.classList.add("sel");
    b.setAttribute("aria-pressed", String(S.selected.has(m.movieId)));
    b.innerHTML=`<span class="check" aria-hidden="true">✓</span>
      <span class="t">${esc(m.title)}</span>
      <span class="g">${esc(m.genres.split("|").slice(0,3).join(" · "))}</span>`;
    b.onclick=()=>toggleMovie(m,b);
    grid.appendChild(b);
  });
  S.offset+=data.movies.length;
  byId("blockInfo").textContent=
    `Cartelera: ${S.offset} de ${data.total}`;
  byId<HTMLButtonElement>("btnMore").disabled=!data.has_more;
}
export function toggleMovie(m: Movie,el: HTMLButtonElement){
  if(S.selected.has(m.movieId)){ S.selected.delete(m.movieId);
    S.ratings.delete(m.movieId); el.classList.remove("sel"); }
  else{ S.selected.set(m.movieId,m); el.classList.add("sel"); }
  el.setAttribute("aria-pressed", String(S.selected.has(m.movieId)));
  updateSelCount();
}
function updateSelCount(){
  byId("selCount").textContent=String(S.selected.size);
  if(S.expand.on){ afExpandGate(); return; }
  byId<HTMLButtonElement>("btnToRate").disabled=S.selected.size<S.minPersonalRatings;
}

/* ---------- calificación con medias estrellas ---------- */
const STAR_PATH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.6 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
export function goRate(){
  const list=byId("rateList"); list.innerHTML="";
  const pend=[...S.selected.values()].filter(m=>!S.expand.on||!S.ratings.has(m.movieId));
  pend.forEach(m=>{
    const row=document.createElement("div"); row.className="rate-item";
    row.dataset.id=String(m.movieId);
    let stars="";
    for(let i=0;i<5;i++){
      stars+=`<span class="star">${STAR_PATH}
        <span class="fill" data-star="${i}">${STAR_PATH}</span>
        <button class="half l" aria-pressed="false" aria-label="${i+0.5} estrellas"
          data-action="setRating" data-arg0="${m.movieId}" data-arg1="${i+0.5}"></button>
        <button class="half r" aria-pressed="false" aria-label="${i+1} estrellas"
          data-action="setRating" data-arg0="${m.movieId}" data-arg1="${i+1}"></button></span>`;
    }
    row.innerHTML=`<span class="t">${esc(m.title)}
        <span class="g">${esc(m.genres.split("|").slice(0,3).join(" · "))}</span></span>
      <span class="stars">${stars}<span class="rate-val" id="rv-${m.movieId}">—</span></span>
      <button class="quitar" data-action="removeRated" data-arg0="${m.movieId}">quitar ✕</button>`;
    list.appendChild(row);
    if(S.ratings.has(m.movieId)) paintStars(m.movieId,S.ratings.get(m.movieId)!);
  });
  updateRateGate();
  show("sc-calificar");
}
export function setRating(mid: number,val: number){ S.ratings.set(mid,val); paintStars(mid,val); updateRateGate(); }
function paintStars(mid: number,val: number){
  const row=document.querySelector(`.rate-item[data-id="${mid}"]`); if(!row) return;
  row.querySelectorAll<HTMLElement>(".fill").forEach(f=>{
    const i=Number(f.dataset.star);
    f.style.width=val>=i+1?"100%":(val>=i+0.5?"50%":"0%");
  });
  row.querySelectorAll<HTMLButtonElement>(".half").forEach(button =>
    button.setAttribute("aria-pressed", String(Number(button.dataset.arg1) === val)));
  byId(`rv-${mid}`).textContent=val.toFixed(1);
}
export function removeRated(mid: number){
  S.selected.delete(mid); S.ratings.delete(mid);
  const card=document.querySelector(`.mcard[data-id="${mid}"]`);
  if(card) card.classList.remove("sel");
  updateSelCount();
  if(S.selected.size<S.minPersonalRatings){ show("sc-vistas",1); } else goRate();
}
function updateRateGate(){
  const all=[...S.selected.keys()].every(id=>S.ratings.has(id));
  const btn=byId<HTMLButtonElement>("btnToGenres");
  const pending=[...S.selected.keys()].filter(id=>!S.ratings.has(id)).length;
  const completed = S.selected.size ? (S.selected.size-pending)/S.selected.size : 0;
  byId("rateTrack").style.setProperty("--completed",String(completed));
  byId("rateProgress").textContent=pending ? `Faltan ${pending} por calificar` : "Todas las películas calificadas";
  btn.disabled=!all;
  byId("errRate").classList.toggle("on",false);
  if(S.expand.on){                    // ampliación: no se repite el onboarding
    btn.textContent="Ver mi mapa de afinidades ◈";
    btn.onclick=finishExpand;
    btn.disabled=!all||S.ratings.size<S.expand.target;
    return;
  }
  btn.textContent="Continuar →";
  btn.onclick=()=>show("sc-generos");
  if(all){ prepGenresScene("Sala A · paso 3 de 3",
    "Elige hasta cinco géneros para tu carnet. También puedes saltarte este paso.",false); }
}

/* ---------- imagen representativa por género (SVG inline, hereda color) ---------- */
const GENRE_ART: Record<string,string>={
 "Action":'<path d="M24 5l4 11 11-4-6 10 10 6-12 1 3 12-10-7-10 7 3-12-12-1 10-6-6-10 11 4z"/>',
 "Adventure":'<circle cx="33" cy="14" r="4"/><path d="M6 40l10-16 7 10 4-6 11 12z"/>',
 "Animation":'<path d="M20 6c0 6-2 8-8 8 6 0 8 2 8 8 0-6 2-8 8-8-6 0-8-2-8-8z"/><path d="M34 24c0 4-1.5 5.5-5.5 5.5 4 0 5.5 1.5 5.5 5.5 0-4 1.5-5.5 5.5-5.5-4 0-5.5-1.5-5.5-5.5z"/><circle cx="13" cy="35" r="2" fill="currentColor" stroke="none"/>',
 "Children":'<ellipse cx="24" cy="17" rx="10" ry="12"/><path d="M22 29.5l2 2 2-2"/><path d="M24 31c0 4 3 3 3 7s-3 3-3 6"/>',
 "Comedy":'<path d="M10 10s6 2 14 2 14-2 14-2 1 16-4 24c-3 5-7 6-10 6s-7-1-10-6c-5-8-4-24-4-24z"/><path d="M16 22c1.5 1.5 4 1.5 6 0M26 22c2 1.5 4.5 1.5 6 0M18 30c2 3 8 3 12 0"/>',
 "Crime":'<path d="M16 22a8 8 0 0116 0v3M20 24a4 4 0 018 0v6M24 26v8M12 26a12 12 0 0124 0"/>',
 "Documentary":'<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="4"/><circle cx="24" cy="12" r="2.4"/><circle cx="24" cy="36" r="2.4"/><circle cx="12" cy="24" r="2.4"/><circle cx="36" cy="24" r="2.4"/>',
 "Drama":'<path d="M10 10s6 2 14 2 14-2 14-2 1 16-4 24c-3 5-7 6-10 6s-7-1-10-6c-5-8-4-24-4-24z"/><path d="M16 20c1.5-1.5 4-1.5 6 0M26 20c2-1.5 4.5-1.5 6 0M18 32c2-3 8-3 12 0"/>',
 "Fantasy":'<path d="M8 40V22l4-2V14l3 3 3-3 3 3V10l4-4 4 4v7l3-3 3 3 3-3v6l4 2v18z"/><path d="M20 40v-8a4 4 0 018 0v8"/>',
 "Film-Noir":'<path d="M14 26c-2-8 2-14 10-14s12 6 10 14"/><path d="M6 28c0-2 6-3 8-2 3 1.5 17 1.5 20 0 2-1 8 0 8 2 0 3-9 5-18 5S6 31 6 28z"/>',
 "Horror":'<path d="M31 6a13 13 0 100 26 10 10 0 010-26z"/><path d="M8 35c2-3 4-3 6-1 2-2 4-2 6 1-2 0-3 1-3 3-1-2-3-2-3-2s-2 0-3 2c0-2-1-3-3-3z" fill="currentColor" stroke="none"/>',
 "Musical":'<path d="M18 34V12l18-4v22"/><circle cx="14" cy="34" r="4"/><circle cx="32" cy="30" r="4"/><path d="M18 18l18-4"/>',
 "Mystery":'<circle cx="21" cy="21" r="12"/><path d="M30 30l8 8"/><path d="M18 18a3 3 0 016 0c0 2-3 2-3 5"/><circle cx="21" cy="27.5" r="1" fill="currentColor" stroke="none"/>',
 "Romance":'<path d="M24 40S8 30 8 18c0-6 4-10 9-10 4 0 6 2 7 4 1-2 3-4 7-4 5 0 9 4 9 10 0 12-16 22-16 22z"/>',
 "Sci-Fi":'<circle cx="22" cy="22" r="10"/><path d="M11 30c-3 3-4 6-3 7 2 2 10-1 18-7s13-13 11-15c-1-1-4 0-7 2"/><circle cx="38" cy="10" r="1.4" fill="currentColor" stroke="none"/><circle cx="10" cy="14" r="1.2" fill="currentColor" stroke="none"/>',
 "Thriller":'<path d="M6 24h8l3-10 6 22 4-16 3 8h11"/>',
 "War":'<path d="M8 30a16 12 0 0132 0"/><path d="M6 30h30a6 6 0 01-6 6H12a6 6 0 01-6-6z"/><path d="M24 18v-4"/>',
 "Western":'<path d="M24 6l4 6 7-1-2 7 5 5-6 3v7l-8-3-8 3v-7l-6-3 5-5-2-7 7 1z"/><circle cx="24" cy="23" r="3"/>'
};
const GENRE_ART_FALLBACK='<rect x="8" y="18" width="32" height="22" rx="2"/><path d="M8 18l4-8 6 2-4 8M18 12l6 2-4 8M28 14l6 2-4 8"/>';
function genreArt(g: string){
  const p=GENRE_ART[g]||GENRE_ART_FALLBACK;
  return '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" '
        +'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
}
/* ---------- escena de géneros (compartida A y B) ---------- */
function prepGenresScene(eyebrow: string,lede: string,required: boolean){
  byId("genEyebrow").textContent=eyebrow;
  byId("genLede").textContent=lede;
  byId<HTMLButtonElement>("btnSkipGenres").style.display=required?"none":"";
  S.genres=[];
  const box=byId("genreChips"); box.innerHTML="";
  S.allGenres.forEach(g=>{
    const c=document.createElement("button");
    c.className="gcard"; c.type="button";
    c.setAttribute("aria-pressed","false");
    c.setAttribute("aria-label",g);
    c.innerHTML='<div class="poster">'+genreArt(g)
               +'<span class="check" aria-hidden="true">✓</span></div>'
               +'<span class="lbl">'+esc(g)+'</span>';
    c.onclick=()=>toggleGenre(g,c);
    box.appendChild(c);
  });
  updateGenCount();
  byId("errGen").classList.remove("on");
}
function toggleGenre(g: string,el: HTMLButtonElement){
  const i=S.genres.indexOf(g);
  if(i>=0){ S.genres.splice(i,1); el.classList.remove("sel"); el.setAttribute("aria-pressed","false"); }
  else if(S.genres.length<5){ S.genres.push(g); el.classList.add("sel"); el.setAttribute("aria-pressed","true"); }
  updateGenCount();
}
function updateGenCount(){
  byId("genCount").textContent=String(S.genres.length);
  document.querySelectorAll<HTMLButtonElement>("#genreChips .gcard").forEach(c=>{
    c.disabled=S.genres.length>=5&&!c.classList.contains("sel");
  });
}

/* ---------- proyectar (llamada al modelo) ---------- */
let projecting = false;

export async function project() {
  if (!S.mode || projecting) return;
  if (S.mode === "svd" && S.ratings.size < S.minPersonalRatings) {
    show("sc-calificar");
    byId("errRate").classList.add("on");
    return;
  }
  if (S.mode === "genres" && !S.genres.length) {
    byId("errGen").classList.add("on");
    return;
  }
  const session = S.session;
  const step = byId("revealStep");
  const retry = byId("recommendError");
  retry.hidden = true;
  step.textContent = "Preparando tu selección…";
  show("sc-revelando");
  projecting = true;
  try {
    const result = await API.recommend({
      name: S.name, mode: S.mode, ratings: Object.fromEntries(S.ratings),
      genres: S.genres, n_recommendations: S.PAGE * S.MAXROLLS, lambda_reg: .1,
    });
    if (session !== S.session) return;
    S.result = result;
    S.roll = 0;
    renderResult();
  } catch (error) {
    if (session !== S.session) return;
    step.textContent = error instanceof Error ? error.message : "No se pudo generar la selección.";
    retry.hidden = false;
  } finally {
    if (session === S.session) projecting = false;
  }
}

export function restart(){
  S.session++;
  projecting = false;
  loadingBlock = false;
  S.mode=null; S.selected.clear(); S.ratings.clear(); S.genres=[];
  S.result=null; S.roll=0; S.offset=0; S.seed=Math.floor(Math.random()*1e9);
  afReset();
  byId("movieGrid").innerHTML="";
  show("sc-portada");
}

export const afMinR=()=>S.af.minRatings||5;

/* ---------- puerta dentro del resultado ---------- */
export function afRenderGate(){
  const gate=byId("afGate"),
        btn=byId("afOpenBtn"),
        have=S.ratings.size, need=Math.max(0,afMinR()-have);
  if(!S.af.available){                       // artefactos de usuario ausentes
    btn.style.display="none";
    gate.classList.add("on");
    byId("afGateText").textContent=
      "Este catálogo no incluye las valoraciones necesarias para comparar perfiles.";
    byId("afGateBar").style.setProperty("--w","0%");
    byId("afGateCount").textContent="No disponible en este servidor";
    byId("afGateBtn").style.display="none";
    return;
  }
  byId("afGateBtn").style.display="";
  if(need===0){
    gate.classList.remove("on"); btn.style.display="";
    return;
  }
  btn.style.display="none"; gate.classList.add("on");
  byId("afGateText").textContent=
    `Has calificado ${have} de ${afMinR()} películas. Califica ${need} más `+
    `para comparar tu perfil con los usuarios del catálogo.`;
  byId("afGateBar").style
    .setProperty("--w",(100*have/afMinR()).toFixed(0)+"%");
  byId("afGateCount").textContent=
    `Progreso ${have} / ${afMinR()} · faltan ${need}`;
  byId("afGateBtn").textContent=
    `Calificar ${need} película${need!==1?"s":""} más →`;
}

/* ---------- modo ampliación (sin perder nada) ---------- */
export function afExpandBanner(on: boolean,txt = ""){
  ["afExpandBanner","afExpandBanner2"].forEach(id=>{
    const el=byId(id);
    el.classList.toggle("on",!!on);
    if(on) el.innerHTML=txt;
  });
}
export function startExpand(extra?: number){
  const target=extra?S.ratings.size+extra:afMinR();
  S.expand={on:true,target};
  S.pendingAffinity=true;
  const falta=Math.max(1,target-S.ratings.size);
  afExpandBanner(true,`<b>Ampliando tu perfil.</b> Conservamos tu nombre, tus `+
    `géneros y tus ${S.ratings.size} calificación${S.ratings.size!==1?"es":""}. `+
    `Elige y califica ${falta} película${falta!==1?"s":""} más — no tienes que `+
    `repetir las anteriores.`);
  if(!byId("movieGrid").children.length){ S.offset=0; loadBlock(); }
  byId<HTMLButtonElement>("btnToRate").textContent="Calificar las nuevas →";
  updateSelCount();
  show("sc-vistas");
}
function afExpandGate(){
  const fresh=[...S.selected.keys()].filter(id=>!S.ratings.has(id)).length;
  const need=Math.max(0,S.expand.target-S.ratings.size);
  byId<HTMLButtonElement>("btnToRate").disabled=fresh<need;
  const falta=Math.max(0,need-fresh);
  afExpandBanner(true,`<b>Ampliando tu perfil.</b> Nuevas seleccionadas: `+
    `${fresh} · faltan ${falta} para llegar a ${S.expand.target} `+
    `calificación${S.expand.target!==1?"es":""}.`);
}
export function finishExpand(){
  S.expand={on:false,target:0};
  afExpandBanner(false);
  byId<HTMLButtonElement>("btnToRate").textContent="Calificar seleccionadas →";
  S.af.sig=null; S.af.byRoll={}; S.af.neighborIds=[];   // el perfil cambió
  project();                                           // mismo flujo de siempre
}
