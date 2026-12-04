# CE-ANIMATION-CA-005 — Mesh Filter y fuente de animación

Ratificado. Aplica a CENTURY-ANIMATION-TREE-S01-G002-CORR-001-MESH-FILTER-GRAPH-AUTHORING-AND-EVENTS-INTEGRATION.

Mesh Filter decide si AnimationTree usa una geometría editable de Century o un modelo instanciado de Project. El modelo asignado provee la geometría y los clips. La asignación del Blend Tree se realiza desde Project y cada instancia conserva sus parámetros. Los árboles ya configurados con ruta mantienen su fuente hasta que se cambie el filtro.

El importador convierte las unidades FBX a metros al cargar el recurso, antes de medirlo, editarlo o instanciarlo. Usa UnitScaleFactor expresado en centímetros por unidad y toma centímetros como valor predeterminado cuando el archivo omite el dato. La conversión no modifica la escala editorial del nodo ni las pistas de animación.

La aceptación cubre asignación de primitivas y modelos, dimensiones FBX, preview y Play, destino de locomoción de Events, Undo/Redo, reapertura y edición del grafo con Shift+A y arrastre de conexiones.
