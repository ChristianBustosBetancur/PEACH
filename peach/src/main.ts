import "./styles/base.css";
import "./styles/scenes.css";
import "./styles/cover.css";
import "./styles/affinity.css";
import "./styles/affinity-kinetic.css";
import "./styles/dossier.css";
import "./styles/journey.css";
import { API } from "./api";
import { byId, show } from "./dom";
import { S } from "./state";
import * as flow from "./flow";
import * as results from "./results";
import * as affinity from "./affinity/controller";
import * as discoveries from "./affinity/discoveries";
import { afSelect } from "./affinity/graph";
import { afTab } from "./affinity/details";
import { activateAffinityPortal, installAffinityMotion } from "./affinity/kinetic";
import { installAffinityViewport } from "./affinity/viewport";
import { AF } from "./affinity/model";
import { installJourneyArt } from "./journey";
import { downloadCarnet, installCarnet } from "./ticket";

type Action = (a?: string, b?: string) => unknown;
const actions: Record<string, Action> = {
  enterCinema: () => flow.enterCinema(),
  chooseMode: mode => {
    if (mode === "svd" || mode === "genres" || mode === "global") return flow.chooseMode(mode);
  },
  loadBlock: () => flow.loadBlock(),
  goRate: () => flow.goRate(),
  show: view => { if (view) show(view, true); },
  project: () => flow.project(),
  openAffinity: () => activateAffinityPortal(affinity.openAffinity),
  downloadCarnet: () => downloadCarnet(),
  restart: () => {
    resetAffinityViewport();
    flow.restart();
  },
  startExpand: extra => flow.startExpand(extra ? Number(extra) : undefined),
  nextRoll: () => results.nextRoll(),
  selectFilm: id => results.selectFilm(Number(id)),
  selectResultRoll: roll => results.selectResultRoll(Number(roll)),
  acceptRoll: () => results.acceptRoll(),
  reopenRolls: () => results.reopenRolls(),
  afBack: () => affinity.afBack(),
  afRetry: () => affinity.afRetry(),
  afDiscScroll: dir => discoveries.afDiscScroll(Number(dir)),
  setRating: (movie, rating) => flow.setRating(Number(movie), Number(rating)),
  removeRated: movie => flow.removeRated(Number(movie)),
  afSetRoll: roll => affinity.afSetRoll(Number(roll)),
  afTab: (kind, tab) => { if (kind === "movie" || kind === "user") afTab(kind, Number(tab)); },
  afSelect: node => afSelect(node ?? null),
  afDiscOpen: id => discoveries.afDiscOpen(Number(id)),
  afSheetClose: () => discoveries.afSheetClose(),
  afGoRoll: (roll, movie) => discoveries.afGoRoll(Number(roll), Number(movie)),
};

document.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest<HTMLElement>("[data-action]");
  if (!control) return;
  const { action, arg0, arg1 } = control.dataset;
  if (action && Object.hasOwn(actions, action)) void actions[action](arg0, arg1);
});

byId("enterForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!byId<HTMLButtonElement>("btnEnter").disabled) flow.enterCinema();
});
byId("afSvg").addEventListener("click", event => {
  if (event.target === event.currentTarget) afSelect(null);
});

async function boot() {
  const enter = byId<HTMLButtonElement>("btnEnter");
  const error = byId("configError");
  enter.disabled = true;
  error.hidden = true;
  S.demo = new URLSearchParams(location.search).get("demo") === "1";
  show("sc-portada");
  try {
    const config = await API.config();
    S.allGenres = config.genres;
    S.PAGE = config.page_size;
    S.MAXROLLS = config.max_rounds;
    S.minPersonalRatings = config.min_onboarding_ratings ?? 3;
    byId("demoTag").classList.toggle("on", S.demo || config.mock);
    byId("personalMinimum").textContent = String(S.minPersonalRatings);
    byId("selectionMinimum").textContent = String(S.minPersonalRatings);
    S.af.available = config.affinity_map?.available !== false;
    S.af.metric = config.affinity_map?.metric ?? "cosine";
    S.af.minRatings = config.affinity_map?.min_ratings ?? 5;
    enter.disabled = false;
  } catch {
    error.hidden = false;
  }
}

byId("retryConfig").addEventListener("click", () => void boot());
byId("minimumHelp").addEventListener("click", () => byId<HTMLDialogElement>("methodDialog").showModal());
byId<HTMLButtonElement>("afDossier").addEventListener("click", async event => {
  const button = event.currentTarget as HTMLButtonElement;
  const data = AF.data;
  if (button.disabled || !data || data.current_user.roll_index !== S.roll) return;
  try {
    const { openDossier } = await import("./dossier/dialog");
    if (!button.disabled && data===AF.data && data.current_user.roll_index===S.roll &&
      byId("sc-afinidades").classList.contains("on")) {
      await openDossier({data,identity:S.result?.identity.identity,mode:S.result?.meta.mode});
    }
  } catch {
    byId("dossierAccessStatus").textContent = "No se pudo abrir el dossier. Inténtalo de nuevo.";
  }
});
installCarnet();
installAffinityMotion();
installJourneyArt();
discoveries.installDiscoveryNavigation();
const resetAffinityViewport = installAffinityViewport();
void boot();

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    void import("./sculpture").then(module => module.mountSculpture()).catch(() => {
      // The static sculpture remains visible when the 3D module cannot load.
    });
  });
  observer.observe(byId("sculpture"));
}
