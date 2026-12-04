# QA — Materiales S02 G001 CORR-002

Estado: implementación parcial. Sin aprobación ni cierre.

## Resultados nuevos

- Node: 29 PASS, 0 FAIL, 0 skipped. Comando: `node --test scripts/test-material-editor-refinement.mjs scripts/test-model-material-inspector-ux.mjs scripts/test-material-surface-detail-s01-g001.mjs`. Incluye una comprobación nueva de identidad y valores al cambiar de shader.
- Sintaxis: 16 PASS sobre JS/MJS y bloques script de componentes y fixtures; no equivale a compilación de Vue.
- `npm ci --offline --ignore-scripts --no-audit --no-fund`: BLOCKED por ENOTCACHED zip-stream@4.1.1. `npm run build`: BLOCKED, vite not found.
- Electron: no ejecutado. Fixture histórico conserva todas sus aserciones y añade dos de foco (14 verificaciones previstas). Fixture unificado añade 12 verificaciones previstas de selección, presentación, Drag & Drop e historial. No se acreditan resultados.
- WebGL2, paridad gráfica, QA visual, transferencia entre ventanas nativas y benchmarks: NO VERIFICADOS. No se acredita resolución del fallo de overrides local.

## Reproducción local

```
npm ci
npm run build
npm run test:suite -- material-editor-refinement
npm run test:suite -- model-material-inspector-ux
node --test scripts/test-material-surface-detail-s01-g001.mjs
npx --no-install electron --version
npm run test:suite -- model-material-inspector-ux-electron
npm run test:suite -- material-editor-unified-electron
```

Comprobar Project: una creación Material, Standard inicial; alternar Skybox y Standard sobre el mismo recurso; asignar HDR y SkyMap; comprobar preview inferior, materiales de modelos, cambios de parámetros, persistencia, Undo/Redo, Shader Graph, arrastre desde ventana desacoplada y Play/Runtime. Verificar rechazo de cambio hacia shader incompatible si hay consumidores, sin pérdida de referencias. Comparar visualmente con las referencias Standard y Skybox de Unity.

No se incluyen builds, cachés ni node_modules. Los resultados históricos de G001 no se reutilizan como resultados nuevos. El vendor de Radiance debe coincidir byte por byte con el baseline de entrada.
