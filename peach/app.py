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

@app.on_event("startup")
def load_model():
    global MODEL
    if not os.path.exists(os.path.join(ARTIFACTS_DIR, "q_matrix.npz")):
        raise RuntimeError(
            f"No hay artefactos en '{ARTIFACTS_DIR}/'. "
            "Corre 'python make_mock_data.py' o copia los artefactos "
            "exportados desde el notebook."
        )
    MODEL = Model(ARTIFACTS_DIR)
    print(f"Modelo cargado: {len(MODEL.meta)} películas, k={MODEL.k}, "
          f"fuente={MODEL.info.get('source')}")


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
# Frontend estático
# ------------------------------------------------------------
@app.get("/")
def index():
    return FileResponse("static/index.html")

app.mount("/static", StaticFiles(directory="static"), name="static")
