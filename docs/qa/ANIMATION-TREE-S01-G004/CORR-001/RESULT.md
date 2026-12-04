# Resultado — AnimationTree G004 CORR-001

**CANDIDATO; QA dirigido ENVIRONMENT; Gate abierto.** No representa la aprobación de las 232 disposiciones ni el cierre de CA-007. Fuente de referencia: candidato G004 parcial, 8366 archivos, SHA-256 098925cc06b603a44db221820c9d88f530c716ce07deb419299732ead99d80e0. No se dispone de comprobación de equivalencia con la instalación actual del usuario.

## Cambios de autoría
- Autoridad de selección y navegación compartida por las dos vistas, extendiendo `graph-canvas.js`. Selección rectangular en espacio de grafo, movimientos colectivos y modificadores; pan con central o Alt+izquierdo. Catálogo contextual común con búsqueda y navegación de teclado. Paneles de parámetros y propiedades laterales redimensionables, buscadores y clips arrastrables.
- Componente SVG común para cables, área de interacción independiente del grosor visible, escala de manipuladores según zoom, selección y eliminación, reconexión con validación antes de confirmar, recorridos editables, estilos y puntos de control. Las transiciones conservan sus propiedades mediante actualización del registro, y las conexiones conservan sus estilos al cambiar origen. La topología sigue bajo `normalizeBlendTree`.
- Selección, anotaciones, agrupación por contención geométrica al inicio del gesto, eliminación por defecto solo del grupo, ajuste y eliminación explícita de grupo y contenido. La copia conserva relaciones internas; referencias externas no se duplican. Los datos editoriales de ramas, cables y anotaciones se normalizan y persisten con el recurso.
- Preview: la clave semántica excluye coordenadas, anotaciones y estilos. Se conserva el evaluador real y se representan las transiciones en curso según su estado. Los valores de preview son temporales. Los dos editores conservan sus reglas semánticas y usan la autoridad de historial existente.
- Adaptación de conceptos de FSMRG, RGDLG y Scriptorium, no incorporación íntegra de sus fuentes ni dependencias. Sin refactor de Shader Graph; se comparte el comportamiento conceptual y se extiende la autoridad existente de los editores de animación.

## Evidencia
Perfil `npm run test:suite -- animation-tree --only animation-graph-authoring --only animation-tree-authority --only animation-tree-core --only animation-tree-electron`. Resultado registrado: 52 PASS (21 autoría, 6 autoridad, 25 core). Core: ENVIRONMENT por importaciones Three.js no disponibles. Electron: ENVIRONMENT, dos pruebas sin entrar en fixture por falta de Vite. El runner conserva los errores y resultados en `evidence/summary.json`. `sourceDifferences` vacío. Sintaxis: 16 bloques de JS, PASS. Esto no demuestra compilación de plantillas ni interacción visual. Registro npm inaccesible por EAI_AGAIN; no se han modificado lockfiles ni añadido dependencias.

## Pendientes / limitaciones
- No se acreditó reproducción de incidencias en Electron ni ejecución de la nueva fixture nativa. Falta comprobar todos los gestos, foco/captura y cancelación, separación de cables superpuestos, selección colectiva y reconexión en distintas escalas, edición de grupos, buscadores, paneles, historial y persistencia real al reabrir. La fixture nativa cubre Shift+A, Escape, selección de transición, reconexión destino, Delete, Undo y caja; no cubre todavía todos los casos CA-008.
- No se verificó build de Editor/Runtime, poses, exportación, ni regresión visual de consumidores. Los resultados históricos no se convierten en PASS de esta intervención.
- No se produjeron capturas Electron ni benchmarks comparables; no se afirma mejora medida de CPU/GPU/RAM/VRAM ni cero warnings de compilación. Preview utiliza un cálculo de clave semántica por cambio del recurso; actualización incremental de SVG y rendimiento no medidos. Los paneles se integran en la ventana existente; no se acredita docking independiente de cada panel. Algunas propiedades mantienen formularios heredados; no se garantiza paridad visual completa con las propuestas.
- Los mecanismos de prioridad y las reglas del evaluador permanecen sin cambios. Se conservan los límites productivos existentes de grafo/estados/anotaciones y se acota la ruta manual a 32 puntos. La selección de cables es individual, no se acredita selección colectiva mixta de cables y nodos. El portapapeles es interno al editor. El estilo por defecto mantiene el mecanismo del grafo; no se agrega otra autoridad de datos. Quedan pendientes revisión visual y verificación integral de todas las disposiciones del Amendment; no se declara el Gate terminado.

## Ejecución local
Sobre la fuente verificada y con dependencias instaladas:

```sh
npm run test:suite -- animation-tree --only animation-graph-authoring
npm run test:suite -- animation-tree --only animation-tree-electron
npm run test:suite -- animation-tree
```

El CHANGE corresponde a diferencias acumuladas de CORR-001 respecto al candidato G004; no debe reemplazar modificaciones locales sin reconciliación. La fuente resultante conserva el carácter parcial de G004. Ledger y evidencias preservan el historial previo. Cierre: pendiente de QA, aprobación expresa y reconciliación local.
