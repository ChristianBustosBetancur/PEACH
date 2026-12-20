# 🍑 PEACH

**PEACH** es un sistema de recomendación de películas basado en álgebra lineal numérica. Utiliza descomposición en valores singulares truncada (**SVD**) y mínimos cuadrados regularizados para construir el perfil latente de un usuario nuevo a partir de las películas que ha calificado.

A partir de este perfil, PEACH genera recomendaciones personalizadas, construye una identidad cinéfila, identifica usuarios con gustos similares y presenta un **Mapa de Afinidades** con evidencia social basada en las calificaciones del conjunto de datos utilizado.

El modelo se desarrolló en Python con [MovieLens 32M](https://grouplens.org/datasets/movielens/32m/). La aplicación web usa **TypeScript, Vite y Three.js** en el frontend y **FastAPI y NumPy** para la inferencia.

---

## 🎬 ¿Cómo funciona?

1. El usuario califica al menos **tres películas** que haya visto para obtener un ranking personalizado.
2. Las películas se representan en un espacio latente obtenido mediante SVD truncada.
3. Se estima el perfil latente del usuario mediante mínimos cuadrados regularizados.
4. El sistema calcula la afinidad del usuario con las películas del catálogo.
5. Se excluyen las películas que el usuario ya calificó.
6. Se genera un ranking personalizado de hasta 30 recomendaciones.
7. Las recomendaciones se presentan en grupos o *rollos* de diez películas.
8. Se construyen una identidad cinéfila y un perfil de gustos.
9. Con **cinco calificaciones**, se habilita la búsqueda de los cinco usuarios más cercanos en el espacio latente.
10. El Mapa de Afinidades relaciona al usuario, sus vecinos y las películas recomendadas.

---

## 🧮 Fundamento matemático

Sea $R$ la matriz dispersa usuario–película. La SVD truncada permite aproximarla mediante:

```math
R \approx U_k \Sigma_k V_k^{\top}
```

La representación latente de las películas se define como:
```math
Q = \left(\Sigma_k V_k^{\top}\right)^{\top}
```

Para un usuario nuevo que ha calificado las películas del conjunto $\Omega_u$, su perfil latente se estima resolviendo:

```math
p_u =
\underset{p}{\mathrm{arg\,min}}
\left(
\|Q_{\Omega_u}p-r_{\Omega_u}\|_2^2
+
\lambda\|p\|_2^2
\right)
```

Para $\lambda>0$, la regularización de Tikhonov garantiza una solución única y mejora la estabilidad numérica cuando el usuario dispone de pocas calificaciones.

Las películas se ordenan a partir de:

```math
\mathrm{scores}=Qp_u
```

Estos *scores* se utilizan únicamente para construir el ranking. No representan probabilidades ni calificaciones en la escala original de MovieLens.

---

## ✨ Funcionalidades principales

- 🎯 Recomendaciones personalizadas.
- 👤 Incorporación de usuarios con tres calificaciones para el ranking y cinco para el mapa.
- 🎞️ Ranking de hasta 30 películas.
- 🎲 Presentación de recomendaciones en rollos de diez.
- 🪪 Identidad cinéfila con diez ediciones coleccionables del carnet y descarga en PNG.
- 📊 Perfil de gustos por géneros.
- 🤝 Búsqueda de usuarios afines.
- ⭐ Evidencia social basada en las calificaciones registradas por los usuarios afines.
- 🔎 Descubrimientos sociales.
- 🕸️ Mapa de Afinidades interactivo, con arrastre, zoom y navegación por teclado.
- 📖 Dossier de afinidades en tres ediciones, con vista previa, póster PNG y PDF A4.

---

## 🕸️ Mapa de Afinidades

El Mapa de Afinidades es una capa explicativa construida sobre el mismo espacio latente utilizado para generar las recomendaciones.

Se representa mediante un grafo heterogéneo ponderado con tres tipos de nodos:

- 👤 el usuario actual;
- 👥 los cinco usuarios más afines;
- 🎬 las diez películas del rollo seleccionado.

También contiene tres tipos de conexiones:

- usuario actual–usuario afín;
- usuario actual–película recomendada;
- usuario afín–película valorada positivamente.

La afinidad entre usuarios se calcula mediante similitud coseno:

```math
s_{\cos}(u,v)
=
\frac{p_u^{\top}p_v}
{\|p_u\|_2\|p_v\|_2}
```

Un valor mayor representa una mayor cercanía entre los perfiles latentes.

El código también incluye una distancia de Mahalanobis diagonal como métrica alternativa. En este caso, una distancia menor representa una mayor afinidad. La ejecución documentada del proyecto utiliza similitud coseno.

El mapa no modifica el ranking ni funciona como un segundo recomendador. Su objetivo es mostrar qué relaciones latentes y qué valoraciones registradas acompañan cada recomendación.

Desde el mapa puedes abrir el dossier del rollo activo y elegir entre **Kinetic Archive**, **Printed Connections** y **Chromatic Signal**. El póster reúne el mapa completo y las recomendaciones. El PDF añade la comparación de perfiles, la matriz de notas observadas y las coincidencias de género y de películas. Los vecinos se identifican por su posición dentro del mapa.

---

## 💾 Conjunto de datos

Para el entrenamiento y la evaluación académica se utilizó **MovieLens 32M**.

Después del proceso de limpieza se obtuvieron:

| Elemento | Cantidad |
|---|---:|
| Usuarios | 200 948 |
| Calificaciones válidas | 32 000 204 |
| Películas con al menos una calificación | 84 432 |
| Películas en el catálogo | 87 585 |
| Densidad de la matriz | 0,189 % |

La matriz usuario–película contiene más de 16 mil millones de posiciones posibles, pero solo cerca de 32 millones de valores observados. Por esta razón, se almacena mediante una representación dispersa.

---

## 📈 Evaluación experimental

La evaluación del modelo utiliza una separación completa por usuarios:

- 70 % de los usuarios para entrenamiento.
- 30 % de los usuarios para prueba.
- Cinco calificaciones reveladas por cada usuario evaluado.
- Las demás calificaciones permanecen ocultas.
- Una película oculta se considera relevante cuando su rating es mayor o igual que 4,0.
- El ranking evaluado contiene diez recomendaciones.

Los usuarios de prueba están completamente excluidos de la construcción de la SVD, evitando fuga de información.

PEACH se compara con un baseline no personalizado que recomienda las películas con mayor número de valoraciones positivas dentro del conjunto de entrenamiento.

### 📊 Métricas utilizadas

- **HitRate@10:** proporción de usuarios para los que se recuperó al menos una película relevante.
- **Recall@10:** proporción de películas positivas ocultas que fueron recuperadas.
- **Precision@10:** proporción de las diez recomendaciones que resultaron relevantes.
- **NDCG@10:** calidad del ranking considerando también la posición de los aciertos.
- **Cobertura:** proporción del catálogo que aparece en las recomendaciones.

---

## ▶️ Ejecución

### 💻 Aplicación web

Con **Node.js 24** y **Python 3.12**, ejecuta desde la raíz del repositorio:

```bash
cd peach
npm ci
python -m venv .venv
```

Activa el entorno virtual con `.\.venv\Scripts\Activate.ps1` en PowerShell o con `source .venv/bin/activate` en macOS y Linux. Instala los requisitos:

```bash
python -m pip install -r requirements.txt
```

Desde `peach/`, inicia cada proceso en una terminal distinta. Usa el entorno virtual para FastAPI.

```bash
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload --reload-dir server
```

```bash
npm run dev
```

Abre [http://127.0.0.1:5173](http://127.0.0.1:5173). La ruta [`/?demo=1`](http://127.0.0.1:5173/?demo=1) permite explorar la demo sin iniciar FastAPI.

### 📓 Reproducción académica

El [notebook principal](notebooks/PEACHSistemaRecomendacion.ipynb) puede ejecutarse en Google Colab o Jupyter. Carga `movies.csv`, `ratings.csv` y `tags.csv` de MovieLens 32M y ejecuta las celdas en orden. Consulta la [guía del modelo](docs/MODELO.md) para exportar los artefactos.

### 🚦 Estado actual

- **Demostración comprobada.** Se verificó el flujo de escritorio y móvil con FastAPI y los artefactos sintéticos versionados de 147 películas y 600 perfiles. La interfaz los identifica como **Datos de demostración**. La comprobación incluye el mapa, el carnet y las exportaciones PNG y PDF de las tres ediciones del dossier.
- **MovieLens 32M.** La evaluación académica se conserva en los notebooks. Queda pendiente validar la aplicación web de extremo a extremo con los artefactos completos de MovieLens 32M, incluidos los del Mapa de Afinidades.

Consulta el [estado del proyecto](STATUS.md) y la [arquitectura](docs/ARQUITECTURA.md) para los detalles de implementación y publicación.
