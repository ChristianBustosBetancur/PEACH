export type Rect = readonly [x: number, y: number, width: number, height: number];
type Point = readonly [number, number];

export interface Composition {
  art: Rect;
  copy: Rect;
  cut?: readonly Point[];
  align?: "left" | "right" | "center";
  anchor?: "top" | "middle" | "bottom";
  brandY?: number;
}

export interface Edition {
  id: string;
  name: string;
  family: string;
  palette: readonly [paper: string, ink: string, accent: string];
  face: string;
  weight: number;
  italic?: boolean;
  uppercase?: boolean;
  rule: "slash" | "rail" | "studs" | "halo" | "thread" | "weave" | "folio" | "shards" | "ribs" | "plane";
  wide: Composition;
  tall: Composition;
}

export const EDITIONS = [
  {
    id: "crimson-cut", name: "Crimson Cut", family: "Impact", palette: ["#f4e4cc", "#231b15", "#a01d16"],
    face: "Arial Black, Arial, sans-serif", weight: 900, italic: true, uppercase: true, rule: "slash",
    wide: { art: [0, 0, .77, 1], copy: [.575, .36, .38, .54], align: "right", anchor: "bottom",
      cut: [[0,0],[1,0],[.82,.22],[.59,.39],[.48,.82],[.52,1],[0,1]] },
    tall: { art: [0,0,1,.53], copy: [.09,.54,.82,.37], align: "right",
      cut: [[0,0],[1,0],[1,.34],[.72,.49],[.28,.46],[0,.53]] },
  },
  {
    id: "pressure", name: "Pressure", family: "Impact", palette: ["#181614", "#fff0d8", "#ff995a"],
    face: "Impact, Arial Narrow, sans-serif", weight: 400, uppercase: true, rule: "rail",
    wide: { art: [.33,0,.67,1], copy: [.055,.13,.275,.74], anchor: "middle",
      cut: [[.4,0],[1,0],[1,1],[.27,1],[.4,.76],[.34,.51]] },
    tall: { art: [0,.48,1,.52], copy: [.12,.08,.78,.42],
      cut: [[.24,.58],[1,.43],[1,1],[0,1],[0,.73]] },
  },
  {
    id: "chromatic-machine", name: "Chromatic Machine", family: "Sculpture", palette: ["#101527", "#fdf6db", "#f3c954"],
    face: "Bahnschrift, Arial, sans-serif", weight: 700, uppercase: true, rule: "studs",
    wide: { art: [.365,.045,.635,.91], copy: [.065,.11,.285,.78], anchor: "middle",
      cut: [[.48,.045],[1,.045],[1,.955],[.49,.955],[.37,.77],[.37,.24]] },
    tall: { art: [.05,.052,.95,.54], copy: [.085,.62,.83,.3],
      cut: [[.19,.05],[1,.05],[1,.54],[.76,.575],[.08,.575],[.05,.16]] },
  },
  {
    id: "soft-metal", name: "Soft Metal", family: "Sculpture", palette: ["#162027", "#fff3de", "#ffbb7e"],
    face: "Trebuchet MS, Arial, sans-serif", weight: 700, rule: "halo",
    wide: { art: [0,0,1,1], copy: [.54,.43,.39,.45], anchor: "bottom",
      cut: [[0,0],[1,0],[1,.28],[.84,.33],[.61,.3],[.5,.46],[.49,.78],[.38,1],[0,1]] },
    tall: { art: [0,0,1,.6], copy: [.16,.53,.76,.37], anchor: "middle",
      cut: [[0,0],[1,0],[1,.42],[.84,.51],[.29,.48],[.1,.62],[0,.69]] },
  },
  {
    id: "liquid-type", name: "Liquid Type", family: "Kinetic", palette: ["#1a0714", "#fff0f6", "#ff7fb4"],
    face: "Georgia, Times New Roman, serif", weight: 700, italic: true, rule: "thread",
    wide: { art: [0,0,.72,1], copy: [.53,.22,.405,.59], align: "right", anchor: "middle",
      cut: [[0,0],[.83,0],[.74,.16],[.54,.21],[.48,.36],[.48,.77],[.63,.94],[.8,1],[0,1]] },
    tall: { art: [0,0,1,.53], copy: [.085,.56,.83,.35], align: "right",
      cut: [[0,0],[1,0],[1,.44],[.66,.51],[.21,.45],[0,.55]] },
  },
  {
    id: "elastic", name: "Elastic", family: "Kinetic", palette: ["#3b1879", "#fff5e4", "#eafa72"],
    face: "Arial Black, Arial, sans-serif", weight: 900, italic: true, uppercase: true, rule: "weave",
    wide: { art: [.39,0,.61,1], copy: [.055,.115,.35,.78], anchor: "middle",
      cut: [[.51,0],[1,0],[1,1],[.33,1],[.44,.77],[.41,.41]] },
    tall: { art: [0,.48,1,.52], copy: [.08,.08,.84,.39], brandY: .503,
      cut: [[0,.53],[.43,.47],[1,.49],[1,1],[0,1]] },
  },
  {
    id: "surreal-assembly", name: "Surreal Assembly", family: "Collage", palette: ["#f1e2c4", "#273d34", "#9a3f1b"],
    face: "Georgia, Times New Roman, serif", weight: 700, rule: "folio",
    wide: { art: [.35,0,.65,1], copy: [.065,.17,.345,.67], anchor: "middle",
      cut: [[.31,0],[1,0],[1,1],[.36,1],[.47,.875],[.41,.75],[.48,.55],[.4,.3]] },
    tall: { art: [0,.45,1,.55], copy: [.105,.075,.79,.388],
      cut: [[0,.54],[.24,.49],[.4,.51],[.66,.46],[.8,.49],[1,.42],[1,1],[0,1]] },
  },
  {
    id: "fragmented-reality", name: "Fragmented Reality", family: "Collage", palette: ["#f9ebdf", "#38251d", "#a23429"],
    face: "Times New Roman, Georgia, serif", weight: 700, italic: true, rule: "shards",
    wide: { art: [0,0,.68,1], copy: [.57,.13,.37,.72], anchor: "middle",
      cut: [[0,0],[.7,0],[.59,.17],[.52,.19],[.57,.27],[.49,.55],[.56,.7],[.49,.84],[.65,1],[0,1]] },
    tall: { art: [0,0,1,.52], copy: [.11,.56,.79,.35],
      cut: [[0,0],[1,0],[1,.49],[.64,.39],[.7,.47],[.42,.44],[.27,.518],[0,.48]] },
  },
  {
    id: "optical-relief", name: "Optical Relief", family: "Avant-Garde", palette: ["#eadbc4", "#2c211b", "#1d3a94"],
    face: "Arial, sans-serif", weight: 800, uppercase: true, rule: "ribs",
    wide: { art: [0,0,1,.64], copy: [.075,.62,.85,.294], align: "center",
      cut: [[0,0],[1,0],[1,.582],[.8,.6],[.49,.56],[.18,.59],[0,.54]] },
    tall: { art: [0,0,1,.49], copy: [.065,.52,.87,.38], align: "center",
      cut: [[0,0],[1,0],[1,.46],[.76,.49],[.4,.46],[0,.49]] },
  },
  {
    id: "spatial-composition", name: "Spatial Composition", family: "Avant-Garde", palette: ["#dbd1be", "#261f19", "#8b211b"],
    face: "Bahnschrift, Georgia, serif", weight: 600, rule: "plane",
    wide: { art: [.25,0,.75,1], copy: [.065,.105,.35,.7],
      cut: [[.45,0],[1,0],[1,1],[.16,1],[.32,.82],[.46,.65],[.46,.22]] },
    tall: { art: [0,.44,1,.56], copy: [.08,.077,.83,.402],
      cut: [[1,.39],[1,1],[0,1],[0,.59],[.72,.49],[.8,.44]] },
  },
] as const satisfies readonly Edition[];

export function assignedEdition(name: string): Edition {
  let hash = 2166136261;
  for (const char of name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("es")) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619);
  }
  hash ^= hash >>> 16;
  return EDITIONS[(hash >>> 0) % EDITIONS.length];
}
