export type Mode = "svd" | "genres" | "global";
export type Metric = "cosine" | "mahalanobis_diag";
export type Ratings = Record<number, number>;

export interface Movie {
  movieId: number;
  title: string;
  genres: string;
  n_ratings: number;
  avg_rating: number;
  score?: number | null;
  afinidad_relativa?: number | null;
}

export interface MovieBlock {
  movies: Movie[];
  offset: number;
  total: number;
  has_more: boolean;
}

export interface Config {
  genres: string[];
  k: number;
  n_movies: number;
  max_genres: number;
  min_onboarding_ratings?: number;
  page_size: number;
  max_rounds: number;
  mock: boolean;
  source?: string | null;
  affinity_map?: { available: boolean; reason: string; metric: Metric; min_ratings: number };
}

export interface RecommendRequest {
  name: string;
  mode: Mode;
  ratings: Ratings;
  genres: string[];
  n_recommendations: number;
  lambda_reg: number;
}

export interface Result {
  identity: { name: string; identity: string; description: string; favorite_genres: string[]; top_tags: string[] };
  recommendations: Movie[];
  meta: { mode: Mode; k: number; lambda_reg: number; n_total: number };
}

export interface RollMovie {
  movieId: number;
  rank: number;
  afinidad_relativa: number | null;
}

export interface AffinityRequest {
  name: string;
  ratings: Ratings;
  roll: RollMovie[];
  roll_index: number;
  lambda_reg: number;
  metric: Metric;
  neighbor_ids: number[];
  top_ids: number[];
  top: RollMovie[];
}

export interface Taste { genre: string; weight: number }
export interface CurrentUser {
  id: "me";
  name: string;
  label: string;
  n_ratings: number;
  k: number;
  lambda_reg: number;
  roll_index: number;
  taste_profile: Taste[];
  taste_profile_source: string;
}

type Film = Pick<Movie, "movieId" | "title">;
export interface AffinityMovie extends Movie, Omit<RollMovie, "afinidad_relativa"> {
  afinidad_relativa: number | null;
  score: number;
  similar_known: (Film & { sim: number; your_rating: number })[];
  taste_matches: { genre: string; user_weight: number }[];
}

export interface Neighbor {
  id: string;
  userId: number;
  label: string;
  neighbor_rank: number;
  metric_value: number;
  rating_counts: number;
  n_positive: number;
  matches: (Film & { your_rating: number; their_rating: number })[];
  roll_likes: (Film & { rating: number })[];
  liked_not_rated: (Film & { rating: number; genres: string; in_top: boolean })[];
  taste_profile: Taste[];
  shared_positive_movies: (Film & { your_rating: number; their_rating: number; genres: string; in_roll: boolean })[];
  roll_positive_movies: (Film & { rating: number; rank: number; afinidad_relativa: number | null; genres: string })[];
  unseen_positive_movies: (Movie & { rating: number; top30_rank?: number | null; in_top: boolean })[];
  supported_recommendations: (Film & { rating: number; top30_rank: number; genres: string })[];
}

export interface Discovery extends Movie {
  top30_rank?: number | null;
  support_count: number;
  support_score: number;
  neighbor_avg_rating: number;
  user_score: number;
  supporters: (Pick<Neighbor, "id" | "label" | "userId" | "neighbor_rank"> & { rating: number })[];
}

export type AffinityEdge = { source: string; target: string } & (
  { type: "user-neighbor"; neighbor_rank: number; metric_value: number; rating_counts: number }
  | { type: "user-movie"; weight: number | null }
  | { type: "neighbor-movie"; rating: number }
);

export interface AffinityData {
  current_user: CurrentUser;
  similar_users: Neighbor[];
  movies: AffinityMovie[];
  edges: AffinityEdge[];
  metric: Metric;
  metric_label: string;
  metric_better: "higher" | "lower";
  social_discoveries: Discovery[];
  neighbors_reused: boolean;
  mock: boolean;
  n_nodes: number;
}

export type GraphNode = { el: SVGGElement } & (
  { type: "me"; d: CurrentUser } | { type: "user"; d: Neighbor } | { type: "movie"; d: AffinityMovie }
);
