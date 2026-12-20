import { byId, esc } from "../dom";
import { S } from "../state";
import { AF, afCut, afData } from "./model";
import { afPanel, afPanelEmpty } from "./details";
import { corePrism } from "./kinetic";
import { affinityScenery } from "./scenery";

const neighbors = [[441,149],[528,225],[455,328],[541,417],[454,530]];
const films = [[791,113],[956,145],[835,220],[1012,270],[805,315],
  [938,362],[776,417],[959,470],[869,553],[700,524]];
const center = {x:253,y:339};

export function afBuildGraph(){
  const D=afData(), gN=byId("afNodes"),
        gE=byId("afEdges");
  const scenery = byId("afScenery");
  if (!scenery.hasChildNodes()) scenery.innerHTML = affinityScenery;
  AF.nodes.clear(); AF.edges=[];
  const pos=new Map<string,{x:number;y:number}>([["me",center]]);
  D.similar_users.forEach((u,i)=>{ const [x,y]=neighbors[i]; pos.set(u.id,{x,y}); });
  D.movies.forEach((m,i)=>{ const [x,y]=films[i]; pos.set("m:"+m.movieId,{x,y}); });

  const edges: string[] = [];
  const pulses: string[] = [];
  D.edges.forEach((e,i)=>{
    const A=pos.get(e.source), B=pos.get(e.target);
    if(!A||!B) return;
    const span = B.x - A.x;
    const social = e.type === "neighbor-movie";
    const y1 = social ? Math.min(A.y,B.y)-54 : A.y + (B.y-A.y)*.08;
    const y2 = social ? B.y-24 : B.y - (B.y-A.y)*.13;
    const path = `M${A.x} ${A.y} C${A.x+span*.47} ${y1},${B.x-span*.20} ${y2},${B.x} ${B.y}`;
    const width = e.type === "user-movie" ? 1.25 + 1.5 * (e.weight ?? 0) : 1.8;
    edges.push(`<path class="af-edge edge-${e.type}${social ? " hidden" : ""}" data-i="${i}" d="${path}" stroke-width="${width.toFixed(2)}"/>`);
    pulses.push(`<path class="kinetic-pulse map-pulse edge-${e.type}" data-i="${i}" d="${path}" pathLength="100" style="--pulse-delay:-${(i % 13) * .61}s"/>`);
  });
  gE.innerHTML=edges.join("");
  byId("afPulses").innerHTML=pulses.join("");
  gE.querySelectorAll<SVGElement>(".af-edge").forEach(el=>{
    const e=D.edges[Number(el.dataset.i)];
    AF.edges.push({el,type:e.type,a:e.source,b:e.target});
  });

  // nodos
  const parts: string[]=[];
  D.movies.forEach(m=>{
    const p=pos.get("m:"+m.movieId)!;
    const aff=m.afinidad_relativa!=null?`${m.afinidad_relativa.toFixed(1)}% de afinidad relativa`:"sin afinidad relativa";
    parts.push(`<g class="af-node af-movie" data-id="m:${m.movieId}" role="button" tabindex="0"
      aria-label="${esc(m.title)}, posición ${m.rank}, ${aff}" transform="translate(${p.x},${p.y})">
      <circle class="node-hit" r="37"/>
      <path class="film-shadow" d="M-23 0H23V11A23 16 0 0 1-23 11Z"/>
      <ellipse class="af-core film-face" rx="23" ry="17"/>
      <ellipse class="film-groove" rx="18" ry="12"/>
      <text class="node-code" y="5">${String(m.rank).padStart(2,"0")}</text>
      <text class="af-ttl" y="42">${esc(afCut(m.title,18))}</text>
    </g>`);
  });
  D.similar_users.forEach(u=>{
    const p=pos.get(u.id)!;
    parts.push(`<g class="af-node af-user" data-id="${esc(u.id)}" role="button" tabindex="0"
      aria-label="${esc(u.label)}, perfil afín ${u.neighbor_rank}"
      transform="translate(${p.x},${p.y})">
      <circle class="node-hit" r="39"/>
      <path class="neighbor-side" d="M-31 5 -3 -25 31 -2 31 13 4 35 -31 18Z"/>
      <path class="af-core neighbor-face" d="M-31 5 -3 -25 31 -2 4 21Z"/>
      <path class="neighbor-fold" d="M-31 5 -3 -25 -16 4 4 21Z"/>
      <text class="node-code" y="5">V${u.neighbor_rank}</text>
      <text class="af-ttl" y="-36">Vecino ${u.neighbor_rank}</text>
    </g>`);
  });
  const me=D.current_user;
  parts.push(`<g class="af-node af-me" data-id="me" role="button" tabindex="0"
    aria-label="Tú, ${esc(me.label)}, ${me.n_ratings} películas calificadas"
    transform="translate(${center.x},${center.y})">
      <circle class="node-hit" r="50"/>
      ${corePrism}
      <text class="node-code" y="4">TÚ</text>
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
    <span><span class="ln v"></span>cercanía entre perfiles</span>
    <span><span class="ln"></span>afinidad relativa</span>
    <span><span class="ln d"></span>nota de vecino ≥ 4</span>`;

}
function afRelated(id: string){
  const D=afData(), rel=new Set([id]), on=new Set<number>();
  D.edges.forEach((e,i)=>{
    if(e.source===id||e.target===id){
      on.add(i); rel.add(e.source); rel.add(e.target);
    }
  });
  return {rel,on};
}

function showPulses(active: Set<number> | null) {
  let count = 0;
  const paths = [...byId("afPulses").querySelectorAll<SVGPathElement>(".map-pulse")];
  // When inspecting a connection, prioritize observed ratings over ambient pulses.
  const ordered = active ? paths.sort((a,b) =>
    Number(b.classList.contains("edge-neighbor-movie")) - Number(a.classList.contains("edge-neighbor-movie"))) : paths;
  ordered.forEach((path, index) => {
    const visible = count < 5 && (active
      ? active.has(Number(path.dataset.i))
      : !path.classList.contains("edge-neighbor-movie") && index % 3 === 0);
    path.classList.toggle("is-moving", visible);
    if (visible) count++;
  });
}

export function afSelect(id: string | null){
  const stage=byId("afStage");
  if (id && !AF.nodes.has(id)) return;
  S.af.sel=id;
  const clear = byId("afClear");
  if (!id && document.activeElement === clear) byId("afFit").focus({preventScroll:true});
  clear.hidden = !id;
  byId("afNodeList").querySelectorAll<HTMLButtonElement>("button").forEach(button =>
    button.setAttribute("aria-pressed", String(id === button.dataset.arg0)));
  AF.nodes.forEach((node,nodeId) => node.el.setAttribute("aria-pressed",String(id === nodeId)));
  if(!id){
    stage.classList.remove("has-sel");
    AF.nodes.forEach(n=>n.el.classList.remove("sel","rel"));
    AF.edges.forEach(e=>e.el.classList.remove("on"));
    showPulses(null);
    afPanelEmpty();
    byId("afStatus").textContent="Vista general de afinidades";
    return;
  }
  const {rel,on}=afRelated(id);
  stage.classList.add("has-sel");
  AF.nodes.forEach((n,nid)=>{
    n.el.classList.toggle("sel",nid===id);
    n.el.classList.toggle("rel",nid!==id&&rel.has(nid));
  });
  AF.edges.forEach(e=>e.el.classList.toggle("on",on.has(Number(e.el.dataset.i))));
  showPulses(on);
  afPanel(id);
  const n=AF.nodes.get(id);
  if (!n) return;
  byId("afStatus").textContent="Seleccionado: "+
    (n.type==="movie"?n.d.title:n.type==="user"?n.d.label:"tu perfil");
}
export function afKey(e: KeyboardEvent){
  if(e.key==="Escape" && !document.querySelector("dialog[open]")) afSelect(null);
}
