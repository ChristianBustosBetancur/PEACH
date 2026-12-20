import { byId, esc } from "../dom";
import { S } from "../state";
import { AF, afCut, afData } from "./model";
import { afPanel, afPanelEmpty } from "./details";
const neighbors = [[190,198],[391,120],[571,184],[659,340],[275,323]];
const films = [[890,116],[951,239],[902,360],[971,482],[842,586],
  [687,641],[571,537],[446,669],[297,619],[134,500]];
const center = {x:449,y:410};
export function afBuildGraph(){
  const D=afData(), gN=byId("afNodes"),
        gE=byId("afEdges");
  AF.nodes.clear(); AF.edges=[];
  const pos=new Map<string,{x:number;y:number}>([["me",center]]);
  D.similar_users.forEach((u,i)=>{ const [x,y]=neighbors[i]; pos.set(u.id,{x,y}); });
  D.movies.forEach((m,i)=>{ const [x,y]=films[i]; pos.set("m:"+m.movieId,{x,y}); });

  // aristas primero (quedan debajo de los nodos)
  const ws=D.movies.map(m=>m.afinidad_relativa??0);
  const wmin=Math.min(...ws), wmax=Math.max(...ws), wsp=(wmax-wmin)||1;
  gE.innerHTML=D.edges.map((e,i)=>{
    const A=pos.get(e.source), B=pos.get(e.target);
    if(!A||!B) return "";
    let cls="af-edge", st="";
    if(e.type==="user-movie"){
      const m=D.movies.find(x=>"m:"+x.movieId===e.target);
      const w=m&&m.afinidad_relativa!=null
        ? 0.9+2.1*((m.afinidad_relativa-wmin)/wsp) : 1;
      st=`stroke="#c4a2f8" stroke-width="${(w*1.15).toFixed(2)}" opacity=".23"`;
    }else if(e.type==="user-neighbor"){
      st=`stroke="var(--violeta)" stroke-width="${(2.6-0.22*e.neighbor_rank).toFixed(2)}" opacity=".3"`;
    }else{
      cls+=" hidden";
      st=`stroke="var(--cyan)" stroke-width="2" stroke-dasharray="5 6" opacity="0"`;
    }
    const mid=(A.x+B.x)/2, control=e.type==="neighbor-movie"?Math.min(A.y,B.y)-44:(A.y+B.y)/2;
    return `<path class="${cls}" data-i="${i}" d="M${A.x} ${A.y} C${mid} ${control},${mid} ${control},${B.x} ${B.y}" ${st} stroke-linecap="round" fill="none"/>`;
  }).join("");
  gE.querySelectorAll<SVGElement>(".af-edge").forEach(el=>{
    const e=D.edges[Number(el.dataset.i)];
    AF.edges.push({el,type:e.type,a:e.source,b:e.target});
  });

  // nodos
  const parts: string[]=[];
  D.movies.forEach((m,i)=>{
    const p=pos.get("m:"+m.movieId)!;
    const aff=m.afinidad_relativa!=null?`${m.afinidad_relativa.toFixed(1)}% de afinidad relativa`:"sin afinidad relativa";
    parts.push(`<g class="af-node af-movie" data-id="m:${m.movieId}" role="button" tabindex="0"
      aria-label="${esc(m.title)}, posición ${m.rank}, ${aff}" transform="translate(${p.x},${p.y})">
      <circle class="af-core" r="25" fill="var(--cream)"/>
      <text class="node-code" y="5">${String(m.rank).padStart(2,"0")}</text>
      <text class="af-ttl" y="46">${esc(afCut(m.title,21))}</text>
    </g>`);
  });
  D.similar_users.forEach(u=>{
    const p=pos.get(u.id)!;
    parts.push(`<g class="af-node af-user" data-id="${esc(u.id)}" role="button" tabindex="0"
      aria-label="${esc(u.label)}, vecino ${u.neighbor_rank}, ${esc(D.metric_label)} ${u.metric_value}"
      transform="translate(${p.x},${p.y})">
      <path class="af-core" d="M0 -31 35 -2 8 30 -33 6Z" fill="var(--cyan)"/>
      <text class="node-code" y="5">V${u.neighbor_rank}</text>
      <text class="af-ttl" y="-44">Vecino ${u.neighbor_rank}</text>
    </g>`);
  });
  const me=D.current_user;
  parts.push(`<g class="af-node af-me" data-id="me" role="button" tabindex="0"
    aria-label="Tú, ${esc(me.label)}, ${me.n_ratings} películas calificadas"
    transform="translate(${center.x},${center.y})">
      <path class="af-core" d="M-39 -33 43 -39 34 40 -43 31Z" fill="var(--acid)"/>
      <text class="node-code" y="6">TÚ</text>
  </g>`);
  gN.innerHTML=parts.join("");
  gN.querySelectorAll<SVGGElement>(".af-node").forEach(el=>{
    const id=el.dataset.id!;
    if (id==="me") AF.nodes.set(id,{el,type:"me",d:D.current_user});
    else if (id.startsWith("u:")) {
      const user=D.similar_users.find(u=>u.id===id);
      if (user) AF.nodes.set(id,{el,type:"user",d:user});
    } else {
      const movie=D.movies.find(m=>"m:"+m.movieId===id);
      if (movie) AF.nodes.set(id,{el,type:"movie",d:movie});
    }
    el.addEventListener("click",ev=>{ev.stopPropagation();afSelect(id);});
    el.addEventListener("keydown",ev=>{
      if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();afSelect(id);}});
  });
  byId("afNodeList").innerHTML = [
    ["me", "Tú"],
    ...D.similar_users.map(u => [u.id, u.label]),
    ...D.movies.map(m => ["m:"+m.movieId, m.title]),
  ].map(([id,label]) => `<button type="button" data-action="afSelect" data-arg0="${esc(id)}" aria-pressed="false">${esc(label)}</button>`).join("");
  S.af.built=S.roll;
  afLegend();
}
function afLegend(){
  const D=afData();
  byId("afLegend").innerHTML=`
    <span><i style="background:var(--acid)"></i>tú</span>
    <span><i style="background:var(--cyan)"></i>usuarios afines (${D.similar_users.length})</span>
    <span><i style="background:var(--cream)"></i>películas del rollo (${D.movies.length})</span>
    <span><span class="ln v"></span>cercanía en U</span>
    <span><span class="ln"></span>afinidad relativa</span>
    <span><span class="ln d"></span>calificó ≥ 4.0</span>`;
  byId("afNote").innerHTML=
    `<b>Cómo se calcula.</b> Tu perfil <b>p<sub>u</sub></b> sale del mismo ridge
     que ya genera tus recomendaciones (k=${D.current_user.k}, λ=${D.current_user.lambda_reg});
     los vecinos se buscan comparando p<sub>u</sub> contra las filas de
     <b>U<sub>k</sub></b> con <b>${esc(D.metric_label.toLowerCase())}</b>
     (${D.metric_better==="higher"?"más alto es más cercano":"más bajo es más cercano"}).
     Las líneas punteadas son calificaciones observadas de ≥ 4.0, no predicciones:
     nadie "te recomienda" nada. El mapa no recalcula el ranking — usa exactamente
     las ${D.movies.length} películas del rollo ${D.current_user.roll_index+1}.
     ${D.mock?"Estos perfiles provienen de artefactos de demostración y se identifican como tales.":""}`;
}
function afRelated(id: string){
  const D=afData(), rel=new Set([id]), on=new Set();
  D.edges.forEach((e,i)=>{
    if(e.type==="neighbor-movie"){
      if(e.source===id||e.target===id){ on.add(i); rel.add(e.source); rel.add(e.target); }
    }else if(e.source===id||e.target===id){
      on.add(i); rel.add(e.source); rel.add(e.target);
    }
  });
  if(id==="me"){                     // "tú": estructura base, sin las punteadas
    D.edges.forEach((e,i)=>{ if(e.type==="neighbor-movie") on.delete(i); });
  }
  return {rel,on};
}
export function afSelect(id: string | null){
  const stage=byId("afStage");
  if (id && !AF.nodes.has(id)) return;
  S.af.sel=id;
  byId("afNodeList").querySelectorAll<HTMLButtonElement>("button").forEach(button =>
    button.setAttribute("aria-pressed", String(id === button.dataset.arg0)));
  AF.nodes.forEach((node,nodeId) => node.el.setAttribute("aria-pressed",String(id === nodeId)));
  if(!id){
    stage.classList.remove("has-sel");
    AF.nodes.forEach(n=>n.el.classList.remove("sel","rel"));
    AF.edges.forEach(e=>e.el.classList.remove("on"));
    afPanelEmpty();
    return;
  }
  const {rel,on}=afRelated(id);
  stage.classList.add("has-sel");
  AF.nodes.forEach((n,nid)=>{
    n.el.classList.toggle("sel",nid===id);
    n.el.classList.toggle("rel",nid!==id&&rel.has(nid));
  });
  AF.edges.forEach((e,i)=>e.el.classList.toggle("on",on.has(i)));
  afPanel(id);
  const n=AF.nodes.get(id);
  if (!n) return;
  byId("afStatus").textContent="Seleccionado: "+
    (n.type==="movie"?n.d.title:n.type==="user"?n.d.label:"tu perfil");
}
export function afKey(e: KeyboardEvent){ if(e.key==="Escape") afSelect(null); }
