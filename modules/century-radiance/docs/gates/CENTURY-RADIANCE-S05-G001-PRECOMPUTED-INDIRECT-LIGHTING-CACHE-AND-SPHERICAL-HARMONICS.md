# CENTURY-RADIANCE-S05-G001-PRECOMPUTED-INDIRECT-LIGHTING-CACHE-AND-SPHERICAL-HARMONICS

Autorizado por ratificación literal del titular. CR-CA-017. Input `0.0.5-s04-corr.1`, SHA-256 `a365ef749ed7f0037978a92b2ce4bc7a8be7ecac0ed790295a3c82a6ce7e7587`; 165/165 manifest, tres hashes y UE verificados. Cambios locales no publicados: NO VERIFICADO. S04 y corrección cerrados por titular con pendientes preservados. Output `0.0.6-s05`. Estado: fuente implementada para alcance inicial; QA parcial; Gate abierto.

| Requisito | Mecanismo / evidencia |
|---|---|
| R01 volumen | VolumeLayout/PublishedVolume, Worker, API |
| R02 registro | IndirectLightingCache publicación / lifecycle |
| R03 SH | L0-L1 RGB Float32, convolución y prueba analítica |
| R04 distribución | Grid regular, determinismo Node PASS |
| R05 Importance Volume | Límites compartidos en Playground; densidad no adaptativa |
| R06 posiciones | Clasificación estática TLAS/AABB, máscara conservadora |
| R07 transporte | Un computeTransport, mismo kernel, fuente reflejada/emisiva |
| R08 Worker | Protocolo bake-volume, transferencias, prueba Worker PASS |
| R09 índice | Grid implícito O(1), no scan de todas las sondas en consulta |
| R10 interpolación | Ocho pesos, normalización y SH lineal, Node PASS |
| R11 fugas | Rechazo de celdas con AABB estático; prueba de muro PASS; cobertura/QA visual pendientes |
| R12 caché | Por instancia Movable, centro AABB, hits/misses/release |
| R13 independencia cámara | Sin cámara en API; consultas sin raycasts; movimiento Node PASS |
| R14 PBR | Adaptador GLSL sobre irradiancia nativa implementado en fuente; gráfico pendiente |
| R15 doble energía | No evalúa directa al receptor, respeta directa nativa; Node PASS, píxeles pendientes |
| R16 presupuestos | Sondas, bytes empaquetados, raycasts, evaluaciones, cap caché |
| R17 publicación | Atómica, revisiones, cancelación/reset, Node PASS |
| R18 import/export | Fingerprint compartido, validación máscaras/energía, Node PASS |
| R19 visualizadores | Posiciones, irradiancia, cobertura, celda, pesos; QA local pendiente |
| R20 benchmarks | Worker/10k consultas CPU medidos; OFF/ON gráfico fuente, pendiente |
| R21 regresión | 75/75 anteriores preservadas; 11 nuevas, 86/86 PASS |
| R22 docs/ledger | Evidencias, históricos, CHANGE + SOURCE_BASELINE |

No integración con Century Engine, ni cambios a UE, Generation I o Git. Sin dependencia nueva. Restricción de producción: grid conservador; coverage puede ser insuficiente en AABB grandes. Shader/WebGL y prueba gráfica obligatorios para acreditar consumo; no se declaran PASS por transpile. S06 no autorizado. Ver docs/architecture/IndirectLightingCache.md y docs/qa/S05-G001-QA.md.
