# S05-G001 — Responsividad del Inspector

29/11/2026. Entrada QA_TRANSPORT, 5.262 archivos, CRC PASS, SHA-256 `ec6340c68d9785ae5d3c75a0381898eb564b28e03dc8618b026c0c3ec0f1f1dd`. Los tres hashes del paquete anterior coinciden. Comparación de las fuentes de la fila y fixtures con el ZIP exacto. No se dispone del árbol local Windows; la equivalencia de sus archivos no está acreditada por la ruta de consola. Referencia UE4.1 disponible, SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`. Cambio editorial focalizado, no traslada implementación propietaria ni modifica arquitectura gráfica. Ratificación `docs/architecture/S05-G001-INSPECTOR-RESPONSIVE-RATIFICATION.md`.

## Evidencia local recibida (revisión anterior)

`local-qa-transport.txt`: 38/38 diagnóstico, 20/20 Build/Snap, 38/38 Radiance; Inspector 17 PASS, comprobación 18 FAIL, 19 no ejecutada. Foco, Tab, Enter, Undo/Redo y edición XYZ acreditados en esa ejecución. Total 113/115 aprobadas, 0 TIMEOUT. No se recibió nuevo build de QA_TRANSPORT. Advertencia CSP de desarrollo permanece registrada, no se oculta.

## Causa y corrección

La fila directa `.node-inspector > .actions` utiliza flex sin wrap. Los mínimos intrínsecos de Enfocar y Duplicar (92,41 y 99,61 px con JetBrainsMono 12 px y sus iconos de 14 px), Eliminar (30 px), dos gaps de 6 px y padding lateral de 10 px impiden reducir la fila suficientemente. Se reprodujo el desbordamiento de la fila en Chromium real instalado, extrayendo el markup de acciones del SFC y los estilos originales (representación DOM de los iconos por SVG del mismo tamaño; no montaje Vue ni aplicación completa). `css-before.jsonl`, `css-after.jsonl`, `css-probe.py.txt` y `chromium-version.txt` conservan el método, entorno y resultados. No constituye por sí solo la prueba de la causa exclusiva en la fixture Electron Windows, que no registraba el elemento culpable.

| Ancho de dock | Ancho del Inspector (clientWidth) | scrollWidth anterior | scrollWidth corregido |
|---:|---:|---:|---:|
| 340 | 332 | 332 | 332 |
| 260 | 252 | 252 | 252 |
| 240 | 232 | 244 | 232 |
| 220 | 212 | 244 | 212 |
| 190 | 182 | 244 | 182 |

Se reutiliza `@container insp (max-width: 260px)` del Inspector: grid de dos filas solo para acciones directas de selección individual, Enfocar ocupa la primera, Duplicar y Eliminar la segunda. Los botones de texto conservan su altura mínima y pueden crecer, sin enmascarar overflow ni afectar selección múltiple (que ya utiliza columna), nodos de audio, escena ni ventanas. Sin modificación de callbacks, datos, transformaciones, dependencias, licencias, runner o Radiance. Coste: layout CSS al cambiar ancho; no introduce lógica por frame, CPU/GPU del juego ni recursos gráficos. No se acredita optimización de rendimiento.

La fixture real del Inspector conserva sus primeras 17 comprobaciones, nombres y cantidad de 19. Las dos últimas conservan `scrollWidth <= clientWidth+1`, 9 campos y ancho >15 px; ahora también se exige multiselección a 240 px, botones dentro del Inspector y sin desbordamiento interno, campos dentro de límites. Espera `document.fonts.ready` y ciclos de Vue/render existentes. Diagnóstico registra dimensiones de dock, root, controles, sección y elementos con bordes fuera del contenedor. No se aumenta timeout, no se cambia runner ni tolerancia original. No se acredita la prueba nueva solo por el CSS aislado.

## QA de esta revisión

- Chromium aislado: reproducción antes y después a cinco anchos; corregida la fila en el alcance de la prueba. No equivale a Electron real.
- `scene-fixture-diagnostics`: 38/38 PASS; `occlusion-bake-bounds-integrity`: 49/49 PASS.
- Comparación Node de dos suites de Inspector: 24 PASS / 3 FAIL en ambas revisiones (SPACE-05, SPACE-10, aserción histórica `setRainAudio`). No se modifican las aserciones históricas ni se reincorpora lluvia.
- `multi-inspector-universal-occlusion`: 38 PASS / 1 FAIL de carga por Three ausente, tanto antes como después. No equivale al QA local anterior 48/48.
- Sintaxis de ambos scripts de fixture: PASS. `npm ci --offline`: ENOTCACHED `zip-stream@4.1.1`. Builds: Vite ausente. Inspector Electron: ENVIRONMENT, informe JSON generado. No se acredita compilación exacta, 19/19 nuevo, Linux/Windows gráfico ni QA manual de salida.

## Aceptación local

Aplicar CHANGE exclusivamente sobre QA_TRANSPORT exacto, preservando cambios locales; o extraer SOURCE_BASELINE nuevo e instalar dependencias exactas. Cerrar Electron/Vite y no modificar archivos durante QA. Ejecutar en CMD:

```bat
set LF_QA_REPORT_DIR=%CD%\qa-reports
npm run test:suite -- node-inspector-professional-ux-electron
npm run test:suite -- scene-fixture-diagnostics
npm run test:suite -- toolbar-build-popup-electron
npm run test:suite -- radiance-integration-electron
npm run build
npm run electron
```

Requiere 19/19 Inspector, 38/38 diagnóstico, 20/20 Build/Snap, 38/38 Radiance (115/115); build y QA manual a 240 px individual/múltiple. No silenciar errores ni declarar aprobado sin ratificación. El catálogo queda intacto; la integración óptica, medición y otros requisitos de S05/S09 se conservan sin transferir ni cerrar. Linux gráfico no verificado.
