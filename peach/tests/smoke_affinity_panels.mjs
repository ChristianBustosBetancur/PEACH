import {JSDOM} from "jsdom";
import { smokeHtml } from "./smoke-html.mjs";

const html=await smokeHtml();
const errs=[], calls=[];
const dom=new JSDOM(html,{runScripts:"dangerously",url:"http://localhost/?demo=1",
  pretendToBeVisual:true,
  beforeParse(w){
    w.matchMedia=q=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
    w.requestAnimationFrame=cb=>setTimeout(()=>cb(0),0);
    w.cancelAnimationFrame=id=>clearTimeout(id);
    w.scrollTo=()=>{};
    w.fetch=(u)=>{calls.push(String(u));return Promise.reject(new Error("sin backend → demo"));};
    w.addEventListener("error",e=>errs.push(e.message));
  }});
const w=dom.window,d=w.document,$=id=>d.getElementById(id);
w.HTMLElement.prototype.scrollIntoView=function(){};
// scrollBy/scrollTo emulados: jsdom no hace layout, así que el carrusel
// declara un ancho de contenido para que las flechas cambien de estado.
w.Element.prototype.scrollBy=function(o){
  const max=Math.max(0,this.scrollWidth-this.clientWidth);
  this.scrollLeft=Math.min(max,Math.max(0,(this.scrollLeft||0)+((o&&o.left)||0)));
  if(o&&o.behavior) this.__lastBehavior=o.behavior;
};
const A=(c,m)=>{ if(!c){console.error("FALLO:",m);process.exitCode=1;} else console.log("ok ·",m); };
const tick=(ms=40)=>new Promise(r=>setTimeout(r,ms));
await tick(60);
const G=w;
G.S.seed=2186;

/* ---------- llegar al mapa con 6 calificaciones ---------- */
$("userName").value="CJ"; G.enterCinema(); G.chooseMode("svd"); await tick(80);
[...d.querySelectorAll(".mcard")].slice(0,6).forEach(b=>b.click());
G.goRate(); await tick();
[...G.S.selected.keys()].forEach((id,i)=>G.setRating(id,[5,4.5,4,4.5,3,4][i]));
G.show("sc-generos"); [...d.querySelectorAll(".gcard")].slice(0,1).forEach(b=>b.click());
await G.project(); await tick(100);
await G.openAffinity(); await tick(120);
const D=G.AF.data;
const initialRanking=G.S.result.recommendations.map(r=>r.movieId).join(",");
A(D.n_nodes===16&&d.querySelectorAll("#afNodes .af-node").length===16,"16 nodos intactos");

/* ---------- perfil de gustos ---------- */
const tp=D.current_user.taste_profile;
A(Array.isArray(tp)&&tp.length>0,"perfil de gustos del usuario presente");
A(D.current_user.taste_profile_source==="positive_ratings","fuente: calificaciones positivas");
const sum=tp.reduce((a,t)=>a+t.weight,0);
A(Math.abs(sum-100)<=0.6,`las barras suman ~100% considerando todos los géneros (${sum.toFixed(1)})`);
A(tp.every((t,i)=>i===0||tp[i-1].weight>=t.weight),"géneros ordenados por peso");
A(tp.every(t=>t.weight>0&&Number.isFinite(t.weight)),"pesos finitos y positivos");
G.afSelect("me"); await tick(40);
A(d.querySelectorAll("#afPanel .af-bar").length===Math.min(5,tp.length),
  "panel de Tú muestra las 5 barras principales");
A($("afPanel").textContent.includes("Perfil basado en tus calificaciones positivas"),
  "etiqueta correcta del origen del perfil");
A($("afPanel").textContent.includes("Tu rollo actual")&&
  d.querySelectorAll("#afPanel .af-row").length>=15,
  "panel de Tú lista vecinos y las 10 películas del rollo");

