# Estado de implementación de Gameplay G001

## Estado del árbol actual

El directorio Player y su controlador especializado se retiraron del árbol activo. GameMode conserva las reglas de escena y GameManager sigue siendo opcional. Los eventos espaciales reciben el nodo y la vista del contexto que los activa. Cada ViewModel se abre mediante una referencia explícita a su participante y tiene sus propios slots, objetos y ciclo de vida. Database conserva su inventario, actores y recursos sin exponer un registro FPS al intérprete.

El prefab de primera persona conserva tres scripts editables y las operaciones de locomoción, cámara e interacción sobre APIs públicas. Camera3D conserva el FOV vertical de escenas existentes. El prefab fija su propio FOV horizontal en la cámara. La cámara base también se puede usar como fuente y destino de salida de Timeline.

Los proyectos existentes conservan la configuración de autoría retirada en los datos históricos al volver a guardarse. Las partidas anteriores sin datos Player admiten el camino genérico. Las partidas con poses o slots del controlador retirado se rechazan antes de cambiar el mundo, y su archivo original queda disponible para una conversión que requiera referencias de autoría.

Este registro describe el árbol de trabajo. La ejecución estructurada de QA, la matriz R01–R194 y el inventario que acompañan al código indican el estado de cada obligación.

## Estados anteriores conservados

Fecha local: 30/11/2026. NO es una versión aprobada ni una entrega final del Gate. No aplicar al proyecto autoral como sustitución estable. CORR-008 está cerrado documentalmente; Gameplay G001 permanece abierto bajo CA-003 íntegro (R01–R194), sin trasladar ni eliminar obligaciones.

## Implementado en fuentes

- `play-controls.js`, `play.js`, `play-input.js`: separar avance temporal, foco del documento propietario y política de captura. Mantener InputState; liberar y reasignar listeners al cambiar documento; limpiar entrada al perder foco y al terminar sesión. Simulación ordinaria no requiere foco o Pointer Lock. Mantener pausa modal explícita y avance manual. `play-nodes.js`: limpiar entrada al iniciar transición de escena.
- `play-camera-shake.js`: consumir la misma decisión de avance del reloj, sin depender del foco.
- `game.input.setPointerLock(enabled)` y `pointerLocked`: política explícita, solicitud sujeta a activación del usuario; no introducir otro sistema de entrada. Declaraciones públicas sincronizadas y documentación dirigida. La plantilla FPS solicita captura en su script. La locomoción de dicha plantilla conserva aún la dependencia de Player; no se han migrado scripts autorales existentes.
- No se ha eliminado ningún archivo de Player ni se han alterado Jolt, Renderer, Radiance o dependencias. No se ha creado otro Gameplay Framework.

## QA ejecutado

Node v22.16.0 Linux. Runner seleccionado `generic-gameplay-input-node`: 30/30 PASS (9 pruebas nuevas con frontera DOM simulada y métodos productivos, 21 Camera Shake). Inventario QA 1753 archivos SHA-256 `82039250696da7569e31aa2198a836fcd2932575ee7f3ee3e51d6f9923325212`; diferencias durante ejecución: []. No acredita Electron, eventos reales de sistema operativo, Jolt, ni paridad de proyecto exportado. Regresión ampliada: 119/121 PASS; los mismos dos fallos G005-14 y G005-16 se reproducen antes (110/112 PASS). SHAKE-14 se reconcilió con CA-003: ahora verifica avance sin foco y congelación con pausa modal; se conserva SHAKE-13 sobre pausa y paso. Sintaxis 8 archivos JS/mjs y JSON del runner PASS; declaración de API y copia de VS Code idénticas. Build: ENVIRONMENT, Vite ausente (exit 127). Sin pruebas Electron ni benchmarks realizados. Las advertencias previas conservan estado.

## Obligaciones pendientes dentro del mismo Gate

- R15–27: completar inventario de contratos y dependencias indirectas, reproducir el defecto original FPS con proyecto real. R28–43: retirada integral de Player, identidad, API, configuración y control especializado. R44–56: acreditar nodos y gameplay genérico, física y scripting real. R57–69: completar validación de entrada por dispositivo, captura real y enrutamiento; el avance principal está intervenido, pero quedan consumidores especializados de entrada/mandos y políticas de interacción. R70–79: desacoplar GameMode y reglas del personaje. R80–98: generalizar Database y separar datos compartidos de estado por instancia. R99–109: sustituir dependencias de cámara, eventos, interacción y ViewModel manteniendo sus funcionalidades. R110–121: adaptar FPS ordinario, acreditar todas sus capacidades sin jugador global. R122–130: reconciliar toda API y declaraciones de Player. R131–142: limpiar inspector, configuración, persistencia, guardado y exportación; no eliminar datos autorales. R143–153: ciclo de vida real, medir CPU/RAM/asignaciones/costes. R154–180: QA funcional genérico/FPS, Jolt, cámara, Database, exportación, sesiones y regresiones; la prueba dirigida de entrada no cubre estos criterios completos. R181–194: mantener restricciones y cierre integral, registrar eliminaciones cuando ocurran. R01–14 y criterios de aceptación siguen vigentes.
- Pendiente de resolver específicamente: múltiples instancias FPS y política de captura, captura física y transferencias entre documentos Electron, eventos y controles especializados, pausas de interfaces y contexto de foco, persistencia y recuperación, documentación completa y compatibilidad contractual. No atribuir resultado positivo a estas verificaciones.

