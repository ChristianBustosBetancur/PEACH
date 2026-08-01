# Peach — Tu identidad cinéfila, calculada

Interfaz web para el sistema de recomendación SVD sobre MovieLens 32M.
Peach comprime 32M de calificaciones con una SVD truncada a k = 50 dimensiones
latentes y resuelve tu perfil en tiempo real con un ridge (nunca reentrena).

## Correr en 3 comandos

```bash
pip install fastapi uvicorn numpy
python make_mock_data.py          # artefactos de ejemplo (147 películas)
uvicorn app:app --reload          # abre http://localhost:8000
```

El frontend también funciona **sin backend**: abre `static/index.html` directo
en el navegador y entra en "modo demo" (mismo flujo, catálogo mock embebido,
ridge resuelto en JavaScript). Útil para mostrar la interfaz sin instalar nada.

## Stack elegido y por qué

- **Backend: FastAPI + NumPy.** El modelo ya vive en Python; reimplementarlo en
  otro lenguaje sería duplicar la lógica validada del notebook. FastAPI carga
  los artefactos una vez al arrancar y la única operación en línea es el ridge:
  un sistema 50×50 (`np.linalg.solve`) más un producto `Q @ p` — sub-milisegundo
  incluso con 84k películas. Validación de entrada gratis vía Pydantic.
- **Frontend: HTML/CSS/JS vanilla en un solo archivo, servido por FastAPI.**
  Sin build, sin Node, sin dependencias: un flujo de asistente con 6 escenas no
  necesita React. Un solo proceso sirve API + interfaz, que es exactamente lo
  que quieres para una demo o una defensa oral.
- **Servido del modelo: artefactos precomputados** (ver abajo). La SVD sobre
  32M de ratings es un proceso offline que corre una vez en el notebook; la app
  jamás reentrena, ni en el servidor ni en el navegador.

## Arquitectura

```
NOTEBOOK (offline, 1 vez)                APP (en línea, tiempo real)
─────────────────────────                ───────────────────────────
limpieza → csr_matrix →                  FastAPI carga artifacts/ en RAM
svds(R, k=50) → Q                   ┌──► ridge (QᵤᵀQᵤ+λI)p = Qᵤᵀr  [50×50]
        │                           │    scores = Q·p → ranking → afinidad %
        ▼                           │
export_artifacts.py ── artifacts/ ──┘    static/index.html (6 escenas)
```

### Artefactos (formato y tamaño con MovieLens 32M real)

| Archivo           | Contenido                                        | Tamaño aprox. |
|-------------------|--------------------------------------------------|---------------|
| `q_matrix.npz`    | `Q` float32 (84,432 × 50) + `movie_ids` int64    | ~17 MB        |
| `movies.json`     | título, géneros, n_ratings, avg_rating (columnar)| ~7 MB         |
| `movie_tags.json` | top-8 tags por película (identidad cinéfila)     | ~4 MB         |
| `meta.json`       | k, n_movies, λ por defecto, fuente               | <1 KB         |

Total ≈ **28 MB** — cabe en memoria sin problema.

## API

### `GET /api/config`
```json
{ "genres": ["Action", "..."], "k": 50, "n_movies": 84432,
  "max_genres": 5, "page_size": 10, "max_rounds": 3, "mock": false }
```

### `GET /api/onboarding/movies?offset=0&limit=10&seed=123456`
Bloques de la cartelera de populares (pool top-200 por n_ratings, como en el
notebook), barajada con un `seed` estable por sesión para que la paginación
sea consistente.
```json
{ "movies": [ { "movieId": 1, "title": "...", "genres": "A|B",
               "n_ratings": 102929, "avg_rating": 4.4 } ],
  "offset": 0, "total": 200, "has_more": true }
```

### `POST /api/recommend`
```json
{ "name": "CJ", "mode": "svd",            // "svd" | "genres" | "global"
  "ratings": { "8": 5.0, "9": 4.5 },      // movieId -> 0.5–5.0 (modo svd)
  "genres": ["Sci-Fi", "Thriller"],       // hasta 5
  "n_recommendations": 30,                // ranking completo para las rondas
  "lambda_reg": 0.1 }
```
Respuesta:
```json
{ "identity": { "name": "CJ", "identity": "Explorador de Mundos Futuristas",
                "description": "...", "favorite_genres": ["Sci-Fi"],
                "top_tags": ["dystopia", "space"] },
  "recommendations": [ { "movieId": 7, "title": "...", "genres": "...",
      "score": 4.83, "afinidad_relativa": 97.1,
      "n_ratings": 64144, "avg_rating": 4.2 } ],
  "meta": { "mode": "svd", "k": 50, "lambda_reg": 0.1, "n_total": 30 } }
```
Se devuelve el **ranking completo** (page_size × max_rounds = 30) en una sola
llamada; los "rollos" (rondas) se paginan en el cliente **sin recalcular el
modelo**, igual que `interactive_recommendation_review` del notebook.
Errores: `400` con `detail` si el modo svd llega sin ratings, si un rating
sale de [0.5, 5.0], o si el modo genres llega sin géneros.

