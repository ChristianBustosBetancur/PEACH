# ============================================================
# EXPORTADOR DE ARTEFACTOS — Peach
# ============================================================
# Se ejecuta UNA SOLA VEZ al final del notebook (proceso offline).
# Toma lo que ya calculaste (Q, movie_map, movies_clean,
# ratings_clean, tags_clean) y exporta artefactos ligeros que el
# backend carga en memoria al arrancar. La app web NUNCA reentrena.
#
# Uso dentro del notebook (última celda):
#
#   from export_artifacts import export_artifacts
#   export_artifacts(
#       Q=Q,
#       movie_map=movie_map,          # movieId -> índice de columna
#       movies_clean=movies_clean,
#       ratings_clean=ratings_clean,
#       tags_clean=tags_clean,
#       out_dir="artifacts",
#   )
#
# Luego descargas la carpeta artifacts/ y la pones junto a app.py.
#
# Tamaños esperados con MovieLens 32M (~84,432 películas, k=50):
#   q_matrix.npz    ~17 MB   (84,432 x 50 en float32 = 16.9 MB)
#   movies.json     ~7 MB    (título + géneros + stats, columnar)
#   movie_tags.json ~4 MB    (top-8 tags por película con tags)
#   meta.json       <1 KB
#   TOTAL           ~28 MB   -> cabe en memoria sin problema.
# ============================================================

import json
import os

import numpy as np
import pandas as pd


