# CE-ANIMATION-CA-006 — Autoría de estados y parámetros

Ratificado para CENTURY-ANIMATION-TREE-S01-G003-VISUAL-STATE-AUTHORING-AND-TRANSITION-CONDITIONS.

La vista de estados edita el nodo StateMachine del mismo AnimationNodeBlendTree. Las posiciones, el estado inicial y las condiciones se guardan con el recurso. Un estado referencia una animación o una rama de mezcla por el puerto existente. Los parámetros numéricos declarados usan ID estable y valor inicial del recurso. Los valores en ejecución pertenecen a cada instancia. Preview, scripting y Events usan el mismo catálogo. Las condiciones admiten mayor y menor que. El formato existente conserva el estado inicial primero y la comparación mayor que cuando esos campos no aparecen.

CENTURY-ANIMATION-TREE-S01-G002-CORR-002-GRAPH-CONTEXT-AUTHORING-AND-WIRE-EDITING añade selección y borrado de cables, borrado de nodos con protección de Output y creación conectada desde el menú contextual. Cada gesto confirmado produce una sola transacción de historial.

La aceptación cubre Idle y Walk con dos condiciones, preview del estado activo, Events como fuente numérica de velocidad, persistencia y Undo/Redo. La vista no introduce capas, máscaras ni un evaluador paralelo.
