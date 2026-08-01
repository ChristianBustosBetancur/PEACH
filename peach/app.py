# ============================================================
# Peach — Backend (FastAPI)
# ============================================================
# Carga los artefactos exportados por el notebook UNA VEZ al
# arrancar y responde en tiempo real. La única operación "de
# modelo" en línea es el ridge k=50 (microsegundos):
#
#   min ||Q_u p - r||^2 + lambda ||p||^2
#   ->  (Q_u^T Q_u + lambda I) p = Q_u^T r    (sistema 50x50)
#   ->  scores = Q p
#
# Nunca se reentrena la SVD aquí. Correr:
#   python make_mock_data.py        (o copiar artifacts/ reales)
#   uvicorn app:app --reload
# ============================================================

import json
import os
import random

import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ARTIFACTS_DIR = os.environ.get("PEACH_ARTIFACTS", "artifacts")

app = FastAPI(title="Peach", version="1.0")

# ------------------------------------------------------------
# Carga de artefactos (una sola vez, al arrancar)
# ------------------------------------------------------------
class Model:
    def __init__(self, path: str):
        npz = np.load(os.path.join(path, "q_matrix.npz"))
        self.Q = npz["Q"].astype(np.float32)              # (n_movies, k)
        self.movie_ids = npz["movie_ids"].astype(np.int64)
        self.k = self.Q.shape[1]

        self.movie_id_to_col = {int(m): i for i, m in enumerate(self.movie_ids)}
        self.col_to_movie_id = {i: int(m) for i, m in enumerate(self.movie_ids)}

        with open(os.path.join(path, "movies.json"), encoding="utf-8") as f:
            mv = json.load(f)
        self.meta = {}
        for i in range(len(mv["movieId"])):
            self.meta[int(mv["movieId"][i])] = {
                "movieId": int(mv["movieId"][i]),
                "title": mv["title"][i],
                "genres": mv["genres"][i],
                "n_ratings": int(mv["n_ratings"][i]),
                "avg_rating": float(mv["avg_rating"][i]),
            }

        with open(os.path.join(path, "movie_tags.json"), encoding="utf-8") as f:
            self.movie_tags = {int(k): v for k, v in json.load(f).items()}

        with open(os.path.join(path, "meta.json"), encoding="utf-8") as f:
            self.info = json.load(f)

        # Géneros disponibles (como en el notebook: se descartan
        # "(no genres listed)" e "IMAX")
        gset = set()
        for m in self.meta.values():
            gset.update(m["genres"].split("|"))
        gset.discard("(no genres listed)")
        gset.discard("IMAX")
        self.genres = sorted(gset)

        # Candidatas del onboarding: pool de populares por género,
        # deduplicadas, top 200 por n_ratings (igual que el notebook)
        pool = {}
        for g in self.genres:
            tops = sorted(
                (m for m in self.meta.values() if g in m["genres"].split("|")),
                key=lambda m: m["n_ratings"], reverse=True,
            )[:20]
            for m in tops:
                pool[m["movieId"]] = m
        self.onboarding_pool = sorted(
            pool.values(), key=lambda m: m["n_ratings"], reverse=True
        )[:200]

MODEL: Model | None = None


# ------------------------------------------------------------
# Perfiles de usuario para el Mapa de afinidades (opcionales)
# ------------------------------------------------------------
# Métrica de vecinos. Cambiar a "mahalanobis_diag" es lo único
# necesario para usar la otra métrica: el endpoint, el frontend
# y los textos leen de aquí.
AFFINITY_METRIC = "cosine"
MIN_RATINGS_FOR_MAP = 5      # mínimo del usuario actual (no afecta /recommend)
MIN_NEIGHBOR_RATINGS = 5     # un vecino válido debe tener historial
N_NEIGHBORS = 5