def export_artifacts(Q, movie_map, movies_clean, ratings_clean, tags_clean,
                     out_dir="artifacts", top_tags_per_movie=8):
    os.makedirs(out_dir, exist_ok=True)

    n_movies, k = Q.shape
    print(f"Exportando artefactos: {n_movies} películas, k={k}")

    # ---------------------------------------------------------
    # 1. Matriz latente Q en float32 + movieIds ordenados por columna
    # ---------------------------------------------------------
    # movie_ids[i] = movieId cuya fila de Q es la i-ésima.
    # Con este arreglo se reconstruyen ambos mapas en el backend:
    #   movie_id_to_col = {mid: i}   y   col_to_movie_id = {i: mid}
    movie_ids = np.empty(n_movies, dtype=np.int64)
    for mid, col in movie_map.items():
        movie_ids[col] = mid

    np.savez_compressed(
        os.path.join(out_dir, "q_matrix.npz"),
        Q=Q.astype(np.float32),
        movie_ids=movie_ids,
    )
    print("  q_matrix.npz listo")

    # ---------------------------------------------------------
    # 2. Metadata + estadísticas agregadas por película (columnar)
    # ---------------------------------------------------------
    movie_stats = ratings_clean.groupby("movieId").agg(
        n_ratings=("rating", "count"),
        avg_rating=("rating", "mean"),
    ).reset_index()

    meta_df = movies_clean.merge(movie_stats, on="movieId", how="left")
    meta_df["n_ratings"] = meta_df["n_ratings"].fillna(0).astype(int)
    meta_df["avg_rating"] = meta_df["avg_rating"].fillna(0.0).round(2)

    movies_payload = {
        "movieId":    meta_df["movieId"].astype(int).tolist(),
        "title":      meta_df["title"].astype(str).tolist(),
        "genres":     meta_df["genres"].astype(str).tolist(),
        "n_ratings":  meta_df["n_ratings"].tolist(),
        "avg_rating": meta_df["avg_rating"].tolist(),
    }
    with open(os.path.join(out_dir, "movies.json"), "w", encoding="utf-8") as f:
        json.dump(movies_payload, f, ensure_ascii=False)
    print("  movies.json listo")

    # ---------------------------------------------------------
    # 3. Top tags por película (para la identidad cinéfila)
    # ---------------------------------------------------------
    # En el notebook, get_user_tags cuenta tags de las películas que
    # el usuario calificó >= 4.0. Aquí precomputamos el top-N de tags
    # por película para no enviar los 2M de tags al servidor.
    tags_norm = tags_clean.copy()
    tags_norm["tag"] = tags_norm["tag"].astype(str).str.lower()

    tag_counts = (
        tags_norm.groupby(["movieId", "tag"])
        .size()
        .reset_index(name="count")
        .sort_values(["movieId", "count"], ascending=[True, False])
    )
    top_tags = (
        tag_counts.groupby("movieId")
        .head(top_tags_per_movie)
        .groupby("movieId")
        .apply(lambda g: list(zip(g["tag"], g["count"].astype(int))))
    )
    movie_tags = {int(mid): pairs for mid, pairs in top_tags.items()}

    with open(os.path.join(out_dir, "movie_tags.json"), "w", encoding="utf-8") as f:
        json.dump(movie_tags, f, ensure_ascii=False)
    print("  movie_tags.json listo")

    # ---------------------------------------------------------
    # 4. Metadatos del modelo
    # ---------------------------------------------------------
    meta = {
        "k": int(k),
        "n_movies": int(n_movies),
        "lambda_reg_default": 0.1,
        "source": "MovieLens 32M",
        "mock": False,
    }
    with open(os.path.join(out_dir, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f)
    print("  meta.json listo")

    total = sum(
        os.path.getsize(os.path.join(out_dir, fn))
        for fn in os.listdir(out_dir)
    )
    print(f"Exportación completa: {total / 1e6:.1f} MB en '{out_dir}/'")


def export_user_artifacts(U, user_map, ratings_clean, movie_map,
                          out_dir="artifacts", positive_threshold=4.0):
    """Perfiles latentes REALES de MovieLens para el Mapa de afinidades.

    U           : matriz U_k de la SVD truncada (n_users, k). Fila i = usuario
                  cuyo userId es el que indica user_map.
    user_map    : dict userId -> índice de fila en U (el mismo que usaste al
                  construir la matriz dispersa de ratings).
    ratings_clean, movie_map : los mismos objetos que ya usa export_artifacts.

    Genera:
      user_factors.npz      U(float32), user_ids(int64),
                            rating_counts(int32), factor_var(float32)
      positive_indptr.npy   int64  (n_users + 1)  índice CSR
      positive_movie_cols.npy int32  columnas de Q (no movieId)
      positive_rating_x2.npy  int8   rating*2 redondeado (4.0->8, 5.0->10)

    Solo se guardan ratings >= positive_threshold: es la única evidencia
    social que el mapa muestra ("Usuario #X calificó esta película con 4.5").

    Tamaños con MovieLens 32M (~200k usuarios, k=50, ~13M ratings >= 4.0):
      user_factors.npz  ~40 MB · positive_* ~65 MB  -> se cargan con mmap.
    """
    os.makedirs(out_dir, exist_ok=True)
    n_users, k = U.shape

    user_ids = np.empty(n_users, dtype=np.int64)
    for uid, row in user_map.items():
        user_ids[row] = uid

    # --- conteo total de calificaciones por usuario (todas, no solo >=4) ---
    counts_s = ratings_clean.groupby("userId").size()
    rating_counts = np.zeros(n_users, dtype=np.int32)
    idx = np.array([user_map[u] for u in counts_s.index if u in user_map])
    vals = np.array([c for u, c in counts_s.items() if u in user_map])
    rating_counts[idx] = vals.astype(np.int32)

    # --- índice CSR de ratings positivos alineado con las filas de U ---
    pos = ratings_clean[ratings_clean["rating"] >= positive_threshold]
    pos = pos[pos["userId"].isin(user_map) & pos["movieId"].isin(movie_map)]
    rows = pos["userId"].map(user_map).to_numpy(dtype=np.int64)
    cols = pos["movieId"].map(movie_map).to_numpy(dtype=np.int32)
    rx2 = np.rint(pos["rating"].to_numpy() * 2).astype(np.int8)

    order = np.lexsort((cols, rows))         # ordena por usuario, luego columna
    rows, cols, rx2 = rows[order], cols[order], rx2[order]
    indptr = np.zeros(n_users + 1, dtype=np.int64)
    np.cumsum(np.bincount(rows, minlength=n_users), out=indptr[1:])

    np.savez_compressed(
        os.path.join(out_dir, "user_factors.npz"),
        U=U.astype(np.float32),
        user_ids=user_ids,
        rating_counts=rating_counts,
        factor_var=U.astype(np.float32).var(axis=0).astype(np.float32),
    )
    np.save(os.path.join(out_dir, "positive_indptr.npy"), indptr)
    np.save(os.path.join(out_dir, "positive_movie_cols.npy"), cols)
    np.save(os.path.join(out_dir, "positive_rating_x2.npy"), rx2)

    print(f"  user_factors.npz listo ({n_users} usuarios, k={k})")
    print(f"  índice de positivos listo ({len(cols):,} ratings >= "
          f"{positive_threshold})")


if __name__ == "__main__":
    print(
        "Este script se importa desde el notebook, donde ya existen "
        "Q, movie_map, movies_clean, ratings_clean y tags_clean.\n"
        "Ver instrucciones en el encabezado del archivo."
    )