/* ---------- panel de vecino: pestañas y comparación ---------- */
const uEl=d.querySelector("#afNodes .af-user");
uEl.dispatchEvent(new w.MouseEvent("click",{bubbles:true})); await tick(40);
const tabs=[...d.querySelectorAll("#afPanel .af-tab")].map(b=>b.textContent.trim());
A(JSON.stringify(tabs)===JSON.stringify(["Resumen","En común","Descubrir"]),
  "pestañas del vecino: "+tabs.join(" · "));
const u0=D.similar_users.find(x=>x.id===uEl.dataset.id);
A(Array.isArray(u0.taste_profile),"vecino trae su perfil de gustos");
if(u0.taste_profile.length){
  const s2=u0.taste_profile.reduce((a,t)=>a+t.weight,0);
  A(Math.abs(s2-100)<=0.6,`perfil del vecino suma ~100% (${s2.toFixed(1)})`);
}
A(d.querySelectorAll("#afPanel .af-cmprow").length>0,"comparación de perfiles renderizada");
A($("afPanel").textContent.includes("peso relativo de cada género"),
  "nota honesta sobre las barras comparadas");
const before=calls.length;
G.afTab("user",1); await tick(30);
A(calls.length===before,"cambiar de pestaña no genera peticiones");
A(d.querySelector('#afPanel .af-tabpane[data-pane="user-1"]').classList.contains("on")&&
  !d.querySelector('#afPanel .af-tabpane[data-pane="user-0"]').classList.contains("on"),
  "la pestaña solo alterna visibilidad (sin re-render)");
const nodesRef=[...d.querySelectorAll("#afNodes .af-node")];
G.afTab("user",2); await tick(30);
A([...d.querySelectorAll("#afNodes .af-node")].every((e,i)=>e===nodesRef[i]),
  "el SVG no se reconstruye al cambiar de pestaña");

/* ---------- coincidencias: solo ratings reales >= 4.0 ---------- */
const myPos=new Set([...G.S.ratings.entries()].filter(([,r])=>r>=4).map(([id])=>id));
let sharedOK=true, rollOK=true, unseenOK=true, supOK=true;
for(const u of D.similar_users){
  for(const x of u.shared_positive_movies)
    if(!(myPos.has(x.movieId)&&x.your_rating>=4&&x.their_rating>=4)) sharedOK=false;
  for(const x of u.roll_positive_movies)
    if(!(x.rating>=4&&D.movies.some(m=>m.movieId===x.movieId))) rollOK=false;
  for(const x of u.unseen_positive_movies)
    if(G.S.ratings.has(x.movieId)||x.rating<4) unseenOK=false;
  for(const x of u.supported_recommendations)
    if(!(x.rating>=4&&x.top30_rank>=1)) supOK=false;
}
A(sharedOK,"gustos compartidos requieren ≥ 4.0 observado de ambos");
A(rollOK,"del rollo actual le gustaron: solo películas del rollo con ≥ 4.0");
A(unseenOK,"«le gustaron y tú no» excluye todo lo ya calificado");
A(supOK,"respaldadas: pertenecen al top 30 con nota ≥ 4.0 del vecino");

/* ---------- descubrimientos sociales ---------- */
const sd=D.social_discoveries;
A(Array.isArray(sd)&&sd.length>=1&&sd.length<=10,`descubrimientos: ${sd.length} (≤10)`);
A(sd.every(x=>!G.S.ratings.has(x.movieId)),"descubrimientos excluyen películas calificadas");
A(sd.every(x=>x.support_count===x.supporters.length&&x.support_count>=1),
  "soporte coherente con la lista de vecinos");
A(sd.every(x=>x.supporters.every(s=>s.rating>=4)),"todo respaldo es un rating observado ≥ 4.0");
A(sd.every(x=>Number.isFinite(x.support_score)&&Number.isFinite(x.user_score)&&
  Number.isFinite(x.neighbor_avg_rating)),"sin NaN/Infinity en los descubrimientos");
