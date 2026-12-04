# Autoría visual del grafo de animación

El editor ofrece dos contextos: máquina de estados y árbol completo. Las operaciones visuales comparten controles, pero una transición de estado y una conexión de poses tienen reglas distintas.

## Navegación y creación

Shift+A, Crear o clic derecho en el fondo abren el catálogo contextual. Filtra por nombre, navega con flechas, confirma con Enter y cancela con Escape. Al soltar un cable en espacio vacío el catálogo ofrece elementos compatibles. Mueve la pizarra mediante botón central o Alt+izquierdo; rueda sobre la pizarra cambia zoom. Sobre el menú o panel, la rueda debe desplazar su contenido sin cambiar zoom, incluso en límites. F encuadra selección; Home encuadra todo.

## Selección y organización

Clic izquierdo selecciona; arrastrar sobre fondo crea caja; Shift añade, Ctrl alterna. Arrastra un elemento seleccionado para mover la selección. Ctrl+A selecciona, Ctrl+C/V copia/pega, Ctrl+D duplica, Delete elimina, Ctrl+Z deshace, Ctrl+Shift+Z rehace. Los menús contextuales incluyen alineación y distribución. Crea comentarios y grupos desde Crear; Agrupar selección ajusta el área. Mover grupo desplaza sus miembros sin duplicar movimiento; eliminar grupo conserva contenido, salvo acción explícita de eliminarlo con miembros.

## Conexiones

Selecciona un cable por su línea y usa Delete o menú contextual. Arrastra extremos a un destino compatible; la reconexión conserva propiedades. Escape cancela y restaura conexión original. Manipula puntos y segmentos; el estilo recto, curvo u ortogonal, el color y el recorrido son datos de autoría. Las condiciones pertenecen a las transiciones, no a las conexiones de pose.

## Paneles y preview

Busca parámetros, clips y propiedades por su nombre. Los valores temporales de preview no sustituyen los valores persistentes. El Inspector de transición permite editar expresiones lógicas y tipadas y mostrar resultados durante preview. Consulta [AnimationTree](#/animation-tree) para condiciones y parámetros.

**Validación pendiente:** el candidato contiene estos mecanismos, pero el QA nativo completo de reconexión, scroll, selección colectiva y docking aún no está acreditado. Comprueba guardado/reapertura y Undo/Redo en tu proyecto.
