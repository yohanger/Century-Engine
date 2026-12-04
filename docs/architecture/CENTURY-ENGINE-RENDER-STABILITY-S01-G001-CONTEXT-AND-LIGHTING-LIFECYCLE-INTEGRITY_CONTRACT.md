# Render Stability S01 G001 — Context and lighting lifecycle integrity

Ratificado y autorizado expresamente por el titular el 30/11/2026. Identificador: CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CONTEXT-AND-LIGHTING-LIFECYCLE-INTEGRITY. Entrada: CORR-004 PARTIAL SOURCE_BASELINE; hash en la evidencia de entrada. CR-CA-027/028/029 y CR-CA-030 conservan precedencia; no se reabren S05/S09. Solo se autoriza integración del host; cualquier extensión incompatible o modificación de Radiance exige Amendment previo. Obligaciones de materiales y Physics Material permanecen abiertas. S02 catálogo/SkyMap, S03 View Modes y limpieza general excluidos.

## Requisitos ratificados y aceptación

| ID | Obligación |
|---|---|
| R01 | Distinguir pérdidas WebGL2 de invalidaciones ópticas y determinar causas mediante evidencia. |
| R02 | Coordinar Renderer, Radiance Session y SceneGraph reutilizando recuperación existente. |
| R03 | Reconstruir recursos GPU preservando materiales, sombras, entorno y datos construidos. |
| R04 | Corregir estados de error que impidan recuperar sesión; no reinicios silenciosos. |
| R05 | Integridad durante Build Lighting. |
| R06 | Integridad durante Build Environment y Build All. |
| R07 | Preservar resultado válido ante cancelación/error; publicación coherente con revisión de autoría. |
| R08 | Activación, desactivación, modificación y eliminación de luces respetando Static/Stationary/Movable. |
| R09 | Preservar sombras, materiales, entorno, iluminación construida y Play Mode. |
| R10 | Liberar Workers, targets y recursos temporales; impedir publicación obsoleta; actualización selectiva. |
| R11 | Diagnósticos de pérdidas, generaciones, revisiones y construcción; sin trabajo redundante por frame. |
| R12 | QA automatizado, build Editor/Runtime, Electron y WebGL2 SwiftShader e Intel UHD 605; cero advertencias propias. |

SOLID, SSoT, EXTEND BEFORE DUPLICATE; sin nuevas dependencias ni mecanismos paralelos. Evaluar costes en N5030/UHD605/4GB Windows 10 Compatibility, no acreditar mejoras sin benchmarks. Pruebas de operaciones ordinarias, construcción repetida, cancelación, edición concurrente, pérdida/restauración real, Play Mode y conservación del estado. Runners con condiciones reales y liberación de procesos, sin debilitar aserciones. Entregar CHANGE, SOURCE_BASELINE, SHA-256 y Ledger de seis hojas, preservar historial. Separar implementación, tests, compilación, QA local, aprobación y cierre. Autorización literal: Listo. CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CONTEXT-AND-LIGHTING-LIFECYCLE-INTEGRITY autoriza comenzar.
