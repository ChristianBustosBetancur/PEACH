"""Verificación independiente de las fórmulas nuevas de /api/affinity-graph.

    w_x(g) = Σ_{i positiva, g∈G_i} (r_xi-3)/|G_i|      P_x(g)=100·w/Σw
    alpha_v = max(cos,0) | 1/(1+d_M)     phi(r)=(r-3)/2
    S_social = Σ alpha_v_norm · phi(r_vi)

Se recalcula todo a mano desde los artefactos y se compara con la respuesta.
"""
import numpy as np
from fastapi.testclient import TestClient
from server import api as A

SKIP = ("(no genres listed)", "IMAX")
ok = [0, 0]


def check(cond, msg):
    ok[1] += 1
    if cond:
        ok[0] += 1
        print("ok ·", msg)
    else:
        print("FALLO:", msg)


def taste(pairs, meta):
    w = {}
    for mid, r in pairs:
        gs = [g for g in meta[mid]["genres"].split("|") if g not in SKIP]
        if not gs or r - 3 <= 0:
            continue
        for g in gs:
            w[g] = w.get(g, 0.0) + (r - 3.0) / len(gs)
    tot = sum(w.values())
    return {g: 100 * v / tot for g, v in w.items()} if tot else {}


with TestClient(A.app) as c:
    M, U = A.MODEL, A.USERS
    cfg = c.get("/api/config").json()
    check(cfg["min_onboarding_ratings"] == 3 and cfg["affinity_map"]["min_ratings"] == 5,
          "el contrato distingue incorporación (3) y mapa (5)")
    ob = c.get("/api/onboarding/movies?offset=0&limit=10&seed=11").json()["movies"]
    R = {str(ob[i]["movieId"]): [5, 4.5, 4, 4.5, 3, 4, 5, 3.5, 4.5, 2][i]
         for i in range(10)}
    rec = c.post("/api/recommend", json={"name": "CJ", "mode": "svd",
                 "ratings": R, "n_recommendations": 30}).json()["recommendations"]
    top = [{"movieId": r["movieId"], "rank": i + 1,
            "afinidad_relativa": r["afinidad_relativa"]} for i, r in enumerate(rec)]
    body = {"name": "CJ", "ratings": R, "roll": top[:10], "roll_index": 0,
            "top": top, "top_ids": [t["movieId"] for t in top]}
    d = c.post("/api/affinity-graph", json=body).json()

    # Comparar la solución ridge con una formulación aumentada por mínimos cuadrados.
    q = M.Q.astype(np.float64)
    seen = [M.movie_id_to_col[int(mid)] for mid in R]
    design = np.vstack((q[seen], np.sqrt(0.1) * np.eye(M.k)))
    rhs = np.r_[list(R.values()), np.zeros(M.k)]
    p = np.linalg.lstsq(design, rhs, rcond=None)[0]
    scores = q @ p
    eligible = np.setdiff1d(np.arange(len(q)), seen)
    sorted_cols = sorted(eligible, key=lambda col: scores[col], reverse=True)
    hi, lo = scores[sorted_cols[0]], scores[sorted_cols[-1]]
    check([r["movieId"] for r in rec] == [int(M.movie_ids[i]) for i in sorted_cols[:30]],
          "ranking de 30 por q·p a partir del sistema aumentado")
    check(all(abs(row["score"] - scores[col]) <= .00501 and
              abs(row["afinidad_relativa"] - 100 * (scores[col] - lo) / (hi - lo)) <= .05001
              for row, col in zip(rec, sorted_cols[:30])),
          "scores y afinidad min–max usan todo el catálogo candidato")
    one = dict(list(R.items())[:1])
    four = dict(list(R.items())[:4])
    check(c.post("/api/recommend", json={"mode": "svd", "ratings": one}).status_code == 200,
          "/api/recommend conserva compatibilidad con una calificación")
    check(c.post("/api/recommend", json={"mode": "svd", "ratings": {}}).status_code == 400 and
          c.post("/api/affinity-graph", json={**body, "ratings": four}).status_code == 400,
          "sin notas se rechaza SVD y con cuatro notas se rechaza el mapa")

    # --- perfil de gustos del usuario ---
    mine = taste([(int(k), v) for k, v in R.items() if v >= 4.0], M.meta)
    got = {t["genre"]: t["weight"] for t in d["current_user"]["taste_profile"]}
    check(set(mine) == set(got) and all(abs(mine[g] - got[g]) < 0.06 for g in mine),
          "perfil del usuario reproduce w(g)=Σ(r-3)/|G_i| normalizado")
    check(abs(sum(got.values()) - 100) < 0.6,
          f"la distribución completa suma 100 ({sum(got.values()):.1f})")

    # --- perfil de cada vecino desde el índice CSR ---
    allow = True
    for u in d["similar_users"]:
        row = U.row_of_user[u["userId"]]
        cols, rats = U.positives(row)
        pairs = [(M.col_to_movie_id[int(cc)], float(rr)) for cc, rr in zip(cols, rats)]
        exp = taste(pairs, M.meta)
        gotu = {t["genre"]: t["weight"] for t in u["taste_profile"]}
        if set(exp) != set(gotu) or any(abs(exp[g] - gotu[g]) > 0.06 for g in exp):
            allow = False
        # nada inventado: todo rating mostrado existe en el índice
        obs = dict(pairs)
        for x in u["shared_positive_movies"]:
            allow &= obs.get(x["movieId"]) == x["their_rating"] and x["their_rating"] >= 4
        for x in u["roll_positive_movies"] + u["unseen_positive_movies"] + \
                u["supported_recommendations"]:
            allow &= obs.get(x["movieId"]) == x["rating"]
    check(allow, "perfiles y ratings de los 5 vecinos salen del índice CSR real")

    # --- soporte social ---
    metric = d["metric"]
    al = [max(u["metric_value"], 0.0) if metric == "cosine"
          else 1.0 / (1.0 + max(0.0, u["metric_value"])) for u in d["similar_users"]]
    s = sum(al) or 1.0
    al = [a / s for a in al]
    rated_ids = {int(k) for k in R}
    exp_sup = {}
    for u, a in zip(d["similar_users"], al):
        row = U.row_of_user[u["userId"]]
        cols, rats = U.positives(row)
        for cc, rr in zip(cols, rats):
            mid = M.col_to_movie_id[int(cc)]
            if mid in rated_ids:
                continue
            e = exp_sup.setdefault(mid, [0.0, []])
            e[0] += a * ((float(rr) - 3.0) / 2.0)
            e[1].append(float(rr))
    sd = d["social_discoveries"]
    check(all(abs(exp_sup[x["movieId"]][0] - x["support_score"]) < 5e-4 for x in sd),
          "S_social reproduce Σ alpha_norm·phi(r)")
    check(all(x["support_count"] == len(exp_sup[x["movieId"]][1]) for x in sd),
          "support_count coincide con los ratings observados")
    check(all(abs(x["neighbor_avg_rating"] -
                  np.mean(exp_sup[x["movieId"]][1])) < 0.01 for x in sd),
          "nota media de los vecinos correcta")
    check(all(x["movieId"] not in rated_ids for x in sd),
          "D_u excluye O_u (todo lo calificado por el usuario)")
    key = lambda x: (-x["support_count"], -x["support_score"], -x["user_score"],
                     -x["n_ratings"], x["movieId"])
    check(sd == sorted(sd, key=key), "orden determinista de los descubrimientos")
    check(len(sd) <= 10 and all(x["support_count"] >= 1 for x in sd),
          f"≤10 candidatos, todos con respaldo ({len(sd)})")

    # --- user_score = q·p_u, sin recalcular el ranking ---
    p_u = A.solve_ridge({int(k): v for k, v in R.items()}, 0.1)
    good = all(abs(float(M.Q[M.movie_id_to_col[x["movieId"]]] @ p_u) - x["user_score"])
               < 0.011 for x in sd)
    check(good, "user_score = q·p_u (mismo modelo, sin nuevo ranking)")
    rec2 = c.post("/api/recommend", json={"name": "CJ", "mode": "svd",
                  "ratings": R, "n_recommendations": 30}).json()["recommendations"]
    check([r["movieId"] for r in rec2] == [r["movieId"] for r in rec],
          "Rec_30(u) intacto tras llamar al mapa")

    # --- taste_matches ---
    top5 = [t["genre"] for t in d["current_user"]["taste_profile"][:5]]
    check(all(all(t["genre"] in top5 for t in m["taste_matches"]) for m in d["movies"]),
          "taste_matches solo usa los 5 géneros de mayor peso")

    # --- determinismo y nodos ---
    check(c.post("/api/affinity-graph", json=body).json() == d, "respuesta determinista")
    check(d["n_nodes"] == 16 and len(d["similar_users"]) == 5 and len(d["movies"]) == 10,
          "16 nodos: 1 + 5 + 10")

    # --- respaldo sin calificaciones positivas ---
    R2 = {str(ob[i]["movieId"]): [3.5, 3, 2, 3.5, 3][i] for i in range(5)}
    d2 = c.post("/api/affinity-graph", json={**body, "ratings": R2}).json()
    check(d2["current_user"]["taste_profile_source"] == "top_recommendations" and
          d2["current_user"]["taste_profile"],
          "sin ratings ≥4.0 el perfil se estima desde el top 30 y se etiqueta")
    check(all(len(u["shared_positive_movies"]) == 0 for u in d2["similar_users"]),
          "sin positivas propias no se inventan coincidencias")

print(f"\n{ok[0]}/{ok[1]} comprobaciones del backend")
raise SystemExit(0 if ok[0] == ok[1] else 1)
