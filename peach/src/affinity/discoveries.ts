import { byId, esc, REDUCED_MOTION } from "../dom";
import { S } from "../state";
import { AF, afData } from "./model";
import { afStat, afGen3 } from "./details";
import { afSelect } from "./graph";
import { afSetRoll } from "./controller";
export function afRenderDiscoveries(){
  const D=afData(), sec=byId("afDisc"),
        row=byId("afDiscRow");
  byId("afSheet").innerHTML="";
  const list=D.social_discoveries||[];
  sec.hidden=false;
  if(!list.length){
    row.innerHTML=`<div class="af-disc-empty">Tus vecinos no tienen
      valoraciones positivas observadas fuera de las películas que ya calificaste.
      Con más calificaciones tuyas o vecinos con más historial aparecerán
      descubrimientos aquí.</div>`;
    afDiscNav(); return;
  }
  row.innerHTML=list.map(x=>{
    const badge=x.top30_rank
      ? `<span class="badge top">también está en tu ranking · #${x.top30_rank}</span>`
      : `<span class="badge">descubrimiento social</span>`;
    const who=x.supporters.slice(0,2).map(s=>esc(s.label)).join(", ")+
      (x.supporters.length>2?` +${x.supporters.length-2}`:"");
    const support = new Set(x.supporters.map(s=>s.id));
    const perforations = D.similar_users.map(n=>`<i class="${support.has(n.id)?"positive":""}"></i>`).join("");
    return `<button class="af-card" data-mid="${x.movieId}"
      data-action="afDiscOpen" data-arg0="${x.movieId}">
      <span class="plate">${badge}<span class="support-strip" aria-hidden="true">${perforations}</span></span>
      <span class="body">
        <span class="t">${esc(x.title.replace(/\s*\(\d{4}\)\s*$/,""))}</span>
        <span class="gs">${afGen3(x.genres)}</span>
        <span class="sup"><b>${x.support_count}</b> de ${D.similar_users.length} vecinos ·
          ★ ${x.neighbor_avg_rating.toFixed(2)}</span>
        <span class="who">${who}</span>
      </span></button>`;
  }).join("");
  afDiscNav();
}

export function installDiscoveryNavigation(){
  const row = byId("afDiscRow");
  row.addEventListener("scroll",afDiscNav,{passive:true});
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(afDiscNav).observe(row);
}
export function afDiscNav(){
  const row=byId("afDiscRow");
  const prev=byId<HTMLButtonElement>("afDiscPrev"), next=byId<HTMLButtonElement>("afDiscNext");
  const max=Math.max(0,row.scrollWidth-row.clientWidth);
  prev.disabled=row.scrollLeft<=2;
  next.disabled=row.scrollLeft>=max-2;
}
export function afDiscScroll(dir: number){
  const row=byId("afDiscRow");
  row.scrollBy({left:dir*Math.max(240,row.clientWidth*0.8),
    behavior:REDUCED_MOTION.matches?"auto":"smooth"});
  setTimeout(afDiscNav,320);
}
export function afDiscOpen(mid: number){
  const D=afData(), x=(D.social_discoveries||[]).find(o=>o.movieId===mid);
  if(!x) return;
  byId("afSheet").innerHTML="";
  if(AF.nodes.has("m:"+mid)){ afSelect("m:"+mid); return; }   // está en el rollo
  const total=Math.max(1,Math.ceil((S.result?.recommendations.length ?? 0)/S.PAGE));
  const roll=x.top30_rank?Math.floor((x.top30_rank-1)/S.PAGE):null;
  const sup=x.supporters.map(s=>
    `<button class="af-row vi" data-action="afSelect" data-arg0="${s.id}">${esc(s.label)}
      <span class="rmeta">vecino #${s.neighbor_rank} · la calificó con
      <b>${s.rating.toFixed(1)}</b></span></button>`).join("");
  byId("afSheet").innerHTML=`
    <div class="af-sheet">
      <button class="x" data-action="afSheetClose" aria-label="Cerrar ficha">✕</button>
      <div class="eti">${x.top30_rank?`Tu top 30 · #${x.top30_rank}`:"Descubrimiento social"}</div>
      <h4>${esc(x.title.replace(/\s*\(\d{4}\)\s*$/,""))}</h4>
      <div class="met">${afGen3(x.genres)} · promedio ${x.avg_rating.toFixed(2)} ·
        ${x.n_ratings.toLocaleString("es-CO")} votos</div>
      <div class="af-stats" style="max-width:520px">
        ${afStat("vecinos que la valoraron",`${x.support_count}`,true)}
        ${afStat("nota media de ellos",x.neighbor_avg_rating.toFixed(2),true)}
      </div>
      <h5>Perfiles que la valoraron positivamente</h5>${sup}
      ${roll!==null&&roll!==S.roll&&roll<total
        ? `<button class="btn" style="margin-top:12px"
            data-action="afGoRoll" data-arg0="${roll}" data-arg1="${mid}">Ir al rollo ${roll+1} ▸</button>`
        : `<p class="af-barnote">No pertenece a tu ranking actual, así que no tiene
           nodo en el grafo: esta ficha no lo modifica.</p>`}
    </div>`;
}
export function afSheetClose(){ byId("afSheet").innerHTML=""; }
export async function afGoRoll(i: number,mid: number){
  await afSetRoll(i);
  if(AF.nodes.has("m:"+mid)) afSelect("m:"+mid);
  afSheetClose();
}
