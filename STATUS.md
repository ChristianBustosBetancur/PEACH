# Estado de PEACH

## 20 de diciembre de 2026

- Frontend modular en TypeScript y Vite. Portada con Three.js, selección y calificación, géneros, rollos, carnet, perfiles, evidencia social y mapa SVG adaptados a escritorio y móvil.
- **Demostración comprobada.** Pasaron la comprobación de tipos, la compilación de Vite, las pruebas de frontend y las 21 comprobaciones del backend. Las pruebas automatizadas del frontend usan la demo autónoma. En Chrome a 1440 y 390 px se comprobó también el flujo integrado con FastAPI y los artefactos sintéticos de 147 películas, 600 perfiles y 4.878 notas positivas, incluidas la navegación del mapa y las descargas del carnet y del dossier.
- Umbrales documentados y comprobados: 3 en el onboarding personalizado, 5 en el mapa y mínimo histórico de 1 para la API SVD.
- Las fórmulas y la evaluación académica se conservan en los notebooks. Las comprobaciones del backend reconstruyen el ranking ridge, la afinidad normalizada, los perfiles y el soporte social a partir de los artefactos cargados.
- Diez ediciones coleccionables del carnet, con arte WebP local, asignación inicial estable por nombre y exportación PNG desde el mismo lienzo de la vista. Las explicaciones matemáticas de la interfaz se concentran en **El método**.
- Portal y mapa cinéticos aprobados. La navegación local admite arrastre, zoom anclado al cursor, pinza y restablecimiento, además del teclado y la lista de nodos. Los trazos personalizados y el respaldo observado conservan su significado. Comprobado en escritorio y móvil con FastAPI y los artefactos de demostración.
- El dossier reúne tres ediciones seleccionables con vista previa por página, póster PNG y PDF A4 horizontal. La composición usa los datos del rollo de FastAPI y anonimiza a los vecinos. El PDF conserva texto y trazos vectoriales y separa el arte de fondo de las relaciones. El carnet y sus controles aparecen junto al portal antes del índice de películas.
- Evolución visual y cinética aprobada en `codex/carnets-coleccionables`. Las salas usan arte modular SVG. La calificación muestra el progreso real y el revelado acompaña la espera del recomendador. Los descubrimientos distinguen el respaldo observado con marcas por vecino. Las animaciones respetan la preferencia de movimiento reducido.

## Pendiente

- **MovieLens 32M completo.** Exportar los artefactos compatibles de películas y usuarios y repetir la validación web de extremo a extremo, incluidos el ranking, el Mapa de Afinidades y el dossier. La evaluación académica de los notebooks y las pruebas con datos sintéticos se registran por separado.
- Validar en un preview autorizado de Vercel el tamaño del paquete completo, la memoria de arranque, la promoción del frontend a CDN y las latencias de recomendación y mapa.
- Vite advierte que el módulo Three.js y el generador PDF superan 500 kB antes de compresión. Se cargan por separado y el PDF solo al solicitar su descarga.

Consulta el [README](README.md) para arrancar y la [arquitectura](docs/ARQUITECTURA.md) para preparar la publicación.