class UserModel:
    """U_k real + índice CSR de ratings positivos, alineados por fila.
    Los arreglos grandes se abren con memory mapping."""

    def __init__(self, path: str):
        npz = np.load(os.path.join(path, "user_factors.npz"))
        self.U = np.ascontiguousarray(npz["U"], dtype=np.float32)
        self.user_ids = npz["user_ids"].astype(np.int64)
        self.rating_counts = npz["rating_counts"].astype(np.int32)
        self.factor_var = npz["factor_var"].astype(np.float64)

        self.indptr = np.load(os.path.join(path, "positive_indptr.npy"),
                              mmap_mode="r")
        self.pos_cols = np.load(os.path.join(path, "positive_movie_cols.npy"),
                                mmap_mode="r")
        self.pos_rx2 = np.load(os.path.join(path, "positive_rating_x2.npy"),
                               mmap_mode="r")

        # Precálculos para búsquedas vectorizadas (una sola vez)
        Ud = self.U.astype(np.float64)
        self.norms = np.linalg.norm(Ud, axis=1)
        self.norms[self.norms == 0] = np.inf          # filas nulas -> descartadas
        self.inv_var = 1.0 / (self.factor_var + 1e-9)
        self.u_sq_over_var = (Ud * Ud * self.inv_var).sum(axis=1)
        self.valid = self.rating_counts >= MIN_NEIGHBOR_RATINGS
        self.n_users = self.U.shape[0]
        self.row_of_user = {int(u): i for i, u in enumerate(self.user_ids)}

    def positives(self, row: int) -> tuple[np.ndarray, np.ndarray]:
        """(columnas de Q, rating real) de un solo usuario. Toca el mmap
        únicamente en su rebanada."""
        a, b = int(self.indptr[row]), int(self.indptr[row + 1])
        return (np.asarray(self.pos_cols[a:b]),
                np.asarray(self.pos_rx2[a:b], dtype=np.float64) / 2.0)


USERS: UserModel | None = None
USERS_ERROR: str = ""


@app.on_event("startup")
def load_model():
    global MODEL, USERS, USERS_ERROR
    if not os.path.exists(os.path.join(ARTIFACTS_DIR, "q_matrix.npz")):
        raise RuntimeError(
            f"No hay artefactos en '{ARTIFACTS_DIR}/'. "
            "Corre 'python make_mock_data.py' o copia los artefactos "
            "exportados desde el notebook."
        )
    MODEL = Model(ARTIFACTS_DIR)
    print(f"Modelo cargado: {len(MODEL.meta)} películas, k={MODEL.k}, "
          f"fuente={MODEL.info.get('source')}")

    # Los artefactos de usuario son opcionales: si faltan, Peach arranca
    # igual y solo el Mapa de afinidades queda deshabilitado.
    needed = ["user_factors.npz", "positive_indptr.npy",
              "positive_movie_cols.npy", "positive_rating_x2.npy"]
    missing = [f for f in needed
               if not os.path.exists(os.path.join(ARTIFACTS_DIR, f))]
    if missing:
        USERS = None
        USERS_ERROR = ("Faltan los artefactos de usuario ("
                       + ", ".join(missing) + "). El mapa de afinidades "
                       "necesita exportarlos desde el notebook.")
        print("Mapa de afinidades deshabilitado:", USERS_ERROR)
        return
    try:
        USERS = UserModel(ARTIFACTS_DIR)
        if USERS.U.shape[1] != MODEL.k:
            raise ValueError(
                f"U tiene k={USERS.U.shape[1]} y Q tiene k={MODEL.k}.")
        print(f"Perfiles de usuario cargados: {USERS.n_users} usuarios, "
              f"{int(USERS.indptr[-1])} ratings positivos indexados")
    except Exception as exc:                       # artefacto corrupto
        USERS = None
        USERS_ERROR = f"No se pudieron leer los perfiles de usuario: {exc}"
        print("Mapa de afinidades deshabilitado:", USERS_ERROR)


# ------------------------------------------------------------
# Esquemas
# ------------------------------------------------------------
class RecommendRequest(BaseModel):
    name: str = ""
    mode: str = Field(pattern="^(svd|genres|global)$")
    ratings: dict[int, float] = {}      # movieId -> rating 0.5–5.0
    genres: list[str] = []              # hasta 5
    n_recommendations: int = 30         # ranking completo p/ rondas
    lambda_reg: float = 0.1


# ------------------------------------------------------------
# Lógica portada 1:1 del notebook
# ------------------------------------------------------------
def solve_ridge(ratings: dict[int, float], lam: float) -> np.ndarray | None:
    """Vector latente p_user por mínimos cuadrados regularizados."""
    valid = [(mid, r) for mid, r in ratings.items()
             if mid in MODEL.movie_id_to_col]
    if not valid:
        return None
    cols = [MODEL.movie_id_to_col[mid] for mid, _ in valid]
    r = np.array([v for _, v in valid], dtype=np.float64)
    Q_user = MODEL.Q[cols].astype(np.float64)

    A = Q_user.T @ Q_user + lam * np.eye(MODEL.k)
    b = Q_user.T @ r
    return np.linalg.solve(A, b)


