import { affinityScenery } from "../affinity/scenery";

export const EDITIONS = [
  { id: "archive", name: "Kinetic Archive", character: "Planos constructivistas y archivo nocturno",
    paper: "#f2e6ca", ink: "#24192a", rule: "#b7a58e", accent: "#51277b", near: "#286b76", mine: "#82449b", highlight: "#cbe66b",
    cover: "#24182e", coverInk: "#fbedd5", coverRule: "#635471", coverAccent: "#d9b8f5",
    mapFilm: "#ffe8b8", mapNear: "#bc9bf8", mapSocial: "#65e5dc" },
  { id: "printed", name: "Printed Connections", character: "Collage de papel y pigmentos de imprenta",
    paper: "#f3e5c8", ink: "#251b28", rule: "#b7a38b", accent: "#85314e", near: "#70429b", mine: "#a43e2e", highlight: "#dce96a",
    cover: "#f3e5c8", coverInk: "#251b28", coverRule: "#b7a38b", coverAccent: "#85314e",
    mapFilm: "#261c29", mapNear: "#5c237b", mapSocial: "#146567" },
  { id: "signal", name: "Chromatic Signal", character: "Cintas iridiscentes y núcleos digitales",
    paper: "#18111d", ink: "#f7e8df", rule: "#6a5a72", accent: "#ecc4ff", near: "#88dce4", mine: "#d2a8ff", highlight: "#d6f4a0",
    cover: "#18111d", coverInk: "#f7e8df", coverRule: "#6a5a72", coverAccent: "#ecc4ff",
    mapFilm: "#ffe8b8", mapNear: "#bc9bf8", mapSocial: "#65e5dc" },
] as const;
export type Edition = typeof EDITIONS[number];

const PRINTED = `
  <defs><pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".85" fill="#382743" opacity=".5"/></pattern></defs>
  <rect width="900" height="580" fill="#eedcbe"/>
  <path d="M0 580 150 338 900 12v221L373 580Z" fill="#40197d"/>
  <path d="M0 580 150 338 900 12 79 562Z" fill="#8b4ea3"/>
  <path d="M152 345 544 143 900 201 361 420Z" fill="#282044"/>
  <path d="M515 580 900 338v242Z" fill="#ec7164"/>
  <path d="M173 580 403 434 332 580Z" fill="#bba479"/>
  <path d="M0 0H375L127 224 0 195Z" fill="#bbce43"/>
  <path d="M451 0H900V77L710 168ZM600 580 900 382v198Z" fill="url(#dots)"/>
  <path d="M0 193 128 221 379 0 350 0 120 210Z" fill="#756a29"/>
  <path d="M0 358 237 242 267 254 0 405Z" fill="#f9eacb"/>
  <path d="M0 21 900 557 M162 0v580 M806 0v580" stroke="#b7a38b" opacity=".4" fill="none"/>`;

const SIGNAL = `
  <defs>
    <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".85" fill="#8a72a7" opacity=".4"/></pattern>
    <linearGradient id="metal" x1=".14" y1="0" x2=".65" y2="1">
      <stop stop-color="#1f143e"/><stop offset=".18" stop-color="#563886"/><stop offset=".28" stop-color="#efccff"/>
      <stop offset=".32" stop-color="#f4f1e7"/><stop offset=".41" stop-color="#8851ae"/><stop offset=".55" stop-color="#151528"/>
      <stop offset=".60" stop-color="#2a355a"/><stop offset=".71" stop-color="#88be99"/><stop offset=".77" stop-color="#dee9a4"/>
      <stop offset=".82" stop-color="#5a946f"/><stop offset=".93" stop-color="#6935a9"/><stop offset="1" stop-color="#160e20"/>
    </linearGradient>
  </defs>
  <rect width="900" height="580" fill="#160f1e"/><rect width="900" height="580" fill="url(#dots)"/>
  <g fill="none">
    <path d="M-80 351C34 265 113 58 279 16S443 152 590 161 794 11 947 3M-61 489C68 502 151 584 311 512s193-82 303-39 211 82 350-66M687-44c-79 201 30 214 152 256s69 146 4 184" stroke="#100a16" stroke-width="85"/>
    <path d="M-80 351C34 265 113 58 279 16S443 152 590 161 794 11 947 3" stroke="url(#metal)" stroke-width="52"/>
    <path d="M-61 489C68 502 151 584 311 512s193-82 303-39 211 82 350-66" stroke="url(#metal)" stroke-width="58"/>
    <path d="M687-44c-79 201 30 214 152 256s69 146 4 184" stroke="url(#metal)" stroke-width="39"/>
    <path d="M-70 334C42 249 122 48 278 9S451 172 589 150 792 3 947-5M-51 480C83 490 151 570 308 503s193-82 303-40 211 82 350-66" stroke="#fce3ff" stroke-opacity=".73" stroke-width="3"/>
    <path d="M-38 381C140 271 107 92 280 33S455 186 599 184 806 28 960 38M-10 499C109 525 159 602 319 525s189-91 298-38 208 72 311-40" stroke="#cffa88" stroke-opacity=".68" stroke-width="2"/>
    <path d="M99 213C172 203 221 181 255 146M606 162C625 104 664 71 712 66M356 498C472 571 500 587 639 587" stroke="url(#metal)" stroke-width="12"/>
  </g>`;

const archive = `<g transform="scale(.818182 .892308)">${affinityScenery}</g>`;
const artwork = { archive, printed: PRINTED, signal: SIGNAL };

export function editionArt(id: Edition["id"]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="580" viewBox="0 0 900 580">${artwork[id]}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
