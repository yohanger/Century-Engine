# CENTURY-RADIANCE-S06-G001-CORR-006-REFLECTION-BINDING-AND-WEBGL-STATE-INTEGRITY

**Estado:** AUTORIZADO · INTERVENCIÓN DIAGNÓSTICA PARCIAL · ABIERTO. Entrada `0.0.7-s06-corr.5`; salida parcial `0.0.7-s06-corr.6`. Titular ratificó R01–R08 y autorizó literalmente el Gate el 28 de noviembre de 2026. Se aceptan las evidencias locales de CORR-005, no su cierre. S06 abierto, S07 bloqueado. CR-CA-017 vigente. Baseline de entrada: `century-radiance(2).zip`, SHA-256 `5c9ffd4097922c7be78948936938c5bb37819e3aab28f239ac29894da461cf4a`; 301/301 entradas inventariadas íntegras y cuatro archivos adicionales de continuidad ratificados (306 físicos incluyendo manifiesto). Cambios locales no publicados NO VERIFICADOS. Referencia UE: ratificación específica conservada en `docs/history/S06-CORR-006-REFERENCE-RATIFICATION.md`.

## Objetivo y criterios vigentes

| ID | Requisito | Resultado verificable de esta intervención |
|---|---|---|
| R01 | Aislar y resolver error GL residual de Static Diffuse | Instrumentación por frontera implementada; código numérico y causa en fixture real NO VERIFICADOS; corrección de producción pendiente. |
| R02 | Ciclo de vida de programas, materiales, uniforms y recursos ambientales | Auditoría estática y comparación de referencias de binding/caché preparada en QA; hipótesis de uniforms obsoletos NO DEMOSTRADA; no se cambia adaptador. |
| R03 | Consumo inicial de capturas tras build, importación y rehidratación | Cuatro checks diagnósticos preparados, sin modificar secuencia del runner normal; píxeles reales NO EJECUTADOS. |
| R04 | Paridad antes/después de pérdida y restauración real | Check original preservado y diagnóstico de identidad añadido; NO VERIFICADO. |
| R05 | Captura secundaria visible ante oclusión de prioritaria | Check original preservado; traza de candidatos/texturas/uniforms preparada; NO VERIFICADO. |
| R06 | Preservar 126 Node y 90 checks WebGL satisfactorios, añadir regresiones | 131/131 Node PASS con toolchain alternativo (126 anteriores intactos + 5). 94 checks normales y 98 con traza esperados en recorrido completo con extensión de pérdida de contexto. QA gráfico exacto bloqueado. |
| R07 | Benchmark GPU de gameplay seis fases | Runner existente preservado; benchmark incremental CPU ejecutado, no equivalente a GPU; seis fases GPU pendientes. |
| R08 | Consolidación para eventual cierre con alcance previo | Entrega diagnóstica parcial, evidencias, ledger seis hojas y manifiesto; requisitos previos pendientes preservados; sin aprobación/cierre. |

Aceptación final: Node previas y nuevas PASS con dependencias fijadas; 94 checks normales anteriores PASS más nuevos checks pertinentes, SwiftShader e Intel UHD Graphics 605 confirmados por renderer; reflejos correctos desde el inicio, paridad tras restauración, fallback visible; estado GL íntegro sin drenado silencioso; no recaptura por cámara/móviles; seis fases con cobertura GPU íntegra y comparación válida; alcance obligatorio anterior acreditado; aprobación y cierre explícitos. El modo de traza no sustituye el runner normal ni acredita por sí solo una causa raíz. No se reduce calidad ni se modifica el umbral de píxeles de las pruebas anteriores.

## Mecanismo, medios y restricciones

La auditoría estática observa que `ThreeEnvironmentAdapter.syncBindings` crea nuevos contenedores de uniforms tras reconstruir bindings, a veces reutilizando material y clave de programa. El contrato del consumidor Three.js exacto y la identidad de los uniforms cacheados deben contrastarse en ejecución antes de cambiar el mecanismo. La secuencia original de `Environment.browser.ts` no renderiza inmediatamente tras build/import; la traza optativa añade esos puntos y compara wrappers de uniform, programa, material y textura. `StaticDiffuse.browser.ts` antes consultaba una sola vez el estado GL al final; modo normal conserva esa comprobación y añade código numérico; modo traza registra errores acumulados por frontera, permite `CONTEXT_LOST_WEBGL` únicamente en la pérdida deliberada efectivamente observada, y falla ante estado inesperado, errores no esperados o muestreo incompleto. La traza usa internals de Three.js y del adaptador exclusivamente en QA; si no están disponibles no acredita coherencia. No se introduce ninguna dependencia de producción a internals de diagnóstico.