def recommend_svd(req: RecommendRequest) -> list[dict]:
    p_user = solve_ridge(req.ratings, req.lambda_reg)
    if p_user is None:
        return []
    scores = MODEL.Q.astype(np.float64) @ p_user
    rated = {mid for mid in req.ratings if mid in MODEL.movie_id_to_col}

    order = np.argsort(scores)[::-1]
    # Afinidad relativa: min-max sobre TODO el ranking de candidatas
    # (excluyendo las ya calificadas), como en el notebook.
    cand = [(MODEL.col_to_movie_id[int(i)], float(scores[i]))
            for i in order if MODEL.col_to_movie_id[int(i)] not in rated]
    if not cand:
        return []
    smax, smin = cand[0][1], cand[-1][1]
    span = (smax - smin) or 1.0

    out = []
    for mid, s in cand[:req.n_recommendations]:
        m = MODEL.meta.get(mid, {})
        out.append({
            **m,
            "score": round(s, 2),
            "afinidad_relativa": round(100 * (s - smin) / span, 1),
        })
    return out


def recommend_by_genres(genres: list[str], n: int) -> list[dict]:
    pool = {}
    for g in genres:
        tops = sorted(
            (m for m in MODEL.meta.values() if g in m["genres"].split("|")),
            key=lambda m: m["n_ratings"], reverse=True,
        )[:20]
        for m in tops:
            pool[m["movieId"]] = m
    recs = sorted(pool.values(),
                  key=lambda m: (m["avg_rating"], m["n_ratings"]),
                  reverse=True)[:n]
    return [dict(m) for m in recs]


def recommend_global(n: int) -> list[dict]:
    popular = [m for m in MODEL.meta.values() if m["n_ratings"] >= 1000]
    if not popular:
        popular = list(MODEL.meta.values())
    # score = 0.7 * rank_pct(n_ratings) + 0.3 * rank_pct(avg_rating)
    by_n = sorted(popular, key=lambda m: m["n_ratings"])
    by_avg = sorted(popular, key=lambda m: m["avg_rating"])
    rank_n = {m["movieId"]: (i + 1) / len(by_n) for i, m in enumerate(by_n)}
    rank_a = {m["movieId"]: (i + 1) / len(by_avg) for i, m in enumerate(by_avg)}
    scored = sorted(
        popular,
        key=lambda m: 0.7 * rank_n[m["movieId"]] + 0.3 * rank_a[m["movieId"]],
        reverse=True,
    )[:n]
    out = []
    for m in scored:
        s = 0.7 * rank_n[m["movieId"]] + 0.3 * rank_a[m["movieId"]]
        out.append({**m, "score": round(s, 2)})
    return out


ARCHETYPES_ORDER = [
    # (condición, identidad, descripción) — portado 1:1 del notebook
    (lambda g, t: "Sci-Fi" in g and t & {"dystopia", "space", "future", "thought-provoking"},
     "Explorador de Mundos Futuristas",
     "Te atraen las historias de ciencia ficción, futuros posibles, tecnología, mundos alternativos y películas que dejan pensando."),
    (lambda g, t: "Thriller" in g and t & {"mystery", "twist ending", "suspense"},
     "Detective de Tramas Oscuras",
     "Te gustan las historias tensas, misteriosas y con giros inesperados. Disfrutas descubrir qué hay detrás de cada escena."),
    (lambda g, t: "Drama" in g and t & {"emotional", "thought-provoking", "based on a true story"},
     "Analista Emocional",
     "Conectas con historias humanas, profundas y emocionales. Te interesan las películas que exploran conflictos internos y decisiones difíciles."),
    (lambda g, t: bool(g & {"Action", "Adventure"}),
     "Fan de la Adrenalina",
     "Prefieres películas dinámicas, intensas y llenas de movimiento. Te gustan las historias con riesgo, aventura y energía."),
    (lambda g, t: "Comedy" in g,
     "Buscador de Risas",
     "Te gustan las películas ligeras, divertidas y entretenidas. Para ti el cine también es una forma de pasarla bien y desconectarte."),
    (lambda g, t: bool(g & {"Animation", "Children"}),
     "Soñador Animado",
     "Disfrutas mundos creativos, personajes expresivos e historias imaginativas. Tienes afinidad por películas visuales, emotivas y accesibles."),
    (lambda g, t: "Romance" in g,
     "Romántico de Pantalla",
     "Te interesan las historias centradas en vínculos, emociones y relaciones. Sueles conectar con películas sensibles y personales."),
    (lambda g, t: "Horror" in g,
     "Cinéfilo de lo Oscuro",
     "Te atraen las películas inquietantes, intensas y atmosféricas. Disfrutas el suspenso, el miedo y las historias incómodas."),
    (lambda g, t: bool(g & {"Crime", "Film-Noir"}),
     "Investigador del Lado Oculto",
     "Te llaman la atención las historias de crimen, secretos, dilemas morales y personajes ambiguos."),
    (lambda g, t: "Documentary" in g,
     "Curioso de la Realidad",
     "Te interesa aprender del mundo real a través del cine. Buscas historias con contexto, información y reflexión."),
]

