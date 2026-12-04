# S05-G001 — Corrección del pase de AO y helpers editoriales

Autoridad: CR-CA-027/028/029 vigentes; mismo Gate principal autorizado. Entrada CR-CA-029 SOURCE_BASELINE, 5.336 archivos, CRC PASS, SHA-256 `a56e4340157f1165a6fcf99df70ace203eed19e460e4027b82a37149cf9dddee`. Referencia UE4.1 SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`. No se acredita equivalencia con el árbol Windows modificado localmente. No se crea otro Gate ni se autoriza cierre.

## Evidencia de entrada

Dos registros locales conservados íntegros: `local-ca029-initial.txt`, `local-ca029-repeated.txt`. Ambos: manifiesto 526/526, typecheck exacto, 144 Node, 39 diagnóstico, 20 Build/Snap y 19 Inspector PASS; compilación Editor y Runtime PASS sin advertencias de Vite registradas. Radiance Electron FAIL tras primera comprobación (1/48 PASS, excepción antes de las siguientes 47). TypeError `Cannot read properties of undefined (reading 'set')` en `RectAreaLightHelper.updateMatrixWorld`, llamado durante `ThreeAmbientOcclusion.render` desde `ThreeVisualAdapter.renderBorrowedAO` y `LookPipeline`. El registro no acredita funcionamiento manual completo ni las nuevas sombras/AO. La aprobación del titular no sustituye el resultado gráfico.

## Causa y mecanismo

El pase de profundidad anterior recolecta todos los objetos visibles con material y sustituye los materiales no elegibles por un MeshBasicMaterial invisible, incluidos helpers y sus descendientes. El helper rectangular oficial del nodo de luz necesita su material de línea original durante updateMatrixWorld, incluso si no se dibuja. El nodo ya marca el helper con `userData.helper`. Se corrige el adaptador existente: recorrido O(n) con poda de ramas editoriales identificadas mediante marcas/referencias del host (`helper`, `editorOnly`, `editorOnlyVisual`, `editorGizmos`, `pickProxy`, `lfExcludeFromAO`, Lensflare), no por nombre de objeto. Ramas excluidas se ocultan únicamente durante el prepass; dibujos individuales no elegibles conservan sus materiales y se excluyen mediante máscara de capas cero, sin impedir el recorrido de hijos elegibles. Solo mallas con materiales elegibles reciben sustitución de profundidad y variantes de presentación; los grupos mixtos conservan el mecanismo de materiales invisibles exclusivamente para grupos no elegibles de esas mallas. Finalmente se restauran referencias, flags, capas y estado de renderer. No se añade proveedor, no se reactiva GTAO, no se deshabilita AO ni se cambia la política de sombras. No se modifica Three.js ni sus dependencias MIT. El coste del recorrido y la nueva clasificación no se ha medido en GPU; no se acredita optimización.

Se conservan las 48 comprobaciones de integración con sus nombres y aserciones y se añade una comprobación del helper rectangular real (49 requeridas). La suite visual histórica incorpora una comprobación adicional de conservación de materiales, exclusión/restauración y propagación de excepción de presentación. No se alteran los umbrales, el transporte ni los límites de espera.

## Evidencia de esta revisión

- Núcleo Radiance: 144/144 Node PASS con TypeScript global 5.8.3 alternativo; 15/15 integración Node, 39/39 transporte y 49/49 oclusión PASS (247 total). Manifiesto 526/526; fronteras PASS; sintaxis/transpile focal PASS.
- Instalación exacta offline host/vendor FAIL (zip-stream@4.1.1 y vite@6.4.6 no disponibles); browser typecheck bloqueado por vite/client; build bloqueado por ausencia de Vite; Electron ENVIRONMENT antes de iniciar fixture. Las nuevas pruebas gráficas NO EJECUTADAS. No se acredita la corrección en WebGL real, ni la paridad visual, ni rendimiento, ni se resuelven regresiones históricas de GTAO. Los resultados anteriores no se trasladan como PASS de esta revisión.
- Archivos de producción modificados: ThreeAmbientOcclusion.ts exclusivamente. Fixture host y mínimo de comprobaciones, prueba visual vendor y manifiesto actualizados. Sin nuevos archivos fuente propios ni cambios de lock. Historial y contratos preservados. 

## QA local focal

Sobre copia del baseline exacto actualizado (si hay cambios locales, comparar los archivos afectados y reconciliar antes de aplicar el CHANGE): `cd vendor\century-radiance`, `npm run verify:manifest`, `npm run typecheck`, `npm test`, `cd ..\..`, `npm run test:suite -- radiance-integration-electron` (49/49). Ejecutar las suites de regresión y `npm run build` si supera la prueba focal; ejecutar `npm run electron` y comprobar gizmos visibles, sombras y AO. Para suite gráfica del módulo: `npm run qa:webgl` en vendor con condiciones históricas. No reemplazar evidencias Intel/SwiftShader ni los benchmarks 540/720. No silenciar excepciones.

## Estado

Implementación focal en fuente; QA gráfico y cierre NO VERIFICADOS. S05/S09 abiertos; resto de obligaciones CR-CA-027/028/029 intactas, incluyendo ambiente, Post Process Volume, persistencia/exportación, Build, rendimiento, sombras avanzadas/SSR, regresiones y catálogo (autorización específica). Segunda limpieza bloqueada. No se trasladan requisitos.
