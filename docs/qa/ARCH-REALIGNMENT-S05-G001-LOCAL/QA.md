# S05-G001 · Evidencia local en Windows

Fecha 29/11/2026. Gate autorizado y abierto. La integración de producción de Century Radiance sigue incompleta. Los requisitos y criterios de CR-CA-027 permanecen vigentes.

## Entrada y entorno

La totalidad de los 5.053 archivos del ZIP NATIVE_COMPATIBILITY coincide con el árbol de entrada. SHA-256 de entrada `20acc90c60bb1104ea35bcf98180309d1791548e8840464dcf557c56abf6b808`. Node 26.13.1, npm 11.20.0, TypeScript 5.9.3 en host y vendor, Electron 44.5.1, Three 0.186.1. Los dos `npm ci` terminaron con código cero y se conserva su salida. Electron se instaló con su script y checksums de la dependencia verificada. Windows detecta Intel UHD Graphics 605. Los diagnósticos WebGL identifican ANGLE D3D11 en las ejecuciones de hardware y SwiftShader en las de software.

## Regresión S07-R09 / S08-R01

Se usó la fixture histórica con PBR base, composición visual desactivada, Compatibility, Sun y Point Stationary, Spot desactivado, CapturedScene Sky, atlas Hybrid con seis receptores, ILC con 600/572 sondas y dos capturas HDR válidas residentes. La escena contiene ocho primitivas y 96 triángulos. Ambos ensayos de Edge registraron 749 × 334, 540 muestras GPU válidas en seis fases, cero consultas pendientes, perdidas o disjuntas y cero actualizaciones completas durante el movimiento. El ensayo con ventana visible conservó el foco. Se guardaron ambos JSON emitidos por la aplicación, la identidad del backend y la comparación de p50 y p95 por fase.

| Fase | GPU p95 S06 rev4 (ms) | GPU p95 Edge visible (ms) | RAF p95 Edge visible (ms) |
|---|---:|---:|---:|
| Reposo | 4,33 | 12,56 | 33,80 |
| Cámara | 4,07 | 10,18 | 16,80 |
| Puerta | 6,78 | 18,15 | 49,90 |
| Movimiento combinado | 6,97 | 20,57 | 49,90 |
| Movimiento combinado sin sombras | 2,71 | 9,64 | 16,80 |
| Movimiento combinado sin entorno | 6,61 | 18,24 | 33,40 |

La repetición visible redujo algunos tiempos respecto de la primera ejecución sin ventana. Ambas superan la referencia GPU en las seis fases. La evidencia acredita cobertura y estabilidad de los contadores incrementales del banco histórico. La causa de la diferencia frente a S06 rev4 permanece abierta. Las mediciones del banco no prueban coste ni paridad de gameplay del host.

## Cambios y límites

| Requisito | Ruta y prueba | Estado respaldado |
|---|---|---|
| S09-R01 | `scripts/fixtures/editor/radiance-integration.html`, Worker real, Edge y Electron | Inspección sobre la escena nativa verificada. Transferencia y registro incremental en producción pendientes. |
| S09-R02/R03 | `Toolbar.vue`, `WorldSettingsPanel.vue` | Build transaccional y parámetros lumínicos efectivos pendientes. |
| S09-R04 | `ThreeLightingAdapter.ts`, `tests/browser/Lighting.browser.ts` | La fixture verifica adopción de Spot sin cambiar emisor, jerarquía, target, cookie ni parámetros. La política de sombras y de movilidad de producción sigue pendiente. |
| S09-R05 | `postvolume.js`, `postvolumes.js`, `Inspector.vue`, `scripts/test-post-s01-g002.mjs` | Alcance global aplicable desde la cámara mediante el volumen y perfil existentes. 40/40 en la prueba focal. Sky Light, capturas y volumen de importancia pendientes. |
| S09-R06 | `ThreeLightmapAdapter.ts`, `ThreeIndirectAdapter.ts`, `tests/browser/Indirect.browser.ts` | Conservación de hooks y clave de programa del material PBR. La prueba de ILC mide la transferencia y comprueba los callbacks en WebGL. Integración en PBR/LookPipeline del host pendiente. |
| S09-R07/R08 | Formato de escena y exportación, Play y Runtime | Pendientes los activos publicados y su consumo, persistencia y paridad integrada. |
| S09-R09 | `scripts/qa-electron-webgl-runner.mjs` y sus puntos de entrada | Corregida la posición de la URL en argv de Electron en Windows. La fixture de inspección pasó sus 14 comprobaciones. Algunas suites de Inspector registraron timeout; se conservan los logs. |
| S08-R02–R08 | Bench CPU, fixture WebGL y comparación GPU histórica | No se acredita optimización, evaluación de SSR, escalado, presupuesto ni estabilidad prolongada del host. |

El diagnóstico de proceso mínimo de Electron reproduce exit `-1` y ausencia de salida con la URL antes del identificador. Con la URL al final obtiene exit `0` y los argumentos completos. Se conservan ambas ejecuciones y los resultados de las fixtures con sus comprobaciones originales.

## Compilación y pruebas

La compilación final del Editor y el Runtime terminó con código cero. El vendor pasó typecheck y 139 pruebas Node. En la ronda WebGL normal y con traza se emitieron 128 y 132 comprobaciones correctas, respectivamente, en cada backend. Se conserva el tipo de GPU del propio contexto de prueba. En el primer benchmark visual de Intel hubo 658 muestras válidas de 720. El temporizador agotó los ocho puestos de cola y perdió 62 consultas, con cero consultas disjuntas y cero pendientes al finalizar. La repetición usa una cola acotada a 90 en esa fixture para observar el mismo tramo de cada fase con el conteo y los plazos originales.

Las pruebas de World Settings y Viewport World en Electron pasaron. Las fixtures de Inspector de escena y de materiales conservan fallos reproducidos. El Inspector de escena falla al asignar `on` en una referencia indefinida. El Inspector de materiales registra fallo en «Edición directa crea override local» y además agotó el plazo del proceso. La paridad de un juego exportado sigue sin acreditarse.

Las salidas en `evidence/` conservan comandos, errores y códigos de salida. Los warnings de compilación, shaders y proceso del navegador forman parte de la evidencia. La verificación de manifiesto mide la integridad del contenido.
