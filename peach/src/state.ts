import type { Mode, Movie, Result, AffinityData, Metric } from "./types";
export const S = {
  name: "", mode: null as Mode | null, seed: Math.floor(Math.random()*1e9),
  offset: 0, selected: new Map<number, Movie>(), ratings: new Map<number, number>(),
  genres: [] as string[], allGenres: [] as string[],
  result: null as Result | null, roll: 0, PAGE: 10, MAXROLLS: 3, minPersonalRatings: 3,
  demo: false, sourceMock: false, source: "", resScroll: 0, session: 0,
  expand: { on: false, target: 0 },
  pendingAffinity: false,
  af: {
    sig: null as string | null, byRoll: {} as Partial<Record<number, AffinityData>>,
    neighborIds: [] as number[], sel: null as string | null, built: -1,
    metric: "cosine" as Metric, tab: { movie: 0, user: 0 },
    available: true, reason: "", minRatings: 5,
  },
};
