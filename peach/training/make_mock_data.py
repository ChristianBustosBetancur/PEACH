# ============================================================
# GENERADOR DE DATOS MOCK — Peach
# ============================================================
# Crea artefactos con EXACTAMENTE el mismo formato que
# export_artifacts.py, pero con un catálogo pequeño y una Q
# sintética coherente: cada película se ubica en el espacio
# latente según sus géneros (+ ruido), de modo que el ridge
# produce recomendaciones que "tienen sentido" en la demo.
#
# Uso:  python make_mock_data.py
# Cuando tengas los artefactos reales del notebook, simplemente
# reemplaza la carpeta artifacts/ — la app no cambia en nada.
# ============================================================

import json
import os

import numpy as np

K = 50
OUT = "artifacts"
rng = np.random.default_rng(50)

GENRES = [
    "Action", "Adventure", "Animation", "Children", "Comedy", "Crime",
    "Documentary", "Drama", "Fantasy", "Film-Noir", "Horror", "Musical",
    "Mystery", "Romance", "Sci-Fi", "Thriller", "War", "Western",
]

# (título, géneros, n_ratings, avg_rating) — catálogo estilo MovieLens
CATALOG = [
    ("The Shawshank Redemption (1994)", "Crime|Drama", 102929, 4.4),
    ("The Godfather (1972)", "Crime|Drama", 66440, 4.3),
    ("Pulp Fiction (1994)", "Comedy|Crime|Drama|Thriller", 98409, 4.2),
    ("The Dark Knight (2008)", "Action|Crime|Drama|Thriller", 68392, 4.2),
    ("Fight Club (1999)", "Action|Crime|Drama|Thriller", 72998, 4.2),
    ("Forrest Gump (1994)", "Comedy|Drama|Romance|War", 100296, 4.0),
    ("Inception (2010)", "Action|Crime|Drama|Mystery|Sci-Fi|Thriller", 64144, 4.2),
    ("The Matrix (1999)", "Action|Sci-Fi|Thriller", 92093, 4.2),
    ("Interstellar (2014)", "Sci-Fi|Adventure|Drama", 45210, 4.1),
    ("Blade Runner (1982)", "Action|Sci-Fi|Thriller", 35786, 4.1),
    ("Blade Runner 2049 (2017)", "Sci-Fi", 14980, 4.0),
    ("2001: A Space Odyssey (1968)", "Adventure|Drama|Sci-Fi", 33264, 3.9),
    ("Arrival (2016)", "Sci-Fi", 18290, 4.0),
    ("Dune (2021)", "Sci-Fi|Adventure", 12083, 3.9),
    ("The Martian (2015)", "Adventure|Drama|Sci-Fi", 20517, 3.9),
    ("Ex Machina (2015)", "Drama|Sci-Fi|Thriller", 17255, 3.9),
    ("Alien (1979)", "Horror|Sci-Fi", 40684, 4.0),
    ("Aliens (1986)", "Action|Adventure|Horror|Sci-Fi", 35130, 3.9),
    ("Star Wars: Episode IV - A New Hope (1977)", "Action|Adventure|Sci-Fi", 81815, 4.1),
    ("Star Wars: Episode V - The Empire Strikes Back (1980)", "Action|Adventure|Sci-Fi", 75871, 4.1),
    ("Back to the Future (1985)", "Adventure|Comedy|Sci-Fi", 71379, 4.0),
    ("The Terminator (1984)", "Action|Sci-Fi|Thriller", 52794, 3.9),
    ("Terminator 2: Judgment Day (1991)", "Action|Sci-Fi", 60411, 3.9),
    ("Jurassic Park (1993)", "Action|Adventure|Sci-Fi|Thriller", 79672, 3.7),
    ("The Fifth Element (1997)", "Action|Adventure|Comedy|Sci-Fi", 47094, 3.6),
    ("The Silence of the Lambs (1991)", "Crime|Horror|Thriller", 87899, 4.1),
    ("Se7en (1995)", "Mystery|Thriller", 79308, 4.1),
    ("The Usual Suspects (1995)", "Crime|Mystery|Thriller", 62180, 4.2),
    ("Memento (2000)", "Mystery|Thriller", 49135, 4.1),
    ("Gone Girl (2014)", "Drama|Thriller", 19655, 3.9),
    ("Shutter Island (2010)", "Drama|Mystery|Thriller", 27469, 3.9),
    ("Zodiac (2007)", "Crime|Drama|Thriller", 14099, 3.8),
    ("Prisoners (2013)", "Drama|Mystery|Thriller", 12341, 3.9),
    ("The Prestige (2006)", "Drama|Mystery|Sci-Fi|Thriller", 33249, 4.1),
    ("Knives Out (2019)", "Comedy|Crime|Mystery", 11342, 3.9),
    ("The Girl with the Dragon Tattoo (2011)", "Drama|Thriller", 11039, 3.7),
    ("No Country for Old Men (2007)", "Crime|Drama", 28710, 4.0),
    ("Goodfellas (1990)", "Crime|Drama", 55954, 4.2),
    ("The Departed (2006)", "Crime|Drama|Thriller", 39286, 4.1),
    ("Reservoir Dogs (1992)", "Crime|Mystery|Thriller", 46498, 4.0),
    ("Heat (1995)", "Action|Crime|Thriller", 33165, 3.9),
    ("Chinatown (1974)", "Crime|Film-Noir|Mystery|Thriller", 23472, 4.1),
    ("L.A. Confidential (1997)", "Crime|Film-Noir|Mystery|Thriller", 41326, 4.1),
    ("Casablanca (1942)", "Drama|Film-Noir|Romance", 31095, 4.2),
    ("Schindler's List (1993)", "Drama|War", 71516, 4.2),
    ("Saving Private Ryan (1998)", "Action|Drama|War", 63889, 4.1),
    ("Apocalypse Now (1979)", "Action|Drama|War", 35093, 4.1),
    ("Full Metal Jacket (1987)", "Drama|War", 37239, 4.0),
    ("1917 (2019)", "Drama|War", 8467, 4.0),
    ("Dunkirk (2017)", "Action|Drama|War", 10621, 3.7),
    ("La La Land (2016)", "Comedy|Drama|Musical|Romance", 16473, 3.8),
    ("Whiplash (2014)", "Drama|Musical", 20263, 4.2),
    ("The Sound of Music (1965)", "Musical|Romance", 25087, 3.8),
    ("Singin' in the Rain (1952)", "Comedy|Musical|Romance", 21260, 4.0),
    ("Grease (1978)", "Comedy|Musical|Romance", 27212, 3.4),
    ("Amélie (2001)", "Comedy|Romance", 45201, 4.1),
    ("Eternal Sunshine of the Spotless Mind (2004)", "Drama|Romance|Sci-Fi", 39519, 4.1),
    ("Titanic (1997)", "Drama|Romance", 62416, 3.4),
    ("Pride & Prejudice (2005)", "Drama|Romance", 12094, 3.9),
    ("Before Sunrise (1995)", "Drama|Romance", 12730, 4.0),
    ("Her (2013)", "Drama|Romance|Sci-Fi", 17389, 3.9),
    ("The Notebook (2004)", "Drama|Romance", 15042, 3.5),
    ("500 Days of Summer (2009)", "Comedy|Drama|Romance", 18426, 3.8),
    ("Notting Hill (1999)", "Comedy|Romance", 24929, 3.5),
    ("The Grand Budapest Hotel (2014)", "Comedy|Drama", 24824, 3.9),
    ("The Big Lebowski (1998)", "Comedy|Crime", 46691, 3.9),
    ("Monty Python and the Holy Grail (1975)", "Adventure|Comedy|Fantasy", 55465, 4.1),
    ("Superbad (2007)", "Comedy", 19426, 3.6),
    ("Groundhog Day (1993)", "Comedy|Fantasy|Romance", 51946, 3.9),
    ("Airplane! (1980)", "Comedy", 36749, 3.8),
    ("Anchorman: The Legend of Ron Burgundy (2004)", "Comedy", 17909, 3.4),
    ("Mean Girls (2004)", "Comedy", 15919, 3.5),
    ("The Hangover (2009)", "Comedy|Crime", 21345, 3.5),
    ("Borat (2006)", "Comedy", 20486, 3.4),
    ("Toy Story (1995)", "Adventure|Animation|Children|Comedy|Fantasy", 90646, 3.9),
    ("Toy Story 3 (2010)", "Adventure|Animation|Children|Comedy|Fantasy", 24521, 4.0),
    ("Finding Nemo (2003)", "Adventure|Animation|Children|Comedy", 45999, 3.9),
    ("Up (2009)", "Adventure|Animation|Children|Drama", 31766, 4.0),
    ("WALL·E (2008)", "Adventure|Animation|Children|Romance|Sci-Fi", 34467, 4.0),
    ("Inside Out (2015)", "Adventure|Animation|Children|Comedy|Drama|Fantasy", 20218, 3.9),
    ("Coco (2017)", "Adventure|Animation|Children", 9899, 4.0),
    ("Spirited Away (2001)", "Adventure|Animation|Fantasy", 33948, 4.2),
    ("My Neighbor Totoro (1988)", "Animation|Children|Drama|Fantasy", 17462, 4.1),
    ("Princess Mononoke (1997)", "Action|Adventure|Animation|Drama|Fantasy", 22135, 4.2),
    ("Spider-Man: Into the Spider-Verse (2018)", "Action|Adventure|Animation|Sci-Fi", 12989, 4.1),
    ("Shrek (2001)", "Adventure|Animation|Children|Comedy|Fantasy|Romance", 61305, 3.7),
    ("The Lion King (1994)", "Adventure|Animation|Children|Drama|Musical", 63796, 3.8),
    ("The Incredibles (2004)", "Action|Adventure|Animation|Children|Comedy", 39122, 3.8),
    ("The Lord of the Rings: The Fellowship of the Ring (2001)", "Adventure|Fantasy", 78939, 4.1),
    ("The Lord of the Rings: The Return of the King (2003)", "Action|Adventure|Drama|Fantasy", 70152, 4.1),
    ("Harry Potter and the Sorcerer's Stone (2001)", "Adventure|Children|Fantasy", 45905, 3.7),
    ("Pan's Labyrinth (2006)", "Drama|Fantasy|Thriller", 26543, 4.0),
    ("The Princess Bride (1987)", "Action|Adventure|Comedy|Fantasy|Romance", 54534, 4.1),
    ("Pirates of the Caribbean: The Curse of the Black Pearl (2003)", "Action|Adventure|Comedy|Fantasy", 49923, 3.8),
    ("The Wizard of Oz (1939)", "Adventure|Children|Fantasy|Musical", 35256, 3.9),
    ("Gladiator (2000)", "Action|Adventure|Drama", 59631, 4.0),
    ("Braveheart (1995)", "Action|Drama|War", 63541, 4.0),
    ("Mad Max: Fury Road (2015)", "Action|Adventure|Sci-Fi|Thriller", 22346, 3.9),
    ("Die Hard (1988)", "Action|Crime|Thriller", 51949, 3.9),
    ("Raiders of the Lost Ark (1981)", "Action|Adventure", 63505, 4.1),
    ("Indiana Jones and the Last Crusade (1989)", "Action|Adventure", 51938, 4.0),
    ("Mission: Impossible - Fallout (2018)", "Action|Adventure|Thriller", 6867, 3.8),
    ("John Wick (2014)", "Action|Thriller", 14892, 3.8),
    ("Kill Bill: Vol. 1 (2003)", "Action|Crime|Thriller", 42449, 3.9),
    ("The Bourne Identity (2002)", "Action|Mystery|Thriller", 39468, 3.8),
    ("Casino Royale (2006)", "Action|Adventure|Thriller", 30591, 3.8),
    ("Top Gun: Maverick (2022)", "Action|Drama", 5217, 3.9),
    ("Skyfall (2012)", "Action|Adventure|Thriller", 20845, 3.7),
    ("The Avengers (2012)", "Action|Adventure|Sci-Fi", 29392, 3.7),
    ("Speed (1994)", "Action|Romance|Thriller", 47826, 3.4),
    ("The Shining (1980)", "Horror", 45934, 4.0),
    ("Get Out (2017)", "Horror|Mystery|Thriller", 14883, 3.9),
    ("Hereditary (2018)", "Horror|Mystery|Thriller", 7841, 3.8),
    ("The Exorcist (1973)", "Horror|Mystery", 30240, 3.8),
    ("A Quiet Place (2018)", "Drama|Horror|Thriller", 8466, 3.7),
    ("It (2017)", "Horror", 9662, 3.6),
    ("The Conjuring (2013)", "Horror|Thriller", 9432, 3.7),
    ("Psycho (1960)", "Crime|Horror", 32063, 4.1),
    ("Scream (1996)", "Comedy|Horror|Mystery|Thriller", 36528, 3.4),
    ("28 Days Later (2002)", "Action|Horror|Sci-Fi", 25187, 3.7),
    ("The Sixth Sense (1999)", "Drama|Horror|Mystery", 60174, 3.9),
    ("Free Solo (2018)", "Documentary", 3820, 4.1),
    ("March of the Penguins (2005)", "Documentary", 8329, 3.6),
    ("Bowling for Columbine (2002)", "Documentary", 24894, 3.8),
    ("Won't You Be My Neighbor? (2018)", "Documentary", 2680, 4.2),
    ("The Act of Killing (2012)", "Documentary", 3541, 4.0),
    ("Jiro Dreams of Sushi (2011)", "Documentary", 4772, 3.9),
    ("Unforgiven (1992)", "Drama|Western", 31761, 3.9),
    ("The Good, the Bad and the Ugly (1966)", "Action|Adventure|Western", 26907, 4.2),
    ("Django Unchained (2012)", "Action|Drama|Western", 28421, 4.0),
    ("True Grit (2010)", "Western", 15625, 3.8),
    ("Butch Cassidy and the Sundance Kid (1969)", "Action|Western", 26494, 3.9),
    ("Once Upon a Time in the West (1968)", "Action|Drama|Western", 12046, 4.2),
    ("The Truman Show (1998)", "Comedy|Drama|Sci-Fi", 52354, 3.9),
    ("Dead Poets Society (1989)", "Drama", 42340, 3.9),
    ("Good Will Hunting (1997)", "Drama|Romance", 51852, 4.0),
    ("A Beautiful Mind (2001)", "Drama|Romance", 37118, 3.9),
    ("The Green Mile (1999)", "Crime|Drama", 41961, 4.1),
    ("American History X (1998)", "Crime|Drama", 42504, 4.1),
    ("Requiem for a Dream (2000)", "Drama", 33540, 4.0),
    ("Parasite (2019)", "Comedy|Drama", 12946, 4.2),
    ("12 Angry Men (1957)", "Drama", 22132, 4.3),
    ("One Flew Over the Cuckoo's Nest (1975)", "Drama", 52832, 4.2),
    ("Spotlight (2015)", "Thriller", 10520, 4.0),
    ("The Social Network (2010)", "Drama", 23268, 3.8),
    ("There Will Be Blood (2007)", "Drama|Western", 15406, 4.0),
    ("Moonlight (2016)", "Drama", 7466, 3.9),
]