**Bloqueo:** npm ci offline ENOTCACHED; intento online no concluyó en el límite de ejecución; Vite/Three.js fijados no instalados. No existe reproducción independiente de los fallos de CORR-005 ni causa raíz demostrada. Por la ratificación del titular, no se modifica código productivo bajo hipótesis. La versión de salida distingue la entrega de instrumentación, no representa una corrección funcional final. La acción siguiente es obtener el resultado normal y de traza del QA local para continuar este mismo Gate. No nuevo Gate ni cambio de alcance. No se alteran dependencias, HDR, arquitectura, Roadmap, Playground, Century Engine, Generation I, UE ni Git. No se eliminan archivos. SSR, S07 y S08 no autorizados.

Runners: `npm ci`, `npm run verify:manifest`, `npm run qa`, `npm run qa:webgl`, modo optativo `RADIANCE_QA_TRACE=1`, `RADIANCE_QA_GPU=1`, `npm run bench:gameplay-incremental`, benchmark `Medir gameplay (6 fases)` del Playground. Ver documento QA para comandos CMD, resultados independientes y límites. Entregables: CHANGE ZIP, SOURCE_BASELINE, Ledger de seis hojas y SHA-256.


## Continuación — revisión 2 (`0.0.7-s06-corr.6.1`)

Se reciben y preservan las evidencias locales de la entrega diagnóstica: 329/329 manifiesto, typecheck y build exactos, 131/131 Node, 90/94 normal y 91/98 traza en ambos backends. R01: 0x502 localizado en Lightmap Sync g2; instrumentación por llamada añadida, causa exacta y corrección pendientes. R02–R05: incoherencia ambiental acreditada, mecanismo de caché contrastado con r186 público; material ambiental propio persistente por receptor, corrección fuente implementada, QA GPU de salida NO VERIFICADO. R06: 131/131 Node alternativo de salida; 96 normal/100 traza previstos, dos checks nuevos, QA gráfico bloqueado. R07: seis fases GPU pendientes. R08: consolidación parcial y entrega de revisión; sin aprobación ni cierre. No se modifica el alcance ni se solicita nuevo Gate. Ver `docs/qa/S06-G001-CORR-006-REV2-QA.md` para fundamento, límites, evidencias y runners. La ratificación del titular sigue vigente. S06 ABIERTO, S07 BLOQUEADO.

## Continuación — revisión 3 (0.0.7-s06-corr.6.2)

QA local Intel rev2 99/100, 131/131 Node y manifiesto 347/347; R02–R05 pasan en fixtures Intel. R01 identifica siete deletes inválidos después de restauración; corrección en fuente libera bindings en evento perdido, nueva regresión. R06 QA salida alternativo 131/131, WebGL no ejecutado (97/101 previstos). R07 GPU pendiente. R08 parcial. S06 abierto S07 bloqueado. Ver `docs/qa/S06-G001-CORR-006-REV3-QA.md`.

## Continuación — revisión 4 (0.0.7-s06-corr.6.3)

Rev3 QA local exacto: 363/363 manifiesto, 131/131 Node, typecheck/build/fronteras PASS, 97/97 normal y 101/101 traza en ambos backends. Cuatro fallos originales resueltos en fixtures. R07 benchmark COMPLETE 540/540 GPU, sin pendientes, drops ni disjoint; R06 detecta regresión de composición con Environment ON (90/90 full en puerta y multi-on, 0 incrementales); R02 interacción ILC-overlay, mecanismo estático identificado. Continuación autorizada dentro del mismo Gate por alcance original y petición del titular de terminar. Corrección puntual de resolución de material host, tres checks WebGL nuevos, ninguna alteración de HDR, oclusión, sombras, calidad o Roadmap. Rev4 QA local pendiente; R08 sin cierre, S07 bloqueado. Ver QA rev4.

## Cierre ratificado — revisión 4

APROBADO Y CERRADO POR TITULAR (28/11/2026). R01–R07 QA local PASS en alcance acreditado; R08 consolidado. Ver `docs/qa/S06-CLOSURE-QA.md` y ratificación. Versión corr.6.3 intacta. S07 desbloqueado solo para preparar Gate.
