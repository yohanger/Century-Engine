# AnimationTree: recursos, evaluación y contratos

## Autoridad del nodo y ciclo de vida

`src/engine/runtime/nodes/animation-tree.js` registra el nodo derivado de Mesh: `base: 'mesh'`; delega construcción y actualización en `mesh.js` o `model.js` si `meshFilter === 'resource'` y existe `modelId`. `onEnterTree` registra la instancia y `onExitTree` la retira en Player. `src/core/state/blend-trees.js` administra recurso `.blendtree`, normalización y asignación, y `AnimationTreeInspector.vue` expone el conjunto de árboles.

| Dato | Autoridad / propósito |
|---|---|
| `blendTreeIds` | Colección ordenada de referencias en el nodo |
| `blendTreeId` | Principal persistente, elegido en autoría |
| `activeBlendTreeId` | Árbol de ejecución; no sustituye principal |
| `parameters` | Valores iniciales/overrides según instancia |
| `project.blendTrees` | Recursos con `id`, `name`, `folder`, `graph` |

`play-anim.js` administra las instancias y el cambio de recurso; evalúa uno por instancia. El cambio prepara valores iniciales del nuevo recurso y no transfiere por coincidencia de nombres. El grafo compartido no es un reproductor; las poses y los valores deben permanecer independientes. `blend-tree-player.js` gestiona clips, pesos, estados y transiciones; `modelclips.js` y `three-bridge.js` conectan con modelos y animaciones Three.js. El preview usa el mismo BlendTreePlayer por medio de `src/core/anim/blend-tree-preview.js`, con un modelo clonado, sin alterar la pose de escena. El empaquetado debe incluir referencias secundarias.

<pre>Autoría → normalizeBlendTree → recurso compartido
                                  ↓
Events / Script → parámetros → BlendTreePlayer → mezcla de poses
                                  ↑
                  Preview / PlayMode / Runtime</pre>

## Modelo de grafo

`src/engine/runtime/anim/blend-tree.js` define `BLEND_NODES`, puertos y normalizadores; el nodo Output es estructural. Animation reproduce clips; BlendSpace1D y 2D interpolan muestras de posición; los nodos de mezcla/adición y tiempo operan sobre entradas compatibles; StateMachine contiene estados, ramas y transiciones; Transition y OneShot tienen su propia semántica. Los datos editoriales (posiciones, anotaciones y cables) no deben alterar evaluación. La clave semántica de preview se construye en `graph-authoring.js`.

## Parámetros y comparación

Tipos efectivos: `number`, `integer`, `bool`, `trigger`, `string`, `vec2`, `vec3`, `node`. Los valores residen en la instancia activa y las definiciones en BlendTree. Referencia por ID o ruta visible; `setParameter` rechaza tipos incompatibles. Los operadores de orden se reservan a valores escalares y proyecciones numéricas.

| Tipo / modalidad | Operadores |
|---|---|
| Decimal / entero | `>`, `<`, `>=`, `<=`, `==`, `!=` |
| Bool, texto, nodo | `==`, `!=` |
| Trigger | `==` (activación) |
| Vector completo | `==`, `!=` exactos por componentes |
| Vector2: x/y, length, lengthSquared | Seis operadores numéricos |
| Vector3: x/y/z, length, lengthSquared | Seis operadores numéricos |

La magnitud es longitud euclídea; la magnitud cuadrada suma cuadrados sin raíz. Las unidades son las de la fuente o su cuadrado. Umbrales de magnitud no negativos y valores finitos; no Z de Vector2. Evitar comparar velocidad real exactamente con cero cuando hay ruido. No asignar semántica de orden al vector completo.

## Expresiones y transiciones (CA-009)