La próxima intervención de este mismo G001 debe realizar la sustitución de consumidores antes de eliminar `player/`. El usuario no necesita aplicar ni repetir pruebas locales en este corte intermedio. Conservarlo como base de trabajo, no como versión funcional aprobada. Materiales, Shader Graph y Typed Node API siguen bloqueados por el cierre de G001.

## Continuación 01/12/2026 — física y Database

Consultar PHYSICS_DECOUPLING.md y evidencias asociadas. Adaptador físico por instancia, consulta de sensores explícita, guardado lógico independiente de jugador. Se conserva el puente Player exclusivamente mientras se sustituyen sus consumidores. Selección QA 98/98 PASS (30 entrada, 64 física/reglas/Timeline con frontera simulada, 4 DB). Jolt real ENVIRONMENT; compilación y Electron no acreditados. No se eliminan archivos ni se trasladan obligaciones. Este corte sustituye al parcial anterior como punto de trabajo, no como versión aprobada. CHANGE acumulativo respecto al baseline CORR-008 reconciliado, ya que el primer corte no debía aplicarse.

## Continuación 01/12/2026 — scripts y captura por instancia

Ver NODE_INPUT_AND_FPS_CONSOLIDATION.md. Selección 105/105 PASS; regresión adicional 32/35 con tres fallos ya presentes. No se completó G001 en una sola pasada: no se ha retirado Player ni reconciliado todos sus consumidores. Checkpoint acumulativo no aplicable como versión aprobada; no requiere QA local. Se conserva el orden contractual y el bloqueo de Gates siguientes.

## Continuación 01/12/2026 — consumidores de entrada y guardado

Consultar CONSUMER_RECONCILIATION.md. Selección 111/111 PASS con fronteras simuladas; el formato Player permanece y la restauración genérica no es transaccional. No se completó la eliminación integral ni el QA de producción. Checkpoint acumulativo exclusivamente de trabajo, no aplicar ni ejecutar QA local. R01–R194 y bloqueos contractuales se mantienen.


## Continuación en Windows del 01/12/2026

La huella de las 1.757 entradas del runner coincide con la registrada en consumer-directed-summary.json. Se ejecutó con Node 26.13.1 y las dependencias fijadas. El Ledger de seis hojas y CLOSURE_PREPARATION.md precedieron a los cambios de código de esta continuación. La evidencia histórica del incumplimiento de R184 permanece en CONSUMER_RECONCILIATION.md.

Se capturan transformaciones, activación, visibilidad y velocidades de nodos autorales en el guardado. Una carga fallida recupera el snapshot anterior mediante SaveManager y el host de Play. Las fuerzas de RigidBody3D se aplican en el BodySet existente de Jolt. Las suscripciones de scripts de nodo reciben el objeto propietario para comprobar su activación. El sensor exige una referencia de origen y admite objetivos explícitos por nodo, etiqueta o capa. Los scripts que utilizaban el origen especial o targets.player tienen que definir el origen y los objetivos en sus propias referencias. Los archivos autorales históricos se conservan.

Windows dio 128/128 PASS en la selección del runner y 28/28 comprobaciones de Electron sobre la misma huella `7a706efda606ccabc98d59c5f9cf4d55278d403a81ffeaa66a4b042a72fbb8dd`. Electron ejecutó Play y el Runtime de paquetes con Jolt WASM. La fixture introdujo eventos de teclado DOM para recorrer el enrutamiento real. Verificó un mundo sin GameManager ni CharacterBody3D, cámara independiente, sensor, Database, física, temporizadores, señales, dos ciclos de Play y recuperación de una carga fallida. Permanecen los diez fallos históricos de multiscripting reproducidos antes y después, y dos suites históricas de guardado/Database fallan al evaluar sus fixtures en ambos árboles. El paquete de evidencia conserva esos resultados y los intentos previos.

El Gate sigue abierto. Player, su formato de guardado, los consumidores de ViewModel y las rutas editoriales especializadas continúan activos. Quedan pendientes la retirada, la paridad FPS completa, la ejecución del binario exportado y las mediciones comparativas. La fuente y el ZIP de trabajo corresponden a la continuación del árbol de consumidores. El ZIP acumulativo contractual requiere el archivo de CORR-008 reconciliado.


Reejecución del perfil completo con el portal regenerado. Compilación Editor y Runtime PASS, selección de nodo y Jolt 128 pruebas aprobadas, Electron PASS con 28 comprobaciones aprobadas, perfil global BLOCKED. Huella de 1759 entradas: 4bfd61f364064422ef3946b72e7e4fff8b57887e316e328b88c5f539b9ae7478. Diferencias de fuentes durante la ejecución: 0. Documentación 14/14 PASS.
