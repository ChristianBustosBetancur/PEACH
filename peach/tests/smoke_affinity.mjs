import {JSDOM} from "jsdom";
import { smokeHtml } from "./smoke-html.mjs";

const html=await smokeHtml();
const errs=[];
const dom=new JSDOM(html,{runScripts:"dangerously",url:"http://localhost/?demo=1",
  pretendToBeVisual:true,
  beforeParse(w){
    w.matchMedia=q=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
    w.requestAnimationFrame=cb=>setTimeout(()=>cb(0),0);
    w.cancelAnimationFrame=id=>clearTimeout(id);
    w.scrollTo=()=>{};
    w.fetch=()=>Promise.reject(new Error("sin backend → modo demo"));
    w.addEventListener("error",e=>errs.push(e.message));
  }});
const w=dom.window, d=w.document, $=id=>d.getElementById(id);
w.HTMLElement.prototype.scrollIntoView=function(){};
const G=w;
G.S.seed=2186;
const A=(c,m)=>{ if(!c){console.error("FALLO:",m);process.exitCode=1;} else console.log("ok ·",m); };
const tick=(ms=40)=>new Promise(r=>setTimeout(r,ms));
await tick(60);

/* ---------- flujo original intacto ---------- */
A($("sc-portada").classList.contains("on"),"portada activa");
A(G.S.demo===true,"modo demo explícito");
$("userName").value="CJ"; G.enterCinema(); G.chooseMode("svd"); await tick(80);
A(d.querySelectorAll(".mcard").length===10,"cartelera de 10");
const pick=n=>[...d.querySelectorAll(".mcard")].filter(b=>!b.classList.contains("sel")).slice(0,n).forEach(b=>b.click());
pick(3);
G.goRate(); await tick();
A($("rateTrack").style.getPropertyValue("--completed")==="0","progreso de notas vacío antes de calificar");
[...G.S.selected.keys()].forEach((id,i)=>G.setRating(id,[5,4.5,4][i]));
A(G.S.ratings.size===3,"3 calificaciones");
A($("rateTrack").style.getPropertyValue("--completed")==="1","progreso completo al calificar todas las películas");
G.show("sc-generos"); [...d.querySelectorAll(".gcard")].slice(0,2).forEach(b=>b.click());
await G.project(); await tick(100);
A($("sc-resultado").classList.contains("on"),"resultado tras proyectar");
A($("cIdentity").textContent.length>0,"identidad: "+$("cIdentity").textContent);
A(d.querySelectorAll("#recGrid .rec").length===10,"rollo de 10 recomendaciones");
A(typeof w.downloadCarnet==="function","descarga del carnet disponible");

/* ---------- tarjeta de desbloqueo con < 5 ratings ---------- */
A($("afGate").classList.contains("on"),"tarjeta de desbloqueo visible con 3 ratings");
A($("afOpenBtn").style.display==="none","botón del mapa oculto con 3 ratings");
A($("afDossier").disabled,"el dossier está deshabilitado antes de cargar un mapa");
A($("afGateCount").textContent.includes("3 / 5")&&$("afGateBtn").textContent.includes("2 película"),
  "progreso y faltantes correctos: "+$("afGateCount").textContent);

/* ---------- ampliación conservando todo ---------- */
const genresBefore=[...G.S.genres], nameBefore=G.S.name, ratedBefore=[...G.S.ratings.entries()];
$("afGateBtn").click(); await tick(60);
A($("sc-vistas").classList.contains("on")&&$("afExpandBanner").classList.contains("on"),
  "modo ampliación abre la cartelera con banner");
A($("btnToRate").disabled===true,"continuar bloqueado antes de elegir");
pick(2);
A($("btnToRate").disabled===false,"continuar habilitado con 2 nuevas");
G.goRate(); await tick();
A(d.querySelectorAll(".rate-item").length===2,"solo se califican las nuevas");
const nuevas=[...G.S.selected.keys()].filter(id=>!G.S.ratings.has(id));
nuevas.forEach((id,i)=>G.setRating(id,[4.5,4][i]));
A(G.S.ratings.size===5,"5 calificaciones tras ampliar");
A(ratedBefore.every(([id,v])=>G.S.ratings.get(id)===v),"se conservaron las notas previas");
A(G.S.name===nameBefore&&JSON.stringify(G.S.genres)===JSON.stringify(genresBefore),
  "nombre y géneros conservados");
