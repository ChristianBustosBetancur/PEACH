import { byId, esc } from "../dom";
import type { AffinityMovie, CurrentUser, Neighbor, Taste } from "../types";
import { S } from "../state";
import { AF, afYear, afData } from "./model";
/* ---------- panel contextual ----------
   Estructura común: .af-phead (cabecera fija) + .af-pbody (cuerpo
   desplazable). Las pestañas solo alternan la clase .on de paneles ya
   construidos: no hay re-render, ni peticiones, ni reconstrucción del SVG. */
function afHead(eti: string,title: string,met: string,stats: string){
  return `<div class="af-phead">
    <div class="eti">${eti}</div>
    <h4>${title}</h4>
    ${met?`<div class="met">${met}</div>`:""}
    ${stats?`<div class="af-stats">${stats}</div>`:""}
  </div>`;
}
export function afStat(k: string,v: string | number,violet=false){
  return `<div class="af-stat${violet?" v-vi":""}">
    <span class="k">${k}</span><span class="v">${v}</span></div>`;
}
function afSwap(html: string){
  const box=byId("afPanel");
  box.classList.add("swap");
  box.innerHTML=html;
  const body=box.querySelector(".af-pbody");
  if(body) body.scrollTop=0;
  requestAnimationFrame(()=>box.classList.remove("swap"));
}
/* pestañas: cambian visibilidad, nada más */
function afTabs(kind: "movie" | "user",labels: string[]){
  const cur=S.af.tab[kind]||0;
  return `<div class="af-tabs" role="tablist">${labels.map((l,i)=>
    `<button class="af-tab ${i===cur?"on":""}" role="tab" aria-selected="${i===cur}"
      data-action="afTab" data-arg0="${kind}" data-arg1="${i}">${l}</button>`).join("")}</div>`;
}
function afPane(kind: "movie" | "user",i: number,html: string){
  const cur=S.af.tab[kind]||0;
  return `<div class="af-tabpane ${i===cur?"on":""}" data-pane="${kind}-${i}">${html}</div>`;
}
export function afTab(kind: "movie" | "user",i: number){
  S.af.tab[kind]=i;
  const box=byId("afPanel");
  box.querySelectorAll(".af-tab").forEach((b,j)=>{
    b.classList.toggle("on",j===i); b.setAttribute("aria-selected",String(j===i));});
  box.querySelectorAll<HTMLElement>(`.af-tabpane[data-pane^="${kind}-"]`).forEach(p=>
    p.classList.toggle("on",p.dataset.pane===`${kind}-${i}`));
  const body=box.querySelector(".af-pbody");
  if(body) body.scrollTop=0;
}
/* barras de gusto: P(g) = 100·w(g)/Σw, peso relativo dentro de lo positivo */
function afBars(list: Taste[],violet=false,n=5){
  const top=(list||[]).slice(0,n||5);
  if(!top.length) return "";
  const max=Math.max(...top.map(t=>t.weight))||1;
  return `<div class="af-bars">${top.map(t=>
    `<div class="af-bar${violet?" vi":""}" title="Peso relativo dentro de las calificaciones positivas">
      <span class="g">${esc(t.genre)}</span><span class="p">${t.weight.toFixed(1)}%</span>
      <span class="track"><i style="--w:${(100*t.weight/max).toFixed(1)}%"></i></span>
    </div>`).join("")}</div>`;
}
function afCompare(mine: Taste[],theirs: Taste[],label: string){
  const w=(l: Taste[])=>new Map(l.map(t=>[t.genre,t.weight]));
  const A=w(mine), B=w(theirs);
  const gen=[...new Set([...A.keys(),...B.keys()])]
    .sort((a,b)=>((B.get(b)||0)+(A.get(b)||0))-((B.get(a)||0)+(A.get(a)||0)))
    .slice(0,5);
  if(!gen.length) return "";
  const max=Math.max(1,...gen.map(g=>Math.max(A.get(g)||0,B.get(g)||0)));
  return `<div class="af-cmp">${gen.map(g=>{
    const a=A.get(g)||0, b=B.get(g)||0;
    return `<div class="af-cmprow"><div class="g">${esc(g)}</div>
      <div class="pair me"><span class="who">Tú</span>
        <span class="track"><i style="--w:${(100*a/max).toFixed(1)}%"></i></span>
        <span class="v">${a.toFixed(1)}%</span></div>
      <div class="pair nb"><span class="who">${esc(label)}</span>
        <span class="track"><i style="--w:${(100*b/max).toFixed(1)}%"></i></span>
        <span class="v">${b.toFixed(1)}%</span></div></div>`;}).join("")}</div>
    <p class="af-barnote">Las barras comparan el peso relativo de cada género dentro
    de las calificaciones positivas de cada perfil. No es un porcentaje de
    compatibilidad.</p>`;
}
export function afPanelEmpty(){
  const D=afData();
  afSwap(
    afHead("Panel contextual","Explora tu vecindad latente",
      `${D.n_nodes} nodos · ${D.metric_label} · rollo ${D.current_user.roll_index+1}`,
      afStat("tu perfil",`1 <small>· ${D.current_user.n_ratings} notas</small>`)+
      afStat("vecinos",`${D.similar_users.length} <small>· ${D.mock?"demo":"reales"}</small>`,true)+
      afStat("películas",`${D.movies.length} <small>· del rollo</small>`)+
      afStat("métrica",`${D.metric==="cosine"?"coseno":"mahal."}`,true))+
    `<div class="af-pbody">
      <h5>Cómo se lee el mapa</h5>
      <div class="af-block">
        <span class="bh">Centro · tú</span>
        Tu perfil latente p<sub>u</sub>, estimado con el mismo ridge que genera
        tus recomendaciones.
      </div>
      <div class="af-block social">
        <span class="bh">Anillo interior · ${D.similar_users.length} vecinos latentes</span>
        Los perfiles ${D.mock?"de demostración":"reales de MovieLens"} más cercanos
        a p<sub>u</sub>. Al tocarlos verás su perfil de gustos, en qué coinciden
        contigo y qué les gustó que tú aún no calificaste.
      </div>
      <div class="af-block model">
        <span class="bh">Anillo exterior · ${D.movies.length} películas</span>
        Las del rollo ${D.current_user.roll_index+1}, en su orden del ranking. Al
        tocarlas se abre su evidencia: posición, afinidad, score SVD, películas
        tuyas latentemente parecidas y vecinos que las calificaron.
      </div>
      <h5>Las líneas</h5>
      <ul>
        <li><span class="vi">Violeta continua</span> · cercanía entre tu perfil y
          un vecino en el espacio de U<sub>k</sub>.</li>
        <li><b>Ámbar</b> · afinidad relativa de una película dentro de tu ranking;
          el grosor la refleja.</li>
        <li><span class="vi">Punteada</span> · un vecino calificó esa película con
          <b>4.0 o más</b>. Es un rating observado, no una predicción.</li>
      </ul>
      <h5>${esc(D.metric_label)}</h5>
      <p class="dim">${D.metric==="cosine"
        ? "Mide el ángulo entre tu vector latente y el de cada usuario: 1.0 es "+
          "misma dirección de gustos, 0 es sin relación. No depende de cuánto "+
          "califique cada quien, solo de hacia dónde apuntan sus preferencias."
        : "Distancia entre vectores latentes ponderando cada factor por su "+
          "varianza: más bajo es más cercano. Los factores poco variables pesan más."}</p>
      <p class="dim" style="margin-top:10px">Toca cualquier nodo — o recórrelos con
      Tab y Enter. Escape limpia la selección.</p>
    </div>`);
}
function afMovieLink(mid: number,title: string){
  return AF.nodes.has("m:"+mid)
    ? `<button class="af-link" data-action="afSelect" data-arg0="m:${mid}">${esc(title)}</button>`
    : esc(title);
}
function afMovieRow(mid: number,title: string,meta: string,violet=false){
  const inMap=AF.nodes.has("m:"+mid);
  return `<button class="af-row${violet?" vi":""}${inMap?"":" static"}"
    ${inMap?`data-action="afSelect" data-arg0="m:${mid}"`:"disabled"}>
    ${esc(title)}${meta?`<span class="rmeta">${meta}</span>`:""}</button>`;
}
export const afGen3=(g: string)=>esc((g||"").split("|").slice(0,3).join(" · "));
export function afPanel(id: string){
  const n=AF.nodes.get(id);
  if (!n) return;
  if(n.type==="movie") afPanelMovie(n.d);
  else if(n.type==="user") afPanelUser(n.d);
  else afPanelMe(afData().current_user);
}
/* ---------- película: Resumen · Por qué · Vecinos ---------- */
function afPanelMovie(m: AffinityMovie){
  const D=afData(), y=afYear(m.title);
  const who=D.similar_users.filter(u=>u.roll_likes.some(x=>x.movieId===m.movieId));
  const head=afHead(
    `Película · #${m.rank} del ranking`,
    esc(m.title.replace(/\s*\(\d{4}\)\s*$/,"")),
    `${y?y+" · ":""}${esc(m.genres.split("|").join(" · "))}`,
    afStat("afinidad relativa", m.afinidad_relativa!=null
      ? `${m.afinidad_relativa.toFixed(1)}<small>%</small>`
      : `<small>no aplica</small>`)+
    afStat("score SVD", m.score.toFixed(2))+
    afStat("promedio global", `${m.avg_rating.toFixed(2)}<small> ★</small>`)+
    afStat("votos", m.n_ratings.toLocaleString("es-CO")));
  const resumen=`
    <ul>
      <li>Posición dentro del rollo ${D.current_user.roll_index+1}:
        <b>${((m.rank-1)%S.PAGE)+1}</b> de ${D.movies.length}</li>
      <li>Posición global en tu top 30: <b>#${m.rank}</b></li>
      <li>Afinidad relativa: ${m.afinidad_relativa!=null
        ? `<b>${m.afinidad_relativa.toFixed(1)}%</b> dentro del ranking`
        : `<span class="dim">no aplica en este modo</span>`}</li>
      <li>Score SVD (q·p<sub>u</sub>): <b>${m.score.toFixed(2)}</b></li>
      <li>Géneros: ${esc(m.genres.split("|").join(", "))}</li>
      <li>Promedio global: <b>${m.avg_rating.toFixed(2)}</b> ·
        ${m.n_ratings.toLocaleString("es-CO")} votos</li>
    </ul>
    <p class="af-barnote">La afinidad relativa ordena tu ranking; no es una
    probabilidad ni una nota predicha.</p>`;
  const porque=`
    <h5 style="margin-top:0">¿Por qué te la recomendamos?</h5>
    <div class="af-block model"><span class="bh">Evidencia del modelo</span>
      Ocupa la posición <b>#${m.rank}</b> del ranking${m.afinidad_relativa!=null
        ? ` y presenta una afinidad relativa de <b>${m.afinidad_relativa.toFixed(1)}%</b>`
        : ""}. Score SVD ${m.score.toFixed(2)} = q·p<sub>u</sub>, el mismo valor con
      el que se ordenó tu rollo.</div>
    <div class="af-block"><span class="bh">Películas tuyas relacionadas</span>
      ${m.similar_known.length
        ? `Comparte patrones latentes con películas que calificaste positivamente:<br>`+
          m.similar_known.map(s=>
            `${afMovieLink(s.movieId,s.title)} — tu nota <b>${s.your_rating.toFixed(1)}</b>
             <span class="rmeta" style="display:inline">· similitud latente
             ${s.sim.toFixed(3)}</span>`).join("<br>")
        : `<span class="dim">No encontramos películas tuyas cercanas a esta en el
           espacio latente.</span>`}</div>
    <div class="af-block"><span class="bh">Coincidencia con tu perfil de gustos</span>
      ${(m.taste_matches||[]).length
        ? `Coincide con ${m.taste_matches.length===1?"uno":m.taste_matches.length===2?"dos":m.taste_matches.length}
           de tus géneros con mayor peso: `+
          m.taste_matches.map(t=>`<b>${esc(t.genre)}</b> (${t.user_weight.toFixed(1)}%)`).join(" y ")+
          `. Es una descripción de tu evidencia positiva, no una descomposición del score.`
        : `<span class="dim">Sus géneros no están entre los cinco de mayor peso en
           tu perfil.</span>`}</div>`;
  const vecinos=`
    ${who.length
      ? who.map(u=>{
          const r=u.roll_likes.find(x=>x.movieId===m.movieId)!.rating;
          return `<button class="af-row vi" data-action="afSelect" data-arg0="${u.id}">${esc(u.label)}
            <span class="rmeta">vecino #${u.neighbor_rank} · la calificó con
            <b>${r.toFixed(1)}</b> · ${esc(D.metric_label.toLowerCase())}
            ${u.metric_value.toFixed(4)}</span></button>`;}).join("")+
        `<p class="af-barnote">Ratings observados en el dataset, no predicciones.</p>`
      : `<div class="af-empty">Ninguno de tus cinco vecinos latentes tiene una
         valoración positiva observada para esta película. La ausencia de dato no
         significa rechazo.</div>`}`;
  afSwap(head+afTabs("movie",["Resumen","Por qué","Vecinos"])+
    `<div class="af-pbody">
      ${afPane("movie",0,resumen)}
      ${afPane("movie",1,porque)}
      ${afPane("movie",2,vecinos)}
    </div>`);
}
/* ---------- vecino: Resumen · En común · Descubrir ---------- */
function afPanelUser(u: Neighbor){
  const D=afData();
  const conf=D.metric_better==="higher"?"más alto = más cerca":"más bajo = más cerca";
  const head=afHead(
    `Vecino latente #${u.neighbor_rank}${D.mock?" · demo":""}`,
    esc(u.label),
    `${esc(D.metric_label)} · ${conf}`,
    afStat(D.metric==="cosine"?"similitud coseno":"distancia mahal.",
      u.metric_value.toFixed(4),true)+
    afStat("vecino", `#${u.neighbor_rank}<small> de ${D.similar_users.length}</small>`,true)+
    afStat("calificaciones", u.rating_counts.toLocaleString("es-CO"))+
    afStat("positivas ≥ 4.0", u.n_positive.toLocaleString("es-CO")));
  const resumen=`
    <h5 style="margin-top:0">Su perfil de gustos</h5>
    ${(u.taste_profile||[]).length
      ? afBars(u.taste_profile,true)+
        `<p class="af-barnote">Peso relativo dentro de sus calificaciones positivas.</p>`
      : `<div class="af-empty">Este perfil no tiene calificaciones ≥ 4.0 en los
         datos disponibles.</div>`}
    <h5>Comparación con tu perfil</h5>
    ${afCompare(D.current_user.taste_profile,u.taste_profile,u.label)}`;
  const comun=`
    <h5 style="margin-top:0">Gustos compartidos</h5>
    ${u.shared_positive_movies.length
      ? u.shared_positive_movies.map(x=>afMovieRow(x.movieId,x.title,
          `tú <b>${x.your_rating.toFixed(1)}</b> · este perfil
           <b>${x.their_rating.toFixed(1)}</b> · ${afGen3(x.genres)}`,true)).join("")
      : `<div class="af-empty">No hay películas calificadas positivamente por ambos
         dentro de los datos disponibles.</div>`}
    <h5>Coincidencias contigo</h5>
    <ul><li>${u.shared_positive_movies.length} película${u.shared_positive_movies.length!==1?"s":""}
      con nota ≥ 4.0 de los dos.</li></ul>
    <h5>Del rollo actual le gustaron</h5>
    ${u.roll_positive_movies.length
      ? u.roll_positive_movies.map(x=>afMovieRow(x.movieId,x.title,
          `#${x.rank} del ranking · su nota <b>${x.rating.toFixed(1)}</b>`+
          (x.afinidad_relativa!=null
            ? ` · tu afinidad ${x.afinidad_relativa.toFixed(1)}%`:""))).join("")+
        `<p class="af-barnote">Estas filas explican las líneas punteadas del grafo.</p>`
      : `<div class="af-empty">No calificó ninguna de las ${D.movies.length}
         películas de este rollo.</div>`}`;
  const descubrir=`
    <h5 style="margin-top:0">Le gustaron y tú no las has calificado aún</h5>
    ${u.unseen_positive_movies.length
      ? u.unseen_positive_movies.map(x=>afMovieRow(x.movieId,x.title,
          `su nota <b>${x.rating.toFixed(1)}</b> · ${afGen3(x.genres)}`+
          (x.avg_rating!=null?` · promedio ${x.avg_rating.toFixed(2)}`:"")+
          (x.top30_rank?` <span class="af-tag">top 30 · #${x.top30_rank}</span>`:""))).join("")+
        `<p class="af-barnote">Películas que este perfil valoró positivamente y tú
         todavía no calificaste.</p>`
      : `<div class="af-empty">No hay películas suyas fuera de las que ya
         calificaste.</div>`}
    <h5>Respaldadas por este perfil</h5>
    ${u.supported_recommendations.length
      ? u.supported_recommendations.map(x=>afMovieRow(x.movieId,x.title,
          `#${x.top30_rank} de tu top 30 · su nota <b>${x.rating.toFixed(1)}</b> ·
           ${afGen3(x.genres)}`)).join("")+
        `<p class="af-barnote">Películas de tu ranking actual que este perfil también
         valoró positivamente.</p>`
      : `<div class="af-empty">No hay películas de tu top 30 con una valoración
         positiva observada de este perfil.</div>`}`;
  afSwap(head+afTabs("user",["Resumen","En común","Descubrir"])+
    `<div class="af-pbody">
      ${afPane("user",0,resumen)}
      ${afPane("user",1,comun)}
      ${afPane("user",2,descubrir)}
    </div>`);
}
/* ---------- tú ---------- */
function afPanelMe(me: CurrentUser){
  const D=afData();
  const head=afHead("Tu perfil latente", esc(me.label),
    `${me.n_ratings} calificaciones · k=${me.k} · λ=${me.lambda_reg}`,
    afStat("calificaciones", me.n_ratings)+
    afStat("dimensión k", me.k)+
    afStat("lambda", me.lambda_reg)+
    afStat("rollo", `${me.roll_index+1}<small> de ${Math.max(1,Math.ceil(
      (S.result?.recommendations.length ?? 0)/S.PAGE))}</small>`));
  const src=me.taste_profile_source==="positive_ratings"
    ? "Perfil basado en tus calificaciones positivas."
    : "Perfil estimado desde tus recomendaciones.";
  afSwap(head+`<div class="af-pbody">
    <h5 style="margin-top:0">Tu perfil de gustos</h5>
    ${(me.taste_profile||[]).length
      ? afBars(me.taste_profile)+
        `<p class="af-barnote">${src} Peso relativo dentro de esa evidencia
         (los cinco géneros de mayor peso; la distribución completa suma 100 %).</p>`
      : `<div class="af-empty">Todavía no hay evidencia suficiente para estimar
         tu perfil de gustos.</div>`}
    <h5>Configuración</h5>
    <ul>
      <li>Métrica de vecinos: <b>${esc(D.metric_label)}</b>
        <span class="af-tag">${D.metric}</span></li>
      <li>Perfil estimado con ridge sobre ${me.n_ratings} calificaciones y
        comparado contra las filas de U<sub>k</sub>.</li>
    </ul>
    <h5>Tus vecinos latentes</h5>
    ${D.similar_users.map(u=>
      `<button class="af-row vi" data-action="afSelect" data-arg0="${u.id}">${esc(u.label)}
        <span class="rmeta">#${u.neighbor_rank} · ${esc(D.metric_label.toLowerCase())}
        <b>${u.metric_value.toFixed(4)}</b> ·
        ${u.rating_counts.toLocaleString("es-CO")} calificaciones</span></button>`).join("")}
    <h5>Tu rollo actual · ${D.movies.length} películas</h5>
    ${D.movies.map(m=>afMovieRow(m.movieId,m.title,
      `#${m.rank}${m.afinidad_relativa!=null
        ? ` · <b>${m.afinidad_relativa.toFixed(1)}%</b> de afinidad`:""}`)).join("")}
    <div class="af-block social" style="margin-top:20px">
      <span class="bh">Nota</span>
      La comparación mejora a medida que agregas más calificaciones.
      <button class="btn" style="margin-top:12px" data-action="startExpand" data-arg0="3">Refinar mi perfil ✦</button>
    </div>
  </div>`);
}
