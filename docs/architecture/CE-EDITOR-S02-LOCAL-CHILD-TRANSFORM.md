# Century Engine — S02 · Transformación inicial del hijo

Autoridad: disposiciones 26–36 de `CE-EDITOR-S02-G001-HIERARCHY-AND-EDITOR-WORKFLOW-INTEGRITY`, con el alcance reducido al Sprint 02 por instrucción posterior del usuario. Baseline GitHub `1.0.0`, commit `263929b5ae8a33e802466132fced371ad735ab85`. Estado: parche de implementación; QA funcional y aprobación pendientes.

## Diagnóstico

`shiftAItems` enviaba toda creación espacial ordinaria a `addAt(spot, ...)`, incluso cuando `addTargetParent()` ya había resuelto un padre. `addAt` calcula un punto mundial mediante `_placement` y lo convierte a espacio local. La conversión es adecuada para colocar deliberadamente en un punto, pero no equivale a crear en el origen del padre. Además, algunas fábricas, como la de Light, contienen una altura inicial no nula.

## Corrección

- El menú de Añadir conserva la resolución actual de padre; si existe destino, invoca la autoridad de colocación en modalidad de origen local. En la raíz conserva el comportamiento anterior.
- `addAt` distingue el origen local de la colocación explícita, conserva la preparación de modelos, propiedades, nombre y entrada a Edit Mesh para los tipos correspondientes.
- `addObject` inicializa a `[0,0,0]` la posición de un nuevo nodo espacial con padre si el consumidor no proporciona una posición explícita. Las rotaciones y dimensiones propias de cada tipo, las reglas de Canvas/Sprite2D y la alineación especial de MeshSubtract conservan su autoridad. Node lógico no adquiere Transform.
- No se cambia la selección de destino, el parentesco de objetos existentes, los offsets de duplicación/pegado, los atajos, el docking, Radiance, PlayMode, ni las dimensiones de Mesh. Los ajustes de esos subsistemas corresponden a Sprints separados.

## Aceptación

Perfil `editor-s02`, mediante `npm run test:suite -- editor-s02`. Fixture real de Editor y Vue: origen local, posición mundial autorada y renderizada, padre rotado/escalado/anidado, creación contextual, Undo/Redo, posición explícita, Node lógico, volumen y raíz. Build de Editor/Runtime según el runner existente. No se acredita PASS funcional antes de su ejecución.
