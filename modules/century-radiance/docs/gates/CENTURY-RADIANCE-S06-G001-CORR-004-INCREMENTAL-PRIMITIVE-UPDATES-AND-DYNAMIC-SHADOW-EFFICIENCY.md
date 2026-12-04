# CENTURY-RADIANCE-S06-G001-CORR-004-INCREMENTAL-PRIMITIVE-UPDATES-AND-DYNAMIC-SHADOW-EFFICIENCY

Autorizado literalmente por el titular. CR-CA-017 vigente. Entrada 0.0.7-s06-corr.3 SHA-256 `4564f466ea90f3f3f24425c75341b887c86baded87dc77ea08974c2c4ef2e419`, 266/266 manifiesto, tres hashes PASS. UE 4.1 SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`, referencia privada sin copia. Cambios locales no publicados NO VERIFICADO. Salida 0.0.7-s06-corr.4. Se reconocen cuatro capturas funcionales CORR-003 y benchmark 90/90: RAF p50 16,7 ms OFF/ON, CPU 2,4/2,5 ms; 8707/8922 omisiones de composición. Muestra final 18 FPS / 9 frames, no benchmark controlado. Causa del 0x502 anterior no aislada; causa de caída de FPS no acreditada. S06 y CORR-003 permanecen abiertos con pendientes.

| ID | Alcance | Resultado |
|---|---|---|
| R01 | IDs modificados, adiciones, eliminaciones y fallback por revisión | Core PASS; journal acotado de IDs, no segundo registro |
| R02 | Composición incremental | Fuente; transformaciones Movable puras con cobertura estable; material/topología/publicación o cambio de cobertura requieren reconciliación completa |
| R03 | Persistencia materiales | Fuente; actualiza uniformes existentes sin detach ni cambio de hooks; fixture GPU no ejecutado |
| R04 | ILC y Environment incrementales | Fuente; consulta por ID; Lightmaps omitido en transformaciones puras; cambios estructurales aún globales |
| R05 | Sombras dinámicas | Core PASS; pertenencia incremental de IDs, presupuestos intactos, invalidación conservadora; mapa nativo completo por luz afectada, no caché separada de estáticos |
| R06 | Instrumentación | Core/fixture CPU y timer mock PASS; GPU total asíncrono fuente; no tiempo GPU aislado de sombras |
| R07 | Gameplay determinista | CPU selector/journal/ShadowManager ejecutado 8–4096 receptores, 1/4 movimientos; seis fases browser preparadas no ejecutadas |
| R08 | Pendientes funcionales | NO ACREDITADOS; ruta HDR sin cambios, persistencia, contexto, oclusión, PBR e importación gráficos pendientes |
| R09 | Regresión | 120/120 Node PASS, 114 previas intactas, 87 browser esperadas sin ejecutar; exact typecheck bloqueado |

No se declara S06 ni CORR-004 completado. S07 bloqueado. Sin dependencia nueva ni cambios Git, Century Engine, UE o Generation I. No se presume mejora FPS local; no se reduce calidad de sombras. Decisión de implementación: fallback global en transición de binding, no intervención en internals Three.js para sombras; revisión adicional necesaria si QA no acredita rendimiento.

## Estado posterior — cierre de S06

S06 cerrado por titular el 28/11/2026, mediante la resolución y aprobación de CORR-006 revisión 4. Los estados anteriores corresponden a la evidencia histórica de este Gate; no implican nueva aprobación individual ni PASS universal. Ver `docs/qa/S06-CLOSURE-QA.md`.