### `POST /api/affinity-graph`
Datos del **Mapa de afinidades**: grafo fijo de 16 nodos (tú + 5 vecinos
latentes + las 10 películas del rollo activo). **No recalcula recomendaciones
ni la SVD**: recibe el rollo ya generado, reutiliza `solve_ridge()` para
p_u y busca los vecinos comparando p_u contra las filas reales de **U_k**
(vectorizado + `np.argpartition`, sin bucles sobre los usuarios).
```json
{ "name": "CJ", "ratings": {"8": 5.0, "9": 4.5, "1": 4.0, "3": 3.5, "11": 4.5},
  "roll": [ {"movieId": 7, "rank": 1, "afinidad_relativa": 97.1} ],
  "roll_index": 0, "lambda_reg": 0.1,
  "metric": "cosine",            // o "mahalanobis_diag"
  "neighbor_ids": [87391, 12407],// reusar vecinos al cambiar de rollo
  "top_ids": [7, 12, 40] }       // top-30 vigente, para marcar coincidencias
```
Respuesta: `current_user`, `similar_users` (userId real, `neighbor_rank`,
`metric_value` bruto, `rating_counts`, `matches`, `roll_likes`,
`liked_not_rated`), `movies` (en el orden del rollo, con `score` = q·p_u y
`similar_known`), `edges` (`user-neighbor`, `user-movie`,
`neighbor-movie` solo con ratings observados ≥ 4.0), `metric`,
`metric_label`, `mock` y `n_nodes` (nunca > 16).

Requiere al menos **5 calificaciones** (`400` si no) y los artefactos de
usuario (`503` si faltan). La métrica por defecto se fija en una sola
constante de `app.py`:
```python
AFFINITY_METRIC = "cosine"      # o "mahalanobis_diag"
```

## Artefactos de usuario (opcionales)
El recomendador funciona sin ellos; solo el mapa queda deshabilitado y la
interfaz lo explica. Se exportan desde el notebook con
`export_user_artifacts(...)` (ver `notebook_cells.md`):

| archivo | contenido |
|---|---|
| `user_factors.npz` | `U` float32, `user_ids` int64, `rating_counts` int32, `factor_var` float32 |
| `positive_indptr.npy` | int64, índice CSR alineado con las filas de U |
| `positive_movie_cols.npy` | int32, **columnas de Q** (no movieId) |
| `positive_rating_x2.npy` | int8, `round(rating*2)` — solo ratings ≥ 4.0 |

Los tres `.npy` se abren con *memory mapping*: solo se leen las rebanadas de
los 5 vecinos elegidos. `python make_mock_data.py` genera versiones mock de
todos ellos.

## Conectar tu dataset real de MovieLens 32M

1. En tu notebook (Colab), después de la celda donde construyes `Q` y
   `movie_map`, sube `export_artifacts.py` y ejecuta:
   ```python
   from export_artifacts import export_artifacts
   export_artifacts(Q=Q, movie_map=movie_map, movies_clean=movies_clean,
                    ratings_clean=ratings_clean, tags_clean=tags_clean,
                    out_dir="artifacts")
   ```
2. Descarga la carpeta `artifacts/` (~28 MB; en Colab:
   `!zip -r artifacts.zip artifacts` y descargar desde el panel de archivos).
3. Reemplaza la carpeta `artifacts/` junto a `app.py` (borra la mock).
4. `uvicorn app:app` — al arrancar verás
   `Modelo cargado: 84432 películas, k=50, fuente=MovieLens 32M`
   y la etiqueta "modo demo" desaparece de la interfaz.

Nada más cambia: el formato de los artefactos mock y reales es idéntico, y el
frontend es agnóstico al tamaño del catálogo.

## Decisiones de diseño (resumen)

- **Concepto: la sala de proyección.** Oscuridad violeta (no negro neutro),
  luz de tungsteno del proyector como acento (`#F5B841`) y el espacio latente
  como capa matemática en violeta (`#8F7BF5`). Grano de película sutil sobre
  toda la interfaz; tipografía: Instrument Serif (display), Hanken Grotesk
  (cuerpo), Spline Sans Mono (datos y anotaciones matemáticas).
- **Firma visual — el espectro latente.** La afinidad relativa no es una barra
  plana: cada película muestra una señal de 24 barras (alturas deterministas
  por `movieId`) que se ilumina de izquierda a derecha según su porcentaje,
  como intensidad de señal en el espacio latente.
- **Rondas = rollos.** Los bloques de 10 se presentan como "Rollo 1/2/3", con
  la nota explícita de que avanzar no recalcula el modelo.
- **Identidad cinéfila = carnet de proyección.** Resultado tipo test de
  personalidad en formato ticket (banda perforada, sellos de géneros y tags,
  número de serie con k y λ), descargable como PNG para compartir.
- **La matemática es parte de la interfaz**: el hero muestra `R ≈ U·Σ·Vᵀ` y el
  ridge; la pantalla de "revelado" narra los pasos reales del cálculo.
- Accesible: navegable por teclado, foco visible, `prefers-reduced-motion`.

## Estructura

```
peach/
├── app.py               # backend FastAPI
├── export_artifacts.py  # exportador (correr en el notebook, 1 vez)
├── make_mock_data.py    # artefactos de ejemplo para la demo
├── requirements.txt
├── static/index.html    # frontend completo (con modo demo embebido)
└── artifacts/           # generado (mock o real)
```
