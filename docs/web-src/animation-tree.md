# AnimationTree y BlendTree

AnimationTree es un nodo espacial derivado de Mesh; conserva Transform y capacidades de malla y añade evaluación de animaciones. Un recurso `.blendtree` contiene el grafo, parámetros y transiciones; la instancia evalúa sus propios valores y poses.

## Crear el personaje y sus recursos

1. Importa un modelo con clips compatibles desde Project. Crea un nodo AnimationTree y configura Mesh Filter / recurso de malla o modelo.
2. Crea un recurso BlendTree en Project. Añádelo en la sección Blend Trees del Inspector; puedes asignar varios, ordenarlos y elegir uno como principal.
3. Abre el recurso. Crea una rama Animation con un clip e intégrala en el árbol de poses; utiliza Output como salida. Para mezclar clips usa BlendSpace1D/2D o nodos de mezcla. Para controlar estados crea StateMachine, define su estado de entrada y sus transiciones.
4. Comprueba el modelo en Preview. El recurso principal se activa inicialmente; cambiar de árbol activo no cambia el principal persistente. Solo se evalúa un árbol activo a la vez y el nuevo recurso comienza con sus valores iniciales.

## Parámetros y movimiento

En Parámetros crea una variable de tipo decimal, entero, booleano, Trigger, texto, Vector2, Vector3 o referencia de nodo. Cada definición pertenece al recurso, no a Events. Selecciona una fuente automática compatible o deja el valor manual/API.

| Fuente | Tipo / significado |
|---|---|
| speed | Decimal, rapidez horizontal en m/s |
| velocity / direction | Vector2 mundial X/Z; velocidad m/s o dirección normalizada |
| localVelocity / localDirection | Vector2 derecha/delante |
| worldVelocity | Vector3 mundial X/Y/Z en m/s |
| worldDirection | Vector3 mundial normalizado con movimiento |
| worldDisplacement | Vector3 mundial en metros por paso |
| angularVelocity | Giro firmado en rad/s |
| moving, turning, jumping | Indicadores 0/1 |
| jumpStarted, landed | Pulsos de salto de ruta |
| verticalVelocity | Velocidad vertical en m/s |

Si un Event usa un Prefab con AnimationTree como gráfico, el sistema comunica movimiento efectivo automáticamente. No configures locomoción en Gráficos de Events. Consulta [Eventos](#/eventos) para comandos explícitos. Una fuente puede utilizar componente, escala y límites según tipo; los pulsos de ruta no indican contacto físico Jolt.

## Condiciones de transición

Selecciona el cable. En Condiciones, elige parámetro, operador y valor. Los decimales y enteros admiten los seis relacionales (`>`, `<`, `>=`, `<=`, `==`, `!=`); Bool, texto y referencias, igualdad/desigualdad. Trigger utiliza activación; no es OneShot. Vector completo permite igualdad/desigualdad exactas por componentes; selecciona X, Y (y Z para Vector3), Magnitud o Magnitud² para comparaciones numéricas. Los umbrales de magnitud deben ser no negativos, los valores finitos. Magnitud² tiene unidades cuadradas.

| Lógica | Resultado |
|---|---|
| AND | Todas verdaderas (predeterminado) |
| OR | Al menos una verdadera |
| XOR | Cantidad impar de verdaderas |
| NAND / NOR / XNOR | Negación de AND / OR / XOR |
| NOT | Invierte hoja o grupo |

Usa Añadir condición o Añadir grupo. Elige el operador de cada grupo, aplica NOT cuando corresponda, reordena y pliega los grupos. El anidamiento determina precedencia; no dependas de orden de operadores sin paréntesis. El límite del candidato es 16 condiciones individuales, 16 grupos y 8 niveles. Una expresión inválida no habilita una transición. Una transición sin condiciones es manual. Las prioridades y modo de transición continúan determinando el cambio efectivo.

### Locomoción y conversación

Define `Velocity` de tipo Vector3 con fuente `worldVelocity`, y `Talking` de tipo Bool manual. Crea estados Idle, Walk, Talk y WalkAndTalk con clips adecuados. Para WalkAndTalk configura AND con `Velocity.Magnitude > 0.1` y `Talking == true`. Utiliza un umbral de reposo en vez de igualdad exacta a cero. Para dirección lateral, usa `localDirection.x < -0.1` en un parámetro Vector2 de fuente local. Para admitir conversación directa o por radio, crea un grupo OR con dos booleanos. Establece las transiciones de regreso según las reglas del personaje.

En los comandos de Animación del Event, modifica Talking a True antes de diálogo y False al finalizar. Si deseas reproducir un estado directamente, utiliza Play State o Cross Fade State. Las condiciones evalúan los parámetros, no escriben sus valores. Los triggers se consumen solo como testigos positivos de la transición aceptada; una alternativa descartada o una negación no los consume.

## Scripting

En un script de nodo AnimationTree, `node` corresponde a su instancia. Ejemplo (requiere parámetro y estado definidos):

```js
node.setBool('Talking', true)
node.setParameter('Velocity', [0.5, 0, 0], true)
node.crossFadeState('Talk', 0.25)
```

El último argumento de setParameter permite sustituir un vínculo automático cuando corresponde. Para un Event, usa su handle `getAnimationTree(selector?)`; con varios árboles selecciona explícitamente la instancia. `setActiveBlendTree(id)` cambia recurso activo y `resetToMainBlendTree()` regresa al principal. `travel(ref, state)` solicita recorrido por la máquina identificada. Consulta la [referencia AnimationTreeControls](#/api-animationtreecontrols) para firmas y retornos.

## Herramientas del grafo

Consulta [Autoría de grafos](#/animation-graph). Los resultados de Preview no sustituyen comprobar Play y el juego exportado.

**Estado de esta edición:** expresiones lógicas/vectoriales incorporadas y verificadas en pruebas dirigidas del modelo; la integración de las nuevas poses, el Inspector visual, scroll y reconexión todavía requieren comprobación local. Los ejemplos describen el flujo y requieren configurar los recursos del proyecto.
