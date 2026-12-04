# QA local recibido — BUILD_QA, 29/11/2026

Transcripción de resultados relevantes del mensaje del titular (no se dispone de los JSON locales ni del árbol de trabajo Windows).

- `set LF_QA_REPORT_DIR=%CD%\qa-reports`.
- `npm run test:suite -- scene-fixture-diagnostics`: 17 PASS / 0 FAIL; duración 212.1766 ms.
- `npm run test:suite -- toolbar-build-popup-electron`: TIMEOUT antes de lanzar Electron; 15.3449687 s. Vite ready en 2679 ms, puerto 44483. Vite: `Re-optimizing dependencies because vite config has changed`.
- `npm run test:suite -- node-inspector-professional-ux-electron`: TIMEOUT antes de lanzar Electron; 15.6917213 s. Vite ready en 1227 ms, puerto 44336.
- `npm run test:suite -- radiance-integration-electron`: TIMEOUT antes de lanzar Electron; 15.6186343 s. Vite ready en 1440 ms, puerto 44379.
- En los tres casos: `Error: [TIMEOUT] Vite no respondió para QA WebGL`, `qa-electron-webgl-runner.mjs:31:9` (waitServer), `:92:5` (verifyWebGL).
- `npm run build` iniciado; no se recibió resultado final de compilación de esa revisión.

El nombre del directorio local sigue siendo NATIVE_COMPATIBILITY, pero el catálogo y los mensajes corresponden a las pruebas nuevas de BUILD_QA. No se ha verificado igualdad de bytes con el ZIP. Ninguna comprobación gráfica de estas tres suites llegó a ejecutarse. No se infiere un fallo de producto ni un PASS.
