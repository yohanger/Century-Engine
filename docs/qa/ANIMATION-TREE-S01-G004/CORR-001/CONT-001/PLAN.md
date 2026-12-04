# CONT-001 — QA fixture and inherited API validation

Gate autorizado literalmente: `CENTURY-ANIMATION-TREE-S01-G004-CORR-001-CONT-001-QA-FIXTURE-AND-INHERITED-API-VALIDATION` (13 disposiciones, 03/12/2026). CA-007 y CA-008 (232 disposiciones) permanecen vigentes. Sin cambio contractual.

## Entrada y evidencia
Candidato CORR-001 parcial: 8395 archivos, SHA-256 `8af92d99a6992967294d6be2b1b9b7ad4eabf7822b7975c9d671adf6701a3894`. Manifiesto e inventario exactos, CRC válido. Huella QA local y de entrada idénticas (1856 archivos, `0e8eabf867dd9963a9edc3e32532095decd956e6f5458f9b865142f76e1156ce`); no implica equivalencia de todos los archivos locales. Preservar ZIP original de QA local (500 PASS, 2 FAIL, 168 comprobaciones internas PASS, 12/14 suites PASS) y log. El perfil local no acredita los gestos nativos nuevos porque la fixture falla antes de comenzar.

## Diagnóstico y alcance
- `animation-graph-authoring.html`: llama createBlendTree/commit antes de inicializar Editor/Terrain, por lo que captureEntry intenta snapshotTerrain sobre null. Reutilizar la inicialización real y limpieza de `animation-tree.html`; no modificar historia, ni mockear terreno.
- `test-typed-node-api-runtime.mjs`: comprueba solamente miembros directos de interfaces; MeshHandle y AnimationTreeHandle extienden MeshControls. Usar createTypeEngine/memberEntries productivo, mantener todas las aserciones y comprobar declaraciones heredadas y operaciones de handles de ambos tipos sobre geometría/material real.
- No se justifica alterar algoritmos, licencias ni dependencias. Solo fixtures/tests/documentación; cualquier defecto productivo de CA-008 observado en ejecución deberá acreditarse y limitarse al alcance autorizado.
- Reutilizar `animation-tree --only scripting-typed-runtime --only animation-tree-electron`; verificar sintaxis y resolución de tipos sin DOM. No repetir builds/Radiance sin cambios en entradas de build. No presentar comprobaciones estáticas como QA visual. Mantener CSP y obligaciones residuales como pendientes.
