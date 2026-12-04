# Century Radiance Generation II — Documento de continuidad

**Fecha de corte:** 28 de noviembre de 2026.  
**Baseline de trabajo:** `0.0.7-s06-corr.5` (paquete `@century/radiance`).  
**Sprint activo:** S06 — Sky Light, IBL and Reflection Environment.  
**Próximo Gate:** `CENTURY-RADIANCE-S06-G001-CORR-006-REFLECTION-BINDING-AND-WEBGL-STATE-INTEGRITY`.  
**Estado de este traspaso:** CORR-006 propuesto; no se ha ejecutado en este hilo. Este documento NO constituye autorización de implementación. Si existe una ratificación posterior en otro hilo, comprobarla expresamente antes de actuar.

## 1. Objetivo y arquitectura contractual

Estamos finalizando Century Radiance Generation II, módulo de iluminación independiente que posteriormente sustituirá las implementaciones de iluminación correspondientes de Century Engine. El objetivo es producir videojuegos, especialmente narrativos y de terror, sin prolongar innecesariamente el desarrollo del motor. Se prioriza iluminación precalculada de calidad, rendimiento en GPU integrada y un presupuesto de 60 FPS como objetivo, no como resultado garantizado.

La autoridad es `CR-CA-017-TYPESCRIPT-NATIVE-ARCHITECTURAL-REFOUNDATION`, ratificado el 27 de noviembre de 2026. Unreal Engine 4.1 es referencia técnica y arquitectónica obligatoria. Consultar su fuente privada de solo lectura; no copiar, traducir ni incorporar su código, shaders o activos propietarios. La referencia tiene SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`.

- TypeScript: procesamiento CPU. GLSL: operaciones GPU. WebGL 2: backend inicial. Three.js: rasterización y PBR base. En CORR-005 la integración ambiental comprueba Three.js r186; Vite 6.4.6 acreditado en QA local. Consultar package.json y lockfile actuales para versiones exactas.
- Radiance: política y transporte de iluminación directa, sombras, Lightmass, lightmaps, ILC, Sky Light, Reflection Environment y composición óptica autorizada.
- Century Engine: World, escenas, nodos, jerarquía, identidad, transformaciones, serialización, recursos, física, scripting, eventos y simulación atmosférica. Radiance consume estado, no duplica esas autoridades. El contexto WebGL pertenece al consumidor; los recursos creados por Radiance pertenecen al módulo.
- Generation I (Rust/WASM, Jolt y DDGI anteriores) queda preservada históricamente, no como dependencia activa. No retomar sus Gates ni mezclar sus números de Sprint con los de Generation II.
- Hybrid predeterminado; movilidades Static, Stationary y Movable; evitar doble contribución energética. Construcción editorial explícita. Mover cámara, puerta u objeto móvil no debe hornear ni recapturar automáticamente. Trabajo pesado mediante Workers, protocolo tipado, progreso, cancelación y transferencia de buffers cuando proceda; una Promise por sí sola no garantiza no bloquear el hilo principal.
- API pública tipada/versionada, independiente de Vue, Electron y stores del editor. Mantener el Playground únicamente para validación; no abrir un Gate de rediseño, decisión explícita del usuario. Solo ajustar controles imprescindibles para QA y nombrarlos como aparecen realmente.

## 2. Roadmap ratificado

| Sprint | Objetivo | Estado al corte |
|---|---|---|
| S00 | Fundación independiente, lifecycle, WebGL 2, Worker, QA y contratos | Aprobado y cerrado; pendientes históricos conservados |
| S01 | Scene Registry & Spatial Acceleration | Aprobado y cerrado |
| S02 | Direct Lighting y sombras | Aprobado y cerrado |
| S03 | Lightmass editorial explícito | Aprobado y cerrado |
| S04 | Lightmaps, publicación y consumo | Aprobado y cerrado con pendientes documentados |
| S05 | Indirect Lighting Cache y SH | Aprobado y cerrado con pendientes documentados |
| S06 | Sky Light, IBL, Reflection Environment | ABIERTO; CORR-005 tiene QA gráfico parcial, CORR-006 siguiente |
| S07 | Visual Composition; evaluar AO, exposición, Tone Mapping, Bloom, Color Grading y Post Process Volumes | BLOQUEADO / no autorizado |
| S08 | Performance & Stability; evaluar sombras avanzadas y SSR condicionado | No autorizado |
| S09 | Integración con Century Engine y sustitución por contribución | No autorizado |
| S10 | Century Runtime parity & release | No autorizado |

La estructura S00–S10 se contrastó con el Roadmap histórico de CORR-001; los estados posteriores se toman de las ratificaciones del hilo. Confirmar el Roadmap del baseline CORR-005 antes de implementar. No adelantar S07/S08 ni integrar prematuramente. SSR permanece condicionado a viabilidad técnica, presupuesto y QA; no declararlo implementado. S06 no puede cerrarse trasladando alcance funcional obligatorio a S07. Requiere evidencias y aprobación/cierre expreso del usuario.

## 3. Qué se ha desarrollado en S06

- Gate principal: Sky Light (Captured Scene / Specified Cubemap), IBL, HDR cubemaps, irradiancia ambiental, reflexiones especulares, Sphere y Box Reflection Capture, paralaje, influencia/prioridad/interpolación, filtrado por rugosidad.
- CORR-001: alcance integral adicional de HDR/EXR, movilidad, cajas orientadas, influencia por fragmento, persistencia, GI en reflexiones, Specular Occlusion, PBR, visibilidad ambiental, benchmark y recursos. Preservar R01–R12 del Gate original.
- CORR-002: completar ruta compartida de captura HDR y presupuesto; reflexiones locales funcionaron, persistía Captured Scene con `GL=0x502`.
- CORR-003: corregir Captured Scene y reducir coste estable de Environment mediante revisiones, sin reconstrucción por cámara. QA funcional de ruta HDR; no sustituirla. Quedó investigación del coste durante gameplay.
- CORR-004: historial acotado de IDs de primitivas, actualización incremental de ILC y Environment, pertenencia luz-primitiva incremental, timer GPU y benchmark determinista. 120/120 Node PASS. Aprobado expresamente por el usuario con QA parcial, sin declarar cumplidos los pendientes.
- CORR-005: política RAF (reinicios acotados durante warmup, conservar picos durante medición, abortar timestamps inválidos y guardar diagnóstico), comparaciones GPU solo con cobertura íntegra, binding ILC persistente fuera de cobertura (SH cero y gate de Sky Light por receptor), oclusión antes de prioridad de capturas, conflictos de autoridad de envMap externo explícitos, huella de dependencias ópticas ampliada y nuevos fixtures de WebGL. No se han eliminado archivos ni cambiado dependencias activas. Puede requerirse reconstruir/reexportar archivos HDR antiguos cuya huella ya no sea compatible; no borrar históricos ni forzar migración. Captura estática con envMap externo restringida; compatibilidad universal PBR no acreditada. CORR-005 permanece abierto.

## 4. Últimas evidencias de QA local (CORR-005)

Dos ejecuciones del runner WebGL, ambas de la misma versión, reprodujeron las mismas cuatro comprobaciones fallidas. Logs íntegros en el paquete de continuidad.

| Verificación | Resultado |
|---|---|
| Manifiesto | 301/301 PASS |
| Fronteras del módulo | PASS |
| Typecheck núcleo y consumidor | PASS local |
| Node | 126/126 PASS, 0 fallos |
| Vite 6.4.6 | PASS (6,29 s SwiftShader; 7,83 s Intel) |
| WebGL SwiftShader | 90/94 PASS, 4 FAIL |
| WebGL Intel UHD Graphics 605 | 90/94 PASS, 4 FAIL |

Entorno del usuario: Windows, CMD, Intel UHD Graphics 605, ANGLE/Direct3D11; en la última ejecución Edge headless. La advertencia de chunk >500 kB de Vite no impidió compilar. No atribuir los fallos exclusivamente a SwiftShader. Las causas raíz todavía no se han demostrado.

| Check fallido | Evidencia exacta (idéntica en ambos backends) |
|---|---|
| `static-diffuse-no-gl-error` | `GL error state clear` — FAIL; no se registró código numérico |
| `environment-local-reflection-pixel` | `{"metal":[0,0,204],"reflected":[0,0,204]}` |
| `environment-real-context-restore` | `{"reflected":[0,0,204],"restored":[252,0,3]}` |
| `environment-occluded-priority-fallback-pixel` | `{"unblocked":[0,0,0],"scope":"black sky, blocked high priority, red visible low priority"}` |

Se acreditaron, dentro de los fixtures ejecutados: captura HDR, importación HDR/EXR, valores HDR >1, orientación, archivo/importación/rechazo inválido, conservación difusa horneada, paridad PBR de cielo, especular metálica, transición ILC sin reemplazar material, material compartido aislado, envMap externo preservado, actualización incremental e independencia de cámara. No equivalen a cobertura universal de materiales o escala de producción.

### Hallazgos de la auditoría anterior (hechos vs hipótesis)

- `adapters/three/ThreeEnvironmentAdapter.ts:43–67`: los bindings pueden liberarse/reconstruirse sobre materiales reutilizados, manteniendo la misma `customProgramCacheKey` (`|century-environment`). `onBeforeCompile` incorpora referencias a uniforms de cada binding. Hipótesis a demostrar: un programa reutilizado conserva las referencias anteriores tras la reconstrucción. Auditar también identidad de material/programa, versiones, hooks, texturas y su propiedad/disposición; no imponer recompilación global por fotograma.
- `tests/browser/Environment.browser.ts:29–37`: se construyen dos capturas, se exportan/importan, se simula liberación y rehidratación de recursos y solo entonces se toma el píxel local. Aislar lectura inmediatamente después de build, import y rehidratación; después pérdida/restauración real. Las capturas existen, pero el píxel inicial sigue azul; tras restauración real se vuelve rojo.
- `tests/browser/StaticDiffuse.browser.ts:37–44`: se pierde y restaura el contexto real y se ejecutan más operaciones antes de un único `getError` final. Registrar códigos GL y fronteras de operaciones, distinguir pérdida de contexto y errores nuevos. No hacer pasar la prueba mediante un drenado de errores silencioso ni desactivar checks.
- Revisar asimismo `ThreeLightmapAdapter.ts`, `EnvironmentComposition.ts`, `ThreeIndirectAdapter.ts`, `CaptureDependencies.ts`, `HDRCapture.ts`, `HDRReadback.ts`, `GpuFrameTimer.ts` y `GameplayTrial.ts` según relevancia. La ruta HDR acreditada se conserva, no se reescribe por hipótesis.

## 5. Rendimiento todavía pendiente

QA local CORR-004: benchmark `ABORTED` al 66,818 %, motivo `intervalo RAF inválido`. Cuatro fases con 90 muestras cada una; las dos fases de aislamiento OFF quedaron vacías. CORR-005 añade instrumentación/política, todavía sin benchmark local completo acreditado.

| Fase | GPU p50 (ms) | GPU p95 (ms) |
|---|---:|---:|
| Rest | 3,825 | 6,525 |
| Camera | 5,913 | 12,198 |
| Door | 16,610 | 19,911 |
| Multi ON | 13,399 | 17,117 |
| Multi Shadows OFF | Sin muestras | Sin muestras |
| Multi Environment OFF | Sin muestras | Sin muestras |

CORR-004 registró 213 frames incrementales, 17 reconciliaciones completas, 320 primitivas incrementales. Composición CPU p50 durante puerta: 0,3 ms. Los tiempos GPU son del render completo, no exclusivamente de las sombras. No inferir causa exacta del rendimiento ni garantizar 60 FPS. Completar seis fases con 20 frames de warmup y 90 muestras, esperar consultas pendientes y comparar `gpuComparisons.shadows` y `.environment` con cobertura íntegra. Conservar p95, máximos, `timingEvents` y errores. No bajar calidad o descartar frames para aprobar. Las sombras avanzadas se reservan para S08; no se excusa el coste obligatorio de S06.

## 6. Gate siguiente: CORR-006 (propuesto)

Identificador exacto: `CENTURY-RADIANCE-S06-G001-CORR-006-REFLECTION-BINDING-AND-WEBGL-STATE-INTEGRITY`.

| ID | Requisito |
|---|---|
| R01 | Aislar y resolver el error WebGL residual de Static Diffuse. |
| R02 | Auditar/corregir ciclo de vida de programas, materiales, uniforms y recursos ambientales. |
| R03 | Corregir consumo inicial de Reflection Captures (build, import y rehidratación). |
| R04 | Garantizar paridad visual antes y después de pérdida/restauración real de contexto. |
| R05 | Corregir consumo de captura secundaria ante oclusión de la prioritaria. |
| R06 | Preservar las 126 pruebas Node y 90 comprobaciones WebGL ya satisfactorias, agregar regresiones necesarias sin debilitar las previas. |
| R07 | Completar benchmark GPU de gameplay de seis fases pendiente. |
| R08 | Consolidar evidencias para el cierre de S06, conservando alcance obligatorio anterior. |

Aceptación: 126 Node anteriores preservadas + nuevas; 94/94 checks WebGL anteriores PASS + nuevas; validar SwiftShader y GPU Intel; reflejos locales correctos desde el inicio, paridad tras restauración y captura secundaria visible; estado GL íntegro con diagnóstico; no reconstrucción HDR por cámara/objetos móviles; benchmark completo comparable. No declarar PASS de tareas no ejecutadas. No cerrar automáticamente el Sprint.

## 7. Proceso de trabajo obligatorio

Actúa como arquitecto senior, español preciso, sin inventar. Contratos/Amendments > Gates > documentación. Código acredita implementación, QA acredita resultados. Conflicto contractual requiere Amendment; el usuario prioriza. Antes de proponer audita baseline, cambios locales, código, flujos, dependencias, licencias y costes. Si faltan fuentes, bloquear la implementación y solicitar el baseline exacto. EXTEND BEFORE DUPLICATE, SOLID, sin refactors ajenos, sin código duplicado, sin comentarios históricos en código/tests/scripts/config. Solo comentarios técnicos necesarios; preservar los existentes. Historial en docs y Ledger. Pre-1.0, sin migraciones forzadas y sin borrar archivos/historia.

No escribir código ni cambiar documentación de proyecto, Ledger o archivos fuente sin autorización literal del titular con la forma «Listo. [identificador exacto del Gate] autoriza comenzar». El nombre del Gate en este handoff NO es autorización. No operar Git ni modificar el repositorio. Entregar CHANGE ZIP, SOURCE_BASELINE y Ledger de seis hojas: ROADMAP, BACKLOG, DEPENDENCIES, GATES, EVIDENCE y TRACEABILITY. Incluir manifiesto de tamaños/SHA-256, hashes de entregables, delta exacto, sin builds/cachés/node_modules. Preservar pruebas y evidencia original; archivar fixtures cuando se modifiquen. Diferenciar IMPLEMENTADO, COMPILADO, TEST PASS, QA LOCAL PASS, APROBADO y CERRADO. Sin evidencia: NO VERIFICADO.

Flujo: Docs → Código → Ledger → Sprint → Gate → Implementación → QA → Evidencia → Aprobación → Cierre → Ledger. Gate debe exponer objetivo, mecanismo, requisitos, alcance, medios, evidencia, conflictos, acción y runners/tests. Mantener S06 abierto y S07 bloqueado hasta completar y acreditar alcance obligatorio y aprobación expresa del cierre.

## 8. Archivos que necesita el nuevo chat

Adjuntar o recuperar del chat anterior la última entrega real (no sustituir por una versión más antigua):

- `CENTURY_RADIANCE_GEN_II_S06_G001_CORR_005_SOURCE_BASELINE.zip` (302 archivos, 301 entradas de manifiesto verificadas en el hilo anterior).
- `CENTURY_RADIANCE_GEN_II_S06_G001_CORR_005_LEDGER.xlsx`.
- `CENTURY_RADIANCE_GEN_II_S06_G001_CORR_005_SHA256.txt` y, si se requiere verificar el delta, `CENTURY_RADIANCE_GEN_II_S06_G001_CORR_005_CHANGE.zip`.
- `UnrealEngine-4.1.zip` (referencia privada, hash de sección 1).
- Este documento y los tres logs incluidos en el ZIP de continuidad (QA CORR-005 SwiftShader, GPU Intel y diagnóstico CORR-004).

La última entrega CORR-005 fue verificada en el hilo anterior, pero sus ZIP/Ledger no están montados en el entorno de este traspaso. No se ha vuelto a certificar aquí su integridad ni se ha regenerado el baseline. El ZIP histórico CORR-001 disponible no puede sustituirlo. Los cambios locales no publicados son NO VERIFICADOS.

Repositorio de Century Engine para consulta: https://github.com/yohanger/Century-Engine/tree/1.0 . No asumir que contiene la versión CORR-005 exacta ni modificarlo. El módulo se valida actualmente de forma independiente, aunque el usuario lo tiene en `source_baseline29\vendor\century-radiance`.

Comandos locales en CMD: `npm ci`, `npm run verify:manifest`, `npm run qa`; para solicitar el backend predeterminado del navegador: `set RADIANCE_QA_GPU=1` seguido de `npm run qa:webgl`. Para regresar a SwiftShader: `set RADIANCE_QA_GPU=` antes del runner. Confirmar renderer de cada resultado. Playground: `npm run dev`, http://127.0.0.1:4178/ . Usar los nombres reales de los controles, no rediseñarlo.

## 9. Primera acción en el nuevo chat

Leer este traspaso, revisar los logs y localizar el baseline CORR-005, Ledger y referencia UE. Auditar su integridad y contrastar el Gate propuesto con el alcance pendiente. Confirmar el estado de autorización: si aún no se ha ratificado CORR-006, presentar la declaración exacta y esperar autorización. Si el titular ya la ratificó expresamente y se aporta dicha evidencia, ejecutar únicamente CORR-006. No comenzar desde S00, no reabrir Sprints cerrados sin conflicto acreditado y no comenzar S07. Tras entregar la corrección, solicitar QA local de ambos backends y benchmark de gameplay; esperar evidencia y aprobación antes de cerrar S06. Después seguir el Roadmap S07–S10, un Gate a la vez.
