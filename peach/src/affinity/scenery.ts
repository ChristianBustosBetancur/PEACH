// The solid plates are scenery. Only paths rendered from API edges encode relationships.
export const affinityScenery = `
  <defs>
    <pattern id="mapGrain" width="8" height="8" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="#d1b0dc" opacity=".3"/>
    </pattern>
    <pattern id="mapHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
      <path d="M0 0V7" stroke="#1a1029" stroke-width="1" opacity=".38"/>
    </pattern>
  </defs>
  <path fill="#251337" d="M0 0H1100V650H0Z"/>
  <path fill="url(#mapGrain)" d="M0 0H1100V650H0Z"/>
  <path fill="#322044" d="M677 0H1100V650H537L581 520 715 308 681 209Z"/>
  <path fill="#120c1e" d="M1005 0h95v650H826l60-83 98-25 52-68-29-142 76-113Z"/>
  <path fill="#55326e" d="M0 435 654 34 758 37 0 535Z"/>
  <path fill="#1b102a" d="M0 530 758 37 792 45 0 555Z"/>
  <path fill="#a67dbe" d="M0 433 654 31 758 36 656 37Z"/>
  <path fill="#181022" d="M135 580 406 16 442 3 271 583Z"/>
  <path fill="#82609a" d="M137 570 410 10 425 4 168 552Z"/>
  <path fill="#160e28" d="M0 160 92 119 260 372 480 614 371 650H255Z"/>
  <path fill="#c29e8c" d="M0 148 87 106 260 355 476 601 412 620 221 404Z"/>
  <path fill="#eee0bf" d="M0 148 87 106 260 355 476 601 395 594 192 362Z"/>
  <path fill="url(#mapHatch)" d="M0 148 87 106 260 355 476 601 395 594 192 362Z"/>
  <path fill="#190e2b" d="M99 397C34 198 167 59 329 68c103 6 169 71 184 155C382 114 222 168 168 307c-27 70-19 143 30 208-50-21-85-63-99-118Z"/>
  <path fill="#b38fa3" d="M82 374C22 187 146 45 323 56c82 5 151 49 183 128C371 93 226 145 164 274c-34 70-33 151 19 222-48-22-87-72-101-122Z"/>
  <path fill="#e6ceb2" d="M77 366C17 181 143 37 320 48c82 5 155 55 186 136C392 72 225 132 160 264c-37 76-31 161 23 232-48-22-91-80-106-130Z"/>
  <path fill="url(#mapHatch)" d="M77 366C17 181 143 37 320 48c82 5 155 55 186 136C392 72 225 132 160 264c-37 76-31 161 23 232-48-22-91-80-106-130Z"/>
  <path fill="#51347b" d="M108 481 195 469 251 542 211 578 81 536Z"/>
  <path fill="#291c41" d="M81 536 211 578 251 542 228 596 111 578Z"/>
  <path fill="#6e4684" d="M412 485 633 329 716 372 491 599 427 577Z"/>
  <path fill="#1c112c" d="M491 599 716 372 703 426 523 610 427 609 427 577Z"/>
  <path fill="#b793b7" d="M412 485 633 329 716 372 701 376 628 342Z"/>
  <path fill="#42314c" d="M652 87 1008 59 1033 92 677 125ZM722 259 1084 221 1100 247 738 286ZM631 455 1033 418 1046 455 666 485ZM628 600 1016 520 1027 545 651 630Z"/>
  <path fill="#775c7a" d="M652 87 1008 59l7 8-354 35ZM722 259 1084 221l6 8-361 43ZM631 455 1033 418l4 8-395 41ZM628 600 1016 520l4 7-383 84Z"/>
  <path fill="#170e26" d="M680 16 710 10 810 352 794 367ZM928 529 1100 608v27l-205-82Z"/>
  <path fill="#b48896" d="M0 604 199 551 248 567 0 627ZM1038 0h17l45 138v38Z"/>
  <path fill="#1c1329" d="M186 370 240 317 337 300 352 350 287 405 190 406Z"/>
  <path fill="#745197" d="M174 371 231 310 336 298 348 346 282 391 185 407Z"/>
  <path fill="#39214f" d="M174 371 185 407 282 391 348 346 343 367 284 411 184 425Z"/>
  <g class="map-ambient">
    <path fill="#bf88ba" d="M535 48 568 18 626 34 592 60Z"/>
    <path fill="#533464" d="M535 48 592 60 626 34 624 43 590 71 535 59Z"/>
    <path fill="#cba274" d="M599 545 620 517 639 550 617 563Z"/>
    <path fill="#7c5279" d="M599 545 617 563 639 550 625 579 605 569Z"/>
    <path fill="#b0879c" d="M1021 33 1037 14 1045 38 1035 46Z"/>
  </g>
`;