FALLBACK_ARCHETYPE = (
    "Explorador Cinéfilo",
    "Tus gustos combinan varios estilos, así que tienes un perfil abierto, diverso y dispuesto a descubrir nuevas historias.",
)


def build_identity(req: RecommendRequest) -> dict:
    # Tags de las películas calificadas >= 4.0 (top 10 por frecuencia)
    counts: dict[str, int] = {}
    for mid, r in req.ratings.items():
        if r >= 4.0:
            for tag, c in MODEL.movie_tags.get(int(mid), []):
                counts[tag] = counts.get(tag, 0) + int(c)
    top_tags = [t for t, _ in sorted(counts.items(),
                                     key=lambda kv: kv[1], reverse=True)[:10]]

    gset, tset = set(req.genres), set(top_tags)
    for cond, identity, desc in ARCHETYPES_ORDER:
        if cond(gset, tset):
            return {"name": req.name, "identity": identity,
                    "description": desc, "favorite_genres": req.genres,
                    "top_tags": top_tags}
    return {"name": req.name, "identity": FALLBACK_ARCHETYPE[0],
            "description": FALLBACK_ARCHETYPE[1],
            "favorite_genres": req.genres, "top_tags": top_tags}


# ------------------------------------------------------------
# Endpoints
# ------------------------------------------------------------
@app.get("/api/config")
def get_config():
    return {
        "genres": MODEL.genres,
        "k": MODEL.k,
        "n_movies": len(MODEL.meta),
        "max_genres": 5,
        "page_size": 10,
        "max_rounds": 3,
        "mock": MODEL.info.get("mock", False),
        "affinity_map": {
            "available": USERS is not None,
            "reason": USERS_ERROR,
            "metric": AFFINITY_METRIC,
            "metric_label": METRIC_LABEL[AFFINITY_METRIC],
            "min_ratings": MIN_RATINGS_FOR_MAP,
            "n_users": USERS.n_users if USERS else 0,
        },
    }


@app.get("/api/onboarding/movies")
def get_onboarding_movies(
    offset: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=50),
    seed: int = Query(...),
):
    """Bloques de películas populares, mezcladas con un seed estable
    por sesión (misma mezcla en todos los bloques de esa sesión)."""
    shuffled = list(MODEL.onboarding_pool)
    random.Random(seed).shuffle(shuffled)
    block = shuffled[offset:offset + limit]
    return {
        "movies": block,
        "offset": offset,
        "total": len(shuffled),
        "has_more": offset + limit < len(shuffled),
    }


@app.post("/api/recommend")
def recommend(req: RecommendRequest):
    if req.mode == "svd":
        if len(req.ratings) < 1:
            raise HTTPException(400, "El modo 'svd' requiere al menos una película calificada.")
        for r in req.ratings.values():
            if not (0.5 <= r <= 5.0):
                raise HTTPException(400, "Los ratings deben estar entre 0.5 y 5.0.")
        recs = recommend_svd(req)
    elif req.mode == "genres":
        if not req.genres:
            raise HTTPException(400, "El modo 'genres' requiere al menos un género.")
        recs = recommend_by_genres(req.genres[:5], req.n_recommendations)
    else:
        recs = recommend_global(req.n_recommendations)

    return {
        "identity": build_identity(req),
        "recommendations": recs,   # ranking completo; el cliente pagina
                                   # por rondas SIN volver a llamar
        "meta": {"mode": req.mode, "k": MODEL.k,
                 "lambda_reg": req.lambda_reg,
                 "n_total": len(recs)},
    }


