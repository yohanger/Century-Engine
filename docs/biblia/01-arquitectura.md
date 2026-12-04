# Arquitectura general y límites

Century es una aplicación editorial Vue/Electron y un núcleo JavaScript de escenas y ejecución que consume Three.js y Jolt WASM. El runtime empaquetado utiliza un host distinto al editorial.

## Contexto de aplicaciones

<pre>Editor Vue + Electron ── EDITOR_HOST ──┐
Runtime autónomo ── PackageHost ────────┴─ SceneGraph / PlayMode
                                           ├─ Viewport / Three.js
                                           ├─ Jolt / física
                                           └─ Audio, UI, eventos, mundo</pre>

| Propietario | Ruta | Responsabilidad |
| --- | --- | --- |
| Entrada editorial | `src/main.js`, `src/App.vue` | Montaje Vue y composición de herramientas |
| Editor | `src/core/editor.js` | Extiende SceneGraph, añade autoría |
| Núcleo | `src/engine/runtime/scene-graph.js` | Escena viva y métodos de subsistemas |
| Sesión | `src/engine/runtime/events/play.js` | PlayMode y ciclo de juego |
| Distribución | `src/runtime-app/RuntimeApp.vue` | Apertura del paquete y UI de ejecución |

La herencia nominal no sustituye la composición de mixins. El objeto `Editor.player` es la sesión PlayMode, no el nodo CharacterBody3D. No trasladar dependencias de Vue, store o Electron al núcleo compartido para resolver una necesidad del host.

**Impacto:** contrastar Editor, GameGraph y sus consumidores antes de modificar métodos compartidos. Pruebas: apertura de proyecto, start/stop, cambio de escena, exportación y dispose. No ejecutadas en esta edición.

## Autoridades tecnológicas y separación de capas

Three.js es consumidor de geometría, materiales y rendering WebGL2; Jolt WASM posee simulación física. Century Radiance (0.0.8-s07.2) conserva autoridad óptica mediante sus interfaces públicas; TriangHor (0.0.2) conserva simplificación y validación. Century Fluids (1.0.0) es fuente independiente presente, con consumidor voxelizado no activo acreditado. Las versiones se leen de los manifiestos, no implican ejecución. Editor/Runtime comparten el núcleo; Vue, Electron y almacenamiento de autoría no son dependencias del modelo BlendTree. La matriz del capítulo 19 localiza subsistemas y referencias.
