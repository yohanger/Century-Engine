# CENTURY-RADIANCE-S02-G001-DIRECT-LIGHTING-AND-SHADOW-AUTHORITY

**Autorización:** ratificada por titular 2026-11-27. **Autoridad:** CR-CA-017. **Entrada:** S01 0.0.2-s01, ZIP suministrado con 87/87 hashes. **Estado:** IMPLEMENTACIÓN FUENTE · QA PARCIAL · APROBACIÓN Y CIERRE PENDIENTES.

| Requisito | Mecanismo y evidencia |
|---|---|
| R01 Light Registry | Identidades, revisiones, copias defensivas; Node PASS |
| R02 Directional | Descriptor y sample CPU; mapeo Three fuente; browser pendiente |
| R03 Point | Descriptor, atenuación, seis vistas; Node PASS; browser pendiente |
| R04 Spot | Conos, smoothstep y mapeo nativo; Node PASS; browser pendiente |
| R05 Movilidad | Política y límites runtime; Node PASS |
| R06 Color/intensidad/atenuación | Modelo documentado y verificaciones analíticas; paridad gráfica pendiente |
| R07 Influencia | TLAS y esfera/AABB conservadora; Node PASS |
| R08 Shadow Manager | Tokens y presupuesto; Node PASS |
| R09 Invalidación selectiva | Journal viejo/nuevo, fallback conservador; Node PASS |
| R10 Perfiles | Compatibility/Balanced/Quality y cap dispositivo; Node PASS |
| R11 Adaptador | Fuente separada de núcleo, sombras nativas; compilación completa y ejecución pendientes |
| R12 Sustitución directas | Retiradas instancias directas del main; único adapter, host hemisphere preservado |
| R13 Inspector | Formulario de propiedades funcional en fuente; QA browser pendiente |
| R14 Visualizadores | Cámara sombra, esfera/cone; QA browser pendiente |
| R15 Diagnóstico | JSON ampliado; QA browser pendiente |
| R16 Benchmark | CPU ejecutado; runner RAF/shadows implementado, ejecución GPU pendiente |
| R17 Regresiones | 36 preservadas + 11 nuevas, 47/47 Node PASS alternativo |
| R18 Docs/Ledger | Cierre S01 ratificado, Ledger interno desactualizado preservado y reconciliado |

No hay Lightmass, Lightmaps, SH, Sky Light, Reflection Environment, cascadas, integración Century Engine ni modificaciones Git. S03 no autorizado. Versión 0.0.3-s02; grafo de dependencias sin cambios. Ver `docs/architecture/DirectLighting.md` y `docs/qa/S02-G001-QA.md`.
