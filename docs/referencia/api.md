# API de scripts (`game`)

En un script del proyecto (`Assets/Scripts/*.js`), en el comando «Script» de un evento y en las pantallas `.ui` tienes:

- `game` — la API del juego (abajo).
- `event` — el evento que ejecuta el código (comando «Script» o condición); `undefined` en scripts del proyecto. Tipo [EventHandle](#eventhandle).
- `args` — argumentos con los que se llamó (game.call / «Llamar función de script»).

Los scripts Global y los comandos Script de evento admiten `await` en el nivel superior. Los recursos Nodo se ejecutan con `game` y `node` en un ámbito síncrono; utiliza una función async interna para esperar promesas. Los nombres de proyecto se sugieren a partir de los recursos; un identificador numérico solo es válido cuando la firma lo admite.

## Índice

- [Game](#game)
- [DialogAnim](#dialoganim)
- [TriggerInfo](#triggerinfo)
- [Hit](#hit)
- [RayOptions](#rayoptions)
- [SensorOptions](#sensoroptions)
- [Detection](#detection)
- [Sensor](#sensor)
- [InputApi](#inputapi)
- [GraphicsSettings](#graphicssettings)
- [GraphicsApi](#graphicsapi)
- [ProfileApi](#profileapi)
- [AnimationHandle](#animationhandle)
- [AnimationOptions](#animationoptions)
- [Animatable](#animatable)
- [AnimationApi](#animationapi)
- [CameraShakeApi](#camerashakeapi)
- [CameraTransitionOptions](#cameratransitionoptions)
- [CameraReleaseOptions](#camerareleaseoptions)
- [CameraLease](#cameralease)
- [CameraApi](#cameraapi)
- [LightHandle](#lighthandle)
- [Area3DSignalEvent](#area3dsignalevent)
- [NodeHandle](#nodehandle)
- [NodeScriptHandle](#nodescripthandle)
- [AnimationTreeParameter](#animationtreeparameter)
- [EventAnimationMotion](#eventanimationmotion)
- [EventAnimationMotionBinding](#eventanimationmotionbinding)
- [EventAnimationMotionBindingState](#eventanimationmotionbindingstate)
- [AnimationTreeControls](#animationtreecontrols)
- [AnimationTreeHandle](#animationtreehandle)
- [AnimationTreeNodeScriptHandle](#animationtreenodescripthandle)
- [Area3DHandle](#area3dhandle)
- [Area3DNodeScriptHandle](#area3dnodescripthandle)
- [AudioNodeHandle](#audionodehandle)
- [AudioNodeScriptHandle](#audionodescripthandle)
- [BoxReflectionCaptureHandle](#boxreflectioncapturehandle)
- [BoxReflectionCaptureNodeScriptHandle](#boxreflectioncapturenodescripthandle)
- [CameraHandle](#camerahandle)
- [CameraNodeScriptHandle](#cameranodescripthandle)
- [CameraShakeHandle](#camerashakehandle)
- [CameraShakeNodeScriptHandle](#camerashakenodescripthandle)
- [CanvasNodeHandle](#canvasnodehandle)
- [CanvasNodeScriptHandle](#canvasnodescripthandle)
- [CharacterBody3DNodeScriptHandle](#characterbody3dnodescripthandle)
- [CharacterBody3DHandle](#characterbody3dhandle)
- [CollisionShape3DHandle](#collisionshape3dhandle)
- [CollisionShape3DNodeScriptHandle](#collisionshape3dnodescripthandle)
- [CrittersHandle](#crittershandle)
- [CrittersNodeScriptHandle](#crittersnodescripthandle)
- [DecalHandle](#decalhandle)
- [DecalNodeScriptHandle](#decalnodescripthandle)
- [EventNodeHandle](#eventnodehandle)
- [EventNodeScriptHandle](#eventnodescripthandle)
- [FluidContainer3DHandle](#fluidcontainer3dhandle)
- [FluidContainer3DNodeScriptHandle](#fluidcontainer3dnodescripthandle)
- [GameplayObjectHandle](#gameplayobjecthandle)
- [GameplayObjectNodeScriptHandle](#gameplayobjectnodescripthandle)
- [GroupHandle](#grouphandle)
- [GroupNodeScriptHandle](#groupnodescripthandle)
- [LightNodeHandle](#lightnodehandle)
- [LightNodeScriptHandle](#lightnodescripthandle)
- [LightmassImportanceVolumeHandle](#lightmassimportancevolumehandle)
- [LightmassImportanceVolumeNodeScriptHandle](#lightmassimportancevolumenodescripthandle)
- [MeshControls](#meshcontrols)
- [MeshHandle](#meshhandle)
- [MeshNodeScriptHandle](#meshnodescripthandle)
- [MeshSubtractHandle](#meshsubtracthandle)
- [MeshSubtractNodeScriptHandle](#meshsubtractnodescripthandle)
- [ModelHandle](#modelhandle)
- [ModelNodeScriptHandle](#modelnodescripthandle)
- [NatureHandle](#naturehandle)
- [NatureNodeScriptHandle](#naturenodescripthandle)
- [NavigationHandle](#navigationhandle)
- [NavigationNodeScriptHandle](#navigationnodescripthandle)
- [PlainNodeHandle](#plainnodehandle)
- [PlainNodeScriptHandle](#plainnodescripthandle)
- [Node3DHandle](#node3dhandle)
- [Node3DNodeScriptHandle](#node3dnodescripthandle)
- [PostvolumeHandle](#postvolumehandle)
- [PostvolumeNodeScriptHandle](#postvolumenodescripthandle)
- [PrimitiveHandle](#primitivehandle)
- [PrimitiveNodeScriptHandle](#primitivenodescripthandle)
- [RigidBody3DHandle](#rigidbody3dhandle)
- [RigidBody3DNodeScriptHandle](#rigidbody3dnodescripthandle)
- [RoadHandle](#roadhandle)
- [RoadNodeScriptHandle](#roadnodescripthandle)
- [SceneInstanceHandle](#sceneinstancehandle)
- [SceneInstanceNodeScriptHandle](#sceneinstancenodescripthandle)
- [SkyLightHandle](#skylighthandle)
- [SkyLightNodeScriptHandle](#skylightnodescripthandle)
- [SkyMapHandle](#skymaphandle)
- [SkyMapNodeScriptHandle](#skymapnodescripthandle)
- [SpawnHandle](#spawnhandle)
- [SpawnNodeScriptHandle](#spawnnodescripthandle)
- [SphereReflectionCaptureHandle](#spherereflectioncapturehandle)
- [SphereReflectionCaptureNodeScriptHandle](#spherereflectioncapturenodescripthandle)
- [Sprite2DHandle](#sprite2dhandle)
- [Sprite2DNodeScriptHandle](#sprite2dnodescripthandle)
- [Sprite3DHandle](#sprite3dhandle)
- [Sprite3DNodeScriptHandle](#sprite3dnodescripthandle)
- [StaticBody3DHandle](#staticbody3dhandle)
- [StaticBody3DNodeScriptHandle](#staticbody3dnodescripthandle)
- [SubtractHandle](#subtracthandle)
- [SubtractNodeScriptHandle](#subtractnodescripthandle)
- [TerrainHandle](#terrainhandle)
- [TerrainNodeScriptHandle](#terrainnodescripthandle)
- [TextHandle](#texthandle)
- [TextNodeScriptHandle](#textnodescripthandle)
- [TriggerHandle](#triggerhandle)
- [TriggerNodeScriptHandle](#triggernodescripthandle)
- [VfxHandle](#vfxhandle)
- [VfxNodeScriptHandle](#vfxnodescripthandle)
- [WaterHandle](#waterhandle)
- [WaterNodeScriptHandle](#waternodescripthandle)
- [EventHandle](#eventhandle)
- [InteractionOptions](#interactionoptions)
- [Interaction](#interaction)
- [ViewModelOptions](#viewmodeloptions)
- [ViewModelSlot](#viewmodelslot)
- [ViewModel](#viewmodel)
- [Battler](#battler)
- [Party](#party)
- [TimelineCameraExitPolicy](#timelinecameraexitpolicy)
- [TimelineCameraExit](#timelinecameraexit)
- [TimelineApi](#timelineapi)
- [NavApi](#navapi)
- [AudioSourceHandle](#audiosourcehandle)
- [AudioHandle](#audiohandle)
- [AudioApi](#audioapi)
- [UiApi](#uiapi)
- [CanvasHandle](#canvashandle)
- [VariablesApi](#variablesapi)
- [SaveInfo](#saveinfo)
- [SaveApi](#saveapi)
- [LevelApi](#levelapi)
- [WaterSample](#watersample)
- [FloatOptions](#floatoptions)
- [BodyOptions](#bodyoptions)
- [Body](#body)
- [PhysicsApi](#physicsapi)
- [Floater](#floater)
- [SplashOptions](#splashoptions)
- [WaterApi](#waterapi)
- [SceneApi](#sceneapi)
- [RuntimePrefabsApi](#runtimeprefabsapi)
- [RuntimeScenesApi](#runtimescenesapi)


<a id="game"></a>
## Game

| Propiedad | Tipo | Descripción |
|---|---|---|
| `variables` _(solo lectura)_ | `VariablesApi` | La tabla de variables como en RPG Maker MZ (id 1..N con nombre), con valores de cualquier tipo y operaciones de lista. |
| `save` _(solo lectura)_ | `SaveApi` | Guardar y cargar partida: ranuras 1..N y autoguardado (0). |
| `state` | `Record<string, any>` | Objeto libre para guardar datos de tus scripts durante la partida. |
| `lang` | `string` | Idioma actual del juego ('es', 'en'…). Asignarlo cambia el idioma (si existe en Juego ▸ Localización) y se recuerda en el juego exportado. |
| `languages` _(solo lectura)_ | `{ code: string; name: string }[]` | Idiomas del proyecto: [{ code: 'es', name: 'Español' }, …]. |
| `party` _(solo lectura)_ | `Party` | Grupo, objetos, personajes y diario. |
| `db` _(solo lectura)_ | `Record<string, any>` | Registros de la base de datos (solo lectura): game.db.items, game.db.actors… |
| `interaction` _(solo lectura)_ | `{ open(options: InteractionOptions): Interaction }` | Vincula un nodo de escena a un origen de interacción explícito. |
| `prefabs` _(solo lectura)_ | `RuntimePrefabsApi` | Instancias de Prefabs creadas durante Play, con identificadores y ciclo de vida propios. |
| `scenes` _(solo lectura)_ | `RuntimeScenesApi` | Escenas dinámicas creadas durante Play; no equivale a game.goScene(). |
| `profile` _(solo lectura)_ | `ProfileApi` | Perfiles de post-proceso (Assets/Profiles): set("Noche", 2) los mezcla en 2 s; clear() vuelve al perfil de cámara/GameManager o al render del proyecto. |
| `input` _(solo lectura)_ | `InputApi` | Input Map: game.input.justPressed("jump") · game.input.pressed("KeyF") · onPress · rebind… |
| `graphics` _(solo lectura)_ | `GraphicsApi` | Gráficos en juego: game.graphics.renderer = "mobile" · quality = "bajo" · resolutionScale = 0.75 |
| `animation` _(solo lectura)_ | `AnimationApi` | Animaciones por claves (pestaña Animación): game.animation.play(nodo, "Beber"). También node.playAnimation("Beber"). |
| `camera` _(solo lectura)_ | `CameraApi` | Autoridad general de cámaras: game.camera.acquire(game.node("Cámara")?.id). |
| `cameraShake` _(solo lectura)_ | `CameraShakeApi` | Reproducción manual de Camera Shake Base; también funciona con cámaras de escena. |
| `timeline` _(solo lectura)_ | `TimelineApi` | Reproducción y control de secuencias Timeline. |
| `nav` _(solo lectura)_ | `NavApi` | Consultas del mapa de navegación de la escena. |
| `audio` _(solo lectura)_ | `AudioApi` | Reproducción de audio y control del mezclador. |
| `time` _(solo lectura)_ | `number` | Segundos de juego transcurridos. |
| `ui` _(solo lectura)_ | `UiApi` | Apertura, cierre y control de interfaces y Canvas. |
| `water` _(solo lectura)_ | `WaterApi` | @deprecated Agua original. Declaración histórica conservada por contrato; el intérprete actual no expone esta propiedad, aunque PlayHost contiene su implementación. No usar en scripts hasta resolver la discrepancia contractual. |
| `physics` _(solo lectura)_ | `PhysicsApi` | Cuerpos dinámicos: caen, chocan, se empujan y flotan (play-bodies.js). |
| `level` _(solo lectura)_ | `LevelApi` | Reglas del GameMode activo. Se pueden cambiar en vivo (`game.level.canRun = false`); al cambiar de escena se resuelven desde World Settings. |
| `scene` _(solo lectura)_ | `SceneApi` | Nombre de la escena actual. |


#### game.switch()

```ts
switch(x: Ref<'switches'>): boolean
```
Lee un interruptor (por nombre o número).


#### game.setSwitch()

```ts
setSwitch(x: Ref<'switches'>, value?: boolean): void
```
Asigna un interruptor por nombre o número; true por defecto.


#### game.variable()

```ts
variable(x: Ref<'variables'>): any
```
Lee una variable (por nombre o número): número, texto, sí/no, lista u objeto (0 si nunca se asignó).


#### game.setVariable()

```ts
setVariable(x: Ref<'variables'>, value: any): void
```
Asigna cualquier valor JSON (número, texto, boolean, lista u objeto).


#### game.once()

```ts
once(name: string, fn: (data?: any) => void | Promise<void>): () => void
```
Una sola vez: como `on`, pero se desengancha tras la primera señal.


#### game.emit()

```ts
emit(name: string, data?: any): Promise<void>
```
Emite una señal propia (no vale el nombre de un evento interno del motor). La reciben game.on / game.once / game.waitFor, el comando
«Esperar señal» y las páginas de evento con disparador «Al recibir señal». Termina cuando acaban los game.on.


#### game.waitFor()

```ts
waitFor(name: string, timeout?: number): Promise<any>
```
Promesa con el dato de la próxima señal `name`; `undefined` si pasan `timeout` segundos (0 = sin límite).


#### game.selfSwitch()

```ts
selfSwitch(ch: 'A' | 'B' | 'C' | 'D', ev?: NodeLike): boolean
```
Auto-interruptor del evento actual (o del indicado).


#### game.setSelfSwitch()

```ts
setSelfSwitch(ch: 'A' | 'B' | 'C' | 'D', value?: boolean, ev?: NodeLike): void
```
Asigna el auto-interruptor A, B, C o D del evento actual o del indicado.


#### game.releaseResource()

```ts
releaseResource(resource: { dispose(): void }): boolean
```
Libera un recurso registrado que ya no está en uso por el árbol o la caché.


#### game.say()

```ts
say(text: string, speaker?: string, position?: 'bottom' | 'center' | 'top', opts?: { key?: Ref<'texts'>; voice?: Ref<'clips'>; advance?: boolean; group?: Ref<'groups'> } & DialogAnim): Promise<void>
```
Muestra un diálogo y espera a que se cierre. Admite códigos de escape (\C[2], \V[1], \N[1], \F[expresión], \FX[temblor] … \FX[0]…) y {t:clave}.
`opts.key`: clave de Localización (el texto sale de la tabla en el idioma actual) · `opts.voice`: audio de la voz ·
`opts.advance`: al terminar la voz pasa solo (true por defecto) · `opts.group`: grupo del mezclador ('voice') ·
`opts.enter` / `opts.exit` / `opts.duration`: animación de entrada y salida (como en el comando; sin ellas, la de la interfaz).
@example await game.say('No hay nadie…', '', 'center', { enter: 'fade', exit: 'fade', duration: 0.6 })


#### game.setLanguage()

```ts
setLanguage(code: Ref<'languages'>): boolean
```
Cambia el idioma; false si no existe. Avisa con game.on('language').


#### game.t()

```ts
t(key: Ref<'texts'>, fallback?: string): string
```
Texto de una clave de Localización en el idioma actual (con respaldo en el idioma base). Si la clave no existe devuelve `fallback` o la clave.


#### game.choose()

```ts
choose(options: string[], cancel?: number, prompt?: string, opts?: DialogAnim): Promise<number>
```
Muestra opciones y devuelve el índice elegido (−1 si se cancela). `opts`: animación de entrada y salida.


#### game.wait()

```ts
wait(seconds?: number): Promise<void>
```
Espera segundos de juego (1 por defecto) antes de continuar.


#### game.fade()

```ts
fade(direction?: 'out' | 'in', seconds?: number, color?: string): Promise<void>
```
Ejecuta un fundido de entrada o salida; duración en segundos y color opcional.


#### game.caption()

```ts
caption(text: string, seconds?: number, position?: 'bottom' | 'center' | 'top', opts?: DialogAnim): Promise<void>
```
Subtítulo sin confirmación: se quita solo pasados `seconds` (la promesa se cumple entonces). Ideal para cinemáticas.


#### game.showLevelName()

```ts
showLevelName(text?: string, opts?: { position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center'; delay?: number; fadeIn?: number; hold?: number; fadeOut?: number }): void
```
Muestra el rótulo con el nombre del mapa (interfaz del sistema «Nombre del mapa»): aparece con un fundido, se queda y se va.
Sin texto, el nombre del nivel actual. Los tiempos y la posición por defecto son los de Escena ▸ Nivel.
@example game.showLevelName()                       // «Gasolinera» abajo a la derecha
@example game.showLevelName('Capítulo 2', { position: 'center', hold: 4 })


#### game.letterbox()

```ts
letterbox(percent?: number): void
```
Barras de cine: alto de cada barra en % de la pantalla (0–25; 0 las quita).


#### game.common()

```ts
common(x: Ref<'commonEvents'>): Promise<void>
```
Ejecuta un evento común de la base de datos y espera a que termine.


#### game.teleport()

```ts
teleport(target: NodeLike, position: Vec3, options?: { yaw?: number }): boolean
```
Coloca el nodo en una posición mundial.


#### game.teleportTo()

```ts
teleportTo(target: NodeLike, destination: NodeLike, options?: { yaw?: number }): boolean
```
Coloca el nodo en el origen de otro nodo de escena.


#### game.control()

```ts
control(mode?: 'free' | 'locked' | 'frozen' | boolean): void
```
'free' (se mueve) · 'locked' (mira pero no se mueve) · 'frozen' (ni se mueve ni mira). true/false equivalen a 'free'/'locked'.


#### game.raycast()

```ts
raycast(origin: Vec3, direction: Vec3, maxDistance?: number, opts?: RayOptions): Hit | null
```
Rayo contra la geometría sólida. Devuelve null si no toca nada. `opts` filtra por layers y etiquetas, ignora nodos e incluye Triggers.
@example game.raycast(camera.worldPosition, camera.worldForward, 5, { layers: ["Interactuable", "Puertas"] })


#### game.sensor()

```ts
sensor(opts: SensorOptions): Sensor
```
Sensor de visión y oído (estudiado en SensorToolkit): qué ve un nodo, con ángulo, alcance, línea de vista y memoria.
@example const ojos = game.sensor({ from: "Guardia", range: 18, fov: 100, targets: { tags: "Intruso" }, memory: 3 }); ojos.on("detected", (d) => game.log("Veo a " + d.name))


#### game.node()

```ts
node(name: NodeLike): NodeHandle | undefined
```
Busca por ID, nombre o ruta absoluta (p. ej. /Raiz/Hijo).


#### game.dontDestroyOnLoad()

```ts
dontDestroyOnLoad(name: string, enabled?: boolean): boolean
```
Marca o desmarca un nodo (por nombre o ID) para conservarlo con sus hijos al cambiar de escena en esta partida. Devuelve false si no existe. enabled = true por defecto. @example game.dontDestroyOnLoad("Música")


#### game.lights()

```ts
lights(tag?: string): LightHandle[]
```
Luces con una etiqueta (todas sin etiqueta): game.lights("Pasillo").forEach(l => l.on = false)


#### game.findByTag()

```ts
findByTag(tag: string): NodeHandle[]
```
@deprecated Compatibilidad con etiquetas antiguas. Para pertenencia lógica utiliza get_nodes_in_group.


#### game.get_nodes_in_group()

```ts
get_nodes_in_group(name: string): NodeHandle[]
```
Encuentra nodos de la escena activa con esa pertenencia lógica.


#### game.call_group()

```ts
call_group(group: string, method: string, ...args: any[]): void
```
Invoca un método publicado en los Scripts de Nodo activos de un grupo; no espera las Promises.


#### game.findByLayer()

```ts
findByLayer(name: string): NodeHandle[]
```
Todos los nodos que están en esa layer.


#### game.surfaceAt()

```ts
surfaceAt(x: number, y: number, z: number): string
```
Superficie bajo el punto ('stone', 'dirt', 'grass'…; '' si no hay suelo).


#### game.event()

```ts
event(name: Ref<'events'>): EventHandle | undefined
```
Busca un evento por nombre.


#### game.moveRoute()

```ts
moveRoute(target: 'this' | NodeLike, steps: RouteStep[], opts?: { repeat?: boolean; skip?: boolean; source?: NodeLike }): Promise<void>
```
Mueve el nodo indicado o el evento actual ("this") siguiendo una ruta.


#### game.stopRoute()

```ts
stopRoute(target?: 'this' | NodeLike): void
```
Detiene la ruta de movimiento del objetivo; por defecto el evento actual.


#### game.goScene()

```ts
goScene(scene: Ref<'scenes'>, options?: { target?: string; node?: string; tag?: string; pos?: Vec3; yaw?: number; fadeOut?: number; fadeIn?: number; color?: string }): Promise<void>
```
Carga otra escena y deja al jugador en un nodo con esa etiqueta o nombre (o en `pos`). `fadeOut`/`fadeIn`: segundos de fundido (0 = corte).


#### game.define()

```ts
define(name: string, fn: (...args: any[]) => any): void
```
Registra una función que se puede llamar desde el comando «Llamar función de script» o con game.call.


#### game.call()

```ts
call(name: string, ...args: any[]): Promise<any>
```
Invoca una función publicada con game.define y devuelve su resultado mediante una promesa.


#### game.on()

```ts
on(name: 'start' | 'scene', fn: (payload?: any) => void | Promise<void>): () => void
```
Escucha un evento del juego. Devuelve una función para dejar de escuchar.

```ts
on(name: 'update', fn: (dt: number) => void): () => void
```
Cada fotograma, ANTES de mover al jugador: `dt` en segundos. Para leer al jugador ya movido usa «lateUpdate».

```ts
on(name: 'lateUpdate', fn: (dt: number) => void): () => void
```
Cada fotograma, al final: el jugador y los eventos ya están actualizados (cámara, seguimiento, HUD que lee posiciones).

```ts
on(name: 'fixedUpdate', fn: (dt: number) => void): () => void
```
Una vez por paso de física, justo antes de mover al jugador. `dt` es constante (1 / tasa de física de Ajustes del juego, 60 Hz por defecto); puede correr 0, 1 o varias veces por fotograma.

```ts
on(name: 'animationEvent', fn: (e: { node: string; clip: string; name: string }) => void | Promise<void>): () => void
```
Un evento de un clip de animación (nombre, clip y nodo).

```ts
on(name: 'action', fn: (e: { action: string; pressed: boolean }) => void | Promise<void>): () => void
```
Cambia una acción del Input Map (pulsada o soltada).

```ts
on(name: 'triggerEnter' | 'triggerExit', fn: (trigger: TriggerInfo) => void | Promise<void>): () => void
```
El jugador entra en (o sale de) un nodo Trigger.

```ts
on(name: 'triggerLook' | 'triggerLookEnd', fn: (trigger: TriggerInfo) => void | Promise<void>): () => void
```
El jugador mira un Trigger con «Mirada» activada (Inspector del Trigger) a menos de su alcance, sin nada sólido en medio, o deja de mirarlo.
Solo hay un Trigger «mirado» a la vez. Si ningún Trigger tiene «Mirada», no se calcula nada.

```ts
on(name: 'jump', fn: (e: { air: boolean }) => void | Promise<void>): () => void
```
El jugador salta (`air` = salto extra en el aire).

```ts
on(name: 'land', fn: (e: { speed: number; ground: 'stable' | 'steep' }) => void | Promise<void>): () => void
```
El jugador aterriza. `speed` = velocidad de caída (m/s); `ground` = 'stable' | 'steep'.

```ts
on(name: 'crouch', fn: (e: { on: boolean; nodeId: string }) => void | Promise<void>): () => void
```
Señal de autoría del Prefab First Person al agacharse o levantarse, con el ID del nodo emisor.

```ts
on(name: 'splash', fn: (e: { speed: number; x: number; y: number; z: number; water: string; node?: string }) => void | Promise<void>): () => void
```
El jugador toca el agua cayendo (`speed` en m/s; también al empezar a nadar). `x/y/z` = punto de la superficie.

```ts
on(name: 'float', fn: (e: { node: string; state: 'air' | 'floating' | 'sunk' | 'ground' }) => void | Promise<void>): () => void
```
Un objeto que flota cambia de estado: 'air' (cayendo), 'floating', 'sunk' (en el fondo) o 'ground' (en tierra).

```ts
on(name: 'swim', fn: (e: { on: boolean }) => void | Promise<void>): () => void
```
Empieza (`on` = true) o deja de nadar.

```ts
on(name: 'underwater', fn: (e: { on: boolean }) => void | Promise<void>): () => void
```
La cabeza entra (`on` = true) o sale del agua.

```ts
on(name: 'drown', fn: (e: { breath: 0 }) => void | Promise<void>): () => void
```
Se acabó el aire: llega cada segundo mientras siga bajo el agua (el daño lo decides tú).

```ts
on(name: 'footstep', fn: (e: { surface: string; running: boolean; landing: boolean; /** Layer que ha sonado (Tags y Layers). */ layer: string; action: 'walk' | 'run' | 'land' | 'jump' }) => void | Promise<void>): () => void
```
Cada paso del jugador (y el aterrizaje): la superficie que pisa.

```ts
on(name: 'drop', fn: (e: { node: string; slot: string; thrown: boolean; force?: number; landed?: boolean; bounces?: number }) => void | Promise<void>): () => void
```
Un objeto sale de la mano: soltado (`thrown: false`) o tirado (`thrown: true`, con `force` en m/s); al detenerse llega otro con `landed: true`.

```ts
on(name: 'save' | 'load', fn: (e: SaveInfo) => void | Promise<void>): () => void
```
Se guardó o se cargó una partida.

```ts
on(name: 'language', fn: (e: { lang: string }) => void | Promise<void>): () => void
```
Cambió el idioma del juego (game.lang = …).

```ts
on(name: string, fn: (data?: any) => void | Promise<void>): () => void
```
Señal propia: cualquier nombre que no sea un evento interno. Recibe el dato de game.emit / del comando «Emitir señal».


#### game.random()

```ts
random(min?: number, max?: number): number
```
Entero aleatorio entre min y max (ambos incluidos).


#### game.log()

```ts
log(...values: any[]): void
```
Envía valores a la salida de scripts del juego.


<a id="dialoganim"></a>
## DialogAnim

Animación de entrada y salida de un diálogo, unas opciones o un subtítulo. Sin ellas, la de la interfaz (diseñador).

| Propiedad | Tipo | Descripción |
|---|---|---|
| `enter` | `'none' \| 'fade' \| 'rise' \| 'pop' \| 'slide'` | 'none' · 'fade' · 'rise' (subir) · 'pop' (escala) · 'slide' (deslizar) |
| `exit` | `'none' \| 'fade' \| 'sink' \| 'shrink' \| 'slide'` | 'none' · 'fade' · 'sink' (bajar) · 'shrink' (encoger) · 'slide' (deslizar) |
| `duration` | `number` | Segundos (0,25 por defecto; máximo 3). |


<a id="triggerinfo"></a>
## TriggerInfo

Un Trigger tal como lo reciben game.on("triggerEnter" …) y los slots del nodo.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` | `string` | Identificador del Trigger. |
| `name` | `string` | Nombre del Trigger. |
| `tag` | `string` | Etiqueta asociada al Trigger. |


<a id="hit"></a>
## Hit

| Propiedad | Tipo | Descripción |
|---|---|---|
| `point` | `Vec3` | Punto mundial de impacto XYZ. |
| `normal` | `Vec3 \| null` | Normal de la superficie de impacto, si está disponible. |
| `distance` | `number` | Distancia desde el origen del rayo. |
| `node` | `NodeHandle` | Nodo alcanzado, cuando está disponible. |
| `kind` | `'solid' \| 'trigger'` | 'solid' (geometría con colisión) o 'trigger' (volumen de un nodo Trigger; solo con `triggers: true`). |
| `trigger` | `TriggerInfo` | Datos del Trigger cuando `kind` es 'trigger'. |


<a id="rayoptions"></a>
## RayOptions

Filtro de game.raycast(). Sin opciones, el rayo golpea lo primero sólido que encuentra.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `layers` | `string \| number \| (string \| number)[]` | Solo cuentan los nodos que estén en alguna de estas layers (nombre de Tags y Layers, o su número). El resto NO estorba: el rayo lo atraviesa. |
| `tags` | `string \| string[]` | Solo cuentan los nodos con alguna de estas etiquetas (Tag). |
| `ignore` | `NodeLike \| NodeLike[]` | Nodos que el rayo atraviesa (el propio jugador, un arma en la mano…). |
| `triggers` | `boolean` | También detecta los volúmenes de los nodos Trigger (por defecto no: son sensores). Si el rayo entra en el Trigger antes de chocar con algo sólido, devuelve el Trigger. |


<a id="sensoroptions"></a>
## SensorOptions

Opciones de game.sensor().

| Propiedad | Tipo | Descripción |
|---|---|---|
| `from` | `NodeLike` | Nodo de origen. La dirección se calcula a partir de su eje local -Z. |
| `range` | `number` | Alcance de la vista en metros (15). |
| `fov` | `number` | Ángulo de visión total en grados (360 = ve a todos lados). |
| `targets` | `{       /** Nodos con alguna de estas etiquetas. */       tags?: string \| string[]       /** Nodos en alguna de estas layers (nombre o número). */       layers?: string \| number \| (string \| number)[]       /** Nodos concretos. */       nodes?: NodeLike \| NodeLike[]     }` | Qué buscar. Sin filtros se detectan nodos visibles. |
| `lineOfSight` | `boolean` | Si algo sólido tapa la vista, no lo ve (true). |
| `hearRange` | `number` | Oído: dentro de este radio detecta sin importar el ángulo ni las paredes (0 = sordo). |
| `memory` | `number` | Segundos que recuerda lo que dejó de ver antes de dar 'lost' (0). |
| `interval` | `number` | Segundos entre miradas (0.15). Más alto = más barato. |
| `eye` | `Vec3` | Posición de los ojos respecto al nodo, [x, y, z] ([0, 1.5, 0]). |
| `targetHeight` | `number` | Altura sobre los pies del objetivo a la que se apunta el rayo (0.9). |
| `enabled` | `boolean` |  |


<a id="detection"></a>
## Detection

Algo que un sensor detecta.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` | `string` | Identificador de la entidad detectada. |
| `name` | `string` | Nombre de la entidad detectada. |
| `node` | `NodeHandle` | Nodo detectado. |
| `distance` | `number` | Distancia a la entidad detectada. |
| `angle` | `number` | Grados entre hacia dónde mira el sensor y el objetivo. |
| `visible` | `boolean` | Lo ve ahora mismo (en rango, en el cono y sin nada en medio). |
| `heard` | `boolean` | Solo lo oye (dentro de hearRange, sin verlo). |
| `lastSeen` | `number` | Segundos de sensor desde la última vez que lo vio u oyó. |
| `position` | `Vec3` | Posición XYZ de la entidad detectada. |


<a id="sensor"></a>
## Sensor

Sensor de visión/oído creado con game.sensor(). Vive lo que dura la escena: créalo en game.on("scene").

| Propiedad | Tipo | Descripción |
|---|---|---|
| `enabled` | `boolean` |  |
| `range` | `number` |  |
| `fov` | `number` |  |
| `hearRange` | `number` |  |
| `memory` | `number` |  |
| `detections` _(solo lectura)_ | `Detection[]` | Todo lo detectado (visto, oído o recordado), del más cercano al más lejano. |
| `nearest` _(solo lectura)_ | `Detection \| null` |  |
| `count` _(solo lectura)_ | `number` |  |


#### sees()

```ts
sees(who?: NodeLike): boolean
```
¿Ve ahora mismo ese nodo? Sin argumento consulta todas las detecciones.


#### detects()

```ts
detects(who?: NodeLike): boolean
```
¿Lo tiene detectado (visto, oído o recordado)?


#### on()

```ts
on(event: 'detected' | 'lost', fn: (d: Detection) => void): () => void
```
Escucha 'detected' (entra uno nuevo), 'lost' (se pierde, tras `memory`) o 'update' (cada mirada). Devuelve la función para dejar de escuchar.

```ts
on(event: 'update', fn: (all: Detection[]) => void): () => void
```


#### pulse()

```ts
pulse(): void
```
Mira ya, sin esperar al siguiente intervalo.


#### remove()

```ts
remove(): void
```


<a id="inputapi"></a>
## InputApi

Input Map (Ajustes del juego ▸ Input Map). Donde dice `ref` vale el nombre de una acción («jump») o una tecla suelta («KeyF», «Mouse1», «Pad0»).

| Propiedad | Tipo | Descripción |
|---|---|---|
| `controlMode` _(solo lectura)_ | `'free' \| 'locked' \| 'frozen' \| 'face'` | Política de entrada durante eventos; independiente de la identidad de un nodo. |
| `pointerDelta` _(solo lectura)_ | `{ x: number; y: number }` | Delta relativo del ratón capturado durante el fotograma actual; (0,0) sin captura. |
| `pointerLocked` _(solo lectura)_ | `boolean` | Indica si la vista posee el bloqueo del puntero. No controla la simulación. |
| `actions` _(solo lectura)_ | `string[]` | Nombres de las acciones del mapa de entrada actual. |


#### pressed()

```ts
pressed(ref: string): boolean
```
Indica si la acción o entrada está mantenida.


#### justPressed()

```ts
justPressed(ref: string): boolean
```
Indica si la acción o entrada acaba de pulsarse en este fotograma.


#### justReleased()

```ts
justReleased(ref: string): boolean
```
Indica si la acción o entrada acaba de soltarse en este fotograma.


#### strength()

```ts
strength(ref: string): number
```
Fuerza 0..1 de una acción o entrada física (ejes analógicos incluidos).


#### axis()

```ts
axis(negative: string, positive: string): number
```
pos − neg, de −1 a 1: game.input.axis("move_left", "move_right").


#### vector()

```ts
vector(negX: string, posX: string, negY: string, posY: string): { x: number; y: number }
```
Combina cuatro acciones en un vector de longitud máxima 1.


#### setPointerLock()

```ts
setPointerLock(enabled?: boolean): void
```
Solicita captura opcional; se concede con un gesto de usuario. false libera el puntero.


#### has()

```ts
has(action: string): boolean
```
Indica si existe la acción por nombre.


#### bindings()

```ts
bindings(action: string): string[]
```
Entradas asignadas a la acción; lista vacía si no existe.


#### label()

```ts
label(token: string): string
```
Texto legible de una entrada: «KeyE» → «E».


#### labels()

```ts
labels(action: string): string
```
«E / Intro / Clic izquierdo».


#### onPress()

```ts
onPress(ref: string, fn: () => void): () => void
```
Suscribe una función a la pulsación; devuelve una función para cancelar la suscripción.


#### onRelease()

```ts
onRelease(ref: string, fn: () => void): () => void
```
Suscribe una función a la liberación; devuelve una función para cancelar la suscripción.


#### wait()

```ts
wait(ref: string): Promise<void>
```
Espera a que se pulse la acción o tecla.


#### capture()

```ts
capture(): Promise<string | null>
```
Espera a que el jugador pulse algo y devuelve su entrada (para menús de reasignar).


#### enable()

```ts
enable(action: string, on?: boolean): void
```
Activa la acción; con on=false la desactiva.


#### disable()

```ts
disable(action: string): void
```
Desactiva la acción sin eliminar sus asignaciones.


#### isEnabled()

```ts
isEnabled(action: string): boolean
```
Consulta si la acción está habilitada.


#### create()

```ts
create(action: string, tokens?: string[]): void
```
Crea una acción con sus entradas iniciales en el mapa de juego.


#### remove()

```ts
remove(action: string): void
```
Elimina una acción del mapa de juego.


#### bind()

```ts
bind(action: string, token: string): void
```
Añade una entrada a una acción.


#### rebind()

```ts
rebind(action: string, tokens: string[]): void
```
Reemplaza las entradas de una acción.


#### reset()

```ts
reset(action: string): void
```
Restablece las entradas predeterminadas de la acción.


<a id="graphicssettings"></a>
## GraphicsSettings

Ajustes gráficos públicos del juego; admite los demás ajustes de render existentes.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `psx` | `boolean` | Activa el estilo PSX y la escala de imagen con nearest. |
| `psxHeight` | `0 \| 240 \| 480` | Resolución vertical interna: 240p, 480p o 0 para resolución nativa. |
| `psxSnap` | `0 \| 1 \| 2 \| 3 \| 4` | Cuadrícula de vértices en píxeles: 0 desactiva el ajuste, 1–4 lo intensifica. |
| `psxAffine` | `boolean` | Interpolación affine del mapa de color en modelos GLTF/GLB compatibles con UV0. |


<a id="graphicsapi"></a>
## GraphicsApi

Gráficos en juego (para un menú de calidad): se superpone al render del proyecto; en el exe se recuerda entre partidas.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `renderer` | `'forward' \| 'mobile' \| 'compat'` | 'forward' (Forward+) · 'mobile' · 'compat' (Compatibility). |
| `renderers` _(solo lectura)_ | `{ id: string; name: string }[]` |  |
| `quality` | `'alto' \| 'medio' \| 'bajo'` | Calidad de sombras, reflejos y efectos. |
| `resolutionScale` | `number` | Escala de resolución 0.25–1. |
| `settings` _(solo lectura)_ | `GraphicsSettings` | Copia de los ajustes de render actuales (mismos nombres que Ajustes del juego ▸ Render). |


#### set()

```ts
set(patch: Partial<GraphicsSettings>): void
```
Cambia ajustes sueltos: game.graphics.set({ psx: true, psxSnap: 4 }) o game.graphics.set({ bloom: 0, ao: 0 }).


#### reset()

```ts
reset(): void
```
Vuelve a lo que dice el proyecto.


<a id="profileapi"></a>
## ProfileApi

| Propiedad | Tipo | Descripción |
|---|---|---|
| `current` _(solo lectura)_ | `string \| null` | Nombre del perfil activo (null = el del proyecto). |


#### set()

```ts
set(name: string, seconds?: number): string | null
```
Pone el perfil (nombre o id) mezclándolo en `seconds`. Devuelve su nombre.


#### clear()

```ts
clear(seconds?: number): void
```
Vuelve al render del proyecto.


<a id="animationhandle"></a>
## AnimationHandle

Una animación en marcha (clip de Animación).

| Propiedad | Tipo | Descripción |
|---|---|---|
| `clip` _(solo lectura)_ | `string` | Nombre del clip reproducido. |
| `time` _(solo lectura)_ | `number` | Instante actual (s). |
| `duration` _(solo lectura)_ | `number` | Duración del clip en segundos. |
| `speed` | `number` | Multiplicador de velocidad de reproducción. |
| `loop` | `boolean` | Indica si la animación se repite. |
| `playing` _(solo lectura)_ | `boolean` | Indica si la animación está reproduciéndose. |
| `paused` _(solo lectura)_ | `boolean` | Indica si la animación está pausada. |
| `finished` _(solo lectura)_ | `boolean` | Indica si terminó la animación. |
| `layer` _(solo lectura)_ | `string` | Capa en la que suena (animaciones de modelo). |
| `weight` | `number` | Peso de mezcla 0–1 (animaciones de modelo; se puede cambiar en vivo). |
| `done` _(solo lectura)_ | `Promise<{ stopped: boolean; clip: string }>` | Se resuelve al terminar (o al detenerla). |


#### pause()

```ts
pause(): void
```
Pausa la reproducción.


#### resume()

```ts
resume(): void
```
Reanuda la reproducción.


#### seek()

```ts
seek(seconds: number): void
```
Sitúa la reproducción en el instante indicado en segundos.


#### stop()

```ts
stop(reset?: boolean): void
```
Detiene; con `true` el nodo vuelve a su pose inicial.


<a id="animationoptions"></a>
## AnimationOptions

| Propiedad | Tipo | Descripción |
|---|---|---|
| `loop` | `boolean` | Fuerza el bucle (sí/no); por defecto el del clip. |
| `speed` | `number` | Multiplica la velocidad. |
| `fade` | `number` | Mezcla de entrada con la pose actual (s). |
| `from` | `number` | Empieza en este instante (s). |
| `additive` | `boolean` | Fuerza el modo aditivo (sí/no); por defecto el del clip. |
| `layer` | `string` | Animaciones de modelo (.glb): capa. Los clips de la misma capa se sustituyen; capas distintas suenan a la vez (por defecto una única capa). |
| `weight` | `number` | Animaciones de modelo: peso de mezcla 0–1 (por defecto 1). |
| `mask` | `string \| string[]` | Animaciones de modelo: solo las pistas de huesos cuyo nombre contenga alguno de estos textos (`"spine, arm"` o `["spine","arm"]`) — capa de medio cuerpo. |


<a id="animatable"></a>
## Animatable

Métodos de animación de un nodo o de un slot del view model.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `animations` _(solo lectura)_ | `AnimationHandle[]` | Manejadores de animación del nodo. |


#### playAnimation()

```ts
playAnimation(clip: string, opts?: AnimationOptions): AnimationHandle
```
Reproduce un clip sobre este nodo (sus pistas se resuelven desde aquí hacia los hijos). Si ya suena, lo reinicia.


#### stopAnimation()

```ts
stopAnimation(clip?: string, opts?: { reset?: boolean; layer?: string }): void
```
Detiene un clip (o todos) de este nodo. `reset: true` deja la pose inicial.


#### pauseAnimation()

```ts
pauseAnimation(clip?: string): void
```
Pausa la animación del nodo; el clip es opcional.


#### resumeAnimation()

```ts
resumeAnimation(clip?: string): void
```
Reanuda la animación del nodo; el clip es opcional.


#### isAnimating()

```ts
isAnimating(clip?: string): boolean
```
Consulta si el nodo está reproduciendo una animación.


<a id="animationapi"></a>
## AnimationApi


#### play()

```ts
play(node: NodeLike | undefined, clip: string, opts?: AnimationOptions): AnimationHandle
```
game.animation.play(nodo, "Beber", { loop, speed, fade }) — sin nodo, el evento en curso.


#### stop()

```ts
stop(node?: NodeLike, clip?: string, opts?: { reset?: boolean; layer?: string }): number
```


#### isPlaying()

```ts
isPlaying(node?: NodeLike, clip?: string): boolean
```


#### active()

```ts
active(node?: NodeLike): AnimationHandle[]
```


#### list()

```ts
list(): string[]
```
Nombres de todos los clips del proyecto.


#### modelClips()

```ts
modelClips(node?: NodeLike): string[]
```
Animaciones embebidas en el modelo de un nodo (huesos/skinning de un .glb). node.playAnimation("Walk") las reproduce igual que los clips del proyecto.


#### has()

```ts
has(clip: string): boolean
```


#### duration()

```ts
duration(clip: string): number
```


#### stopAll()

```ts
stopAll(): void
```


<a id="camerashakeapi"></a>
## CameraShakeApi

Efecto visual de un nodo Camera Shake Base; no mueve al cuerpo ni modifica la receta guardada.


#### play()

```ts
play(node: NodeLike, opts?: { intensity?: number }): boolean
```
Reproduce o reinicia el nodo desde cero. Intensidad de 0 a 1. false si no es válido o está deshabilitado.


#### stop()

```ts
stop(node: NodeLike): boolean
```
Detiene el efecto; respeta Blend Out y evita el reinicio automático.


#### setIntensity()

```ts
setIntensity(node: NodeLike, intensity: number): boolean
```
Multiplicador transitorio de 0 a 1. No cambia las propiedades del nodo.


#### isPlaying()

```ts
isPlaying(node: NodeLike): boolean
```
true mientras el efecto está en reproducción; false durante su salida o al terminar.


<a id="cameratransitionoptions"></a>
## CameraTransitionOptions

Transición única; se mide con el reloj del juego y nunca cambia el propietario de la cámara.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `seconds` | `number` | Duración de la transición en segundos. |
| `ease` | `'linear' \| 'inOut'` | Interpolación lineal o suavizada de entrada y salida. |


<a id="camerareleaseoptions"></a>
## CameraReleaseOptions (amplía [CameraTransitionOptions](#cameratransitionoptions))

Opciones de salida explícita. keep conserva la Camera3D viva; pose retiene un fotograma.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `to` | `'keep' \| 'base' \| 'camera3d' \| 'previous' \| 'pose'` | Destino explícito al liberar la cámara. |
| `cameraId` | `string` | Identificador de la cámara de destino cuando se solicita Camera3D. |


<a id="cameralease"></a>
## CameraLease

Uso temporal exclusivo de una Camera3D de la escena activa. No modifica datos guardados.


#### use()

```ts
use(cameraId: string): boolean
```
Solicita el uso de la Camera3D indicada mediante esta concesión; devuelve si se aceptó.

```ts
use(cameraId: string, options: CameraTransitionOptions): boolean
```
Solicita el uso de la Camera3D indicada mediante esta concesión; devuelve si se aceptó.


#### release()

```ts
release(options?: CameraReleaseOptions): boolean
```
Libera la concesión con la política de salida indicada; devuelve si se aceptó.


<a id="cameraapi"></a>
## CameraApi

Autoridad de cámara del runtime; accesible desde cualquier script sin depender de Timeline.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `active` _(solo lectura)_ | `{ kind: 'camera3d' \| 'timeline' \| 'film' \| 'pose'; id?: string; requested?: boolean; held?: boolean } \| null` | Fuente de cámara actual y su identificación, si existe. |


#### acquire()

```ts
acquire(cameraId: string): CameraLease | null
```
Solicita control temporal de la Camera3D indicada; null si no se concede.

```ts
acquire(cameraId: string, options: CameraTransitionOptions): CameraLease | null
```
Solicita control temporal de la Camera3D indicada; null si no se concede.


<a id="lighthandle"></a>
## LightHandle

Una luz (nodo Luz / Foco / Sol). Los cambios son de la partida; no tocan el proyecto.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `on` | `boolean` | Encendida o apagada. |
| `color` | `string` | '#rrggbb' |
| `energy` | `number` | Energía (intensidad de la luz). |
| `range` | `number` | Alcance en metros (0 en luces direccionales o rectangulares). |
| `angle` | `number` | Ángulo del foco en grados (solo focos). |
| `shadow` | `boolean` | Habilita o deshabilita las sombras de la luz. |
| `type` _(solo lectura)_ | `'omni' \| 'spot' \| 'directional' \| 'area'` | Tipo de luz: omnidireccional, foco, direccional o rectangular. |


#### toggle()

```ts
toggle(): boolean
```
Alterna y devuelve el nuevo estado.


#### fadeTo()

```ts
fadeTo(to: { energy?: number; color?: string; range?: number }, seconds?: number): Promise<void>
```
Mezcla energía, color y/o rango en `seconds`.


#### turnOn()

```ts
turnOn(seconds?: number, to?: { energy?: number; color?: string; range?: number }): Promise<void>
```
Enciende con fundido opcional; `to` fija intensidad/color/alcance de destino.


#### turnOff()

```ts
turnOff(seconds?: number): Promise<void>
```
Apaga con fundido opcional (recuerda su energía para turnOn).


<a id="area3dsignalevent"></a>
## Area3DSignalEvent

Datos de una señal física Area3D emitida desde el sensor Jolt existente.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `areaId` | `string` |  |
| `type` | `'body' \| 'area'` |  |
| `id` | `string` |  |


<a id="nodehandle"></a>
## NodeHandle (amplía [Animatable](#animatable))

| Propiedad | Tipo | Descripción |
|---|---|---|
| `parent` _(solo lectura)_ | `NodeHandle \| null` | Padre actual; null en la raíz. |
| `children` _(solo lectura)_ | `NodeHandle[]` | Hijos activos en orden de jerarquía. |
| `id` _(solo lectura)_ | `string` | Identificador del nodo. |
| `name` _(solo lectura)_ | `string` | Nombre del nodo en la escena. |
| `object3D` _(solo lectura)_ | `any` | Objeto Three.js del nodo de ejecución. No conservar fuera de la sesión activa. |
| `active` | `boolean` | Habilitación propia: false suspende procesamiento y física, independiente de la visibilidad. |
| `visible` | `boolean` | Estado visual propio. No indica si esta cámara gobierna la salida. |
| `mobility` | `'Static' \| 'Stationary' \| 'Movable' \| null` | Movilidad declarada; null en nodos sin Transform. |
| `effectiveMobility` _(solo lectura)_ | `'Static' \| 'Stationary' \| 'Movable' \| null` | Movilidad que consume iluminación, resuelta con los ancestros. |
| `position` | `Vec3` | Posición local XYZ del nodo. |
| `tag` _(solo lectura)_ | `string` | @deprecated Etiqueta antigua; solo para compatibilidad de proyectos existentes. |
| `layers` _(solo lectura)_ | `string[]` | Nombres de sus layers (puede estar en varias). |
| `surface` _(solo lectura)_ | `string` | Superficie de sus layers ('stone', 'grass'…; '' si ninguna). |
| `dontDestroyOnLoad` | `boolean` | Conserva el nodo y sus descendientes al cambiar de escena durante Play. No modifica el recurso de autoría. |
| `held` _(solo lectura)_ | `boolean` | ¿Está en la mano (view model)? |
| `heldSlot` _(solo lectura)_ | `string \| null` | Slot donde está ('right', 'left'…) o null. |
| `light` _(solo lectura)_ | `LightHandle \| undefined` | Si el nodo es una luz: encender, apagar, color, energía… |
| `type` _(solo lectura)_ | `string` | Tipo de nodo: 'primitive', 'model', 'trigger', 'light'… |
| `rotation` | `Vec3` | Rotación en grados [x, y, z]. Asignar gira el nodo al instante. |
| `scale` _(solo lectura)_ | `Vec3` | Escala [x, y, z] del nodo. |
| `worldPosition` _(solo lectura)_ | `Vec3` | Posición en el mundo (position es la local si el nodo está dentro de un grupo). |
| `worldForward` _(solo lectura)_ | `Vec3` | Dirección frontal mundial normalizada (-Z local), incluida la rotación de padres. |


#### is_valid()

```ts
is_valid(): boolean
```
Comprueba si la misma instancia lógica continúa montada en esta sesión Play.


#### call()

```ts
call(name: string, ...args: any[]): T
```
Invoca un método explícitamente publicado por el Script de Nodo de esta instancia.
Los errores y los rechazos Promise se propagan al llamador.


#### connect()

```ts
connect(name: string, receiver: NodeHandle, method: string): boolean
```
Conecta un método publicado del receptor a una señal declarada por este nodo.
Area3D también admite body_entered, body_exited, area_entered y area_exited sin script emisor.
El método receptor recibe un Area3DSignalEvent para señales físicas.
Devuelve false si la misma conexión ya existe.


#### disconnect()

```ts
disconnect(name: string, receiver: NodeHandle, method: string): boolean
```
Desconecta una conexión existente. Es idempotente.


#### get_node()

```ts
get_node(path: string): NodeHandle | null
```
Resuelve rutas relativas y absolutas; null si no existe.


#### move()

```ts
move(pos: Vec3, seconds?: number, rel?: boolean): Promise<void>
```
Mueve el nodo (relativo o absoluto) en `seconds`; la promesa termina al llegar.


#### add_to_group()

```ts
add_to_group(name: string): boolean
```
Añade una pertenencia lógica durante esta sesión Play.


#### remove_from_group()

```ts
remove_from_group(name: string): boolean
```
Quita una pertenencia lógica durante esta sesión Play.


#### is_in_group()

```ts
is_in_group(name: string): boolean
```
Comprueba la pertenencia lógica al grupo indicado.


#### get_groups()

```ts
get_groups(): string[]
```
Devuelve los grupos lógicos del nodo.


#### inLayer()

```ts
inLayer(name: string): boolean
```
Comprueba si el nodo pertenece a la capa indicada.


#### keepOnLoad()

```ts
keepOnLoad(enabled?: boolean): boolean
```
Marca o desmarca persistencia de este nodo; false si no existe. @example node.keepOnLoad(true)


#### distanceTo()

```ts
distanceTo(other: NodeLike): number
```


<a id="nodescripthandle"></a>
## NodeScriptHandle (amplía [NodeHandle](#nodehandle))

Handle del propietario del script, no disponible en scripts globales.


#### expose()

```ts
expose(name: string, fn: (...args: any[]) => unknown): void
```
Publica un método de esta instancia para otros Scripts de Nodo. No expone variables privadas.


#### define_signal()

```ts
define_signal(name: string): void
```
Declara una señal propia de esta instancia de Script de Nodo.


#### emit_signal()

```ts
emit_signal(name: string, ...args: any[]): void
```
Emite una señal declarada de este nodo a sus receptores activos.


<a id="animationtreeparameter"></a>
## AnimationTreeParameter

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` _(solo lectura)_ | `string` |  |
| `path` _(solo lectura)_ | `string` |  |
| `name` _(solo lectura)_ | `string` |  |
| `type` _(solo lectura)_ | `'number' \| 'integer' \| 'bool' \| 'trigger' \| 'string' \| 'vec2' \| 'vec3' \| 'node'` |  |
| `default` _(solo lectura)_ | `AnimationTreeValue` |  |
| `value` _(solo lectura)_ | `AnimationTreeValue` |  |
| `min` _(solo lectura)_ | `number` |  |
| `max` _(solo lectura)_ | `number` |  |


<a id="eventanimationmotion"></a>
## EventAnimationMotion

Información del paso de simulación de movimiento de un Event. Vectores horizontales en m/s o normalizados.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `speed` _(solo lectura)_ | `number` |  |
| `velocity` _(solo lectura)_ | `[number, number]` |  |
| `worldVelocity` _(solo lectura)_ | `[number, number, number]` |  |
| `worldDirection` _(solo lectura)_ | `[number, number, number]` |  |
| `worldDisplacement` _(solo lectura)_ | `[number, number, number]` |  |
| `localVelocity` _(solo lectura)_ | `[number, number]` |  |
| `direction` _(solo lectura)_ | `[number, number]` |  |
| `localDirection` _(solo lectura)_ | `[number, number]` |  |
| `moving` _(solo lectura)_ | `number` |  |
| `angularVelocity` _(solo lectura)_ | `number` |  |
| `turning` _(solo lectura)_ | `number` |  |
| `jumpStarted` _(solo lectura)_ | `number` |  |
| `jumping` _(solo lectura)_ | `number` |  |
| `verticalVelocity` _(solo lectura)_ | `number` |  |
| `landed` _(solo lectura)_ | `number` |  |


<a id="eventanimationmotionbinding"></a>
## EventAnimationMotionBinding

| Propiedad | Tipo | Descripción |
|---|---|---|
| `tree` | `string` |  |
| `target` | `string` |  |
| `kind` | `'parameter' \| 'oneShot'` |  |
| `source` | `'speed' \| 'velocity' \| 'worldVelocity' \| 'worldDirection' \| 'worldDisplacement' \| 'localVelocity' \| 'direction' \| 'localDirection' \| 'moving' \| 'angularVelocity' \| 'turning' \| 'jumpStarted' \| 'jumping' \| 'verticalVelocity' \| 'landed'` |  |
| `component` | `'' \| 'x' \| 'y' \| 'z'` |  |
| `scale` | `number` |  |
| `min` | `number \| null` |  |
| `max` | `number \| null` |  |


<a id="eventanimationmotionbindingstate"></a>
## EventAnimationMotionBindingState (amplía [EventAnimationMotionBinding](#eventanimationmotionbinding))

| Propiedad | Tipo | Descripción |
|---|---|---|
| `active` _(solo lectura)_ | `boolean` |  |


<a id="animationtreecontrols"></a>
## AnimationTreeControls

Controla la instancia activa; una referencia de gráfico deja de ser válida al cambiar de página.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `treeActive` _(solo lectura)_ | `boolean` |  |


#### is_valid()

```ts
is_valid(): boolean
```


#### listBlendTrees()

```ts
listBlendTrees(): { id: string; name: string }[]
```


#### getMainBlendTree()

```ts
getMainBlendTree(): string | null
```


#### getActiveBlendTree()

```ts
getActiveBlendTree(): string | null
```


#### setActiveBlendTree()

```ts
setActiveBlendTree(id: string): boolean
```


#### resetToMainBlendTree()

```ts
resetToMainBlendTree(): boolean
```


#### setFloat()

```ts
setFloat(ref: string, value: number, overrideBinding?: boolean): boolean
```


#### getFloat()

```ts
getFloat(ref: string): number | undefined
```


#### setInteger()

```ts
setInteger(ref: string, value: number, overrideBinding?: boolean): boolean
```


#### getInteger()

```ts
getInteger(ref: string): number | undefined
```


#### setBool()

```ts
setBool(ref: string, value: boolean, overrideBinding?: boolean): boolean
```


#### getBool()

```ts
getBool(ref: string): boolean | undefined
```


#### setTrigger()

```ts
setTrigger(ref: string): boolean
```


#### resetTrigger()

```ts
resetTrigger(ref: string): boolean
```


#### listParameters()

```ts
listParameters(): AnimationTreeParameter[]
```


#### getParameter()

```ts
getParameter(ref: string): AnimationTreeValue | undefined
```
Identificador estable del nodo interno o ruta visible Nombre/parametro.


#### setParameter()

```ts
setParameter(ref: string, value: AnimationTreeValue, overrideBinding?: boolean): boolean
```
Rechaza tipos incompatibles; no cambia el recurso compartido.


#### setTreeActive()

```ts
setTreeActive(active: boolean): boolean
```


#### fire()

```ts
fire(ref: string): boolean
```


#### abort()

```ts
abort(ref: string): boolean
```


#### playState()

```ts
playState(state: string, machine?: string): boolean
```
Reproduce un estado por nombre o ID, desde el inicio. La máquina raíz se usa si se omite.


#### crossFadeState()

```ts
crossFadeState(state: string, seconds: number, machine?: string): boolean
```
Reproduce el estado con un fundido en segundos.


#### travel()

```ts
travel(ref: string, state: string): boolean
```


#### getState()

```ts
getState(ref?: string): string | undefined
```


#### bindParameter()

```ts
bindParameter(ref: string, variable: number, overrideBinding?: boolean): boolean
```
Vincula una variable de Events por su ID; se consulta durante la evaluación.


#### unbindParameter()

```ts
unbindParameter(ref: string): boolean
```


#### getMotion()

```ts
getMotion(): EventAnimationMotion | undefined
```
Fuentes de movimiento del Event en m/s y rad/s; pulsos de salto de ruta, no contacto Jolt.


#### listMotionBindings()

```ts
listMotionBindings(): EventAnimationMotionBindingState[]
```


#### setMotionBinding()

```ts
setMotionBinding(binding: EventAnimationMotionBinding, overrideBinding?: boolean): boolean
```
Crea o sustituye un vínculo solo en la instancia activa del gráfico.


#### setMotionBindingActive()

```ts
setMotionBindingActive(ref: string, active: boolean, overrideBinding?: boolean): boolean
```


<a id="animationtreehandle"></a>
## AnimationTreeHandle (amplía [NodeHandle](#nodehandle), [MeshControls](#meshcontrols), [AnimationTreeControls](#animationtreecontrols))

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'animationtree'` |  |


<a id="animationtreenodescripthandle"></a>
## AnimationTreeNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [AnimationTreeHandle](#animationtreehandle))

Handle del Script de Nodo propietario de AnimationTree.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'animationtree'` |  |


<a id="area3dhandle"></a>
## Area3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo area3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'area3d'` |  |
| `monitoring` | `boolean` | Monitoring. Valor efectivo en ejecución. |
| `monitorable` | `boolean` | Monitorable. Valor efectivo en ejecución. |


#### overlaps()

```ts
overlaps(): { type: 'body' | 'area'; id: string }[]
```
Solapamientos del sensor físico activo; copia del último estado de Jolt.


<a id="area3dnodescripthandle"></a>
## Area3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [Area3DHandle](#area3dhandle))

Handle del Script de Nodo propietario de area3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'area3d'` |  |


<a id="audionodehandle"></a>
## AudioNodeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo audio.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'audio'` |  |
| `playing` _(solo lectura)_ | `boolean` | Fuente de audio propia: estado de reproducción. |
| `volume` | `number` | Volumen de la fuente propia. |
| `pitch` | `number` | Factor de velocidad de reproducción. |


#### play()

```ts
play(): Promise<void>
```
Inicia la fuente.


#### stop()

```ts
stop(fade?: number): void
```
Detiene la fuente.


#### pause()

```ts
pause(): void
```
Pausa la fuente.


#### resume()

```ts
resume(): void
```
Reanuda la fuente.


<a id="audionodescripthandle"></a>
## AudioNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [AudioNodeHandle](#audionodehandle))

Handle del Script de Nodo propietario de audio.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'audio'` |  |


<a id="boxreflectioncapturehandle"></a>
## BoxReflectionCaptureHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo boxReflectionCapture.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'boxReflectionCapture'` |  |


<a id="boxreflectioncapturenodescripthandle"></a>
## BoxReflectionCaptureNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [BoxReflectionCaptureHandle](#boxreflectioncapturehandle))

Handle del Script de Nodo propietario de boxReflectionCapture.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'boxReflectionCapture'` |  |


<a id="camerahandle"></a>
## CameraHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo camera.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'camera'` |  |
| `fov` | `number` | FOV °; capacidad de instancia, sujeta al propietario y al canal activo. |


#### acquire()

```ts
acquire(options?: CameraTransitionOptions): CameraLease | null
```
Solicita una concesión de cámara mediante la autoridad existente.


<a id="cameranodescripthandle"></a>
## CameraNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [CameraHandle](#camerahandle))

Handle del Script de Nodo propietario de camera.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'camera'` |  |


<a id="camerashakehandle"></a>
## CameraShakeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo cameraShake.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'cameraShake'` |  |
| `enabled` | `boolean` | Activado. Valor efectivo en ejecución. |
| `autoPlay` | `boolean` | Reproducir al iniciar. Valor efectivo en ejecución. |
| `loop` | `boolean` | Bucle. Valor efectivo en ejecución. |
| `pattern` | `"sine" \| "noise" \| "clip"` | Patrón. Valor efectivo en ejecución. |
| `shakePosition` | `Vec3` | Desplazamiento XYZ (m). Valor efectivo en ejecución. |
| `shakeRotation` | `Vec3` | Rotación XYZ (°). Valor efectivo en ejecución. |
| `frequency` | `number` | Frecuencia (Hz). Valor efectivo en ejecución. |
| `positionFrequency` | `Vec3` | Frecuencia XYZ · desplazamiento. Valor efectivo en ejecución. |
| `rotationFrequency` | `Vec3` | Frecuencia XYZ · rotación. Valor efectivo en ejecución. |
| `positionPhase` | `Vec3` | Fase XYZ · desplazamiento. Valor efectivo en ejecución. |
| `rotationPhase` | `Vec3` | Fase XYZ · rotación. Valor efectivo en ejecución. |
| `duration` | `number` | Duración del impulso (s). Valor efectivo en ejecución. |
| `blendIn` | `number` | Blend In (s). Valor efectivo en ejecución. |
| `blendOut` | `number` | Blend Out (s). Valor efectivo en ejecución. |


#### playShake()

```ts
playShake(options?: { intensity?: number }): boolean
```
Reproduce el efecto transitorio de esta instancia.


#### stopShake()

```ts
stopShake(): boolean
```
Detiene la reproducción respetando la salida del efecto.


#### setShakeIntensity()

```ts
setShakeIntensity(intensity: number): boolean
```
Multiplicador transitorio de intensidad de 0 a 1.


#### isShakePlaying()

```ts
isShakePlaying(): boolean
```
Estado efectivo de reproducción.


<a id="camerashakenodescripthandle"></a>
## CameraShakeNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [CameraShakeHandle](#camerashakehandle))

Handle del Script de Nodo propietario de cameraShake.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'cameraShake'` |  |


<a id="canvasnodehandle"></a>
## CanvasNodeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo canvas.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'canvas'` |  |
| `ui` | `ResourceRef<'uis'>` | Recurso .ui; capacidad de instancia, sujeta al propietario y al canal activo. |
| `role` | `'' \| 'dialog' \| 'choices' \| 'prompt' \| 'held_actions' \| 'fade' \| 'letterbox' \| 'caption' \| 'levelname' \| 'skip'` | Uso; capacidad de instancia, sujeta al propietario y al canal activo. |
| `layer` | `number` | Capa; capacidad de instancia, sujeta al propietario y al canal activo. |
| `interactive` | `boolean` | Recibe clics; capacidad de instancia, sujeta al propietario y al canal activo. |
| `modal` | `boolean` | Modal; capacidad de instancia, sujeta al propietario y al canal activo. |
| `canvasVisible` | `boolean` | Visible al iniciar; capacidad de instancia, sujeta al propietario y al canal activo. |
| `refW` | `number` | Resolución ancho; capacidad de instancia, sujeta al propietario y al canal activo. |
| `refH` | `number` | Resolución alto; capacidad de instancia, sujeta al propietario y al canal activo. |
| `alpha` | `number` | Opacidad; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="canvasnodescripthandle"></a>
## CanvasNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [CanvasNodeHandle](#canvasnodehandle))

Handle del Script de Nodo propietario de canvas.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'canvas'` |  |


<a id="characterbody3dnodescripthandle"></a>
## CharacterBody3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [CharacterBody3DHandle](#characterbody3dhandle))

Handle del Script de Nodo propietario de characterbody3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'characterbody3d'` |  |


<a id="characterbody3dhandle"></a>
## CharacterBody3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo characterbody3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'characterbody3d'` |  |
| `gravity` | `number` | Gravedad (m/s²). Valor efectivo en ejecución. |
| `maxSlopeAngle` | `number` | Pendiente máxima (°). Valor efectivo en ejecución. |
| `mass` | `number` | Masa (kg). Valor efectivo en ejecución. |
| `stepHeight` | `number` | Altura escalón (m). Valor efectivo en ejecución. |
| `floorSnap` | `number` | Snap suelo (m). Valor efectivo en ejecución. |
| `velocity` | `Vec3` | Velocidad física [x, y, z] en m/s. La asignación solicita el cambio a Jolt. |
| `ground` _(solo lectura)_ | `'stable' \| 'steep' \| 'air'` | Clasificación del contacto inferior por el runtime físico. |
| `onFloor` _(solo lectura)_ | `boolean` | Indica contacto con el suelo en el último paso físico. |
| `onWall` _(solo lectura)_ | `boolean` | Indica contacto con una pared en el último paso físico. |
| `onCeiling` _(solo lectura)_ | `boolean` | Indica contacto con el techo en el último paso físico. |


#### configureMotion()

```ts
configureMotion(patch: { gravity?: number | null; maxSlopeAngle?: number | null; stepHeight?: number | null; fallGravity?: number | null; terminalSpeed?: number | null }): void
```
Ajusta la física de esta instancia sin editar el proyecto. null restaura el valor de autoría (o predeterminado).


#### resizeCapsule()

```ts
resizeCapsule(radius: number, height: number): boolean
```
Cambia las dimensiones de la cápsula en Jolt; false si la forma queda bloqueada por interpenetración.


<a id="collisionshape3dhandle"></a>
## CollisionShape3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo collisionshape3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'collisionshape3d'` |  |
| `size` | `Vec3` | Tamaño (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `radius` | `number` | Radio (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `height` | `number` | Altura total (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `disabled` | `boolean` | Desactivada. Valor efectivo en ejecución; condicionado a la configuración del nodo. |


<a id="collisionshape3dnodescripthandle"></a>
## CollisionShape3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [CollisionShape3DHandle](#collisionshape3dhandle))

Handle del Script de Nodo propietario de collisionshape3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'collisionshape3d'` |  |


<a id="crittershandle"></a>
## CrittersHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo critters.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'critters'` |  |
| `count` | `number` | Cantidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `radius` | `number` | Radio (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `minHeight` | `number` | Altura mín. (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `maxHeight` | `number` | Altura máx. (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `speed` | `number` | Velocidad (m/s); capacidad de instancia, sujeta al propietario y al canal activo. |
| `blink` | `number` | Parpadeo (s); capacidad de instancia, sujeta al propietario y al canal activo. |
| `sync` | `number` | Sincronía; capacidad de instancia, sujeta al propietario y al canal activo. |
| `brightness` | `number` | Brillo; capacidad de instancia, sujeta al propietario y al canal activo. |
| `size` | `number` | Tamaño; capacidad de instancia, sujeta al propietario y al canal activo. |
| `color` | `string` | Color; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="crittersnodescripthandle"></a>
## CrittersNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [CrittersHandle](#crittershandle))

Handle del Script de Nodo propietario de critters.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'critters'` |  |


<a id="decalhandle"></a>
## DecalHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo decal.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'decal'` |  |
| `image` | `ResourceRef<'textures'>` | Imagen; capacidad de instancia, sujeta al propietario y al canal activo. |
| `size` | `Vec3` | Tamaño XYZ; capacidad de instancia, sujeta al propietario y al canal activo. |
| `opacity` | `number` | Opacidad; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="decalnodescripthandle"></a>
## DecalNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [DecalHandle](#decalhandle))

Handle del Script de Nodo propietario de decal.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'decal'` |  |


<a id="eventnodehandle"></a>
## EventNodeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo event.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'event'` |  |


#### getAnimationTree()

```ts
getAnimationTree(selector?: string): AnimationTreeControls | undefined
```


<a id="eventnodescripthandle"></a>
## EventNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [EventNodeHandle](#eventnodehandle))

Handle del Script de Nodo propietario de event.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'event'` |  |


<a id="fluidcontainer3dhandle"></a>
## FluidContainer3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo fluidcontainer3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'fluidcontainer3d'` |  |
| `liquidShape` | `"cylinder" \| "box"` | Forma interior. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `liquidSize` | `Vec3` | Interior (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |


<a id="fluidcontainer3dnodescripthandle"></a>
## FluidContainer3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [FluidContainer3DHandle](#fluidcontainer3dhandle))

Handle del Script de Nodo propietario de fluidcontainer3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'fluidcontainer3d'` |  |


<a id="gameplayobjecthandle"></a>
## GameplayObjectHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo gameplayObject.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'gameplayObject'` |  |
| `reach` | `number` | Alcance (m). Valor efectivo en ejecución. |
| `showIndicator` | `boolean` | Indicador. Valor efectivo en ejecución. |


<a id="gameplayobjectnodescripthandle"></a>
## GameplayObjectNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [GameplayObjectHandle](#gameplayobjecthandle))

Handle del Script de Nodo propietario de gameplayObject.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'gameplayObject'` |  |


<a id="grouphandle"></a>
## GroupHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo group.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'group'` |  |


<a id="groupnodescripthandle"></a>
## GroupNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [GroupHandle](#grouphandle))

Handle del Script de Nodo propietario de group.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'group'` |  |


<a id="lightnodehandle"></a>
## LightNodeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo light.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'light'` |  |
| `temperature` | `number` | Temperatura K. Valor efectivo en ejecución. |
| `flareOn` | `boolean` | Lensflare. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `flareSize` | `number` | Tamaño flare (px). Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `shadowDistance` | `number` | Distancia (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `style` | `"steady" \| "candle" \| "torch" \| "pulse" \| "neon" \| "strobe"` | Animación. Valor efectivo en ejecución. |
| `range` | `number` | Rango. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `spotAngle` | `number` | Ángulo °. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `penumbra` | `number` | Penumbra. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `areaWidth` | `number` | Ancho (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `areaHeight` | `number` | Alto (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `speed` | `number` | Velocidad. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `amount` | `number` | Intensidad fx. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `flareIntensity` | `number` | Intensidad flare. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `shadowBias` | `number` | Sesgo. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `shadowNormalBias` | `number` | Sesgo normal. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `light` _(solo lectura)_ | `LightHandle` | Luz de esta instancia activa. |


<a id="lightnodescripthandle"></a>
## LightNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [LightNodeHandle](#lightnodehandle))

Handle del Script de Nodo propietario de light.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'light'` |  |
| `light` _(solo lectura)_ | `LightHandle` |  |


<a id="lightmassimportancevolumehandle"></a>
## LightmassImportanceVolumeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo lightmassImportanceVolume.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'lightmassImportanceVolume'` |  |


<a id="lightmassimportancevolumenodescripthandle"></a>
## LightmassImportanceVolumeNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [LightmassImportanceVolumeHandle](#lightmassimportancevolumehandle))

Handle del Script de Nodo propietario de lightmassImportanceVolume.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'lightmassImportanceVolume'` |  |


<a id="meshcontrols"></a>
## MeshControls

Handle de instancia activa del nodo mesh.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `material` | `ResourceRef<'materials'>` | ID del material superficial asignado, o cadena vacía. |
| `color` | `string` | Albedo; capacidad de instancia, sujeta al propietario y al canal activo. |
| `roughness` | `number` | Rugosidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `metallic` | `number` | Metálico; capacidad de instancia, sujeta al propietario y al canal activo. |
| `opacity` | `number` | Opacidad; capacidad de instancia, sujeta al propietario y al canal activo. |


#### setMaterial()

```ts
setMaterial(material: ResourceRef<'materials'>): void
```
Asigna un material superficial por nombre o ID.


<a id="meshhandle"></a>
## MeshHandle (amplía [NodeHandle](#nodehandle), [MeshControls](#meshcontrols))

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'mesh'` |  |


<a id="meshnodescripthandle"></a>
## MeshNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [MeshHandle](#meshhandle))

Handle del Script de Nodo propietario de mesh.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'mesh'` |  |


<a id="meshsubtracthandle"></a>
## MeshSubtractHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo meshSubtract.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'meshSubtract'` |  |


<a id="meshsubtractnodescripthandle"></a>
## MeshSubtractNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [MeshSubtractHandle](#meshsubtracthandle))

Handle del Script de Nodo propietario de meshSubtract.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'meshSubtract'` |  |


<a id="modelhandle"></a>
## ModelHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo model.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'model'` |  |
| `materialSlots` _(solo lectura)_ | `string[]` | IDs de los slots de materiales del modelo cargado. |
| `castShadow` | `boolean` | Sombra; capacidad de instancia, sujeta al propietario y al canal activo. |


#### getMaterial()

```ts
getMaterial(slot: string): string
```


#### setMaterial()

```ts
setMaterial(slot: string, material: ResourceRef<'materials'>): void
```


<a id="modelnodescripthandle"></a>
## ModelNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [ModelHandle](#modelhandle))

Handle del Script de Nodo propietario de model.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'model'` |  |


<a id="naturehandle"></a>
## NatureHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo nature.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'nature'` |  |
| `color` | `string` | Color; capacidad de instancia, sujeta al propietario y al canal activo. |
| `castShadow` | `boolean` | Sombra; capacidad de instancia, sujeta al propietario y al canal activo. |
| `windSway` | `number` | Influencia del viento; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="naturenodescripthandle"></a>
## NatureNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [NatureHandle](#naturehandle))

Handle del Script de Nodo propietario de nature.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'nature'` |  |


<a id="navigationhandle"></a>
## NavigationHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo navigation.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'navigation'` |  |


<a id="navigationnodescripthandle"></a>
## NavigationNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [NavigationHandle](#navigationhandle))

Handle del Script de Nodo propietario de navigation.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'navigation'` |  |


<a id="plainnodehandle"></a>
## PlainNodeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo node.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'node'` |  |


<a id="plainnodescripthandle"></a>
## PlainNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [PlainNodeHandle](#plainnodehandle))

Handle del Script de Nodo propietario de node.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'node'` |  |


<a id="node3dhandle"></a>
## Node3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo node3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'node3d'` |  |
| `pourRate` | `number` | Caudal de salida. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `liquidShape` | `"cylinder" \| "box"` | Forma interior. Valor efectivo en ejecución; condicionado a la configuración del nodo. |
| `liquidSize` | `Vec3` | Interior (m). Valor efectivo en ejecución; condicionado a la configuración del nodo. |


<a id="node3dnodescripthandle"></a>
## Node3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [Node3DHandle](#node3dhandle))

Handle del Script de Nodo propietario de node3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'node3d'` |  |


<a id="postvolumehandle"></a>
## PostvolumeHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo postvolume.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'postvolume'` |  |
| `enabled` | `boolean` | Activo; capacidad de instancia, sujeta al propietario y al canal activo. |
| `unbound` | `boolean` | Alcance global; capacidad de instancia, sujeta al propietario y al canal activo. |
| `shape` | `'box' \| 'sphere'` | Forma; capacidad de instancia, sujeta al propietario y al canal activo. |
| `profile` | `ResourceRef<'profiles'>` | Perfil (.post); capacidad de instancia, sujeta al propietario y al canal activo. |
| `priority` | `number` | Prioridad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `weight` | `number` | Peso; capacidad de instancia, sujeta al propietario y al canal activo. |
| `blendMode` | `'instant' \| 'spatial'` | Modalidad de influencia espacial. |
| `blendDistance` | `number` | Distancia de mezcla hacia el interior (m). |
| `blendTime` | `number` | Transición (s); capacidad de instancia, sujeta al propietario y al canal activo. |
| `behavior` | `'steady' \| 'pulse' \| 'breathing' \| 'flicker' \| 'intermittent' \| 'disturbance' \| 'custom'` | Modulación temporal del peso del volumen. |
| `behaviorMin` | `number` |  |
| `behaviorMax` | `number` |  |
| `behaviorSpeed` | `number` |  |
| `behaviorVariation` | `number` |  |
| `behaviorSmoothness` | `number` |  |
| `behaviorPhase` | `number` |  |
| `behaviorSeed` | `number` |  |


<a id="postvolumenodescripthandle"></a>
## PostvolumeNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [PostvolumeHandle](#postvolumehandle))

Handle del Script de Nodo propietario de postvolume.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'postvolume'` |  |


<a id="primitivehandle"></a>
## PrimitiveHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo primitive.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'primitive'` |  |
| `material` | `ResourceRef<'materials'>` | ID del material superficial asignado, o cadena vacía. |
| `color` | `string` | Albedo; capacidad de instancia, sujeta al propietario y al canal activo. |
| `roughness` | `number` | Rugosidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `metallic` | `number` | Metálico; capacidad de instancia, sujeta al propietario y al canal activo. |
| `opacity` | `number` | Opacidad; capacidad de instancia, sujeta al propietario y al canal activo. |


#### setMaterial()

```ts
setMaterial(material: ResourceRef<'materials'>): void
```
Asigna un material superficial por nombre o ID.


<a id="primitivenodescripthandle"></a>
## PrimitiveNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [PrimitiveHandle](#primitivehandle))

Handle del Script de Nodo propietario de primitive.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'primitive'` |  |


<a id="rigidbody3dhandle"></a>
## RigidBody3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo rigidbody3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'rigidbody3d'` |  |
| `friction` | `number` | Rozamiento. Valor efectivo en ejecución. |
| `restitution` | `number` | Rebote. Valor efectivo en ejecución. |
| `gravityScale` | `number` | Escala gravedad. Valor efectivo en ejecución. |
| `linearDamping` | `number` | Amortiguación lineal. Valor efectivo en ejecución. |
| `angularDamping` | `number` | Amortiguación angular. Valor efectivo en ejecución. |
| `canSleep` | `boolean` | Puede dormir. Valor efectivo en ejecución. |
| `mass` _(solo lectura)_ | `number` | Masa del cuerpo físico activo en kg. |
| `velocity` | `Vec3` | Velocidad lineal mundial en m/s. Requiere un cuerpo físico activo. |


#### push()

```ts
push(impulse: Vec3, at?: Vec3): void
```
Aplica un impulso en N·s; punto mundial opcional.


#### applyForce()

```ts
applyForce(force: Vec3, at?: Vec3): void
```
Aplica fuerza en newtons durante el siguiente paso físico.


<a id="rigidbody3dnodescripthandle"></a>
## RigidBody3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [RigidBody3DHandle](#rigidbody3dhandle))

Handle del Script de Nodo propietario de rigidbody3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'rigidbody3d'` |  |


<a id="roadhandle"></a>
## RoadHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo road.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'road'` |  |
| `materialSlots` _(solo lectura)_ | `string[]` | Superficies de material de la carretera. |
| `asphaltColor` | `string` | Asfalto: Color; capacidad de instancia, sujeta al propietario y al canal activo. |
| `asphaltRoughness` | `number` | Asfalto: Rugosidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `centerColor` | `string` | Línea central: Color; capacidad de instancia, sujeta al propietario y al canal activo. |
| `centerRoughness` | `number` | Línea central: Rugosidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `centerEmissive` | `number` | Línea central: Brillo propio; capacidad de instancia, sujeta al propietario y al canal activo. |
| `lanesColor` | `string` | Líneas de carril y borde: Color; capacidad de instancia, sujeta al propietario y al canal activo. |
| `lanesRoughness` | `number` | Líneas de carril y borde: Rugosidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `lanesEmissive` | `number` | Líneas de carril y borde: Brillo propio; capacidad de instancia, sujeta al propietario y al canal activo. |
| `sideColor` | `string` | Acera / berma: Color; capacidad de instancia, sujeta al propietario y al canal activo. |
| `sideRoughness` | `number` | Acera / berma: Rugosidad; capacidad de instancia, sujeta al propietario y al canal activo. |


#### getMaterial()

```ts
getMaterial(slot: 'asphalt' | 'center' | 'lanes' | 'side'): string
```


#### setMaterial()

```ts
setMaterial(slot: 'asphalt' | 'center' | 'lanes' | 'side', material: ResourceRef<'materials'>): void
```


<a id="roadnodescripthandle"></a>
## RoadNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [RoadHandle](#roadhandle))

Handle del Script de Nodo propietario de road.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'road'` |  |


<a id="sceneinstancehandle"></a>
## SceneInstanceHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo sceneInstance.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sceneInstance'` |  |


<a id="sceneinstancenodescripthandle"></a>
## SceneInstanceNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [SceneInstanceHandle](#sceneinstancehandle))

Handle del Script de Nodo propietario de sceneInstance.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sceneInstance'` |  |


<a id="skylighthandle"></a>
## SkyLightHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo skyLight.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'skyLight'` |  |
| `intensity` | `number` | Intensidad de iluminación ambiental. |


<a id="skylightnodescripthandle"></a>
## SkyLightNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [SkyLightHandle](#skylighthandle))

Handle del Script de Nodo propietario de skyLight.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'skyLight'` |  |


<a id="skymaphandle"></a>
## SkyMapHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo skyMap.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'skyMap'` |  |
| `material` | `ResourceRef<'environmentMaterials'>` | Recurso Material de Skybox asignado. |
| `projection` _(solo lectura)_ | `string` | Proyección ambiental efectiva. |


#### setMaterial()

```ts
setMaterial(material: ResourceRef<'environmentMaterials'>): void
```
Cambia el material ambiental de la instancia.


<a id="skymapnodescripthandle"></a>
## SkyMapNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [SkyMapHandle](#skymaphandle))

Handle del Script de Nodo propietario de skyMap.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'skyMap'` |  |


<a id="spawnhandle"></a>
## SpawnHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo spawn.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'spawn'` |  |
| `spawnTag` | `string` | Etiqueta. Valor efectivo en ejecución. |


<a id="spawnnodescripthandle"></a>
## SpawnNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [SpawnHandle](#spawnhandle))

Handle del Script de Nodo propietario de spawn.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'spawn'` |  |


<a id="spherereflectioncapturehandle"></a>
## SphereReflectionCaptureHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo sphereReflectionCapture.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sphereReflectionCapture'` |  |


<a id="spherereflectioncapturenodescripthandle"></a>
## SphereReflectionCaptureNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [SphereReflectionCaptureHandle](#spherereflectioncapturehandle))

Handle del Script de Nodo propietario de sphereReflectionCapture.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sphereReflectionCapture'` |  |


<a id="sprite2dhandle"></a>
## Sprite2DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo sprite2d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sprite2d'` |  |
| `image` | `ResourceRef<'textures'>` | Imagen; capacidad de instancia, sujeta al propietario y al canal activo. |
| `spriteRegionId` | `string` | Sprite Region; capacidad de instancia, sujeta al propietario y al canal activo. |
| `filter` | `'smooth' \| 'pixel'` | Filtro; capacidad de instancia, sujeta al propietario y al canal activo. |
| `flipX` | `boolean` | Voltear X; capacidad de instancia, sujeta al propietario y al canal activo. |
| `flipY` | `boolean` | Voltear Y; capacidad de instancia, sujeta al propietario y al canal activo. |
| `layer` | `number` | Capa; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="sprite2dnodescripthandle"></a>
## Sprite2DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [Sprite2DHandle](#sprite2dhandle))

Handle del Script de Nodo propietario de sprite2d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sprite2d'` |  |


<a id="sprite3dhandle"></a>
## Sprite3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo sprite3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sprite3d'` |  |
| `image` | `ResourceRef<'textures'>` | Imagen; capacidad de instancia, sujeta al propietario y al canal activo. |
| `spriteRegionId` | `string` | Sprite Region; capacidad de instancia, sujeta al propietario y al canal activo. |
| `filter` | `'smooth' \| 'pixel'` | Filtro; capacidad de instancia, sujeta al propietario y al canal activo. |
| `flipX` | `boolean` | Voltear X; capacidad de instancia, sujeta al propietario y al canal activo. |
| `flipY` | `boolean` | Voltear Y; capacidad de instancia, sujeta al propietario y al canal activo. |
| `pixelSize` | `number` | Tamaño del píxel; capacidad de instancia, sujeta al propietario y al canal activo. |
| `billboard` | `'none' \| 'y' \| 'full'` | Mirar cámara; capacidad de instancia, sujeta al propietario y al canal activo. |
| `doubleSided` | `boolean` | Doble cara; capacidad de instancia, sujeta al propietario y al canal activo. |
| `unshaded` | `boolean` | Sin sombreado; capacidad de instancia, sujeta al propietario y al canal activo. |
| `alphaCut` | `number` | Recorte alfa; capacidad de instancia, sujeta al propietario y al canal activo. |
| `pivotX` | `number` | Pivote X; capacidad de instancia, sujeta al propietario y al canal activo. |
| `pivotY` | `number` | Pivote Y; capacidad de instancia, sujeta al propietario y al canal activo. |
| `color` | `string` | Tinte; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="sprite3dnodescripthandle"></a>
## Sprite3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [Sprite3DHandle](#sprite3dhandle))

Handle del Script de Nodo propietario de sprite3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'sprite3d'` |  |


<a id="staticbody3dhandle"></a>
## StaticBody3DHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo staticbody3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'staticbody3d'` |  |
| `friction` | `number` | Rozamiento. Valor efectivo en ejecución. |
| `restitution` | `number` | Rebote. Valor efectivo en ejecución. |


<a id="staticbody3dnodescripthandle"></a>
## StaticBody3DNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [StaticBody3DHandle](#staticbody3dhandle))

Handle del Script de Nodo propietario de staticbody3d.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'staticbody3d'` |  |


<a id="subtracthandle"></a>
## SubtractHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo subtract.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'subtract'` |  |


<a id="subtractnodescripthandle"></a>
## SubtractNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [SubtractHandle](#subtracthandle))

Handle del Script de Nodo propietario de subtract.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'subtract'` |  |


<a id="terrainhandle"></a>
## TerrainHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo terrain.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'terrain'` |  |


<a id="terrainnodescripthandle"></a>
## TerrainNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [TerrainHandle](#terrainhandle))

Handle del Script de Nodo propietario de terrain.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'terrain'` |  |


<a id="texthandle"></a>
## TextHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo text.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'text'` |  |
| `text` | `string` | Texto; capacidad de instancia, sujeta al propietario y al canal activo. |
| `font` | `'sans' \| 'sansBold' \| 'serif' \| 'serifBold'` | Fuente; capacidad de instancia, sujeta al propietario y al canal activo. |
| `size` | `number` | Tamaño; capacidad de instancia, sujeta al propietario y al canal activo. |
| `depth` | `number` | Profundidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `bevel` | `number` | Bisel; capacidad de instancia, sujeta al propietario y al canal activo. |
| `align` | `'left' \| 'center' \| 'right'` | Alineación; capacidad de instancia, sujeta al propietario y al canal activo. |
| `lineHeight` | `number` | Interlineado; capacidad de instancia, sujeta al propietario y al canal activo. |
| `neon` | `boolean` | Emite luz; capacidad de instancia, sujeta al propietario y al canal activo. |
| `neonColor` | `string` | Neón color; capacidad de instancia, sujeta al propietario y al canal activo. |
| `neonEnergy` | `number` | Neón brillo; capacidad de instancia, sujeta al propietario y al canal activo. |
| `neonLight` | `'none' \| 'omni' \| 'strip' \| 'spot'` | Forma neón; capacidad de instancia, sujeta al propietario y al canal activo. |
| `neonLightEnergy` | `number` | Energía neón; capacidad de instancia, sujeta al propietario y al canal activo. |
| `neonRange` | `number` | Rango neón; capacidad de instancia, sujeta al propietario y al canal activo. |
| `neonAngle` | `number` | Ángulo neón; capacidad de instancia, sujeta al propietario y al canal activo. |
| `color` | `string` | Color material; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="textnodescripthandle"></a>
## TextNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [TextHandle](#texthandle))

Handle del Script de Nodo propietario de text.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'text'` |  |


<a id="triggerhandle"></a>
## TriggerHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo trigger.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'trigger'` |  |
| `triggerTag` | `string` | Etiqueta. Valor efectivo en ejecución. |
| `look` | `boolean` | Mirada. Valor efectivo en ejecución. |
| `lookDistance` | `number` | Alcance (m). Valor efectivo en ejecución. |


<a id="triggernodescripthandle"></a>
## TriggerNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [TriggerHandle](#triggerhandle))

Handle del Script de Nodo propietario de trigger.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'trigger'` |  |


<a id="vfxhandle"></a>
## VfxHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo vfx.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'vfx'` |  |
| `enabled` | `boolean` | Activo. Valor efectivo en ejecución. |


<a id="vfxnodescripthandle"></a>
## VfxNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [VfxHandle](#vfxhandle))

Handle del Script de Nodo propietario de vfx.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'vfx'` |  |


<a id="waterhandle"></a>
## WaterHandle (amplía [NodeHandle](#nodehandle))

Handle de instancia activa del nodo water.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'water'` |  |
| `color` | `string` | Color superficial; capacidad de instancia, sujeta al propietario y al canal activo. |
| `deepColor` | `string` | Color profundo; capacidad de instancia, sujeta al propietario y al canal activo. |
| `opacity` | `number` | Opacidad; capacidad de instancia, sujeta al propietario y al canal activo. |
| `roughness` | `number` | Brillo (rugosidad); capacidad de instancia, sujeta al propietario y al canal activo. |
| `foam` | `number` | Espuma; capacidad de instancia, sujeta al propietario y al canal activo. |
| `clarity` | `number` | Claridad (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `shoreFoam` | `number` | Espuma de orilla; capacidad de instancia, sujeta al propietario y al canal activo. |
| `shoreWidth` | `number` | Ancho espuma (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `faceted` | `boolean` | Facetado (PS1); capacidad de instancia, sujeta al propietario y al canal activo. |
| `waveHeight` | `number` | Altura de olas (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `waveLength` | `number` | Longitud de onda (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `waveSpeed` | `number` | Velocidad de olas; capacidad de instancia, sujeta al propietario y al canal activo. |
| `wind` | `number` | Viento; capacidad de instancia, sujeta al propietario y al canal activo. |
| `windDir` | `number` | Dirección del viento (°); capacidad de instancia, sujeta al propietario y al canal activo. |
| `ripples` | `number` | Ondulación fina; capacidad de instancia, sujeta al propietario y al canal activo. |
| `rippleScale` | `number` | Tamaño de ondulación (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `texture` | `ResourceRef<'textures'>` | Textura; capacidad de instancia, sujeta al propietario y al canal activo. |
| `textureMode` | `'color' \| 'normal'` | Uso de textura; capacidad de instancia, sujeta al propietario y al canal activo. |
| `textureScale` | `number` | Repetición (m); capacidad de instancia, sujeta al propietario y al canal activo. |
| `textureSpeed` | `number` | Desplazamiento de textura; capacidad de instancia, sujeta al propietario y al canal activo. |
| `textureStrength` | `number` | Intensidad de textura; capacidad de instancia, sujeta al propietario y al canal activo. |


<a id="waternodescripthandle"></a>
## WaterNodeScriptHandle (amplía [NodeScriptHandle](#nodescripthandle), [WaterHandle](#waterhandle))

Handle del Script de Nodo propietario de water.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `type` _(solo lectura)_ | `'water'` |  |


<a id="eventhandle"></a>
## EventHandle

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` _(solo lectura)_ | `string` | Identificador del evento. |
| `name` _(solo lectura)_ | `string` | Nombre del evento. |
| `node` _(solo lectura)_ | `any` | Objeto asociado al evento. |
| `position` _(solo lectura)_ | `Vec3` | Posición XYZ del evento. |
| `isRunning` _(solo lectura)_ | `boolean` | Indica si hay una ejecución activa del evento. |
| `page` _(solo lectura)_ | `number` | Número (desde 1) de la página activa; 0 si ninguna. |
| `pages` _(solo lectura)_ | `number` | Cantidad de páginas del evento. |
| `held` _(solo lectura)_ | `boolean` | ¿Está este evento en la mano (view model)? |


#### erase()

```ts
erase(): void
```
Hace desaparecer este evento hasta recargar la escena.


#### run()

```ts
run(opts?: { page?: number }): Promise<boolean>
```
Ejecuta los comandos de la página activa (o de `page`, desde 1, aunque no cumpla sus condiciones) en segundo plano, sin bloquear al jugador.
La promesa vale true al terminar y false si se detuvo o no hay página. Si esa página ya corre, devuelve la misma promesa.


#### stop()

```ts
stop(): number
```
Detiene lo que está ejecutando el evento; devuelve cuántas ejecuciones paró.


#### selfSwitch()

```ts
selfSwitch(ch: 'A' | 'B' | 'C' | 'D'): boolean
```
Lee el auto-interruptor A, B, C o D de este evento.


#### setSelfSwitch()

```ts
setSelfSwitch(ch: 'A' | 'B' | 'C' | 'D', value?: boolean): void
```
Asigna el auto-interruptor A, B, C o D de este evento.


<a id="interactionoptions"></a>
## InteractionOptions

| Propiedad | Tipo | Descripción |
|---|---|---|
| `actor` | `NodeLike` |  |
| `view` | `NodeLike` |  |
| `actorId` | `Ref<'actors'> \| 0` |  |
| `presentation` | `boolean` |  |
| `radius` | `number` |  |
| `height` | `number` |  |
| `gravity` | `number` |  |
| `dropEnabled` | `boolean` |  |
| `vmVisible` | `boolean` |  |
| `slots` | `{ id: string; label?: string; pos?: Vec3; rot?: Vec3; scale?: number; model?: Ref<'models'> }[]` |  |


<a id="interaction"></a>
## Interaction

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` _(solo lectura)_ | `string` |  |
| `viewModel` _(solo lectura)_ | `ViewModel \| null` |  |


#### is_valid()

```ts
is_valid(): boolean
```


#### interact()

```ts
interact(): boolean
```


#### use()

```ts
use(target: NodeLike): boolean | Promise<boolean>
```


#### store()

```ts
store(target: NodeLike): boolean | Promise<boolean>
```


#### draw()

```ts
draw(target: NodeLike): boolean | Promise<boolean>
```


#### heldObject()

```ts
heldObject(): string | undefined
```


#### storedObject()

```ts
storedObject(): string | undefined
```


#### close()

```ts
close(): boolean
```


<a id="viewmodeloptions"></a>
## ViewModelOptions

| Propiedad | Tipo | Descripción |
|---|---|---|
| `slot` | `Ref<'slots'>` | Slot de destino (ID definido por el rig). Por defecto «right». |
| `pos` | `Vec3` | Ajuste de posición respecto al slot (m). |
| `rot` | `Vec3` | Ajuste de rotación respecto al slot (°). |
| `scale` | `number` | Multiplica el tamaño del objeto. |
| `seconds` | `number` | Duración de la transición; por defecto 0.25. |


<a id="viewmodelslot"></a>
## ViewModelSlot (amplía [Animatable](#animatable))

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` _(solo lectura)_ | `string` |  |
| `label` _(solo lectura)_ | `string` |  |
| `object3D` _(solo lectura)_ | `any` | Anclaje Three.js de ejecución. No conservar fuera de la sesión activa. |
| `position` | `Vec3` |  |
| `rotation` | `Vec3` | En grados. |
| `scale` | `number` |  |
| `items` _(solo lectura)_ | `string[]` | Ids de los nodos que hay ahora en este slot. |


#### attach()

```ts
attach(target?: NodeLike, opts?: Omit<ViewModelOptions, 'slot'>): Promise<void>
```
Lleva un nodo a este slot. Sin objetivo: el evento en curso.


#### clear()

```ts
clear(): Promise<void[]>
```
Suelta todo lo que haya en el slot.


<a id="viewmodel"></a>
## ViewModel

| Propiedad | Tipo | Descripción |
|---|---|---|
| `visible` | `boolean` | Muestra u oculta todo el view model (por ejemplo durante una conversación). |
| `slots` _(solo lectura)_ | `string[]` | Ids de los slots. |
| `held` _(solo lectura)_ | `{ id: string; name: string; slot: string }[]` | Nodos que hay en el view model ahora. |
| `dropEnabled` | `boolean` | Activa o desactiva soltar/tirar con la acción «drop» (toque corto = soltar, mantener = tirar). |
| `stashed` _(solo lectura)_ | `{ id: string; name: string }[]` | Objetos guardados ahora. |


#### slot()

```ts
slot(key: Ref<'slots'>): ViewModelSlot
```
Slot del rig, por ejemplo interaction.viewModel.slot("left").


#### attach()

```ts
attach(target?: NodeLike, opts?: ViewModelOptions): Promise<void>
```
Lleva un nodo —un evento, un trigger, un modelo— al view model. Sin objetivo: el evento que ejecuta el código. Equivale al comando «Mover al view model».


#### release()

```ts
release(target?: NodeLike, opts?: { at?: Vec3; seconds?: number; upright?: boolean }): Promise<void>
```
Devuelve un nodo al mundo: `at` = posición; sin `at`, delante del jugador en el suelo. Sin objetivo: el evento en curso.


#### throw()

```ts
throw(target?: NodeLike, opts?: { speed?: number; up?: number }): Promise<void>
```
Lanza un nodo de la mano hacia donde miras (`speed` en m/s): gira, rebota y queda en el suelo. Se resuelve al detenerse.


#### stash()

```ts
stash(target?: NodeLike, opts?: { slot?: Ref<'slots'> }): { id: string; name: string } | null
```
Quita un nodo de la mano (o del mundo) y lo esconde sin destruirlo: sin colisiones ni eventos. Devuelve `{ id, name }` —sirve para guardarlo en
una variable, por ejemplo `game.variables.set('Item', interaction.viewModel.stash())`— o `null` si no había nada. Sin objetivo: lo último del slot (`right` por defecto).


#### unstash()

```ts
unstash(target: NodeLike | 0 | null | undefined, opts?: { to?: 'hand' | 'world'; slot?: Ref<'slots'>; at?: Vec3; pos?: Vec3; rot?: Vec3; scale?: number; seconds?: number }): Promise<boolean>
```
Devuelve un objeto guardado, a la mano (`to: 'hand'`, por defecto) o al mundo (`to: 'world'`, en `at` o delante del jugador). `false` si no estaba guardado.


#### isStashed()

```ts
isStashed(target: NodeLike): boolean
```


#### clear()

```ts
clear(slot?: Ref<'slots'>): Promise<void[]>
```
Suelta todo lo del slot indicado (o de todo el view model).


#### isHeld()

```ts
isHeld(target?: NodeLike, slot?: Ref<'slots'>): boolean
```
¿Está el nodo en la mano? Con `slot`, en ese slot concreto. Sin objetivo: el evento en curso.


#### isEmpty()

```ts
isEmpty(slot?: Ref<'slots'>): boolean
```
¿Está vacío el slot (o, sin slot, todo el view model)?


#### heldIn()

```ts
heldIn(slot: Ref<'slots'>): { id: string; name: string }[]
```
Qué hay en un slot.


<a id="battler"></a>
## Battler

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` _(solo lectura)_ | `number` |  |
| `name` | `string` |  |
| `nickname` | `string` |  |
| `level` | `number` |  |
| `exp` | `number` |  |
| `hp` | `number` |  |
| `mp` | `number` |  |
| `mhp` _(solo lectura)_ | `number` |  |
| `mmp` _(solo lectura)_ | `number` |  |
| `atk` _(solo lectura)_ | `number` |  |
| `def` _(solo lectura)_ | `number` |  |
| `mat` _(solo lectura)_ | `number` |  |
| `mdf` _(solo lectura)_ | `number` |  |
| `agi` _(solo lectura)_ | `number` |  |
| `luk` _(solo lectura)_ | `number` |  |
| `skills` _(solo lectura)_ | `number[]` |  |
| `states` _(solo lectura)_ | `number[]` |  |
| `alive` _(solo lectura)_ | `boolean` |  |


<a id="party"></a>
## Party

| Propiedad | Tipo | Descripción |
|---|---|---|
| `gold` | `number` |  |
| `members` | `number[]` | Ids de los personajes del grupo. |


#### count()

```ts
count(kind: 'items' | 'weapons' | 'armors', x: Ref<'items' | 'weapons' | 'armors'>): number
```
Cantidad que tiene el grupo: game.party.count("items", "Poción").


#### has()

```ts
has(kind: 'items' | 'weapons' | 'armors', x: Ref<'items' | 'weapons' | 'armors'>, n?: number): boolean
```


#### gain()

```ts
gain(kind: 'items' | 'weapons' | 'armors', x: Ref<'items' | 'weapons' | 'armors'>, n?: number): number
```
Da (n > 0) o quita (n < 0) objetos, armas o armaduras: game.party.gain("items", "Poción", 2).


#### set()

```ts
set(kind: 'items' | 'weapons' | 'armors', x: Ref<'items' | 'weapons' | 'armors'>, n: number): number
```
Fija la cantidad exacta (0 = lo quita del inventario). Devuelve la cantidad resultante.


#### clearInventory()

```ts
clearInventory(kind?: 'items' | 'weapons' | 'armors'): void
```
Quita todo lo de ese tipo (o todo el inventario sin argumento).


#### list()

```ts
list(kind?: 'items' | 'weapons' | 'armors'): { kind: string; id: number; name: string; count: number }[]
```
El inventario como lista: [{ kind, id, name, count }].


#### addGold()

```ts
addGold(n: number): number
```


#### join()

```ts
join(actor: Ref<'actors'>): Battler
```


#### leave()

```ts
leave(actor: Ref<'actors'>): void
```


#### battler()

```ts
battler(actor: Ref<'actors'> | { enemy: Ref<'enemies'> } | { enemyInstance: string }): Battler
```
{enemy:id} sigue apuntando a la instancia predeterminada del tipo.


#### enemy()

```ts
enemy(x: Ref<'enemies'>): Battler & { readonly instanceId: string }
```


#### spawnEnemy()

```ts
spawnEnemy(x: Ref<'enemies'>): Battler & { readonly instanceId: string }
```
Crea un enemigo independiente y devuelve su referencia de instancia.


#### enemyInstance()

```ts
enemyInstance(instanceId: string): Battler & { readonly instanceId: string }
```


#### removeEnemy()

```ts
removeEnemy(instanceId: string): boolean
```


#### setLevel()

```ts
setLevel(actor: Ref<'actors'>, level: number): any
```


#### gainExp()

```ts
gainExp(actor: Ref<'actors'>, n: number): any
```


#### equip()

```ts
equip(actor: Ref<'actors'>, slot: number, item: Ref<'weapons' | 'armors'> | 0): void
```


#### weaponAction()

```ts
weaponAction(actor: Ref<'actors'>, target?: Ref<'actors'> | { enemy: Ref<'enemies'> } | { enemyInstance: string }): any
```
Ejecuta la habilidad configurada en el arma equipada; no requiere que el personaje la aprenda aparte.


#### addState()

```ts
addState(actor: Ref<'actors'>, state: Ref<'states'>, chance?: number): void
```


#### removeState()

```ts
removeState(actor: Ref<'actors'>, state: Ref<'states'>): void
```


#### tick()

```ts
tick(target?: Ref<'actors'> | { enemy: Ref<'enemies'> } | { enemyInstance: string }): [string, number][]
```
Un paso lógico explícito. Sin argumento procesa el grupo; acepta instancia enemiga.


#### recoverAll()

```ts
recoverAll(): void
```


#### useItem()

```ts
useItem(item: Ref<'items'>, target?: Ref<'actors'> | { enemy: Ref<'enemies'> } | { enemyInstance: string }, user?: Ref<'actors'> | null, context?: 'event' | 'menu'): any
```
El contexto predeterminado es event para conservar los scripts existentes.


#### runEvents()

```ts
runEvents(result: { events?: number[] }): Promise<void>
```
Ejecuta una vez los eventos comunes declarados en un resultado de uso válido.


#### useSkill()

```ts
useSkill(skill: Ref<'skills'>, user: Ref<'actors'>, target?: Ref<'actors'> | { enemy: Ref<'enemies'> } | { enemyInstance: string }): any
```


#### term()

```ts
term(key: string): string
```
Texto de un término del sistema (Base de datos ▸ Sistema ▸ Términos), p. ej. game.party.term("gold"). Si no existe devuelve la clave.


#### quest()

```ts
quest(x: Ref<'quests'>): { id: number; name: string; status: 'none' | 'active' | 'done' | 'failed'; done: number[]; total: number }
```


#### setQuest()

```ts
setQuest(x: Ref<'quests'>, action: 'start' | 'objective' | 'complete' | 'fail' | 'reset', objective?: number): any
```


#### collect()

```ts
collect(doc: Ref<'lore'>, on?: boolean): void
```


<a id="timelinecameraexitpolicy"></a>
## TimelineCameraExitPolicy

| Propiedad | Tipo | Descripción |
|---|---|---|
| `to` | `'keep' \| 'camera3d' \| 'previous' \| 'pose' \| 'base'` | Destino de la cámara al terminar la secuencia. |
| `sceneId` | `string` | Requeridos para to:'camera3d'. |
| `cameraId` | `string` | Identificador de la cámara cuando el destino es Camera3D. |


<a id="timelinecameraexit"></a>
## TimelineCameraExit

| Propiedad | Tipo | Descripción |
|---|---|---|
| `natural` | `TimelineCameraExitPolicy` | Política cuando la secuencia termina normalmente. |
| `stop` | `TimelineCameraExitPolicy` | Política cuando se detiene. |
| `skip` | `TimelineCameraExitPolicy` | Política cuando se omite. |
| `interrupted` | `TimelineCameraExitPolicy` | Política cuando otra operación interrumpe la secuencia. |


<a id="timelineapi"></a>
## TimelineApi


#### play()

```ts
play(name: Ref<'timelines'>, opts?: { speed?: number; from?: number; lock?: boolean; skippable?: boolean; cameraExit?: TimelineCameraExit }): Promise<{ stopped?: boolean; skipped?: boolean }>
```
El nuevo recurso conserva fuente viva por defecto; los recursos existentes sin política no cambian.


#### stop()

```ts
stop(name?: Ref<'timelines'>): boolean
```
Detiene la secuencia indicada o la activa según el contexto.


#### skip()

```ts
skip(name?: Ref<'timelines'>): boolean
```
Solicita omitir la secuencia.


#### pause()

```ts
pause(name?: Ref<'timelines'>): boolean
```
Pausa la secuencia.


#### resume()

```ts
resume(name?: Ref<'timelines'>): boolean
```
Reanuda la secuencia pausada.


#### seek()

```ts
seek(name: Ref<'timelines'>, t: number): boolean
```
Cambia la posición temporal de la secuencia.


#### speed()

```ts
speed(name: Ref<'timelines'>, v: number): boolean
```
Cambia la velocidad de reproducción de la secuencia.


#### isPlaying()

```ts
isPlaying(name: Ref<'timelines'>): boolean
```
Consulta si la secuencia está reproduciéndose.


#### info()

```ts
info(name: Ref<'timelines'>): any
```
Consulta información de la secuencia indicada.


#### list()

```ts
list(): string[]
```
Nombres de las secuencias disponibles.


<a id="navapi"></a>
## NavApi

| Propiedad | Tipo | Descripción |
|---|---|---|
| `ready` _(solo lectura)_ | `boolean` | ¿Hay un mapa de navegación horneado en la escena? |


#### path()

```ts
path(from: Vec3, to: Vec3, opts?: { smooth?: boolean; allowPartial?: boolean }): Vec3[] | null
```
Busca una ruta entre dos posiciones; null si no puede resolverla.


#### nearest()

```ts
nearest(p: Vec3, max?: number): Vec3 | null
```
Busca un punto navegable cercano; null si no encuentra uno.


#### randomPoint()

```ts
randomPoint(center: Vec3, radius?: number): Vec3 | null
```
Busca un punto navegable aleatorio alrededor del centro indicado.


#### canWalk()

```ts
canWalk(a: Vec3, b: Vec3): boolean
```
Consulta si puede recorrer el tramo entre las dos posiciones.


<a id="audiosourcehandle"></a>
## AudioSourceHandle

Una fuente de audio de la escena (nodo Fuente de audio): game.audio.source("Radio").

| Propiedad | Tipo | Descripción |
|---|---|---|
| `name` _(solo lectura)_ | `string` |  |
| `playing` _(solo lectura)_ | `boolean` |  |
| `volume` | `number` | 0–2 |
| `pitch` | `number` |  |
| `mute` | `boolean` |  |
| `loop` | `boolean` | Solo escritura. |
| `done` _(solo lectura)_ | `Promise<void>` |  |


#### play()

```ts
play(): Promise<void>
```


#### stop()

```ts
stop(fade?: number): void
```


#### pause()

```ts
pause(): void
```


#### resume()

```ts
resume(): void
```


<a id="audiohandle"></a>
## AudioHandle

| Propiedad | Tipo | Descripción |
|---|---|---|
| `playing` _(solo lectura)_ | `boolean` |  |
| `done` _(solo lectura)_ | `Promise<void>` |  |


#### stop()

```ts
stop(fade?: number): void
```


#### pause()

```ts
pause(): void
```


#### resume()

```ts
resume(): void
```


#### setVolume()

```ts
setVolume(v: number): void
```


#### setPitch()

```ts
setPitch(v: number): void
```


#### setPosition()

```ts
setPosition(pos: Vec3): void
```


<a id="audioapi"></a>
## AudioApi


#### play()

```ts
play(clip: Ref<'clips'>, opts?: { group?: Ref<'groups'>; volume?: number; pitch?: number; loop?: boolean; delay?: number; at?: Vec3; node?: NodeLike; ui?: boolean; minDistance?: number; maxDistance?: number; rolloff?: number }): AudioHandle
```
game.audio.play("explosion", { group: "sfx", volume: 1, pitch: 1, loop: false, at: [x, y, z] | node: "Puerta" })


#### ui()

```ts
ui(clip: Ref<'clips'>, opts?: { group?: Ref<'groups'>; volume?: number; pitch?: number; loop?: boolean; delay?: number }): AudioHandle
```
Sonido de interfaz (2D) por el grupo «UI» del mezclador: así su volumen se controla aparte del resto.
@example game.audio.ui("clic")  ·  game.audio.setVolume("ui", 0.5)


#### source()

```ts
source(name: NodeLike): AudioSourceHandle | undefined
```
Una fuente de audio de la escena (nodo Fuente de audio) por nombre o id; undefined si no existe.


#### stopAll()

```ts
stopAll(group?: Ref<'groups'>, fade?: number): void
```
Detiene todo el audio, o solo el de un grupo.


#### pauseAll()

```ts
pauseAll(on?: boolean): void
```
Pausa (o reanuda con false) todo el audio.


#### groups()

```ts
groups(): string[]
```
Nombres de los grupos del mezclador.


#### setVolume()

```ts
setVolume(group: Ref<'groups'>, v: number, opts?: { save?: boolean }): void
```
Volumen lineal 0–1 de un grupo (1 = el del mezclador). Se recuerda entre partidas salvo `save: false`.


#### getVolume()

```ts
getVolume(group: Ref<'groups'>): number
```


#### mute()

```ts
mute(group: Ref<'groups'>, on?: boolean): void
```
Silencia (o reactiva con false) un grupo.


#### fade()

```ts
fade(group: Ref<'groups'>, to?: number, seconds?: number): Promise<void>
```
Lleva el volumen de un grupo a `to` (0–1) en `seconds`.


#### effect()

```ts
effect(group: Ref<'groups'>, name: AudioEffectName, params?: Record<string, number>): void
```
Activa un efecto en un grupo (o lo añade si no existe): game.audio.effect("sfx", "lowpass", { freq: 800 }).


#### effectOff()

```ts
effectOff(group: Ref<'groups'>, name: AudioEffectName): void
```


#### snapshot()

```ts
snapshot(name: string, seconds?: number): Promise<void>
```
Transición a un snapshot del mezclador.


#### snapshots()

```ts
snapshots(): string[]
```
Nombres de los snapshots del proyecto.


<a id="uiapi"></a>
## UiApi


#### open()

```ts
open(name: Ref<'uis'>, props?: object, opts?: { modal?: boolean; layer?: string }): Promise<any>
```
Abre una interfaz del proyecto; la promesa se resuelve con lo que pase close(resultado).


#### close()

```ts
close(name: Ref<'uis'>, result?: any): void
```
Cierra la interfaz y entrega el resultado a quien espera open().


#### toggle()

```ts
toggle(name: Ref<'uis'>, props?: object, opts?: { modal?: boolean; layer?: string }): Promise<any>
```
Alterna la apertura de la interfaz indicada.


#### isOpen()

```ts
isOpen(name: Ref<'uis'>): boolean
```
Comprueba si la interfaz está abierta.


#### showCanvas()

```ts
showCanvas(name: string): boolean
```
Nodos Canvas (cada uno dibuja su recurso .ui). Se identifican por el nombre del nodo.


#### hideCanvas()

```ts
hideCanvas(name: string): boolean
```
Oculta el Canvas por nombre.


#### toggleCanvas()

```ts
toggleCanvas(name: string): boolean
```
Alterna la visibilidad del Canvas por nombre.


#### isCanvasVisible()

```ts
isCanvasVisible(name: string): boolean
```
Consulta la visibilidad del Canvas por nombre.


#### canvas()

```ts
canvas(name: string): CanvasHandle | null
```
Manejador del Canvas: `visible`, show(), hide(), toggle(). Null si no existe.


#### closeAll()

```ts
closeAll(): void
```
Cierra todas las interfaces abiertas con open().


#### next()

```ts
next(): void
```
Acciones del sistema para las pantallas por defecto: avanzar el diálogo, elegir la opción `i`, reanudar la partida (pausa) y salir.


#### pick()

```ts
pick(index: number): void
```
Selecciona la opción por índice en la interfaz de opciones.


#### resume()

```ts
resume(): void
```
Reanuda la partida desde la pantalla de pausa.


#### quit()

```ts
quit(): void
```
Solicita salir de la partida.


<a id="canvashandle"></a>
## CanvasHandle

| Propiedad | Tipo | Descripción |
|---|---|---|
| `name` _(solo lectura)_ | `string` | Nombre del nodo Canvas. |
| `visible` | `boolean` | Visibilidad del Canvas. |


#### show()

```ts
show(): boolean
```
Muestra el Canvas.


#### hide()

```ts
hide(): boolean
```
Oculta el Canvas.


#### toggle()

```ts
toggle(): boolean
```
Alterna la visibilidad del Canvas.


<a id="variablesapi"></a>
## VariablesApi

| Propiedad | Tipo | Descripción |
|---|---|---|
| `names` _(solo lectura)_ | `string[]` | Nombres de la base de datos (índice 0 = variable 1). |


#### get()

```ts
get(x: Ref<'variables'>): any
```
Devuelve el valor de una variable por nombre o número.


#### set()

```ts
set(x: Ref<'variables'>, value: any): any
```
Asigna el valor y devuelve el valor almacenado.


#### add()

```ts
add(x: Ref<'variables'>, n?: any): any
```
Suma `n` (o concatena texto / añade a la lista).


#### name()

```ts
name(id: number): string
```
Nombre en la base de datos de la variable `id`.


#### id()

```ts
id(name: string): number
```
Id de la variable por su nombre (0 si no existe).


#### all()

```ts
all(): Record<string, any>
```
Todas las variables con valor: { id: valor }.


#### reset()

```ts
reset(): void
```
Todas las variables vuelven a 0.


#### push()

```ts
push(x: Ref<'variables'>, value: any): number
```
Operaciones de lista (una variable que no es lista empieza como lista vacía).


#### pop()

```ts
pop(x: Ref<'variables'>): any
```
Retira y devuelve el último elemento; 0 si la lista está vacía.


#### shift()

```ts
shift(x: Ref<'variables'>): any
```
Retira y devuelve el primer elemento; 0 si la lista está vacía.


#### unshift()

```ts
unshift(x: Ref<'variables'>, value: any): number
```
Inserta al principio y devuelve la longitud resultante.


#### insert()

```ts
insert(x: Ref<'variables'>, index: number, value: any): number
```
Inserta en el índice indicado (acotado a la lista); devuelve la longitud.


#### removeAt()

```ts
removeAt(x: Ref<'variables'>, index: number): any
```
Retira y devuelve el elemento del índice; 0 si no existe.


#### remove()

```ts
remove(x: Ref<'variables'>, value: any): boolean
```
Quita la primera aparición del valor; true si estaba.


#### at()

```ts
at(x: Ref<'variables'>, index: number): any
```
Lee el elemento del índice, comenzando en 0; devuelve 0 si no existe.


#### setAt()

```ts
setAt(x: Ref<'variables'>, index: number, value: any): number
```
Asigna un índice desde 0, rellenando huecos con ceros; devuelve la longitud.


#### length()

```ts
length(x: Ref<'variables'>): number
```
Cantidad de elementos de la lista.


#### clear()

```ts
clear(x: Ref<'variables'>): void
```
Vacía la lista.


#### includes()

```ts
includes(x: Ref<'variables'>, value: any): boolean
```
Comprueba si contiene el valor mediante comparación de contenido JSON.


#### indexOf()

```ts
indexOf(x: Ref<'variables'>, value: any): number
```
Índice desde 0 de la primera coincidencia por contenido; -1 si no existe.


#### shuffle()

```ts
shuffle(x: Ref<'variables'>): void
```
Mezcla los elementos de la lista al azar.


#### sort()

```ts
sort(x: Ref<'variables'>): void
```
Ordena números por valor y otros elementos por su representación textual.


#### reverse()

```ts
reverse(x: Ref<'variables'>): void
```
Invierte el orden de la lista.


#### join()

```ts
join(x: Ref<'variables'>, separator?: string): string
```
Une las representaciones textuales; el separador por defecto es coma y espacio.


#### sum()

```ts
sum(x: Ref<'variables'>): number
```
Suma los elementos convertidos a números.


#### min()

```ts
min(x: Ref<'variables'>): number
```
Mínimo numérico; 0 si la lista está vacía.


#### max()

```ts
max(x: Ref<'variables'>): number
```
Máximo numérico; 0 si la lista está vacía.


#### random()

```ts
random(x: Ref<'variables'>): any
```
Devuelve un elemento al azar; 0 si la lista está vacía.


<a id="saveinfo"></a>
## SaveInfo

| Propiedad | Tipo | Descripción |
|---|---|---|
| `slot` | `number` | Número de ranura. |
| `auto` | `boolean` | Autoguardado (ranura 0). |
| `empty` | `boolean` | true si la ranura no tiene partida (el resto de campos no existen). |
| `name` | `string` | Nombre asignado a la partida. |
| `date` | `string` | ISO 8601. |
| `playtime` | `number` | Segundos jugados. |
| `scene` | `string` | Escena registrada en la partida. |
| `level` | `string` | Nivel registrado en la partida. |
| `gold` | `number` | Oro del grupo al guardar. |
| `party` | `string[]` | Nombres de los miembros del grupo. |


<a id="saveapi"></a>
## SaveApi

| Propiedad | Tipo | Descripción |
|---|---|---|
| `slots` _(solo lectura)_ | `number` | Número de ranuras (1..N; la 0 es el autoguardado). Se configura en Base de datos ▸ Jugador. |
| `lastSlot` _(solo lectura)_ | `number` | Última ranura guardada o cargada (0 = ninguna). |
| `canSave` | `boolean` | Permite o bloquea guardar (el autoguardado siempre puede). |
| `busy` _(solo lectura)_ | `boolean` | Indica que hay una operación de guardado o carga en curso. |


#### list()

```ts
list(): SaveInfo[]
```
Todas las ranuras (0..N), las vacías con `empty: true`.


#### info()

```ts
info(slot?: number | 'last' | 'auto'): SaveInfo | null
```
Consulta los datos de una ranura.


#### exists()

```ts
exists(slot?: number | 'last' | 'auto'): boolean
```
Comprueba si existe una partida en la ranura.


#### latest()

```ts
latest(): number
```
Ranura con la partida más reciente, o -1.


#### save()

```ts
save(slot?: number | 'last' | 'auto', opts?: { name?: string; meta?: Record<string, any> }): Promise<boolean>
```
Guarda interruptores, variables, grupo, inventario, diario, game.state, escena, posición, hora, clima y objetos en las manos. false si está bloqueado.


#### load()

```ts
load(slot?: number | 'last' | 'auto'): Promise<boolean>
```
Carga la ranura y devuelve al jugador a donde estaba. false si está vacía.


#### delete()

```ts
delete(slot?: number | 'last' | 'auto'): boolean
```
Borra la ranura; true si había algo.


#### autosave()

```ts
autosave(): Promise<boolean>
```
Guarda en la ranura de autoguardado.


<a id="levelapi"></a>
## LevelApi

| Propiedad | Tipo | Descripción |
|---|---|---|
| `name` _(solo lectura)_ | `string` | Nombre del nivel actual. |
| `canRun` | `boolean` | ¿Puede correr? (false: la tecla de correr no hace nada). |
| `canCrouch` | `boolean` | Permite agacharse usando la configuración del jugador. |
| `canJump` | `boolean` | Permite o restringe el salto en este nivel. |
| `speedScale` | `number` | Multiplica la velocidad del jugador (0–10). |
| `gravityScale` | `number` | Multiplica la gravedad (0–10). |
| `canSwim` | `boolean` | Regla de nado del GameManager disponible para scripts; no implementa nado nativo. |
| `canDive` | `boolean` | Regla de buceo del GameManager disponible para scripts; no implementa buceo nativo. |


<a id="watersample"></a>
## WaterSample

Muestra del agua en un punto.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `surface` | `number` | Altura de la superficie (con olas). |
| `flowX` | `number` | Corriente (m/s) en x y z. |
| `flowZ` | `number` |  |
| `edge` | `number` | Metros hacia dentro desde la orilla (≥ 0 dentro). |
| `name` | `string` |  |
| `color` | `string` |  |
| `deepColor` | `string` |  |
| `clarity` | `number` |  |


<a id="floatoptions"></a>
## FloatOptions

| Propiedad | Tipo | Descripción |
|---|---|---|
| `density` | `number` | Densidad respecto al agua: < 1 flota (0,6 madera, 0,9 casi a ras), ≥ 1 se hunde (0,6). |
| `drag` | `number` | Cuánto lo frena el agua y lo arrastra la corriente, por segundo (1,5; 0,8 en el respaldo sin Jolt). |
| `tilt` | `number` | Cuánto se inclina con las olas, 0–1 (1). |
| `current` | `number` | Multiplica la corriente que lo arrastra, 0–3 (1). |
| `sink` | `number` | Velocidad máxima de hundimiento en m/s si density ≥ 1 (1,2). Solo en el respaldo sin Jolt: con Jolt se hunde por su peso. |


<a id="bodyoptions"></a>
## BodyOptions (amplía [FloatOptions](#floatoptions))

| Propiedad | Tipo | Descripción |
|---|---|---|
| `shape` | `'box' \| 'sphere' \| 'capsule'` | Forma de colisión ajustada al objeto: 'box' (se apoya), 'sphere' (rueda) o 'capsule' ('box'). |
| `mass` | `number` | Masa en kg. Sin ella: volumen × densidad × 1000. |
| `friction` | `number` | Rozamiento 0–2 (0,6). |
| `bounce` | `number` | Rebote 0–1 (0,15). |
| `vel` | `Vec3` | Velocidad inicial [x, y, z] en m/s. |
| `float` | `boolean` | Si es true, además flota (densidad por defecto 0,6 en vez de 1,5). |


<a id="body"></a>
## Body

Un cuerpo dinámico: cae, choca, rueda, se empuja y flota o se hunde en el agua.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `node` _(solo lectura)_ | `string` | Identificador del nodo asociado al cuerpo. |
| `state` _(solo lectura)_ | `'air' \| 'floating' \| 'sunk' \| 'ground'` | Estado de contacto o flotación del cuerpo. |
| `floating` _(solo lectura)_ | `boolean` | Indica si el cuerpo está flotando. |
| `mass` _(solo lectura)_ | `number` | Masa del cuerpo en kg. |
| `density` | `number` | Densidad relativa al agua. |
| `velocity` _(solo lectura)_ | `Vec3` | [x, y, z] en m/s. |
| `position` _(solo lectura)_ | `Vec3` | Origen del nodo en el mundo. |


#### push()

```ts
push(impulse: Vec3, at?: Vec3): void
```
Golpe seco en N·s (masa × velocidad). `at` = punto del mundo donde se da (hace girar).


#### applyForce()

```ts
applyForce(force: Vec3, at?: Vec3): void
```
Aplica una fuerza en newtons durante el siguiente paso físico. `at` es un punto mundial opcional.


#### setVelocity()

```ts
setVelocity(v: Vec3): void
```
Asigna la velocidad XYZ del cuerpo en m/s.


#### teleport()

```ts
teleport(x: number, y: number, z: number): void
```
Cambia la posición mundial del cuerpo.


#### stop()

```ts
stop(): void
```
Deja de ser dinámico: el objeto se queda donde está y vuelve a ser un sólido estático.


<a id="physicsapi"></a>
## PhysicsApi

| Propiedad | Tipo | Descripción |
|---|---|---|
| `bodies` _(solo lectura)_ | `Body[]` | Todos los cuerpos dinámicos de la escena. |


#### body()

```ts
body(node: NodeLike, options?: BodyOptions): Body
```
Hace dinámico un nodo (por nombre o nodo). Volver a llamarla cambia sus opciones.


#### get()

```ts
get(node: NodeLike): Body | null
```
El cuerpo de un nodo, o null si no es dinámico.


#### release()

```ts
release(node: NodeLike): void
```
Quita lo dinámico a un nodo.


#### impulse()

```ts
impulse(node: NodeLike, impulse: Vec3, at?: Vec3): void
```
Golpe seco (N·s) a un nodo dinámico.


#### explode()

```ts
explode(x: number, y: number, z: number, options?: { radius?: number; force?: number }): number
```
Empuja todo lo dinámico cercano a (x, y, z): `radius` m (6) y `force` m/s para lo pegado a la explosión (8). Devuelve cuántos cuerpos movió.


<a id="floater"></a>
## Floater

Un objeto que flota.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `node` _(solo lectura)_ | `string` | Identificador del nodo que flota. |
| `state` _(solo lectura)_ | `'air' \| 'floating' \| 'sunk' \| 'ground'` | 'air' (cayendo) · 'floating' · 'sunk' (en el fondo) · 'ground' (en tierra). |
| `floating` _(solo lectura)_ | `boolean` | Indica si está flotando. |
| `density` | `number` | Densidad relativa al agua. |
| `velocity` _(solo lectura)_ | `Vec3` | [x, y, z] en m/s. |
| `position` _(solo lectura)_ | `Vec3` | Posición XYZ del objeto. |


#### stop()

```ts
stop(): void
```
Deja de flotar (el nodo se queda donde está).


<a id="splashoptions"></a>
## SplashOptions

| Propiedad | Tipo | Descripción |
|---|---|---|
| `power` | `number` | Fuerza 0–1,5: 0,2 gota suave · 0,6 chapuzón · 1 zambullida. |
| `y` | `number` | Altura de la superficie; sin ella se usa la del agua en ese punto. |
| `color` | `string` |  |
| `drops` | `number` | Número de gotas (por defecto según la fuerza; 0 = solo la onda). |


<a id="waterapi"></a>
## WaterApi

@deprecated API histórica de agua. La exposición de game.water en el intérprete está pendiente de resolución; no se garantiza disponibilidad.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `floaters` _(solo lectura)_ | `Floater[]` | Los objetos que flotan ahora. |


#### at()

```ts
at(x: number, z: number): WaterSample | null
```
Muestra el agua en (x, z), o null si ahí no hay.


#### height()

```ts
height(x: number, z: number): number | null
```
Altura de la superficie en (x, z), o null.


#### splash()

```ts
splash(x: number, z: number, opts?: SplashOptions): boolean
```
Salpicadura (gotas + onda). Devuelve false si ahí no hay agua (y no se dio `y`).


#### ripple()

```ts
ripple(x: number, z: number, amp?: number): void
```
Solo una onda; `amp` 0–1,5.


#### float()

```ts
float(node: NodeLike, opts?: FloatOptions): Floater & Body
```
Hace que un nodo flote: cabecea, se inclina con las olas y la corriente lo arrastra.
API histórica: no utilizar desde scripts mientras game.water no esté disponible.


#### unfloat()

```ts
unfloat(node: NodeLike): void
```
Deja de flotar.


<a id="sceneapi"></a>
## SceneApi

| Propiedad | Tipo | Descripción |
|---|---|---|
| `name` _(solo lectura)_ | `string` |  |


<a id="runtimeprefabsapi"></a>
## RuntimePrefabsApi

Prefabs temporales del mundo activo; nunca cambian los recursos guardados.


#### instantiate()

```ts
instantiate(prefab: Ref<'prefabs'>, options?: { parent?: NodeLike; position?: Vec3 }): NodeHandle
```
Instancia un recurso de Assets/Prefabs. La posición opcional es mundial.


#### destroy()

```ts
destroy(instance: NodeLike): boolean
```
Destruye solo una instancia dinámica creada durante Play.


<a id="runtimescenesapi"></a>
## RuntimeScenesApi

Escenas reutilizables instanciadas en la sesión activa. No cambia de nivel.


#### instantiate()

```ts
instantiate(scene: Ref<'scenes'>, options?: { parent?: NodeLike; position?: Vec3 }): Promise<SceneInstanceHandle>
```
Instancia una escena del paquete Player. Fuentes no referenciadas estáticamente deben estar en Build. Posición mundial.


#### destroy()

```ts
destroy(instance: NodeLike): boolean
```
Destruye únicamente una instancia creada por game.scenes.instantiate().


## Tipos auxiliares

| Tipo | Definición | Descripción |
|---|---|---|
| `Vec3` | `[number, number, number]` |  |
| `AnimationTreeValue` | `number \| boolean \| string \| [number, number] \| Vec3` | Handle de un AnimationTree de la jerarquía activa. |
| `NodeLike` | `Ref<'nodes'> \| { id: string } \| { name: string }` | Cualquier cosa que identifique un nodo o un evento: su nombre, su id o el handle de game.node()/game.event()/event. |
| `AudioEffectName` | `'eq3' \| 'lowpass' \| 'highpass' \| 'compressor' \| 'limiter' \| 'reverb' \| 'echo' \| 'distortion'` |  |
| `RouteStep` | `string \| [string, ...any[]] \| { c: string; p?: object }` | Paso de una ruta de movimiento: ["forward", 2] · "turnToward" · { c: "wait", p: { seconds: 1 } } |