# Tags mock por película (para la identidad cinéfila). Solo unas
# cuantas: las suficientes para que los arquetipos se activen.
TAG_RULES = {
    "Sci-Fi": ["dystopia", "space", "future", "thought-provoking"],
    "Thriller": ["mystery", "twist ending", "suspense"],
    "Drama": ["emotional", "thought-provoking", "based on a true story"],
    "Comedy": ["funny", "quirky"],
    "Horror": ["atmospheric", "creepy"],
    "Romance": ["romance", "bittersweet"],
    "Crime": ["dark", "morally ambiguous"],
    "Animation": ["visually appealing", "imaginative"],
    "Documentary": ["informative", "real events"],
    "Action": ["action packed", "adrenaline"],
}


def main():
    os.makedirs(OUT, exist_ok=True)
    n = len(CATALOG)

    # ----- Q sintética coherente: dirección latente por género -----
    genre_dirs = rng.normal(0, 1, (len(GENRES), K))
    genre_dirs /= np.linalg.norm(genre_dirs, axis=1, keepdims=True)

    Q = np.zeros((n, K), dtype=np.float32)
    for i, (_, genres, n_r, avg) in enumerate(CATALOG):
        gs = [g for g in genres.split("|") if g in GENRES]
        v = np.sum([genre_dirs[GENRES.index(g)] for g in gs], axis=0)
        v = v / (np.linalg.norm(v) + 1e-9)
        # magnitud ~ popularidad y calidad, como en una SVD real
        mag = 0.6 * np.log1p(n_r) / np.log1p(105000) + 0.4 * (avg / 5.0)
        Q[i] = (v * mag * 3.0 + rng.normal(0, 0.05, K)).astype(np.float32)

    movie_ids = np.arange(1, n + 1, dtype=np.int64)
    np.savez_compressed(os.path.join(OUT, "q_matrix.npz"), Q=Q, movie_ids=movie_ids)

    # ----- movies.json (columnar, mismo formato que el exportador) -----
    payload = {
        "movieId": movie_ids.tolist(),
        "title": [c[0] for c in CATALOG],
        "genres": [c[1] for c in CATALOG],
        "n_ratings": [c[2] for c in CATALOG],
        "avg_rating": [c[3] for c in CATALOG],
    }
    with open(os.path.join(OUT, "movies.json"), "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False)

    # ----- movie_tags.json -----
    movie_tags = {}
    for i, (_, genres, n_r, _) in enumerate(CATALOG):
        tags = []
        for g in genres.split("|"):
            for t in TAG_RULES.get(g, []):
                tags.append((t, max(1, int(n_r / 5000))))
        if tags:
            movie_tags[int(movie_ids[i])] = tags[:8]
    with open(os.path.join(OUT, "movie_tags.json"), "w", encoding="utf-8") as f:
        json.dump(movie_tags, f, ensure_ascii=False)

    # ----- meta.json -----
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump({"k": K, "n_movies": n, "lambda_reg_default": 0.1,
                   "source": "mock", "mock": True}, f)

    # ----- artefactos de usuario (mapa de afinidades) -----
    make_mock_users(Q, movie_ids)

    print(f"Artefactos mock generados en '{OUT}/': {n} películas, k={K}")


N_MOCK_USERS = 600


def make_mock_users(Q, movie_ids):
    """Perfiles de usuario sintéticos con el MISMO formato que
    export_user_artifacts(): U alineada con user_ids, conteos, varianza
    por factor e índice CSR de ratings positivos (>= 4.0) cuyas columnas
    son índices de filas de Q. Cada usuario 've' un subconjunto del
    catálogo y califica según su afinidad latente + ruido, igual que
    haría un usuario real de MovieLens."""
    r = np.random.default_rng(77)
    n_movies = Q.shape[0]
    Qf = Q.astype(np.float64)

    U = np.zeros((N_MOCK_USERS, K), dtype=np.float32)
    counts = np.zeros(N_MOCK_USERS, dtype=np.int32)
    indptr = [0]
    cols_all, rx2_all = [], []

    for u in range(N_MOCK_USERS):
        # gusto = mezcla de 2-4 películas semilla (equivale a un usuario
        # con un núcleo de preferencias) + ruido
        seeds = r.choice(n_movies, size=int(r.integers(2, 5)), replace=False)
        p = Qf[seeds].mean(axis=0) + r.normal(0, 0.12, K)
        U[u] = p.astype(np.float32)

        seen = r.choice(n_movies, size=int(r.integers(18, 60)), replace=False)
        s = Qf[seen] @ p
        lo, hi = s.min(), s.max()
        base = 0.5 + 4.5 * (s - lo) / ((hi - lo) or 1.0)
        noise = r.normal(0, 0.45, seen.size)
        rat = np.clip(np.round((base + noise) * 2) / 2, 0.5, 5.0)
        counts[u] = seen.size

        pos = seen[rat >= 4.0]
        pos_r = rat[rat >= 4.0]
        order = np.argsort(pos)                      # columnas ordenadas
        cols_all.append(pos[order].astype(np.int32))
        rx2_all.append(np.rint(pos_r[order] * 2).astype(np.int8))
        indptr.append(indptr[-1] + pos.size)

    user_ids = np.arange(100001, 100001 + N_MOCK_USERS, dtype=np.int64)
    factor_var = U.var(axis=0).astype(np.float32)

    np.savez_compressed(
        os.path.join(OUT, "user_factors.npz"),
        U=U, user_ids=user_ids, rating_counts=counts, factor_var=factor_var,
    )
    np.save(os.path.join(OUT, "positive_indptr.npy"),
            np.array(indptr, dtype=np.int64))
    np.save(os.path.join(OUT, "positive_movie_cols.npy"),
            np.concatenate(cols_all).astype(np.int32))
    np.save(os.path.join(OUT, "positive_rating_x2.npy"),
            np.concatenate(rx2_all).astype(np.int8))
    print(f"  artefactos de usuario mock: {N_MOCK_USERS} perfiles, "
          f"{indptr[-1]} ratings positivos")


if __name__ == "__main__":
    main()