A($("btnToGenres").textContent.includes("mapa de afinidades"),"botón lleva al mapa");
$("btnToGenres").click(); await tick(100);
A($("sc-afinidades").classList.contains("on"),"el mapa se abre automáticamente");

/* ---------- grafo ---------- */
const nodes=d.querySelectorAll("#afNodes .af-node");
A(nodes.length===16,"16 nodos exactos ("+nodes.length+")");
A(d.querySelectorAll("#afNodes .af-user").length===5,"5 vecinos latentes");
A(d.querySelectorAll("#afNodes .af-movie").length===10,"10 películas del rollo");
A(d.querySelectorAll("#afNodes .af-me").length===1,"1 nodo del usuario actual");
const D=G.AF.data;
A(D.n_nodes===16&&D.similar_users.length===5,"respuesta con 16 nodos");
A(!$("afDossier").disabled,"el dossier está disponible para el rollo cargado");
A(D.similar_users.every(u=>/^Usuario demo #\d$/.test(u.label)),"vecinos demo etiquetados: "+D.similar_users[0].label);
A(D.similar_users.every((u,i)=>i===0||D.similar_users[i-1].metric_value>=u.metric_value),"vecinos ordenados por métrica");
A(D.movies.every((m,i)=>m.rank===i+1),"películas conservan el orden del rollo");
const rollIds=G.S.result.recommendations.slice(0,10).map(r=>r.movieId);
A(JSON.stringify(D.movies.map(m=>m.movieId))===JSON.stringify(rollIds),"son exactamente las 10 del rollo activo");
const dashed=D.edges.filter(e=>e.type==="neighbor-movie");
A(dashed.every(e=>e.rating>=4.0),"toda arista social tiene rating observado ≥ 4.0");
A(d.querySelectorAll("#afEdges .af-edge").length===D.edges.length,"aristas renderizadas");

/* ---------- selección de película ---------- */
const movEl=d.querySelector("#afNodes .af-movie");
movEl.dispatchEvent(new w.MouseEvent("click",{bubbles:true})); await tick();
A(G.S.af.sel===movEl.dataset.id,"película seleccionada");
A($("afStage").classList.contains("has-sel")&&movEl.classList.contains("sel"),"estado visual de selección");
A($("afPanel").textContent.includes("¿Por qué te la recomendamos?"),"panel con explicación");
A($("afPanel").textContent.includes("Afinidad relativa"),"panel muestra la afinidad relativa");
const activeEdges=[...d.querySelectorAll("#afEdges .af-edge.on")].map(el=>Number(el.dataset.i));
const relatedEdges=D.edges.flatMap((edge,i)=>
  edge.source===movEl.dataset.id||edge.target===movEl.dataset.id?[i]:[]);
A(JSON.stringify(activeEdges)===JSON.stringify(relatedEdges),
  "solo se iluminan las relaciones directas devueltas por la API");
const activePulses=[...d.querySelectorAll("#afPulses .is-moving")];
A(activePulses.length>0&&activePulses.every(el=>activeEdges.includes(Number(el.dataset.i))&&
  el.getAttribute("d")===d.querySelector(`#afEdges [data-i="${el.dataset.i}"]`).getAttribute("d")),
  "las partículas recorren únicamente las conexiones directas visibles");
const nodeRefs=[...d.querySelectorAll("#afNodes .af-node")];
const transformsBefore=nodeRefs.map(e=>e.getAttribute("transform"));

/* ---------- selección de vecino ---------- */
const usrEl=d.querySelector("#afNodes .af-user");
usrEl.dispatchEvent(new w.MouseEvent("click",{bubbles:true})); await tick();
const nodeRefs2=[...d.querySelectorAll("#afNodes .af-node")];
A(nodeRefs2.length===nodeRefs.length&&nodeRefs2.every((e,i)=>e===nodeRefs[i]),
  "el SVG no se reconstruye al seleccionar (mismos nodos)");
A(JSON.stringify(nodeRefs2.map(e=>e.getAttribute("transform")))===JSON.stringify(transformsBefore),
  "posiciones estables al seleccionar");
const pu=$("afPanel").textContent;
A(pu.includes("Perfil afín")&&pu.includes("Coincidencias contigo"),"panel de vecino");
A(pu.includes("Del rollo actual le gustaron")&&pu.includes("Le gustaron y tú no las has calificado"),
  "secciones obligatorias del vecino");
A(!/NaN|undefined|Infinity/.test(pu),"panel sin NaN/undefined/Infinity");
const link=$("afPanel").querySelector(".af-link");
if(link){ link.click(); await tick(); A(G.S.af.sel!==usrEl.dataset.id,"evidencia del panel navega a su nodo"); }

/* ---------- selección de Tú + teclado + escape ---------- */
const meEl=d.querySelector("#afNodes .af-me");
meEl.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true})); await tick();
A(G.S.af.sel==="me","Enter selecciona el nodo Tú");
const pm=$("afPanel").textContent;
A(pm.includes("Tu perfil de gustos")&&pm.includes("Usuarios afines")&&pm.includes("Refinar mi perfil"),
  "panel de Tú completo");
