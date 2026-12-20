import { S } from "./state";
import type { AffinityData, AffinityRequest, Config, MovieBlock, RecommendRequest, Result } from "./types";

async function request<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(path, body && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === "string" ? error.detail : `Error del servidor (${response.status})`);
  }
  return response.json() as Promise<T>;
}

const demo = () => import("./demo").then(({ Demo }) => Demo);

export const API = {
  async config(): Promise<Config> {
    if (S.demo) return (await demo()).config();
    return request<Config>("/api/config");
  },
  async onboarding(offset: number): Promise<MovieBlock> {
    if (S.demo) return (await demo()).onboarding(offset);
    return request<MovieBlock>(`/api/onboarding/movies?offset=${offset}&limit=${S.PAGE}&seed=${S.seed}`);
  },
  async recommend(body: RecommendRequest): Promise<Result> {
    if (S.demo) return (await demo()).recommend(body);
    return request<Result>("/api/recommend", body);
  },
  async affinity(body: AffinityRequest): Promise<AffinityData> {
    if (S.demo) return (await demo()).affinityGraph(body);
    return request<AffinityData>("/api/affinity-graph", body);
  },
};
