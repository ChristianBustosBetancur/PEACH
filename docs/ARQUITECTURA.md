# Arquitectura

```text
notebooks/            Entrenamiento y evaluación reproducibles
peach/
  app.py              Entrada ASGI y entrega del build de Vite
  server/api.py       API, carga e inferencia FastAPI/NumPy
  src/                Presentación, estado y contratos TypeScript
    affinity/         Solicitudes, grafo, fichas y descubrimientos
    dossier/          Composición editorial, vista previa y exportación
    tickets/          Ediciones y composición del carnet
    styles/           Identidad, cartelera, portada y mapa
  training/           Exportador y generador de artefactos de demo
  artifacts/          Artefactos sintéticos versionados
  tests/              Regresión en navegador y comprobación con NumPy
```

## Flujo y contratos

Vite sirve `index.html` e inicia los módulos. `src/flow.ts` controla la incorporación y las peticiones de recomendación. `src/results.ts` pagina el ranking recibido y `src/state.ts` conserva la sesión en memoria. El modo `?demo=1` es optativo y su cliente se carga aparte. Los fallos del servidor muestran un reintento.

La escena Three.js se carga cuando la portada entra en pantalla. El cartel fijo se obtuvo de la misma geometría y permite continuar sin WebGL. Las salas, el portal y el mapa usan SVG y CSS. El mapa ajusta el encuadre mediante su `viewBox` y ofrece un recorrido por teclado y una lista alternativa de nodos.

| Ruta | Propósito |
| --- | --- |
| `GET /api/config` | Catálogo, origen de datos, tamaño de rollo y umbrales. `min_onboarding_ratings` describe la interfaz. |
| `GET /api/onboarding/movies` | Bloque de cartelera con `offset`, `limit` y `seed` estable por sesión. |
| `POST /api/recommend` | Identidad, ranking y metadatos para `svd`, `genres` o `global`. |
| `POST /api/affinity-graph` | Hasta cinco vecinos, películas del rollo, perfiles y respaldo social. Requiere cinco notas válidas y los artefactos de usuarios. |

La API conserva la validación histórica de al menos una nota para SVD. La política de interfaz usa tres para el primer rollo. El mínimo de cinco del mapa es independiente y se anuncia en la configuración. Al refinar el perfil se vuelve a pedir el ranking usando todas las notas. Cambiar de rollo recorre el ranking vigente y reutiliza los vecinos mientras las notas y la métrica se mantengan.

## Publicaciones del usuario

`src/ticket.ts` controla las diez ediciones del carnet. La vista y la descarga PNG usan el mismo lienzo, compuesto con arte WebP local y los datos del perfil.

`src/dossier/` compone cada edición a partir de la respuesta del mapa para el rollo activo. La vista previa SVG, el póster PNG y el PDF comparten la composición. El documento se genera en el navegador con el mapa completo, independientemente del zoom y de la selección. La matriz deriva de las aristas sociales con notas observadas de 4 o más. El PDF usa A4 horizontal, conserva texto seleccionable y trazos vectoriales, y carga su generador solo al pedir la descarga.

## Artefactos

FastAPI carga `q_matrix.npz`, `movies.json`, `movie_tags.json` y `meta.json` al iniciar. El mapa usa también `user_factors.npz`, `positive_indptr.npy`, `positive_movie_cols.npy` y `positive_rating_x2.npy`. Los tres índices `.npy` se leen con mapeo de memoria. Si faltan los artefactos de usuarios, la configuración explica por qué el mapa está desactivado y el ranking sigue disponible. `PEACH_ARTIFACTS` admite un directorio alternativo.

## Preparar Vercel

1. Usa `peach/` como raíz del proyecto y el preset **FastAPI**. `app.py` exporta el ASGI y registra `dist/` con `app.frontend()`. El comando de compilación es `npm run build` y las dependencias Python están fijadas en `requirements.txt`. El build de frontend necesita las dependencias de desarrollo de npm.
2. Usa los datos de demo para un primer preview. Para validar MovieLens, proporciona los ocho artefactos de una exportación compatible en el directorio incluido en el paquete. Mide el paquete real con NumPy. El límite estándar documentado para Python es 500 MB sin comprimir. Los notebooks, pruebas y exportación quedan fuera del runtime.
3. Comprueba con el preview que `/` y sus recursos se sirven correctamente, que `/api/config` devuelve el origen esperado y que el flujo genera un ranking y abre el mapa. Mide memoria, arranque en frío y latencias. Registra esas medidas antes de decidir el entorno de publicación.
4. La rama `codex/modernizacion-peach` tiene los despliegues automáticos desactivados en `vercel.json`. Quita esa regla o utiliza la rama de publicación cuando quieras habilitar el flujo de Vercel.

[Integración FastAPI](https://vercel.com/docs/frameworks/backend/fastapi) · [Límites de Functions](https://vercel.com/docs/functions/limitations)
