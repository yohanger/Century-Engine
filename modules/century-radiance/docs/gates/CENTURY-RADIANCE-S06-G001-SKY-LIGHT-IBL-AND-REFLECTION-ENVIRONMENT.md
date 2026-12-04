# CENTURY-RADIANCE-S06-G001-SKY-LIGHT-IBL-AND-REFLECTION-ENVIRONMENT

Ratificado literalmente por el titular. Input `0.0.6-s05`, SHA-256 `7fbb45a3292258d3b4603a5141402f83c3690ba0afe1dfa9a318a87f53dc0e82`, 188/188 manifest. UE SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`. Cambios locales no publicados NO VERIFICADO. S05 aprobado/cerrado por titular con pendientes preservados. Output `0.0.7-s06`. Estado: fuente inicial implementada; QA parcial; ABIERTO.

| ID | Requisito / mecanismo | Estado |
|---|---|---|
| R01 | Sky Light fuente HDR especificada, intensidad y revisiones | Core PASS; captura de cielo desde escena y movilidad independiente no implementadas |
| R02 | IBL mediante PMREM nativo, material PBR | Fuente; GPU no verificado |
| R03 | Cubemap HDR y captura local explícita CubeCamera | Fuente; GPU no verificado |
| R04 | Irradiancia difusa en transporte compartido, Lightmaps e ILC | 97 Node PASS, prueba analítica y Worker real |
| R05 | Reflexiones especulares, nativo roughness/multiscattering | Fuente; GPU no verificado |
| R06 | Sphere Reflection Capture | Core PASS; GPU no verificado |
| R07 | Box Reflection Capture alineada a ejes | Core PASS; cajas orientadas pendientes |
| R08 | Corrección de paralaje esfera/caja | Core PASS; GLSL preparado no ejecutado |
| R09 | Influencia, prioridad y mezcla dos capturas por objeto | Core PASS; GPU no verificado |
| R10 | Filtrado por roughness Three.js PMREM | Fuente; GPU no verificado |
| R11 | Sin duplicación difusa de sky con Lightmaps/ILC | Guarda estructural PASS; píxeles pendientes |
| R12 | Sin build por cámara/Movable; publicación y fallback por revisiones | Fuente; core invalidación PASS; captura GPU pendiente |
| R13 | SSR evaluación técnica condicionada | Evaluado y diferido; no implementación ni PASS de rendimiento |
| R14 | Diagnóstico/benchmark OFF-ON | Fuente; QA local pendiente |
| R15 | Regresión y documentación/Ledger/entregables | 86 previas preservadas +11 nuevas Node PASS; 75 browser esperadas no ejecutadas |

No se declara paridad UE, QA completo ni aprobación/cierre S06. Ver arquitectura/QA. Sin dependencia nueva ni cambios a Century Engine, Git, Generation I o UE.

## Estado posterior — cierre de S06

S06 cerrado por titular el 28/11/2026, mediante la resolución y aprobación de CORR-006 revisión 4. Los estados anteriores corresponden a la evidencia histórica de este Gate; no implican nueva aprobación individual ni PASS universal. Ver `docs/qa/S06-CLOSURE-QA.md`.
