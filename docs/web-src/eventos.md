# Eventos y Event Order Flow

Los nodos **Evento** contienen páginas y comandos. La ejecución visual de eventos es distinta del scripting asociado a nodos.

## Páginas y condiciones

Cada página define condiciones para estar activa y una lista ordenada de comandos. Los comandos se ejecutan secuencialmente; algunos esperan diálogo, señal, cinemática o entrada del jugador antes de continuar.

## Orden y reentrada

Event Order Flow controla la selección y ejecución de las páginas. El orden de las páginas es independiente de los callbacks de actualización y física de los scripts.

## Comandos

La [referencia de comandos](#/comandos-intro) reúne los comandos disponibles. Incluye identificador, descripción, parámetros, valores por defecto y equivalente de script cuando existe.

## Señales y comandos avanzados

Los comandos permiten emitir o esperar señales, ejecutar otro evento y construir bloques de control. Consulta [Comandos de evento](#/comandos-intro) y busca `signal`, `waitSignal`, `match` o `runEvent`.

## Comandos y API JavaScript

No todos los comandos tienen equivalente directo en script. Cuando existe, la referencia indica la llamada ilustrativa correspondiente y enlaza a la API.

### AnimationTree de un gráfico

El gráfico de un Event que utiliza un Prefab con AnimationTree recibe automáticamente datos del movimiento efectivo (velocidad, dirección, giro y pulsos de salto de ruta). La definición de la fuente, el componente y sus límites pertenece al BlendTree, no a la página del Event. En la categoría Animación de Event Commands se consultan o modifican parámetros, se solicitan estados, se disparan triggers u OneShot y se selecciona el BlendTree activo. Los comandos sobre un recurso concreto requieren que ese recurso esté activo.

En el Inspector del nodo AnimationTree se asignan varios recursos BlendTree y se selecciona explícitamente el principal. El principal se activa al iniciar la instancia; cambiar el activo mediante comandos o JavaScript no altera el principal guardado. Solo se evalúa un recurso a la vez. Los parámetros del nuevo recurso comienzan con sus valores por defecto al cambiar de árbol, sin transferencia implícita por nombre. Los triggers se consumen cuando se acepta su transición; las condiciones del cable se evalúan mediante expresiones lógicas agrupadas (AND predeterminado), incluidos vectores y negaciones. Consulta [AnimationTree](#/animation-tree).

La API de la instancia accesible mediante `getAnimationTree()` proporciona `setParameter()`, `setFloat()`, `setInteger()`, `setBool()`, `setTrigger()`, `resetTrigger()`, `playState()`, `crossFadeState()`, `travel()`, `listBlendTrees()`, `getMainBlendTree()`, `getActiveBlendTree()`, `setActiveBlendTree()` y `resetToMainBlendTree()`. Consulte la referencia generada de la API para sus firmas y tipos.
