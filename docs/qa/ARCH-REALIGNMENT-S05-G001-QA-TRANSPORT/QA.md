# S05-G001 — Transporte y ciclo de vida del QA Electron

29/11/2026. Autorización: `docs/architecture/S05-G001-QA-TRANSPORT-RATIFICATION.md`.

## Baseline y diagnóstico

Entrada `CENTURY_ENGINE_ARCH_REALIGNMENT_S05_G001_BUILD_QA_SOURCE_BASELINE.zip`, 5.242 archivos, CRC PASS, SHA-256 `d99bf6bd6414c607b3b35967f40ba3993a0d308482e153fee7fd8fd9c83d2d70`. Los tres hashes anteriores coinciden; workspace anterior cotejado byte a byte sin diferencias. Trabajo realizado sobre extracción limpia. No se verifica equivalencia del árbol local Windows. Referencia UE4.1 disponible, hash `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`; esta corrección es infraestructura Node/Vite/Electron y no introduce decisiones de arquitectura gráfica. Sin dependencias o licencias nuevas, sin Git, sin cambios en Renderer, Radiance o catálogo.

`local-timeouts.md` conserva los resultados del titular. El runner anterior hacía fetch de la fixture HTML con límite de 1000 ms, cada 100 ms, y máximo 15000 ms; además descartaba las excepciones HTTP. Un servidor con respuesta válida de 1200 ms no podía superar esa política. La nueva prueba reproduce esa condición usando `node:http` real; el nuevo runner obtiene respuesta en una sola petición. No se acredita que esa sea la única causa de los TIMEOUT locales, porque el anterior runner no conservó la excepción HTTP.

## Mecanismo y alcance

- `qa-http-ready.mjs`: middleware de disponibilidad HTTP, identidad de sesión por UUID en cabecera y cuerpo, sin transformar la fixture. Se habilita solo en Vite de QA por `LF_QA_SERVER_TOKEN` que genera el runner; no se publica en los builds. Se rechazan otros servidores, redirecciones, HTTP no exitoso y cuerpo incorrecto. Se reintenta exclusivamente conexión rechazada durante arranque; no se repiten comprobaciones funcionales. Presupuesto monotónico de espera y cancelación de petición en vuelo. Diagnóstico conserva último resultado y hasta 16 intentos recientes, códigos HTTP y excepción original con causa. Identidad exclusiva de la instancia, no autenticación de red general.
- `qa-electron-webgl-runner.mjs`: separa disponibilidad HTTP, arranque Electron, preparación (carga y foco), ejecución (entradas y resultado) y validación (captura y cierre). Supervisa procesos reales y espera `close`; diferencia TIMEOUT, CANCELLED, ENVIRONMENT y FAIL. En errores conserva código de salida, stdout/stderr acotados, fase, progreso disponible, causa y limpieza. Publica informe final aun cuando Vite no exista, si se define `LF_QA_REPORT_DIR`; errores de publicación no se declaran PASS. Los informes de reapertura conservan sus nombres por fase y resumen final. La terminación normal del servidor no cancela un resultado validado. Se comprueba que el servidor siga activo hasta la validación. Mantiene el runner especializado de docking mediante presupuesto agregado, no se atribuye cobertura de fases individuales a ese runner.
- `qa-electron-webgl.cjs`: señales de fase explícitas; el watchdog padre gobierna cada presupuesto, no se reinicia por progreso. Foco efectivo bajo preparación. Entradas CDP y aserciones sin cambios. Registra último progreso DOM disponible mientras espera resultado y datos parciales al capturar un error. Cierre de ventana antes de marcador final y espera flush de stdout. Un proceso sin marcador válido o sin completar las fases no acredita PASS. No se garantiza recuperar el DOM de un renderer colgado; se conserva último progreso disponible. Una interrupción abrupta del proceso padre por el sistema operativo puede impedir el informe; no se acredita limpieza de todo el árbol de procesos Chromium en Windows sin ejecutar allí.
- Tres tests focales conservan `t.signal`, `minChecks` 20/19/38 y `fixtureWaitMs` 70000/60000/60000; se retira el timeout global redundante de 120000 ms para evitar que interrumpa presupuestos internos válidos. Las otras suites conservan sus límites externos históricos; no se reescribe el catálogo completo. Las tres fixtures HTML no cambian. No se modifica ningún campo numérico, mecanismo Build o algoritmo productivo.

