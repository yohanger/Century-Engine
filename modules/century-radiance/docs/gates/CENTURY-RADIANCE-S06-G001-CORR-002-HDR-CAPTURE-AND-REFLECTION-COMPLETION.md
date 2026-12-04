# CENTURY-RADIANCE-S06-G001-CORR-002-HDR-CAPTURE-AND-REFLECTION-COMPLETION

Autorización literal del titular recibida. S06 y CORR-001 permanecen abiertos; S07 no autorizado. CR-CA-017 vigente. Entrada `0.0.7-s06-corr.1`, archivo adjunto SHA-256 `3f571ff3207912584e01c53cc4309f730021519d85ed4cade6d6e18e88ad1a54`, CRC ZIP y 228/228 hashes/tamaños correctos. Referencia UE 4.1 SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`; lectura de ReflectionEnvironmentCapture.cpp (captura y filtro explícitos, cubemap, SkyDistanceThreshold/hemisferio), sin incorporar código ni activos. Dependencias fijadas intactas, cambios locales no publicados NO VERIFICADO. Salida `0.0.7-s06-corr.2`.

| ID | Requisito | Estado |
|---|---|---|
| R01 | Diagnóstico por etapa y cara de la captura | Fuente implementada, eventos GL/FBO y captura identificada; GPU pendiente |
| R02 | Lectura HDR compatible | Fuente implementada, CPU decode/validación PASS; GPU pendiente, causa exacta previa no acreditada |
| R03 | Ruta compartida cielo/capturas locales | Fuente implementada, no recaptura automática; GPU pendiente |
| R04 | Validación presupuesto | CPU PASS; 0 distinto de >4, botón bloqueado si inválido; QA UI pendiente |
| R05 | Oclusión especular local | CPU PASS para pared; mapa estático 32x32x6 por captura, máscara por fragmento; no oclusión exacta del rayo reflejado, QA gráfico y cobertura pendientes |
| R06 | Persistencia/dependencias externas | Parcial: fingerprint de propiedades y SHA-256 de contenido aportado por propietario de textura, invalida por revisión en memoria; callbacks externos arbitrarios no acreditados; GPU pendiente |
| R07 | PBR | Parcial: aislamiento de materiales compartidos mediante clones propiedad del adaptador y restauración; prueba gráfica preparada; envMap externo y callbacks arbitrarios no cubiertos, lóbulos físicos especiales no acreditados |
| R08 | Benchmark con capturas residentes | Fuente: scope explícito sky-only vs sky-and-local-captures; requiere todas residentes y slots candidatos ON; rendimiento local pendiente |
| R09 | Regresión y QA | 109/109 Node PASS, 104 anteriores intactas, cuatro checks browser nuevos preparados, 84 esperadas si recorrido completo; QA gráfico bloqueado |

No se declara el alcance completo ni el Gate aprobado/cerrado. Se mantienen los criterios pendientes de S06 y CORR-001. El fallo de lectura anterior está localizado pero no reproducido en un contexto WebGL funcional aquí. SSR condicionado, no implementado. Sin Git, sin dependencias nuevas, sin integración Century Engine ni intervención en UE o Generation I.

## Estado posterior — cierre de S06

S06 cerrado por titular el 28/11/2026, mediante la resolución y aprobación de CORR-006 revisión 4. Los estados anteriores corresponden a la evidencia histórica de este Gate; no implican nueva aprobación individual ni PASS universal. Ver `docs/qa/S06-CLOSURE-QA.md`.
