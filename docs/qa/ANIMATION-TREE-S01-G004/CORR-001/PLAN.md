# CORR-001 — Gate integral

Gate autorizado en CA-008 (232 disposiciones, R01–R40). CA-007 permanece vigente. Candidato G004 verificado por inventario y SHA-256; equivalencia con instalación local no acreditada.

## Auditoría
- Los dos editores usan `useGraphCanvas` pero `beginPan` acepta arrastre de fondo. La selección simple, hit targets SVG y gestos de cable viven en sus consumidores.
- FSMRG: `multiselect.js`, `transitions.js`, `fsm_canvas.js`, `notes.js`: selección por intersección en coordenadas de grafo, hit stroke amplio, puntos de control y transacciones, contención de grupos.
- RGDLG: `edges.js`, `canvas.js`: separación de puerto y conexión, coordenadas de puerto y selección de cable.
- Scriptorium: `app.js`: selección aditiva, extremos de conexiones y confirmación de gesto.
- Adaptar mecanismos propios, no copiar dependencias ni código externo; no se han identificado licencias independientes en referencias.
- `normalizeBlendTree` es autoridad de topología y persistencia; `graph-canvas` y `graph-annotations` son autoridades editoriales a extender. Evitar reinicios de preview por cambios exclusivamente visuales.
- Entorno Node 22.16, npm 10.9; dependencias no disponibles en candidato. QA funcional requiere Vue, Three y Electron productivos.

## Alcance
Autoría en ambas vistas, selección, menús, reconexión, recorridos, anotaciones, búsqueda, historial y QA. Preservar CA-007, Post Processing y consumidores. Sin cambiar evaluador de animaciones ni introducir capas, migradores o dependencias.

## QA
Reutilizar perfil animation-tree. Probar normalización, edición transaccional, coordenadas, selección, copia y eliminación; ampliar fixture Electron para interacciones reales. Estado de aprobación abierto.
