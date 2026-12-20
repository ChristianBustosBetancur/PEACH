# Estado de PEACH

## 20 de diciembre de 2026

- Frontend modular en TypeScript y Vite. Portada con Three.js, selección y calificación, géneros, rollos, carnet, perfiles, evidencia social y mapa SVG adaptados a escritorio y móvil.
- FastAPI y NumPy sirven los artefactos sintéticos versionados. Los tests de navegador verifican la demo autónoma. La integración local comprobó también la app contra FastAPI con 147 películas, 600 perfiles y 4.878 notas positivas sintéticas.
- Umbrales documentados y comprobados: 3 en el onboarding personalizado, 5 en el mapa y mínimo histórico de 1 para la API SVD.
- Las fórmulas y evaluación académica se conservan en los notebooks. Pasaron 21 comprobaciones del backend, incluidas la reconstrucción independiente del ranking ridge, la afinidad normalizada, los perfiles y el soporte social a partir de los artefactos cargados.

## Pendiente

- Exportar o conseguir el conjunto real versionado de MovieLens 32M y repetir el flujo, incluidos los artefactos de usuarios. La validación de esta rama cubre los artefactos de demostración.
- Validar en un preview autorizado de Vercel el tamaño del paquete completo, la memoria de arranque, la promoción del frontend a CDN y las latencias de recomendación y mapa.
- La escena Three.js es de carga diferida. Vite advierte que su chunk supera 500 kB antes de compresión. El chunk de la interfaz y el modo demo son independientes.

Consulta el [README](README.md) para arrancar y la [arquitectura](docs/ARQUITECTURA.md) para preparar la publicación.