`blendTransitionExpression()` proyecta una raíz con `conditions`, `conditionLogic` (AND por defecto) y `conditionNegated`; cada grupo es `{logic, conditions, negated?}` y cada hoja `{condition, operator?, threshold, projection?, negated?}`. `setBlendTransitionExpression()` y `normalizeBlendTree()` conservan la autoridad persistente. `compileBlendExpression()` compila la expresión para evaluar sin reconstruir por frame; `traceBlendExpression()` devuelve trazas del mismo modelo para preview. No usa ejecución dinámica de JavaScript.

| Operador | Semántica |
|---|---|
| AND | Todas verdaderas, cortocircuito ante falso |
| OR | Al menos una verdadera, primer testigo verdadero |
| XOR | Paridad impar de operandos verdaderos |
| NAND | NOT AND |
| NOR | NOT OR |
| XNOR | NOT XOR |
| NOT | Negación de hoja o grupo; campo `negated` |

Grupos establecen precedencia. La lista plana anterior conserva semántica AND. Sin condiciones: transición manual. Grupos inválidos, referencias inexistentes y operadores incompatibles no activan ni bajo negación. Límites del candidato: 16 hojas, 16 grupos, profundidad 8; se requiere benchmark para acreditar escala. La evaluación de transición no consume triggers: el reproductor consume solo testigos positivos de la transición seleccionada, una vez por trigger. AND toma sus hijos verdaderos, OR el primer hijo verdadero, XOR los hijos verdaderos; negaciones no consumen por sí mismas. La prioridad continúa por orden de transición existente. Trigger no equivale a OneShot (`fire` / `abort`).

## Movimiento efectivo de Events

`src/engine/runtime/events/graphic-motion.js` define `MOTION_SOURCES`, validación de vínculos y transformación de valores. Detecta AnimationTree en los Prefabs gráficos sin interfaz de locomoción en Events. La muestra contiene `speed` (m/s), `velocity` y `direction` (X/Z), `localVelocity` y `localDirection` (derecha/delante), `worldVelocity` (X/Y/Z m/s), `worldDirection` (X/Y/Z normalizada si hay movimiento), `worldDisplacement` (metros por paso), `angularVelocity` (rad/s), `moving`, `turning`, `jumpStarted`, `jumping`, `verticalVelocity`, `landed`. Los pulsos de salto de ruta no son contacto Jolt. La asociación explícita vive en el parámetro de BlendTree y permite componente, escala y límites; hay una asociación nominal de respaldo para nombres estándar. No confundir espacios ni unidades.

## API y comandos

`src/core/events/game-api.d.ts` contiene `AnimationTreeControls`, `AnimationTreeHandle`, `AnimationTreeNodeScriptHandle`, `AnimationTreeParameter`, `EventAnimationMotion` y `EventAnimationMotionBinding`. `setFloat`, `setInteger`, `setBool`, `setTrigger`, `resetTrigger`, `setParameter` y getters delegan en la autoridad común. `playState(state, machine?)` inicia estado; `crossFadeState(state, seconds, machine?)` funde; `travel(ref, state)` recorre transiciones. `listBlendTrees`, `getMainBlendTree`, `getActiveBlendTree`, `setActiveBlendTree(id)`, `resetToMainBlendTree` administran recursos. `bindParameter` vincula variable de Events; `getMotion` consulta fuentes; un handle de gráfico pierde validez al cambiar página. Consultar la [API](#/api-animationtreecontrols) y [manual de animación](#/animation-tree).

## QA e impacto

CA-007 (autoridad de movimiento y API), CA-008 (autoría de grafo), CA-009 (vectores, expresiones e input). QA dirigido de CONT-003: 38/38 autoría, 6/6 autoridad; 25 casos del core y 141 de Scripting antes de errores de entorno. No hay QA local posterior acreditado en el baseline. Evaluación de poses con nuevas expresiones, scroll, reconexión nativa, compilación, paridad y rendimiento pendientes; el usuario aprobó CONT-003 sin cierre integral. Pruebas del perfil `animation-tree` y sus dependencias; no usar tablas de verdad como evidencia de poses o UX.