| Etapa | Presupuesto predeterminado | Variable CMD (ms) |
|---|---:|---|
| Disponibilidad Vite | 60000 | LF_QA_SERVER_MS |
| Inicio Electron | 30000 | LF_QA_STARTUP_MS |
| Preparación | 60000 | LF_QA_PREPARE_MS |
| Ejecución | fixtureWaitMs (60000 o 70000 en focales) | LF_QA_EXECUTE_MS |
| Validación | 15000 | LF_QA_VALIDATE_MS |
| Cierre de procesos | 10000 | LF_QA_CLEANUP_MS |

Presupuestos configurables por entorno/opciones (100–600000 ms). Coste de transporte: petición pequeña, espera secuencial acotada, memoria de diagnóstico limitada; no afecta fotogramas, GPU, VRAM ni rendimiento del juego. Sin benchmark de rendimiento del motor en esta corrección.

## QA ejecutado en Linux, Node 22.16.0

| Verificación | Resultado | Evidencia |
|---|---|---|
| Diagnóstico existente y transporte HTTP/proceso | 38/38 PASS (17 anteriores + 21 nuevas) | transport-and-diagnostics.txt |
| Regresión comparativa de 9 archivos Node (incluye los 17 diagnósticos previos) | 104 PASS, 1 FAIL en ambas revisiones; mismo fallo `en modos compactos las tres acciones conservan los drawers` | regression-files.txt, regression-baseline.txt, regression-actual.txt |
| Occlusion Bake Bounds | 49/49 PASS | occlusion.txt |
| Sintaxis de JS/config y catálogo | PASS | syntax.txt |
| Dependencias exactas | BLOQUEADO: zip-stream@4.1.1 ENOTCACHED; registro sin DNS | install.txt |
| Build Editor/Runtime | BLOQUEADO: Vite ausente | build.txt |
| Build/Snap, Inspector, Radiance Electron | ENVIRONMENT: Vite ausente; NO VERIFICADO | tres logs y reports/*.json |

Las pruebas de procesos reales utilizan Node para ejercer el protocolo y el ciclo de vida del supervisor, no simulan un PASS del motor. Las pruebas HTTP ejecutan el mismo middleware usado por Vite. No se ha ejecutado Vite real ni Electron real en esta revisión. No se ha acreditado la corrección del foco del Inspector, la visibilidad de Build ni la regresión GPU. No se declaran cero advertencias de compilación ni QA integral.

## QA local obligatorio (Windows CMD)

Aplicar CHANGE solo sobre BUILD_QA exacto (preservar cambios locales), o extraer SOURCE_BASELINE limpio e instalar dependencias host y vendor con npm ci. Cerrar procesos Electron/Vite del proyecto antes de iniciar. No editar fuentes durante pruebas. Ejecutar secuencialmente:

```bat
set LF_QA_REPORT_DIR=%CD%\qa-reports
npm run test:suite -- scene-fixture-diagnostics
npm run test:suite -- toolbar-build-popup-electron
npm run test:suite -- node-inspector-professional-ux-electron
npm run test:suite -- radiance-integration-electron
npm run build
npm run electron
```

Esperados: 38/38 diagnósticos y transporte; 20/20 Build/Snap, 19/19 Inspector, 38/38 Radiance, todos los builds y QA manual conforme a los criterios vigentes. No aceptar solo ausencia de timeout. Conservar consola y JSON completos. Si hay fallo, identificar etapa y causa y resolver sin repetir comprobaciones para ocultarlo. Validación Linux gráfica igualmente pendiente. Los parámetros de tiempo son límites, no esperas fijas; no elevarlos sin evidencia. En caso de un timeout legítimo de carga, investigar el informe y ajustar solo el presupuesto correspondiente. No se autoriza cierre de S05 ni reorganización de catálogo con esta entrega.