// The model orders by unrounded support. Rebuild it from the observed votes
// so two equal display values do not invoke the wrong tie-breaker.
const alpha=new Map(D.similar_users.map(u=>[u.userId,Math.max(0,u.metric_value)]));
const alphaTotal=[...alpha.values()].reduce((sum,value)=>sum+value,0)||1;
const support=x=>x.supporters.reduce((sum,s)=>sum+(alpha.get(s.userId)/alphaTotal)*((s.rating-3)/2),0);
const key=x=>[-x.support_count,-support(x),-x.user_score,-x.n_ratings,x.movieId];
let ordOK=true;
for(let i=1;i<sd.length;i++){
  const a=key(sd[i-1]), b=key(sd[i]);
  for(let j=0;j<a.length;j++){ if(a[j]<b[j]) break; if(a[j]>b[j]){ordOK=false;break;} }
}
A(ordOK,"orden determinista: vecinos → soporte → score → popularidad → movieId");
const cards=d.querySelectorAll("#afDiscRow .af-card");
A(cards.length===sd.length&&cards.length>=1,`carrusel con ${cards.length} tarjetas`);
A([...cards].every((card,i)=>card.querySelectorAll(".support-strip .positive").length===sd[i].support_count),
  "las marcas del carrusel corresponden al respaldo observado");
A([...cards].every(c=>/vecinos/.test(c.textContent)&&/★/.test(c.textContent)),
  "las tarjetas muestran soporte y nota media de los vecinos");
const inTop=[...cards].filter(c=>/también está en tu ranking/.test(c.textContent)).length;
const social=[...cards].filter(c=>/descubrimiento social/.test(c.textContent)).length;
A(inTop+social===cards.length,`insignias correctas (${inTop} en ranking · ${social} sociales)`);
A(sd.filter(x=>x.top30_rank).length===inTop,"insignia de top 30 coincide con el dato");

/* ---------- navegación desde el carrusel ---------- */
const callsB=calls.length;
const inRoll=sd.find(x=>D.movies.some(m=>m.movieId===x.movieId));
if(inRoll){
  G.afDiscOpen(inRoll.movieId); await tick(40);
  A(G.S.af.sel==="m:"+inRoll.movieId,"tarjeta del rollo selecciona su nodo");
}else A(true,"ningún descubrimiento pertenece al rollo activo (no aplica)");
const other=sd.find(x=>x.top30_rank&&!D.movies.some(m=>m.movieId===x.movieId));
if(other){
  G.afDiscOpen(other.movieId); await tick(40);
  const btn=[...d.querySelectorAll("#afSheet .btn")].find(b=>/Ir al rollo/.test(b.textContent));
  A(!!btn,"ficha con acción «Ir al rollo N»: "+(btn?btn.textContent.trim():""));
  if(btn){ btn.click(); await tick(300);
    A(G.S.af.sel==="m:"+other.movieId&&G.AF.data.movies.some(m=>m.movieId===other.movieId),
      "ir al rollo N selecciona la película allí"); }
}else A(true,"ningún descubrimiento del top 30 fuera del rollo (no aplica)");
const outside=sd.find(x=>!x.top30_rank);
if(outside){
  G.afDiscOpen(outside.movieId); await tick(40);
  A($("afSheet").textContent.includes("no tiene")||$("afSheet").textContent.length>0,
    "ficha secundaria para una película fuera del top 30");
  A(d.querySelectorAll("#afNodes .af-node").length===16,"la ficha NO agrega nodos al grafo");
  G.afSheetClose(); await tick(20);
  A($("afSheet").innerHTML==="","la ficha se cierra");
}else A(true,"todos los descubrimientos están en el top 30 (no aplica)");
A(calls.length===callsB,"el carrusel y las fichas no generan peticiones");

/* ---------- película: pestañas y coincidencia de gustos ---------- */
d.querySelector("#afNodes .af-movie").dispatchEvent(new w.MouseEvent("click",{bubbles:true}));
await tick(40);
const mtabs=[...d.querySelectorAll("#afPanel .af-tab")].map(b=>b.textContent.trim());
A(JSON.stringify(mtabs)===JSON.stringify(["Resumen","Por qué","Vecinos"]),
  "pestañas de película: "+mtabs.join(" · "));
