import { byId, show, esc } from "../dom";
import { S } from "../state";
import { AF, afData } from "./model";
import { API } from "../api";
import { afMinR, startExpand, afExpandBanner } from "../flow";
import { renderRoll } from "../results";
import { afBuildGraph, afSelect, afKey } from "./graph";
import { afRenderDiscoveries } from "./discoveries";
const afRatingsSig=()=>JSON.stringify(
  [[...S.ratings.entries()].sort((a,b)=>a[0]-b[0]),S.af.metric]);
const afRollPage=()=>{
  const recs=S.result?S.result.recommendations:[];
  const start=S.roll*S.PAGE;
  return recs.slice(start,start+S.PAGE).map((r,i)=>({movieId:r.movieId,
    rank:start+i+1,afinidad_relativa:r.afinidad_relativa??null}));
};
let requestVersion = 0;

export function afReset(){
  requestVersion++;
  document.removeEventListener("keydown", afKey);
  S.af.sig=null; S.af.byRoll={}; S.af.neighborIds=[]; S.af.sel=null; S.af.built=-1;
  S.expand={on:false,target:0}; S.pendingAffinity=false;
  AF.nodes.clear(); AF.edges=[]; AF.data=null;
  S.af.tab={movie:0,user:0};
  byId<HTMLButtonElement>("afDossier").disabled = true;
  const n=byId("afNodes");
  if(n){ n.innerHTML=""; byId("afEdges").innerHTML="";
         byId("afPulses").innerHTML="";
         byId("afNodeList").innerHTML="";
         byId("afClear").hidden=true;
         byId("afDiscRow").innerHTML="";
         byId("afSheet").innerHTML="";
         byId("afDisc").hidden=true; }
  afExpandBanner(false);
}
export async function openAffinity(){
  if(!S.result) return;
  if(S.ratings.size<afMinR()){ startExpand(); return; }
  S.resScroll=window.scrollY;
  show("sc-afinidades");
  byId("afTitle").focus({preventScroll:true});
  afSyncRolls();
  document.addEventListener("keydown",afKey);
  await afLoadRoll();
}
export function afBack(){
  requestVersion++;
  document.removeEventListener("keydown",afKey);
  show("sc-resultado",1);
  window.scrollTo({top:S.resScroll||0});
  byId("afOpenBtn").focus({preventScroll:true});
}
export function afRetry(){ afLoadRoll(); }
async function afLoadRoll(){
  if (!S.result) return;
  const version = ++requestVersion;
  const roll = S.roll;
  const dossier = byId<HTMLButtonElement>("afDossier");
  dossier.disabled = true;
  byId("dossierAccessStatus").textContent = "";
  const load=byId("afLoad"), err=byId("afErr");
  err.classList.remove("on");
  const sig=afRatingsSig();
  if(S.af.sig!==sig){ S.af.sig=sig; S.af.byRoll={}; S.af.neighborIds=[]; }
  let data=S.af.byRoll[roll];
  load.classList.remove("on");
  if(!data){
    load.classList.add("on");
    try{
      data=await API.affinity({
        name:S.name, ratings:Object.fromEntries(S.ratings),
        roll:afRollPage(), roll_index:roll, lambda_reg:0.1,
        metric:S.af.metric, neighbor_ids:S.af.neighborIds,
        top_ids:S.result.recommendations.map(r=>r.movieId),
        top:S.result.recommendations.map((r,i)=>({movieId:r.movieId,rank:i+1,
          afinidad_relativa:r.afinidad_relativa??null})),
      });
      if (version !== requestVersion) return;
      S.af.byRoll[roll]=data;
      S.af.neighborIds=data.similar_users.map(u=>u.userId);
    }catch(e){
      if (version !== requestVersion) return;
      load.classList.remove("on");
      byId("afErrMsg").textContent=(e instanceof Error ? e.message : String(e));
      err.classList.add("on");
      byId("afPanel").innerHTML=
        `<div class="eti">Sin datos</div><h4>No se pudo construir el mapa</h4>
         <p class="dim">${esc((e instanceof Error ? e.message : String(e)))}</p>`;
      return;
    }
    load.classList.remove("on");
  }
  AF.data=data;
  afBuildGraph();
  afHeader();
  afRenderDiscoveries();
  afSelect(null);
  dossier.disabled = false;
}
function afHeader(){
  const D=afData();
  byId("afEyebrow").textContent=
    `Rollo ${D.current_user.roll_index+1}`;
  byId("afLede").textContent=
    "Explora tu rollo y descubre cuáles de esas películas también les gustaron a tus vecinos.";
}

/* ---------- selector de rollo ---------- */
export function afSyncRolls(){
  const box=byId("afRolls");
  if(!box||!S.result) return;
  const total=Math.max(1,Math.ceil(S.result.recommendations.length/S.PAGE));
  box.innerHTML=Array.from({length:total},(_,i)=>
    `<button class="af-roll ${i===S.roll?"on":""}" aria-pressed="${i===S.roll}"
      data-action="afSetRoll" data-arg0="${i}">Rollo ${i+1}</button>`).join("");
}
export async function afSetRoll(i: number){
  if(i===S.roll) return;
  S.roll=i;
  renderRoll();                      // el resultado queda sincronizado
  afSyncRolls();
  await afLoadRoll();                // vecinos reutilizados, solo cambian películas
  byId("afStatus").textContent=`Rollo ${i+1} activo`;
}
