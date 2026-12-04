# Autoría visual de AnimationTree

## Navegación y creación
Shift+A, botón Crear o clic derecho sobre el fondo abren el catálogo del contexto actual. Buscar por nombre, navegar con flechas, confirmar con Enter o cancelar con Escape. Al crear desde un cable, las opciones se ajustan a la conexión. Usar el botón central o Alt+izquierdo para pan y rueda para zoom centrado en el cursor. F encuadra selección y Home el grafo.

## Selección y organización
Arrastrar con izquierdo sobre el fondo inicia una caja. Shift añade y Ctrl alterna. Arrastrar un elemento seleccionado desplaza la selección. Ctrl+A selecciona elementos, Ctrl+C/V copia y pega, Ctrl+D duplica, Delete elimina, Ctrl+Z deshace y Ctrl+Shift+Z rehace. Menú contextual: alinear, distribuir y agrupar. Un grupo contiene visualmente los elementos dentro de sus límites al iniciar el gesto; su eliminación ordinaria no elimina contenido. El menú ofrece ajuste al contenido, desagrupar y eliminación explícita conjunta. Los comentarios admiten título, texto, color y tamaño.

## Cables
Seleccionar el cable y pulsar Delete o usar su menú contextual. Arrastrar un extremo hacia un destino compatible; Escape cancela la operación. Los puntos y segmentos editan la representación, no la evaluación. El menú permite gestionar estilos, colores, recorridos y, en máquina de estados, condiciones. El validador rechaza conexiones inválidas. Una reconexión no necesita recrear condiciones ni duración de una transición.

## Paneles y preview
Buscar parámetros, clips y propiedades mediante sus buscadores. Arrastrar clips al grafo compatible. Los parámetros de previsualización son temporales; el estado activo y las transiciones se obtienen del evaluador productivo. Las modificaciones puramente visuales no deben reiniciar la evaluación.

Estado de esta guía: descripción de las capacidades del candidato; ver el informe QA de CORR-001 para verificaciones y limitaciones pendientes.
