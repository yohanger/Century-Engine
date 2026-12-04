# Autoría visual de grafos e interacción

La máquina de estados y el árbol completo utilizan `src/components/AnimationStateEditor.vue` y `AnimationTreeEditor.vue`. Ambas vistas comparten `src/core/anim/graph-canvas.js` (coordenadas, zoom, selección y gestos), `graph-authoring.js` (operaciones transaccionales, validación y copias), `graph-geometry.js` (recorridos), `AnimationGraphCable.vue` y `AnimationGraphMenu.vue`. Shader Graph es referencia productiva interna; FSMRG, RGDLG y Scriptorium fueron referencias técnicas de autoría, no motores adicionales. Los operadores específicos de estados/puertos conservan autoridad semántica.

## Entrada y transacciones

- Shift+A y clic derecho en espacio vacío abren el catálogo contextual, con búsqueda, flechas, Enter y Escape.
- Clic izquierdo selecciona; arrastre sobre fondo crea caja; Shift añade y Ctrl alterna; arrastrar selección desplaza elementos. Botón central o Alt+izquierdo mueve la pizarra. F encuadra selección, Home encuadra todo. Ctrl+C/V/D, Delete, Ctrl+Z y Ctrl+Shift+Z gestionan copias, eliminación e historial.
- `graphWheelAllowed()` distingue superficie del grafo de menús y controles; el scroll nativo del catálogo y paneles no debe modificar zoom ni al alcanzar límites. El controlador de canvas resuelve la coordenada local considerando paneo y zoom; `graphDropHit()` localiza destino visible. La captura debe finalizar o cancelarse sin mutar conexión original hasta confirmar.

## Conexiones y anotaciones

`AnimationGraphCable.vue` separa trayectoria visible de superficie de selección; los extremos y segmentos permiten reconexión y recorrido. `graph-authoring.js` valida origen/destino y conserva propiedades; el normalizador admite estilos recto, curvo, ortogonal, colores y hasta 32 puntos personalizados. Rechazar puerto ocupado o inválido, cancelar con Escape. Los comentarios y grupos son metadatos editoriales, no datos del evaluador. Pertenencia geométrica calculada al inicio del gesto, sin desplazar dos veces miembros y grupo. Borrar grupo conserva contenido salvo orden explícita de eliminación conjunta. No serializar cada movimiento del puntero como commit.

## Inspector y expresiones

`AnimationConditionEditor.vue` y `AnimationConditionGroup.vue` componen controles de parámetro, operador, proyección y valor; los grupos anidados pueden plegarse, negarse, reordenarse, copiarse o trasladarse. `AnimationParameters.vue`, `AnimationMotionInput.vue` y `AnimationValueField.vue` contienen autoría de parámetros. La autoridad de comparación y formato de expresión es `blend-tree.js`. La selección de recurso, condiciones e historial deben conservar integridad ante reapertura.

**Evidencia:** CA-008 y CA-009. CONT-002 registró 22/22 autoría y 145/145 Scripting local; Electron falló en `native-pointer:4` con error de clonación. CONT-003 incorpora separación de rueda y snapshots de diagnóstico; 38/38 autoría del modelo. No declarar reconexión, rueda, selección mixta, docking independiente, cobertura de gestos, fidelidad visual o rendimiento como PASS hasta ejecutar la fixture nativa correspondiente. No usar diagramas conceptuales como capturas reales.
