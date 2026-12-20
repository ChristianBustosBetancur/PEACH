import type { Movie } from "./types";
import { byId, show, esc, REDUCED_MOTION } from "./dom";
import { S } from "./state";
import { afRenderGate, afMinR } from "./flow";
import { openAffinity, afSyncRolls } from "./affinity/controller";
export function renderResult(){
  if (!S.result) return;
  const id=S.result.identity;
  byId("cName").textContent=id.name||S.name;
  byId("cIdentity").textContent=id.identity;
  byId("cDesc").textContent=id.description;
  const gbox=byId("cGenres"); gbox.innerHTML="";
  (id.favorite_genres||[]).forEach(g=>{
    const s=document.createElement("span"); s.className="stamp g"; s.textContent=g;
    gbox.appendChild(s); });
  const tbox=byId("cTags"); tbox.innerHTML="";
  (id.top_tags||[]).slice(0,6).forEach(t=>{
    const s=document.createElement("span"); s.className="stamp"; s.textContent=t;
    tbox.appendChild(s); });
  byId("cSerial").textContent=
    `Nº ${String(S.seed).slice(0,6)} · k=${S.result.meta.k} · λ=${S.result.meta.lambda_reg}`;
  byId("rolloMax").textContent=
    String(Math.max(1,Math.ceil(S.result.recommendations.length/S.PAGE)));
  byId("rolloMode").textContent=
    S.mode==="svd"?"ranking SVD personalizado":
    S.mode==="genres"?"top por géneros":"cartelera global";
  byId("finBox").classList.remove("on");
  byId("rolloActions").style.display="";
  renderRoll(); afRenderGate(); show("sc-resultado");
  if(S.pendingAffinity){          // venía de ampliar el perfil: ese era el destino
    S.pendingAffinity=false;
    if(S.ratings.size>=afMinR()) openAffinity();
  }
}
const format = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const pad = (rank: number) => String(rank).padStart(2, "0");
const title = (movie: Movie) => movie.title.replace(/\s*\(\d{4}\)\s*$/, "");
const year = (movie: Movie) => movie.title.match(/\((\d{4})\)\s*$/)?.[1] ?? "";
const affinityLabel = (movie: Movie) => movie.afinidad_relativa == null ? "—" : format.format(movie.afinidad_relativa) + "%";
const rollMovies = () => S.result?.recommendations.slice(S.roll*S.PAGE, (S.roll+1)*S.PAGE) ?? [];

export function selectFilm(id: number) {
  const movies = rollMovies();
  const index = movies.findIndex(movie => movie.movieId === id);
  if (index<0) return;
  const movie = movies[index];
  const rank = S.roll*S.PAGE + index + 1;
  const stats = [
    [S.mode === "svd" ? "Score SVD" : "Score del ranking", movie.score == null ? null : format.format(movie.score)],
    ["Afinidad relativa", movie.afinidad_relativa == null ? null : affinityLabel(movie)],
    ["Media del catálogo", format.format(movie.avg_rating) + "/5"],
    ["Calificaciones", format.format(movie.n_ratings)],
  ];
  const feature = byId("filmFeature");
  feature.dataset.motif = String(index % 3);
  feature.innerHTML = `
    <div class="feature-art" aria-hidden="true">
      <div class="splice"></div><div class="splice-screen"></div><div class="splice-pin"></div>
      <span class="feature-no">${pad(rank)}</span>
    </div>
    <div class="feature-content">
      <p class="metadata">${esc([year(movie), ...movie.genres.split("|")].filter(Boolean).join(" / "))}</p>
      <h3>${esc(title(movie))}</h3>
      <dl class="scores">${stats.filter(([, value]) => value !== null).map(([label, value]) =>
        `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
    </div>`;
  byId("recGrid").querySelectorAll<HTMLButtonElement>("[data-action='selectFilm']").forEach(button =>
    button.setAttribute("aria-pressed", String(Number(button.dataset.arg0) === id)));
}

export function renderRoll() {
  if (!S.result) return;
  const page = rollMovies();
  const start = S.roll*S.PAGE;
  const grid = byId("recGrid");
  byId("rollMeasure").textContent = S.mode === "svd" ? "Afinidad relativa" : "Media del catálogo";
  grid.innerHTML = page.map((movie, i) => `<article class="rec">
    <button type="button" aria-pressed="false" data-action="selectFilm" data-arg0="${movie.movieId}">
      <span class="rank">${pad(start+i+1)}</span>
      <span class="movie-name">${esc(title(movie))}</span>
      <span class="year">${year(movie)}</span>
      <span class="value">${S.mode === "svd" ? affinityLabel(movie) : format.format(movie.avg_rating) + "/5"}</span>
    </button></article>`).join("");
  if (page.length) selectFilm(page[0].movieId);
  else byId("filmFeature").innerHTML = '<p class="feature-content">No se encontraron películas para esta selección.</p>';
  byId("rolloNum").textContent = String(S.roll+1);
  const total = Math.max(1, Math.ceil(S.result.recommendations.length/S.PAGE));
  byId<HTMLButtonElement>("btnNextRoll").disabled = S.roll >= total-1;
  byId("resultRolls").innerHTML = Array.from({length:total}, (_,i) =>
    `<button type="button" data-action="selectResultRoll" data-arg0="${i}" aria-label="Rollo ${i+1}" aria-pressed="${S.roll===i}">${pad(i+1)}</button>`).join("");
}

export function selectResultRoll(index: number, focus = true) {
  const total = Math.ceil((S.result?.recommendations.length ?? 0) / S.PAGE);
  if (index < 0 || index >= total || index === S.roll) return;
  S.roll = index;
  renderRoll();
  afSyncRolls();
  reopenRolls();
  if (focus) byId("resultRolls").querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
}

export function nextRoll() {
  selectResultRoll(S.roll + 1, false);
}
export function acceptRoll(){
  byId("finBox").classList.add("on");
  byId("rolloActions").style.display="none";
  byId("finBox").scrollIntoView({behavior:REDUCED_MOTION.matches?"auto":"smooth",block:"center"});
}
export function reopenRolls(){
  byId("finBox").classList.remove("on");
  byId("rolloActions").style.display="";
}
