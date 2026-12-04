# CENTURY-RADIANCE-S06-G001-CORR-003-SKY-CAPTURE-AND-ENVIRONMENT-RUNTIME-EFFICIENCY

Autorización literal del titular; CR-CA-017 vigente. Entrada `0.0.7-s06-corr.2`, SHA-256 `64778ac58999f8a4a01fce80312b8b3635948cdd9350add9e640d2971ef11418`, 248/248 tamaño/hash. SHA-256 de CHANGE y Ledger correctos. UE 4.1 SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`; `ReflectionEnvironmentCapture.cpp:1308–1406` referencia preparación compartida, distinción SkyLighting y near plane; no se copia código UE. Estado de cambios locales no publicados: NO VERIFICADO. Output `0.0.7-s06-corr.3`.

Evidencia del titular: `docs/qa/evidence/S06-G001-CORR-003/local-corr-002.json`. Capturas locales 2/2, 6388,7 ms, 12288 raycasts de construcción, 8 mallas, 12 slots, 90 muestras/fase benchmark completo con capturas. RAF p50 16,7 ms OFF/ON; CPU p50 1,8/4,4 ms, p95 3,1/5,6 ms; no medición GPU. Dos errores Sky Light `hdr-render face=0 GL=0x502 framebuffer=n/a`. El estado final de última captura oculta dichos fallos, que siguen acreditados en log. CORR-002 no se declara cerrado.

| ID | Requisito | Estado verificable |
|---|---|---|
| R01 | Causa raíz GL_INVALID_OPERATION | NO ACREDITADA. Diferencia de autoUpdate/needsUpdate de sombras demostrada en fuente; mecanismo causal hipotético, fixture con luces clonadas/cached-shadow preparado |
| R02 | Captured Scene | Corrección en fuente; QA GPU pendiente. No se oculta fallo usando cubemap de prueba |
| R03 | Preparación común | `populateAuxiliary` reutilizada por las dos rutas; HDRCapture fuerza shadowMap autoUpdate/needsUpdate para capturar y restaura flags; mismo HDR binary16 |
| R04 | Historial independiente | CaptureHistory acotado, última operación y último fallo independientes, ID y generación, eventos por cara y draw; Node PASS; persistencia en sesión a través de releaseGPU |
| R05 | Instrumentación | RevisionWork timings por revisión, detach, lightmaps, indirect, environment; runtime adapter captureDependencies, prepareSky, spatialSelection; fuente y CPU test, QA local pendiente |
| R06 | Invalidación selectiva | Playground de escena controlada omite composición de frames estables; cache de fingerprint bajo contrato de revisión externa opcional. En movimiento todavía se recorre el conjunto de mallas; no se acredita coste a escala GPU |
| R07 | Escalabilidad | Benchmark CPU sintético real del selector 8/128/1024/4096 receptores, 1/4 capturas, hasta 64 IDs de material; 120 frames estables sin consultas. No es benchmark Three.js ni nivel real; gráfico pendiente |
| R08 | Requisitos funcionales anteriores | ABI y pruebas preservadas; oclusión local aproximada, hooks arbitrarios, lóbulos Physical, pérdida real de contexto, importación/persistencia gráfica siguen NO ACREDITADOS. No cierre |
| R09 | Regresión | 114/114 Node PASS: 109 previas byte a byte + 5 nuevas; browser 86 esperadas, no ejecutado; typecheck consumidor bloqueado |

Estado: implementación correctiva parcial, Gate y S06 ABIERTOS, S07 no autorizado. Dependencias exactas intactas; no Git, no intervención en Century Engine, Generation I ni UE. SSR condicionado, no implementado. No se afirma corrección física o de rendimiento en iGPU sin evidencia.

## Estado posterior — cierre de S06

S06 cerrado por titular el 28/11/2026, mediante la resolución y aprobación de CORR-006 revisión 4. Los estados anteriores corresponden a la evidencia histórica de este Gate; no implican nueva aprobación individual ni PASS universal. Ver `docs/qa/S06-CLOSURE-QA.md`.
