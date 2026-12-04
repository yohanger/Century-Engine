# Cierre documental — objetivo técnico 01
Fecha local: 30/11/2026.
Gate: `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY`.
Estado objetivo 01: CERRADO / APROBADO. Estado Gate: ABIERTO.

## Baseline y alcance
Entrada: CENTURY_ENGINE_RENDER_STABILITY_S01_G001_CORR002_PATCH_FIXTURE_SOURCE_BASELINE.zip, 5.580 archivos. SHA-256: 59054fa4cab1633b4ac9d741be52f6ceb0414d83d99dd0b4b61deeb9536c9fe5.
Se verificaron los hashes del CHANGE, SOURCE_BASELINE y Ledger de PATCH_FIXTURE y la integridad del ZIP. No se dispone del árbol local completo del usuario para comparar modificaciones externas. Las evidencias son QA local aportado por el usuario, no una nueva ejecución en este entorno.

## Aceptación
- Implementación del parche versionado: acreditada por fuentes y suite instalada.
- Node: 18/18 PASS, 0 FAIL, 0 SKIP (O01-E01).
- Compilación Editor y Runtime: PASS (O01-E02).
- Intel UHD 605 ANGLE D3D11: 21/21 PASS (O01-E03).
- SwiftShader ANGLE Vulkan: 21/21 PASS (O01-E04).
- PlayWorld Resource Integrity: 32/32 PASS (O01-E05); backend no acreditado explícitamente por ese runner.
- Ratificación y autorización expresa: O01-E06.

## Límites
Se cierra exclusivamente el objetivo 01: parche reproducible de propiedad de geometrías, VAO, texturas y targets, recuperación de generación GPU, liberación y aislamiento de Lensflare en las rutas acreditadas. El incidente original no se atribuye inequívocamente a Lensflare. Las pruebas de controles simulados no acreditan interacción física. Las obligaciones generales de R01–R16 no se cierran globalmente: otras rutas de GPU y Shadow Manager, ciclo de mundos, input, Radiance, disponibilidad, GameManager, paridad, X4122/CSP, QA y rendimiento se mantienen. No se traslada ni elimina ningún requisito. Cierre ordinario del objetivo acotado, no cierre excepcional del Gate.
El siguiente objetivo es 02 — Integridad de EditorWorld y PlayWorld, solo auditoría; no se autoriza implementación.

## Historial de estados reconciliados
Se conservan los Ledger anteriores en el SOURCE_BASELINE. Los registros GATES y ROADMAP históricos quedan intactos; se añaden registros del objetivo, sin crear un Gate independiente. Estados anteriores de las filas actualizadas:

- RS-S01-C2-R02 (fila 93): Parcial — Parche localizado, pruebas de fuentes PASS; bundle npm y GPU pendientes
  - TRACEABILITY anterior: Parcial — Parche localizado, pruebas de fuentes PASS; bundle npm y GPU pendientes
- RS-S01-C2-R03 (fila 94): Parcial — Callbacks segundo contexto probados en Node; GPU pendiente
  - TRACEABILITY anterior: Parcial — Callbacks segundo contexto probados en Node; GPU pendiente
- RS-S01-C2-R05 (fila 96): No verificado — staleGpuOperations y GL real pendientes
  - TRACEABILITY anterior: No verificado — staleGpuOperations y GL real pendientes
- RS-S01-C2-R15 (fila 106): Bloqueado — Vite no disponible; Intel y SwiftShader no acreditados
  - TRACEABILITY anterior: Bloqueado — Vite no disponible; Intel y SwiftShader no acreditados
- RS-S01-C2-CONS-GPU (fila 109): Parcial — Parche extendido; 8 pruebas de fuente PASS; Electron pendiente
  - TRACEABILITY anterior: Parcial — 21 checks Electron, bundle exacto, más familias GPU
- RS-S01-C2-INT-GPU (fila 119): Histórico Intel PASS / actual pendiente — No se modificó el parche anterior. Nueva ejecución WebGL Intel/SwiftShader no acreditada.
  - TRACEABILITY anterior: Histórico Intel PASS / actual pendiente — No se modificó el parche anterior. Nueva ejecución WebGL Intel/SwiftShader no acreditada.
- RS-S01-C2-FINAL-R01 (fila 130): Histórico PASS parcial — 21 checks previos; 71 Radiance actuales sobre Intel. Reproducir escena exacta y nueva regresión.
  - TRACEABILITY anterior: Histórico PASS parcial — 21 checks previos; 71 Radiance actuales sobre Intel. Reproducir escena exacta y nueva regresión.
- RS-S01-C2-FINAL-R02 (fila 131): Histórico PASS parcial — Parche conservado; 71 checks actuales incluyen limpieza. Reejecutar 21.
  - TRACEABILITY anterior: Histórico PASS parcial — Parche conservado; 71 checks actuales incluyen limpieza. Reejecutar 21.
- RS-S01-C2-FINAL-R03 (fila 132): Parcial — 29 checks mundo; recurso exacto original no identificado.
  - TRACEABILITY anterior: Parcial — 29 checks mundo; recurso exacto original no identificado.
- RS-S01-C2-FINAL-R05 (fila 134): PASS local previo — Cero detectadas en 71 checks; no cobertura universal.
  - TRACEABILITY anterior: PASS local previo — Cero detectadas en 71 checks; no cobertura universal.
- RS-S01-C2-FINAL-R15 (fila 144): BLOCKED / histórico Intel PASS — Nueva ejecución de 7 grupos sin Vite; 29+71 anteriores conservados. SwiftShader no acreditado.
  - TRACEABILITY anterior: BLOCKED / histórico Intel PASS — Nueva ejecución de 7 grupos sin Vite; 29+71 anteriores conservados. SwiftShader no acreditado.
- RS-S01-C2-ADDON-FLARE (fila 152): Node PASS / GPU pendiente — Reproducción del conflicto con constructor original y SceneResources real, primitivas simuladas; parche de geometría exclusiva. Incidente concreto no atribuido.
  - TRACEABILITY anterior: Node PASS / GPU pendiente — Reproducción del conflicto con constructor original y SceneResources real, primitivas simuladas; parche de geometría exclusiva. Incidente concreto no atribuido.
- RS-S01-C2-PATCH-FIXTURE (fila 155): Implementado / QA local pendiente — Original y parcheado: 17 PASS, 1 SKIP por paquete ausente, 0 FAIL; falta 18/18 local y GPU
  - TRACEABILITY anterior: Implementado / QA local pendiente — Original y parcheado: 17 PASS, 1 SKIP por paquete ausente, 0 FAIL; falta 18/18 local y GPU

## Entrega
Solo documentación, evidencias y Ledger. Ningún código, test, script, configuración o dependencia modificado. No se modifica Century Radiance. No se ejecuta Git.
