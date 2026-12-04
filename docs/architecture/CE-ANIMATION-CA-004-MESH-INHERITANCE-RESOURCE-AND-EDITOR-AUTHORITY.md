# CE-ANIMATION-CA-004 — Autoridad de herencia, recurso y editor

Amendment ratificado. Aplica a CENTURY-ANIMATION-TREE-S01-G002-INTEGRAL-MESH-INHERITANCE-RESOURCE-PREVIEW-AND-NATIVE-GRAPH-EDITOR. Prevalece sobre las disposiciones anteriores incompatibles dentro de este alcance; conserva las obligaciones restantes.

- AnimationTree deriva de Mesh en el registro de tipos. Hereda propiedades, Inspector y comportamiento de Mesh y conserva su reproducción de animaciones.
- AnimationNodeBlendTree es un recurso de Project y la autoridad sobre el grafo y sus parámetros. La creación selecciona el recurso sin abrir el editor. El nodo mantiene su referencia y su estado por instancia. El Inspector admite asignar, arrastrar, sustituir y retirar exclusivamente recursos compatibles.
- La preview usa Edit Mode y permite reproducir y ajustar parámetros. Al detenerla o abandonarla se restaura la pose anterior. La preview no publica cambios en el estado del Runtime.
- El editor del recurso usa el docking nativo de Electron y conserva su identidad y sesión al cambiar la selección. El lienzo permite añadir nodos en la zona visible, moverlos desde la cabecera, desplazar la vista, acercar hacia el cursor, encuadrar, seleccionar y conectar.
- El guardado, la reapertura y Undo/Redo conservan las referencias compartidas y separan las ediciones del recurso del estado individual de cada consumidor.

La aceptación exige el recorrido funcional Project → asignación → edición → preview → guardado → reapertura, docking Electron, regresiones Mesh/AnimationTree, Runtime exportado y comparación de costes con el baseline. La ejecución usa perfiles secuenciales del runner existente. La ratificación establece la autoridad contractual; la implementación y los resultados requieren evidencia propia.