const m0=G.AF.data.movies.find(m=>"m:"+m.movieId===G.S.af.sel);
const tpNow=G.AF.data.current_user.taste_profile;
A(Array.isArray(m0.taste_matches),"la película trae taste_matches");
A(m0.taste_matches.every(t=>tpNow.slice(0,5).some(x=>x.genre===t.genre&&x.weight===t.user_weight)),
  "taste_matches coincide con los 5 géneros de mayor peso del usuario");
A($("afPanel").textContent.includes("¿Por qué te la recomendamos?"),"bloque ¿por qué? presente");
A(!/NaN|undefined|Infinity/.test($("afPanel").textContent),"panel sin NaN/undefined/Infinity");

/* ---------- flechas del carrusel (ejecutan el listener de verdad) ---------- */
{
  const row=$("afDiscRow"), prev=$("afDiscPrev"), next=$("afDiscNext");
  // jsdom no calcula layout: fijamos medidas para que el scroll sea observable
  Object.defineProperty(row,"scrollWidth",{value:2400,configurable:true});
  Object.defineProperty(row,"clientWidth",{value:800,configurable:true});
  row.scrollLeft=0;
  G.afDiscNav();               // reevalúa el estado de las flechas con esas medidas
  const before=errs.length, callsC=calls.length;
  let threw=null;
  try{
    for(let i=0;i<6;i++){ next.click(); await tick(340); }   // hasta el final
  }catch(e){ threw=e; }
  A(!threw,"la flecha derecha ejecuta su listener sin excepciones"+(threw?": "+threw.message:""));
  A(row.scrollLeft>0,`la flecha derecha desplaza el carrusel (scrollLeft=${row.scrollLeft})`);
  A(row.scrollLeft>=2400-800-2&&next.disabled===true,
    "al llegar al final la flecha derecha se deshabilita");
  A(prev.disabled===false,"la flecha izquierda queda habilitada al haber desplazamiento");
  try{
    for(let i=0;i<6;i++){ prev.click(); await tick(340); }   // de vuelta al inicio
  }catch(e){ threw=e; }
  A(!threw,"la flecha izquierda ejecuta su listener sin excepciones"+(threw?": "+threw.message:""));
  A(row.scrollLeft===0&&prev.disabled===true,
    "al volver al inicio la flecha izquierda se deshabilita");
  A(errs.length===before,"ninguna excepción global durante el carrusel: "+
    (errs.slice(before)[0]||"ninguna"));
  A(!errs.some(m=>/REDUCED is not defined/.test(m))&&
    !/REDUCED\b(?!_MOTION)/.test(html.split("<script>")[1]||""),
    "no queda ninguna referencia a REDUCED sin definir");
  A(row.__lastBehavior==="smooth","con movimiento normal el desplazamiento es suave");
  A(calls.length===callsC,"las flechas no generan peticiones");
  // prefers-reduced-motion: reduce → desplazamiento inmediato
  const mq=G.REDUCED_MOTION;
  Object.defineProperty(mq,"matches",{value:true,configurable:true});
  next.click(); await tick(340);
  A(row.__lastBehavior==="auto",
    "con prefers-reduced-motion:reduce el desplazamiento es inmediato (auto)");
  Object.defineProperty(mq,"matches",{value:false,configurable:true});
}

/* ---------- estabilidad final ---------- */
A(d.querySelectorAll("#afNodes .af-node").length===16,"siguen siendo 16 nodos");
A(G.AF.data.similar_users.length===5&&
  JSON.stringify(G.AF.data.similar_users.map(u=>u.userId))===JSON.stringify(D.similar_users.map(u=>u.userId))&&
  G.AF.data.similar_users.every(u=>/^Usuario demo #\d$/.test(u.label)),
  "los 5 vecinos no cambiaron tras navegar entre rollos y siguen etiquetados como demo");
A(initialRanking===G.S.result.recommendations.map(r=>r.movieId).join(","),"ranking principal sin cambios");
A(errs.length===0,"sin errores de consola: "+(errs[0]||"ninguno"));
console.log(process.exitCode?"\n✗ con fallos":"\n✓ pruebas de la ampliación explicativa en verde");
dom.window.close();