# ------------------------------------------------------------
# Mapa de afinidades
# ------------------------------------------------------------
# NO recalcula recomendaciones ni la SVD: recibe el rollo activo ya
# generado, reutiliza solve_ridge() para p_u y busca los 5 vecinos
# reales más cercanos entre las filas de U_k (búsqueda vectorizada
# + argpartition). La única evidencia social que devuelve son
# ratings observados >= 4.0 leídos del índice CSR.
# ------------------------------------------------------------
METRIC_LABEL = {
    "cosine": "Similitud coseno",
    "mahalanobis_diag": "Distancia Mahalanobis diagonal",
}


class RollMovie(BaseModel):
    movieId: int
    rank: int                            # posición global dentro del top-30
    afinidad_relativa: float | None = None


class AffinityRequest(BaseModel):
    name: str = ""
    ratings: dict[int, float] = {}
    roll: list[RollMovie] = []           # exactamente el rollo activo
    roll_index: int = 0
    lambda_reg: float = 0.1
    metric: str | None = None            # por defecto AFFINITY_METRIC
    neighbor_ids: list[int] = []         # reusar vecinos al cambiar de rollo
    top_ids: list[int] = []              # top-30 vigente (para marcar)
    top: list[RollMovie] = []            # top-30 con rank y afinidad (opcional)


def find_neighbors(p_u: np.ndarray, metric: str) -> list[dict]:
    """Los N_NEIGHBORS usuarios reales más cercanos a p_u.
    Vectorizado sobre toda U (sin bucles de Python) + argpartition."""
    p32 = p_u.astype(np.float32)
    if metric == "mahalanobis_diag":
        w = (p_u * USERS.inv_var).astype(np.float32)
        d2 = (USERS.u_sq_over_var
              - 2.0 * (USERS.U @ w).astype(np.float64)
              + float((p_u * p_u * USERS.inv_var).sum()))
        key = np.maximum(d2, 0.0)                     # menor es mejor
        raw = np.sqrt(key)
    else:
        pn = float(np.linalg.norm(p_u)) or 1.0
        sim = (USERS.U @ p32).astype(np.float64) / (USERS.norms * pn)
        raw = sim
        key = -sim                                    # menor es mejor
    key = np.where(USERS.valid, key, np.inf)

    n = min(N_NEIGHBORS, int(USERS.valid.sum()))
    if n == 0:
        return []
    cand = np.argpartition(key, n - 1)[:n]            # top-n sin ordenar todo
    cand = cand[np.argsort(key[cand])]                # solo los candidatos
    return [{"row": int(i), "value": float(raw[i])} for i in cand]


def neighbors_from_ids(ids: list[int]) -> list[dict] | None:
    """Reusa vecinos ya calculados (cambio de rollo) sin volver a buscar."""
    rows = [USERS.row_of_user.get(int(u)) for u in ids]
    if len(rows) != N_NEIGHBORS or any(r is None for r in rows):
        return None
    return [{"row": int(r), "value": None} for r in rows]


SKIP_GENRES = ("(no genres listed)", "IMAX")


def _genres_of(mid: int) -> list[str]:
    return [g for g in MODEL.meta[mid]["genres"].split("|")
            if g not in SKIP_GENRES]


def _taste_profile(pairs: list[tuple[int, float]], weight_fn=None) -> list[dict]:
    """Peso relativo de cada género dentro de la evidencia positiva.

        w(g) = Σ_{i positiva, g ∈ G_i} (r_i - 3) / |G_i|
        P(g) = 100 · w(g) / Σ_h w(h)

    El reparto entre los géneros de cada película evita contar la misma
    valoración varias veces. Devuelve TODOS los géneros con peso > 0
    (el frontend muestra los cinco primeros), por lo que la lista
    completa suma 100.
    """
    w: dict[str, float] = {}
    for mid, r in pairs:
        gs = _genres_of(mid)
        if not gs:
            continue
        val = weight_fn(r) if weight_fn else (r - 3.0)
        if val <= 0:
            continue
        for g in gs:
            w[g] = w.get(g, 0.0) + val / len(gs)
    total = sum(w.values())
    if total <= 0:
        return []
    return [{"genre": g, "weight": round(100.0 * v / total, 1)}
            for g, v in sorted(w.items(), key=lambda kv: (-kv[1], kv[0]))]


def _alpha(value: float, metric: str) -> float:
    """Peso de un vecino dentro del soporte social."""
    if metric == "mahalanobis_diag":
        return 1.0 / (1.0 + max(0.0, value))
    return max(value, 0.0)


