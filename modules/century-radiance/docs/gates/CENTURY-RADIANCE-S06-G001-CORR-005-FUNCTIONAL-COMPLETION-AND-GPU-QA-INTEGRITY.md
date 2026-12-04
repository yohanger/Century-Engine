# CENTURY-RADIANCE-S06-G001-CORR-005-FUNCTIONAL-COMPLETION-AND-GPU-QA-INTEGRITY

Autorización literal y aprobación de CORR-004 recibidas; QA parcial preservado. CR-CA-017 vigente. Entrada 0.0.7-s06-corr.4; 283/283 manifiesto y tres SHA-256 verificados. UE 4.1 hash contractual verificado; referencia de asignaciones ILC por identidad e influencia de capturas, sin copia de código. Cambios locales no publicados NO VERIFICADO. Salida 0.0.7-s06-corr.5. S06 abierto, S07/S08 no autorizados.

| ID | Alcance | Criterio |
|---|---|---|
| R01 | Integridad benchmark | conservar intervalos anómalos, distinguir calentamiento y medición, seis fases completas |
| R02 | Aislar coste GPU | comparar tres fases multi con idéntico movimiento, muestras GPU válidas y cobertura explícita |
| R03 | Cobertura ILC | binding persistente por receptor móvil vigente; SH cero sin cobertura, actualizar gate de cielo por receptor |
| R04 | Oclusión especular | comprobar pared y ponderación de capturas; aproximación estática acotada |
| R05 | PBR y recursos externos | preservar material original, registrar conflictos de autoridad, validar lóbulos y texturas |
| R06 | Persistencia y contexto | verificar importación transaccional y pérdida/restauración real, sin recaptura |
| R07 | HDR/EXR y cajas | ejecutar fixtures gráficos existentes y comprobar movilidad, influencia, orientación |
| R08 | Energía | conservar aportes Lightmap/SH/native direct y especular; verificar píxeles |
| R09 | QA | preservar 120 Node y ejecutar nuevas regresiones; QA exacto pendiente si faltan dependencias |
| R10 | Cierre | evidencias, Ledger seis hojas, manifiestos; no cierre con faltantes |

No se adelantan AO, postproceso, SSR ni sombras avanzadas. No se cambia HDRCapture ni HDRReadback. No se rebaja calidad. Diagnóstico local CORR-004: 4 fases completas, 2 sin datos; GPU p50 reposo/cámara/puerta/multi 3.825/5.913/16.610/13.399 ms, error RAF no aislado. No se atribuye la diferencia exclusivamente a sombras.

## Resultado de implementación independiente

| ID | Estado |
|---|---|
| R01 | Fuente y tres pruebas CPU PASS; recuperación de calentamiento y registro de intervalos. Causa del aborto anterior y ejecución local seis fases NO VERIFICADAS. |
| R02 | Fuente y CPU de atribución PASS; deltas solo con pares íntegros. Comparación GPU local pendiente, no tiempo de pasada aislado. |
| R03 | Fuente y elegibilidad CPU PASS; SH cero y gate cielo por receptor. Identidad de materiales, regresión de gameplay y coste GPU pendientes de runner. |
| R04 | Fuente y CPU PASS de ponderación ocluida; fixture de píxel pendiente. Profundidad radial aproximada, no cobertura universal. |
| R05 | Fuente parcial: fallback nativo por receptor y dependencias ópticas ampliadas; captura estática con envMap externo explícitamente bloqueada. Lóbulos especiales y callbacks externos no acreditados. |
| R06 | Fixtures de archivo inválido y contexto perdido real preparados, NO EJECUTADOS. Huella nueva exige reconstrucción/reexportación de archivos incompatibles, nunca migración forzada ni borrado. |
| R07 | Fixtures HDR/EXR y cajas anteriores preservados; QA gráfico pendiente. |
| R08 | Fixture de conservación difusa horneada y PBR nativo preparado; paridad energética completa NO ACREDITADA. |
| R09 | 126/126 Node PASS, 120 anteriores byte a byte; core TS alternativo PASS, consumidor exacto BLOQUEADO; 94 checks browser esperados, NO EJECUTADOS. |
| R10 | Entrega parcial auditable; aprobación CORR-004 registrada con QA parcial; CORR-005 abierto, S06 abierto, S07 bloqueado. |

No se declara resuelto todo el alcance. Se conserva el histórico y no se modifican Century Engine, Generation I, Unreal Engine, Git ni dependencias. La estrategia de fallback para envMap externo y cero SH residente es una decisión de implementación declarada; requiere QA del usuario antes de aceptación. No se añade caché avanzada de sombras correspondiente a S08.

## Estado posterior — cierre de S06

S06 cerrado por titular el 28/11/2026, mediante la resolución y aprobación de CORR-006 revisión 4. Los estados anteriores corresponden a la evidencia histórica de este Gate; no implican nueva aprobación individual ni PASS universal. Ver `docs/qa/S06-CLOSURE-QA.md`.