$("dossierDialog").setAttribute("open","");
G.afKey({key:"Escape"});
A(G.S.af.sel==="me","Escape en el dossier conserva la selección del mapa");
$("dossierDialog").removeAttribute("open");
G.afKey({key:"Escape"});
A(G.S.af.sel===null&&!$("afStage").classList.contains("has-sel"),"Escape limpia la selección");

/* ---------- cambio de rollo ---------- */
const before=D.similar_users.map(u=>u.userId);
const posBefore=[...d.querySelectorAll("#afNodes .af-user")].map(e=>e.getAttribute("transform"));
await G.afSetRoll(1); await tick(60);
A(G.S.roll===1&&$("rolloNum").textContent==="2","rollo sincronizado con el resultado");
const D2=G.AF.data;
A(JSON.stringify(D2.similar_users.map(u=>u.userId))===JSON.stringify(before),"vecinos estables al cambiar de rollo");
A(D2.neighbors_reused===true,"vecinos reutilizados, no recalculados");
const posAfter=[...d.querySelectorAll("#afNodes .af-user")].map(e=>e.getAttribute("transform"));
A(JSON.stringify(posAfter)===JSON.stringify(posBefore),"posiciones de los vecinos idénticas");
A(D2.movies[0].rank===11&&D2.n_nodes===16,"películas nuevas, 16 nodos");
await G.afSetRoll(2); await tick(); A(G.AF.data.movies[0].rank===21,"rollo 3 OK");
await G.afSetRoll(0); await tick();
A(G.AF.data.movies[0].rank===1&&G.S.af.byRoll[0],"vuelta al rollo 1 desde caché");

/* ---------- ida y vuelta al resultado ---------- */
G.afBack(); await tick();
A($("sc-resultado").classList.contains("on"),"volver al resultado");
A($("afOpenBtn").style.display!=="none","botón del mapa visible con 5 ratings");
A(d.querySelectorAll("#recGrid .rec").length===10&&$("cIdentity").textContent.length>0,
  "carnet y recomendaciones intactos");
await G.openAffinity(); await tick();
A($("sc-afinidades").classList.contains("on")&&d.querySelectorAll("#afNodes .af-node").length===16,
  "reapertura del mapa desde caché");
G.afBack(); await tick();

/* ---------- reinicio ---------- */
G.restart(); await tick();
A($("sc-portada").classList.contains("on")&&G.S.af.sig===null&&G.S.af.sel===null,
  "Nueva función reinicia también el mapa");
A(d.querySelectorAll("#afNodes .af-node").length===0,"grafo limpiado al reiniciar");
A(errs.length===0,"sin errores de consola: "+(errs[0]||"ninguno"));
console.log(process.exitCode?"\n✗ con fallos":"\n✓ smoke del mapa de afinidades en verde");
dom.window.close();
