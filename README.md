# PEACH — El cine a tu manera

Recomendador de películas con SVD truncada y mínimos cuadrados regularizados. Presenta hasta 30 recomendaciones en rollos de diez, un carnet cinéfilo descargable y un mapa que conecta tu perfil con usuarios afines y sus calificaciones.

La interfaz combina Experimental Cinema y Cinema Playground. La portada usa una escultura de geometría real en Three.js. Los rollos y el mapa usan controles HTML y SVG operables por teclado.

## Ejecutar localmente

Requisitos probados: **Node.js 24** y **Python 3.12**. Ejecuta los comandos desde `peach/`. La primera instalación requiere acceso a npm y PyPI.

```bash
npm ci
python -m venv .venv
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
```

En dos terminales, con el entorno de Python activo para el servidor:

```bash
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload --reload-dir server
npm run dev
```

Abre [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite actualiza la interfaz y reenvía `/api` a FastAPI. El repositorio incluye artefactos sintéticos etiquetados como **Datos de demostración**. Para la demo autónoma en el navegador, usa [http://127.0.0.1:5173/?demo=1](http://127.0.0.1:5173/?demo=1).

## Calificaciones

La interfaz pide **3** notas para obtener el ranking personalizado y **5** para abrir el mapa. Si el primer rollo se generó con tres notas, puedes añadir las dos que faltan conservando las anteriores. La API de recomendación conserva su contrato de al menos **1** nota para el modo SVD. Los modos por géneros y global están disponibles sin calificaciones previas.

## Validar

Desde `peach/`:

```bash
npm run check
npm test
npm run build
python -m pip install -r requirements-test.txt
python -X utf8 -m tests.test_affinity_backend
```

- [Arquitectura y preparación para Vercel](docs/ARQUITECTURA.md)
- [Modelo, evaluación y exportación de MovieLens](docs/MODELO.md)
- [Estado y próximos pasos](STATUS.md)
