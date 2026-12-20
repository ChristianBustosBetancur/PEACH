# Modelo y reproducibilidad

## Fundamento matemático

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

## Mapa de Afinidades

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

El mapa no modifica el ranking ni funciona como un segundo recomendador. Su objetivo es mostrar qué relaciones latentes y qué calificaciones reales acompañan cada recomendación.

---

## Conjunto de datos

PEACH utiliza el conjunto de datos **MovieLens 32M**.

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

## Evaluación experimental

La evaluación del modelo utiliza una separación completa por usuarios:

- 70 % de los usuarios para entrenamiento.
- 30 % de los usuarios para prueba.
- Cinco calificaciones reveladas por cada usuario evaluado.
- Las demás calificaciones permanecen ocultas.
- Una película oculta se considera relevante cuando su rating es mayor o igual que 4,0.
- El ranking evaluado contiene diez recomendaciones.

Los usuarios de prueba están completamente excluidos de la construcción de la SVD, evitando fuga de información.

PEACH se compara con un baseline no personalizado que recomienda las películas con mayor número de valoraciones positivas dentro del conjunto de entrenamiento.

### Métricas utilizadas

- **HitRate@10:** proporción de usuarios para los que se recuperó al menos una película relevante.
- **Recall@10:** proporción de películas positivas ocultas que fueron recuperadas.
- **Precision@10:** proporción de las diez recomendaciones que resultaron relevantes.
- **NDCG@10:** calidad del ranking considerando también la posición de los aciertos.
- **Cobertura:** proporción del catálogo que aparece en las recomendaciones.

---

## Reproducir y exportar

1. Obtén MovieLens 32M de GroupLens. El notebook principal es [PEACHSistemaRecomendacion.ipynb](../notebooks/PEACHSistemaRecomendacion.ipynb). Ejecuta las celdas en orden con las fuentes del conjunto de datos. Los otros notebooks conservan experimentos y salidas.
2. Coloca [export_artifacts.py](../peach/training/export_artifacts.py) en el entorno del notebook. Tras construir la SVD y los índices, usa `export_artifacts` con `Q`, `movie_map`, `movies_clean`, `ratings_clean` y `tags_clean`. Para el mapa ejecuta también `export_user_artifacts` con `U`, `user_map`, `ratings_clean` y `movie_map`. Las firmas y el formato están en el exportador.
3. Exporta ambos grupos desde la misma ejecución y conserva su versión y resultado experimental. Los índices del mapa dependen de la correspondencia exacta entre usuarios, columnas de `Q` y calificaciones positivas.
4. Copia el conjunto completo a `peach/artifacts-real/` y configura `PEACH_ARTIFACTS` con la ruta absoluta. Verifica `mock: false` y `affinity_map.available: true` en `/api/config` para una ejecución con datos reales y mapa habilitado. Conserva los artefactos de demo versionados para probar esta rama.
5. Antes de distribuir el dataset o sus transformaciones, revisa las condiciones de atribución, redistribución y uso comercial de [MovieLens 32M](https://files.grouplens.org/datasets/movielens/ml-32m-README.html).
