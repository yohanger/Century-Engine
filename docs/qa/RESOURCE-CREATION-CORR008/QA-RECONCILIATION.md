# Reconciliación de QA — CORR-008

Fecha local: 30/11/2026. Se conserva la autorización literal de CORR-008 y su Amendment CE-EDITOR-RESOURCE-CA-001. La ratificación CE-GAMEPLAY-CA-002 adjunta autoriza Gameplay en secuencia, después de completar CORR-008; no se interviene su implementación en esta entrega.

## Evidencia y procedencia

SOURCE_BASELINE CORR-008: 5.764 archivos, SHA-256 `661424810b7c0b3c95c6616f51980c60290a9fd176136204aebc4743b322e755`. Inventario QA original: 1.752 archivos, SHA-256 `bacf022d4c64b9f8686571e6f4cb633f33db826d2fb8b10e56d3895dd10c674b`, coincidente con la ejecución Windows (Node v26.13.1), `sourceDifferences: []`. La huella tiene el alcance definido en `editor-build-fingerprint.mjs`; no acredita por sí sola todos los archivos Electron ni los cambios locales fuera de dicho inventario.

Compilación Editor/Runtime PASS; creación Node 14/14; creación Project Electron 31/31; Timeline Node 16/17; Timeline Electron FAIL antes de sus comprobaciones. Resultado global FAIL. Advertencias CSP, localStorage de Node y Vue conservadas en los registros originales. No repetir compilación ni las pruebas de creación acreditadas si no cambia ninguna entrada de producto.

## Diagnóstico y alcance

1. La aserción de arrastre de S06 fue redactada antes de `LF-FILMMAKER-NATIVE-CINEMATIC-RESOURCE-CA-001`. El tipo `cinematic` identifica ahora tanto recursos nativos no embebidos (`project.cinematics`) como proyecciones derivadas de `project.timelines`. El contrato de arrastre transporta identidad; `allEntries` y el destino autorizan el recurso. La prohibición de arrastre de las películas derivadas/embebidas continúa en ProjectPanel. Mantener verificación de Timeline, comprobar Cinematic nativo y rechazo en destinos exclusivos de Timeline; comprobar protección de derivados en el DOM productivo. No eliminar restricciones de consumidores ni cambiar permisos del producto para superar un test.
2. La fixture monta TimelinePanel sin `timelinePlaybackKey`, que el componente exige. Montar el transporte real con `createTimelinePlayback`, contexto reactivo y liberación, como App.vue. Actualizar los selectores de la antigua biblioteca lateral al popup contractual posterior S12-G005 y la creación independiente de CA-001. Conservar las pruebas de creación/cancelación, selección, búsqueda, exclusión de películas, menú, duplicación, Undo/Redo y ancho compacto. Las operaciones de importación FilmMaker y el historial siguen usando sus funciones productivas; no sustituir por mocks de resultados. No intervenir el producto ni alterar mínimos de comprobación.

## Acción y aceptación

Reejecutar los dos bloques de Timeline afectados (sin invalidar PASS previos). Mantener evidencias anteriores, nuevos resultados y cobertura manual pendiente. El estado global no es PASS mientras existan fallos o verificaciones contractuales sin resolver. No se autoriza modificar el Gameplay Framework anticipadamente, ni implementar Materiales/Scripting. El nuevo Gate de Gameplay queda registrado con R01–R90 y autorización condicionada al cierre de CORR-008.

## Resultado de la intervención de QA

Tres archivos de QA modificados: test Node de biblioteca, fixture Electron de biblioteca y catálogo de suites. Ningún archivo de producción modificado. El catálogo conserva las cuatro tareas previas, separa la fixture histórica en una quinta tarea y mantiene cobertura manual. La fixture usa un registro de Cinematic nativo generado por la factoría productiva para probar el catálogo/arrastre; no acredita creación ni persistencia de su cuerpo. Retira ese registro de preparación antes de comprobar historial. Conserva importación real de `.nfm` y las pruebas de Timeline.

14/14 Node de creación PASS de nuevo. 12 aserciones de payload con funciones productivas y registros de fixture PASS (no sustituye el test con allEntries). Sintaxis JS de prueba y script HTML válida, JSON válido. Timeline Node y Electron ENVIRONMENT: falta Vite. Node local v22.16.0; no se ha certificado el entorno Windows. Los dos FAIL originales permanecen como evidencia hasta reejecución satisfactoria. No se modifican shaders, Runtime, Electron, proyecto ni dependencias. SHA inventario QA de esta revisión: `8373c57110875615e0dac238912993e034b516e6ef81c36eb845c38329ed2a72` (1.752 archivos). Los archivos de producto son idénticos a los del QA Windows anterior dentro de este baseline; no se afirma identidad de archivos locales no inventariados.

Comando dirigido: `npm run test:suite -- resource-creation-activation --only resource-creation-timeline-node --only resource-creation-timeline-electron`. La selección no acredita cierre integral; conservar manual de creación/Cinematic/escena/inspectores/Code, foco, persistencia y costes comparativos. No repetir suites ya acreditadas en ausencia de cambios que las invaliden. Gameplay G001 permanece autorizado y bloqueado por secuencia, sin implementación.
