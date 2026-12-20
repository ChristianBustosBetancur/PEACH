import { byId } from "./dom";

const ROOM_ART = [
  `<path d="M43 155 147 105 294 157 197 201Z" fill="#30135e"/>
   <path d="M43 145 147 95 294 147 197 191Z" fill="#7741c9"/>
   <path d="M77 63 211 22 243 49 106 94Z" fill="#271644"/>
   <path d="M77 52 211 11 243 39 106 84Z" fill="#ebc6bb"/>
   <path d="M106 84 243 39v10L106 94Z" fill="#b4818b"/>
   <path d="M172 56 296 100 242 154 121 110Z" fill="#382065"/>
   <path d="M172 45 296 89 242 141 121 98Z" fill="#e9fa73"/>
   <path d="M121 98 242 141 296 89v11l-54 54-121-44Z" fill="#9baa35"/>
   <g class="room-float"><path d="M223 54 261 44 280 68 242 79Z" fill="#fcdfd8"/><path d="M223 54v12l19 24V79l38-11v11l-38 11Z" fill="#ad697d"/></g>
   <path d="M62 129 116 109m-43 27 55-20m-42 27 54-20" fill="none" stroke="#c1a4fb" stroke-width="2"/>`,
  `<path d="M35 148 135 91l105 29-32 58-90 18Z" fill="#bcc64a"/>
   <path d="M35 136 135 79l105 29-32 58-90 18Z" fill="#fcf0c9"/>
   <path d="M118 184l90-18 32-58v13l-32 57-90 18Z" fill="#c39b7d"/>
   <path d="M88 94c13-40 59-62 105-48s83 53 74 91l-41 14c10-30-18-61-48-70s-58 5-65 36Z" fill="#342043"/>
   <path d="M85 84c13-40 59-62 105-48s83 53 74 91l-41 14c10-30-18-61-48-70s-58 5-65 36Z" fill="#6638ad"/>
   <g class="room-float"><path d="M201 29 263 15 292 51 231 68Z" fill="#ed775f"/><path d="M201 29v13l29 38 62-17V51l-61 17Z" fill="#a63e43"/>
   <ellipse cx="177" cy="115" rx="14" ry="16" fill="#6edcd0"/><ellipse cx="172" cy="109" rx="4" ry="5" fill="#d6fcde"/></g>
   <path d="M46 123 86 104m57 59 37-21m-30 15 47-24" fill="none" stroke="#9c7849" stroke-width="2"/>`,
  `<path d="M29 147 135 90 295 135 184 190Z" fill="#439a97"/>
   <path d="M29 133 135 76 295 121 184 176Z" fill="#251b34"/>
   <path d="M184 176 295 121v14L184 190Z" fill="#163c50"/>
   <path d="M75 103 97 43 203 22 263 82l-55 50Z" fill="#4b3485"/>
   <path d="M97 43 203 22l-21 25-89 22Z" fill="#ab9cd4"/>
   <path d="M203 22 263 82l-55 50-26-85Z" fill="#342361"/>
   <path d="M107 100 213 65 245 107 150 139Z" fill="#dfef6b"/>
   <path d="M107 100v12l43 40 95-34v-11l-95 32Z" fill="#87962e"/>
   <g class="room-float"><ellipse cx="227" cy="59" rx="23" ry="22" fill="#e68e9d"/><path d="M209 53c5-12 23-19 32-4-9-6-23-1-32 4Z" fill="#fae0d0"/></g>
   <path d="M55 132 86 145m-23-18 31 14m140-111 40 18" fill="none" stroke="#e1fbdf" stroke-width="2"/>`,
];

export function installJourneyArt() {
  const rooms = [...byId("roomChoices").querySelectorAll<HTMLElement>(".room-art")];
  rooms.forEach((art,index)=>{
    art.innerHTML = `<svg viewBox="0 0 320 205" aria-hidden="true" focusable="false">${ROOM_ART[index]}</svg>`;
  });
  if (typeof IntersectionObserver !== "undefined") {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle("in-view",entry.isIntersecting);
    });
    rooms.forEach(room=>observer.observe(room));
  }
}
