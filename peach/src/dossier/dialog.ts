import { byId, esc } from "../dom";
import { EDITIONS, editionArt } from "./editions";
import { composeIssue, type Issue } from "./layout";
import { loadFonts, posterPng, previewSvg, type Sheet } from "./sheet";

let issue: Issue | undefined;
let editionIndex = 0;
let pageIndex = 0;
let pages: Sheet[] = [];
let initialized = false;
let version = 0;
let busy = false;

const dialog = () => byId<HTMLDialogElement>("dossierDialog");
const status = () => byId("dossierStatus");
const download = () => byId<HTMLButtonElement>("dossierDownload");

function showPage(animate = true) {
  const page = pages[pageIndex];
  if (!page) return;
  const preview = byId("dossierPreview");
  preview.innerHTML = previewSvg(page);
  // The insert triggers the short animation defined on the new sheet, not the scroller.
  preview.classList.toggle("with-motion",animate);
  preview.scrollTo({left:0,top:0});
  byId("dossierPages").querySelectorAll<HTMLButtonElement>("button").forEach((button,i)=>{
    button.setAttribute("aria-pressed",String(i===pageIndex));
  });
}

function compose() {
  if (!issue) return;
  pages = composeIssue(issue, EDITIONS[editionIndex]);
  pageIndex = Math.min(pageIndex,pages.length-1);
  byId("dossierPages").innerHTML = pages.map((page,i)=>
    `<button type="button" data-page="${i}" aria-pressed="false">${i+1}. ${esc(page.title)}</button>`).join("");
  showPage();
  download().disabled = false;
}

function syncFormat() {
  const png = byId<HTMLInputElement>("dossierPng").checked;
  download().textContent = png ? "Descargar póster PNG ↓" : "Descargar dossier PDF ↓";
  const zoom = byId<HTMLButtonElement>("dossierPreviewZoom");
  const enlarged = byId("dossierPreview").classList.contains("is-enlarged");
  zoom.setAttribute("aria-pressed",String(enlarged));
  zoom.textContent = enlarged ? "Ajustar vista" : "Ampliar vista";
}

function initialize() {
  if (initialized) return;
  initialized = true;
  const editions = byId("dossierEditions");
  editions.innerHTML = EDITIONS.map((edition,i)=>`
    <button type="button" data-edition="${i}" aria-pressed="false">
      <img src="${esc(editionArt(edition.id))}" alt="">
      <span><strong>${edition.name}</strong><small>${edition.character}</small></span>
    </button>`).join("");
  editions.addEventListener("click",event=>{
    const button = (event.target as Element).closest<HTMLButtonElement>("[data-edition]");
    if (!button || !pages.length || busy) return;
    editionIndex = Number(button.dataset.edition);
    selectEdition();
    compose();
  });
  byId("dossierPages").addEventListener("click",event=>{
    const button = (event.target as Element).closest<HTMLButtonElement>("[data-page]");
    if (!button) return;
    pageIndex = Number(button.dataset.page);
    showPage();
  });
  byId("dossierFormats").addEventListener("change",()=>{
    syncFormat();
    if (byId<HTMLInputElement>("dossierPng").checked && pages.length) {
      pageIndex = 0;
      showPage(false);
    }
  });
  byId("dossierPreviewZoom").addEventListener("click",()=>{
    byId("dossierPreview").classList.toggle("is-enlarged");
    syncFormat();
  });
  dialog().addEventListener("close",()=>{
    if (dialog().open) return;
    version++;
    busy = false;
    issue = undefined;
    pages = [];
    byId("dossierPages").replaceChildren();
    byId("dossierPreview").replaceChildren();
    setBusy(false);
  });
  download().addEventListener("click",()=>void save());
}

function selectEdition() {
  byId("dossierEditions").querySelectorAll<HTMLButtonElement>("button").forEach((button,i)=>{
    button.setAttribute("aria-pressed",String(i===editionIndex));
  });
}

export async function openDossier(next: Issue) {
  if (dialog().open) return;
  initialize();
  const request = ++version;
  issue = next;
  pages = [];
  pageIndex = 0;
  busy = false;
  setBusy(false);
  byId("dossierPages").replaceChildren();
  byId("dossierPreview").replaceChildren();
  byId("dossierPreview").classList.remove("is-enlarged");
  byId("dossierRoll").textContent = `Rollo ${next.data.current_user.roll_index+1}`;
  status().textContent = "Preparando la vista previa…";
  selectEdition();
  syncFormat();
  download().disabled = true;
  dialog().showModal();
  try {
    await loadFonts();
    if (request!==version) return;
    compose();
    status().textContent = "";
  } catch {
    if (request===version) status().textContent = "No se pudo preparar el dossier. Cierra y vuelve a abrir la vista previa.";
  }
}

function setBusy(value: boolean) {
  byId("dossierEditions").querySelectorAll<HTMLButtonElement>("button").forEach(button=>{ button.disabled = value; });
  byId<HTMLFieldSetElement>("dossierFormats").disabled = value;
  download().disabled = !pages.length;
  download().setAttribute("aria-disabled",String(value));
}

async function save() {
  if (busy || !issue || !pages.length) return;
  const request = version, edition = EDITIONS[editionIndex];
  const currentPages = pages, roll = issue.data.current_user.roll_index+1;
  const fileFormat = byId<HTMLInputElement>("dossierPng").checked ? "png" : "pdf";
  busy = true;
  setBusy(true);
  status().textContent = "Preparando la descarga…";
  try {
    const blob = fileFormat==="png" ? await posterPng(currentPages[0])
      : await (await import("./pdf")).dossierPdf(currentPages,`PEACH · ${edition.name} · Rollo ${roll}`);
    if (request!==version) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `peach-dossier-${edition.id}-rollo-${roll}.${fileFormat}`;
    link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),2000);
    status().textContent = "Descarga preparada.";
  } catch {
    if (request===version) status().textContent = "No se pudo guardar el archivo. Puedes volver a intentarlo.";
  } finally {
    if (request===version) {
      busy = false;
      setBusy(false);
    }
  }
}
