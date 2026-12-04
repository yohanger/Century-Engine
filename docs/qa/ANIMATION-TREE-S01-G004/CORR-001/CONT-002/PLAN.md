# CONT-002 — Native graph interaction and runtime validation

Autorización literal del usuario: `CENTURY-ANIMATION-TREE-S01-G004-CORR-001-CONT-002-NATIVE-GRAPH-INTERACTION-AND-RUNTIME-VALIDATION` (61 disposiciones, 03/12/2026). CA-007, CA-008, 232 disposiciones de CORR-001 y 13 de CONT-001 vigentes. Sin cambio contractual.

## Entrada
8419 archivos, CRC y manifiesto de cinco entregables PASS. Huella del runner: 1856 archivos, `a5cbdcc784d3237ae13a79a41afd9134302a7c8ff8f471567c2e52c8dfdbd36e`, coincide con QA local. 145 PASS, 2 FAIL y 92 verificaciones internas PASS. Preservar los resultados anteriores; la equivalencia solo alcanza el inventario del runner. No nuevas dependencias ni licencias.

## Alcance y criterios
- Contexto de Scripting: reutilizar animMethods, inicializar y liberar registros reales; conservar resolución heredada y aserciones de materiales e aislamiento.
- Reconexión: auditar geometría, clipping, hit testing, captura, cambios de tamaño de paneles, cancelación, foco y transacción en ambas vistas. El fallo compuesto previo no acredita qué condición falló; registrar hit real, coordenadas y estado antes/después. No afirmar causa exacta sin reproducción nativa.
- Mantener selección, menú, Undo/Redo, comentarios/grupos, persistencia y evaluador. Reutilizar componentes y runner. QA dirigido animation-graph-authoring, scripting-typed-runtime, animation-tree-electron. Recompilar si cambia la huella productiva; no repetir Radiance ajeno al alcance.
- Sin simulación de gestos ni supresión de errores. Los casos unitarios no acreditan Electron; conservar obligaciones visuales, docking, selección mixta, rendimiento y CSP. Gate abierto hasta QA y aprobación.