@app.post("/api/affinity-graph")
def affinity_graph(req: AffinityRequest):
    if USERS is None:
        raise HTTPException(503, USERS_ERROR or
                            "El mapa de afinidades requiere los artefactos "
                            "de usuario (user_factors.npz).")
    rated = {int(m): float(r) for m, r in req.ratings.items()
             if int(m) in MODEL.movie_id_to_col}
    if len(rated) < MIN_RATINGS_FOR_MAP:
        raise HTTPException(400,
            f"El mapa de afinidades necesita al menos {MIN_RATINGS_FOR_MAP} "
            f"películas calificadas (tienes {len(rated)}).")
    roll = [m for m in req.roll if m.movieId in MODEL.movie_id_to_col][:10]
    if not roll:
        raise HTTPException(400, "El rollo activo no trae películas válidas.")

    metric = req.metric or AFFINITY_METRIC
    if metric not in METRIC_LABEL:
        raise HTTPException(400, f"Métrica desconocida: {metric}")

    p_u = solve_ridge(rated, req.lambda_reg)
    if p_u is None:
        raise HTTPException(400, "No se pudo estimar el perfil latente.")

    found = (neighbors_from_ids(req.neighbor_ids) if req.neighbor_ids else None)
    reused = found is not None
    if found is None:
        found = find_neighbors(p_u, metric)
    if not found:
        raise HTTPException(503, "No hay usuarios válidos en los artefactos.")

    # Valor bruto de la métrica (siempre honesto, también al reusar filas)
    for f in found:
        if f["value"] is None:
            uv = USERS.U[f["row"]].astype(np.float64)
            if metric == "mahalanobis_diag":
                d = (uv - p_u)
                f["value"] = float(np.sqrt(((d * d) * USERS.inv_var).sum()))
            else:
                nv = np.linalg.norm(uv) * np.linalg.norm(p_u)
                f["value"] = float(uv @ p_u / (nv or 1.0))

    Qd = MODEL.Q.astype(np.float64)
    roll_cols = np.array([MODEL.movie_id_to_col[m.movieId] for m in roll])
    rated_cols = np.array([MODEL.movie_id_to_col[m] for m in rated])
    liked = {m: r for m, r in rated.items() if r >= 4.0}
    liked_cols = np.array([MODEL.movie_id_to_col[m] for m in liked],
                          dtype=np.int64)

    # --- perfil de gustos del usuario actual ---
    top_rank = {int(t.movieId): int(t.rank) for t in req.top}
    if not top_rank:
        top_rank = {int(m): i + 1 for i, m in enumerate(req.top_ids)}
    user_taste = _taste_profile(list(liked.items()))
    taste_source = "positive_ratings"
    if not user_taste:
        # respaldo honesto: géneros del top-30 ponderados por su afinidad
        fallback = []
        for t in (req.top or req.roll):
            aff = t.afinidad_relativa if t.afinidad_relativa is not None else 50.0
            fallback.append((int(t.movieId), 3.0 + aff / 100.0))
        user_taste = _taste_profile(fallback)
        taste_source = "top_recommendations"
    user_top_genres = [t["genre"] for t in user_taste[:5]]

    # --- películas del rollo (mismo orden recibido) ---
    if liked_cols.size:
        Ql = Qd[liked_cols]
        Ql_n = Ql / (np.linalg.norm(Ql, axis=1, keepdims=True) + 1e-12)
        liked_ids = [MODEL.col_to_movie_id[int(c)] for c in liked_cols]
    movies = []
    for m in roll:
        col = MODEL.movie_id_to_col[m.movieId]
        q = Qd[col]
        sim_known = []
        if liked_cols.size:
            sims = Ql_n @ (q / (np.linalg.norm(q) + 1e-12))
            for j in np.argsort(sims)[::-1]:
                if liked_cols[j] == col or sims[j] <= 0:
                    continue
                mid = liked_ids[int(j)]
                sim_known.append({
                    "movieId": mid,
                    "title": MODEL.meta[mid]["title"],
                    "sim": round(float(sims[j]), 3),
                    "your_rating": liked[mid],
                })
                if len(sim_known) == 3:
                    break
        meta = MODEL.meta[m.movieId]
        movies.append({
            "movieId": m.movieId, "title": meta["title"],
            "genres": meta["genres"], "n_ratings": meta["n_ratings"],
            "avg_rating": meta["avg_rating"],
            "rank": m.rank,
            "afinidad_relativa": m.afinidad_relativa,
            "score": round(float(q @ p_u), 2),
            "similar_known": sim_known,
            "taste_matches": [
                {"genre": g, "user_weight": next(
                    t["weight"] for t in user_taste if t["genre"] == g)}
                for g in _genres_of(m.movieId) if g in user_top_genres],
        })

    # --- vecinos y su evidencia observada ---
    roll_ids = {m["movieId"] for m in movies}
    mock = bool(MODEL.info.get("mock", False))
    top_ids = set(int(t) for t in req.top_ids)
    similar_users, edges = [], []
    for i, f in enumerate(found):
        row = f["row"]
        cols, ratings_pos = USERS.positives(row)
        uid = int(USERS.user_ids[row])
        label = f"Usuario demo #{i + 1}" if mock else f"Usuario #{uid}"

        in_liked = np.isin(cols, liked_cols)
        matches = [{
            "movieId": MODEL.col_to_movie_id[int(c)],
            "title": MODEL.meta[MODEL.col_to_movie_id[int(c)]]["title"],
            "your_rating": liked[MODEL.col_to_movie_id[int(c)]],
            "their_rating": float(r),
        } for c, r in zip(cols[in_liked], ratings_pos[in_liked])][:8]

        in_roll = np.isin(cols, roll_cols)
        roll_likes = []
        for c, r in zip(cols[in_roll], ratings_pos[in_roll]):
            mid = MODEL.col_to_movie_id[int(c)]
            roll_likes.append({"movieId": mid,
                               "title": MODEL.meta[mid]["title"],
                               "rating": float(r)})
            edges.append({"type": "neighbor-movie", "source": f"u:{uid}",
                          "target": f"m:{mid}", "rating": float(r)})

        unrated = ~np.isin(cols, rated_cols)
        pool = [(int(c), float(r)) for c, r in
                zip(cols[unrated], ratings_pos[unrated])]
        pool.sort(key=lambda cr: (-cr[1],
                                  -MODEL.meta[MODEL.col_to_movie_id[cr[0]]]["n_ratings"],
                                  MODEL.col_to_movie_id[cr[0]]))
        liked_not_rated = []
        for c, r in pool[:5]:
            mid = MODEL.col_to_movie_id[c]
            liked_not_rated.append({
                "movieId": mid, "title": MODEL.meta[mid]["title"],
                "genres": MODEL.meta[mid]["genres"],
                "rating": r, "in_top": mid in top_ids})

        # --- bloques explicativos del panel (mismos ratings observados) ---
        pos_pairs = [(MODEL.col_to_movie_id[int(c)], float(r))
                     for c, r in zip(cols, ratings_pos)]
        neigh_taste = _taste_profile(pos_pairs)

        shared_positive = [{
            "movieId": x["movieId"], "title": x["title"],
            "your_rating": x["your_rating"], "their_rating": x["their_rating"],
            "genres": MODEL.meta[x["movieId"]]["genres"],
            "in_roll": x["movieId"] in roll_ids,
        } for x in matches[:5]]

        roll_positive = []
        for x in roll_likes:
            rm = next(mm for mm in movies if mm["movieId"] == x["movieId"])
            roll_positive.append({
                "movieId": x["movieId"], "title": x["title"],
                "rating": x["rating"], "rank": rm["rank"],
                "afinidad_relativa": rm["afinidad_relativa"],
                "genres": rm["genres"]})

        unseen_positive = [{
            "movieId": x["movieId"], "title": x["title"], "genres": x["genres"],
            "rating": x["rating"],
            "avg_rating": MODEL.meta[x["movieId"]]["avg_rating"],
            "n_ratings": MODEL.meta[x["movieId"]]["n_ratings"],
            "in_top": x["in_top"], "top30_rank": top_rank.get(x["movieId"]),
        } for x in liked_not_rated]

        supported = sorted(
            ({"movieId": mid, "title": MODEL.meta[mid]["title"],
              "genres": MODEL.meta[mid]["genres"], "rating": r,
              "top30_rank": top_rank[mid]}
             for mid, r in pos_pairs if mid in top_rank),
            key=lambda d: d["top30_rank"])[:5]

        similar_users.append({
            "id": f"u:{uid}", "userId": uid, "label": label,
            "neighbor_rank": i + 1,
            "metric_value": round(float(f["value"]), 4),
            "rating_counts": int(USERS.rating_counts[row]),
            "n_positive": int(cols.size),
            "matches": matches, "roll_likes": roll_likes,
            "liked_not_rated": liked_not_rated,
            "taste_profile": neigh_taste,
            "shared_positive_movies": shared_positive,
            "roll_positive_movies": roll_positive,
            "unseen_positive_movies": unseen_positive,
            "supported_recommendations": supported,
            "_pos": pos_pairs,
        })
        edges.append({"type": "user-neighbor", "source": "me",
                      "target": f"u:{uid}",
                      "metric_value": round(float(f["value"]), 4),
                      "neighbor_rank": i + 1,
                      "rating_counts": int(USERS.rating_counts[row])})

    for m in movies:
        edges.append({"type": "user-movie", "source": "me",
                      "target": f"m:{m['movieId']}",
                      "weight": (round(m["afinidad_relativa"] / 100.0, 4)
                                 if m["afinidad_relativa"] is not None else None)})

    # --- descubrimientos sociales ---------------------------------
    # D_u = (∪ P_v para v en N_5(u)) \ O_u   con P_v = ratings >= 4.0
    # observados y O_u = todo lo que el usuario ya calificó.
    #   alpha_v      = max(cos, 0)  |  1/(1+d_M)
    #   phi(r)       = (r - 3) / 2
    #   S_social     = Σ alpha_v_norm · phi(r_vi)
    # No altera Rec_30(u): es una capa social explicativa aparte.
    alphas = [_alpha(u["metric_value"], metric) for u in similar_users]
    a_sum = sum(alphas) or 1.0
    alphas = [a / a_sum for a in alphas]

    cand: dict[int, dict] = {}
    for u, a_norm in zip(similar_users, alphas):
        for mid, r in u.pop("_pos"):
            if mid in rated:
                continue
            d = cand.setdefault(mid, {"support": 0.0, "ratings": [],
                                      "supporters": []})
            d["support"] += a_norm * ((r - 3.0) / 2.0)
            d["ratings"].append(r)
            d["supporters"].append({"userId": u["userId"], "label": u["label"],
                                    "id": u["id"],
                                    "neighbor_rank": u["neighbor_rank"],
                                    "rating": r})

    social_discoveries = []
    if cand:
        c_ids = list(cand)
        c_cols = np.array([MODEL.movie_id_to_col[i] for i in c_ids])
        c_scores = Qd[c_cols] @ p_u                       # vectorizado
        order = sorted(range(len(c_ids)), key=lambda j: (
            -len(cand[c_ids[j]]["ratings"]),
            -cand[c_ids[j]]["support"],
            -float(c_scores[j]),
            -MODEL.meta[c_ids[j]]["n_ratings"],
            c_ids[j]))
        for j in order[:10]:                              # se recorta antes de serializar
            mid, d = c_ids[j], cand[c_ids[j]]
            meta = MODEL.meta[mid]
            social_discoveries.append({
                "movieId": mid, "title": meta["title"],
                "genres": meta["genres"],
                "avg_rating": meta["avg_rating"], "n_ratings": meta["n_ratings"],
                "support_count": len(d["ratings"]),
                "support_score": round(d["support"], 4),
                "neighbor_avg_rating": round(sum(d["ratings"]) / len(d["ratings"]), 2),
                "supporters": sorted(d["supporters"],
                                     key=lambda s2: s2["neighbor_rank"]),
                "user_score": round(float(c_scores[j]), 2),
                "top30_rank": top_rank.get(mid),
            })

    return {
        "current_user": {
            "id": "me", "name": req.name, "label": req.name or "Tú",
            "n_ratings": len(rated), "k": MODEL.k,
            "lambda_reg": req.lambda_reg, "roll_index": req.roll_index,
            "taste_profile": user_taste,
            "taste_profile_source": taste_source,
        },
        "similar_users": similar_users,
        "movies": movies,
        "edges": edges,
        "metric": metric,
        "metric_label": METRIC_LABEL[metric],
        "metric_better": "higher" if metric == "cosine" else "lower",
        "social_discoveries": social_discoveries,
        "neighbors_reused": reused,
        "mock": mock,
        "n_nodes": 1 + len(similar_users) + len(movies),
    }


# ------------------------------------------------------------
# Frontend estático
# ------------------------------------------------------------
@app.get("/")
def index():
    return FileResponse("static/index.html")

app.mount("/static", StaticFiles(directory="static"), name="static")
