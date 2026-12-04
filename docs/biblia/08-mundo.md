# Mundo, ambiente, terreno y fluidos

## Autoridades activas y retiradas

`src/engine/runtime/scene/environment.js` sincroniza configuración de render, mapas de agua, LUT y materiales según el host. `src/engine/runtime/scene/world-settings.js` y `src/engine/runtime/game-manager.js` resuelven reglas de mundo y juego. Los nodos registrados en `src/engine/runtime/nodes/lighting-environment.js` definen SkyMap, Sky Light, capturas de reflexión y Lightmass Importance Volume. El backend de iluminación es Century Radiance (capítulo 18).

Las antiguas rutas `world/`, `play-weather.js`, `play-lightning.js`, `play-tornado.js` y renderizadores de nube no aparecen en CONT-003. `src/core/project.js` retira claves ambientales históricas. No documentar clima, tornados, rayos ni nubes como sistemas disponibles por conservar etiquetas históricas. Los recursos de VFX y naturaleza siguen teniendo autoridades propias (`runtime/vfx/`, `nodes/nature.js`, `render/windlib.js`).

## Terreno y agua restaurada

`scene/terrain.js`, `geometry/terrain.js`, `geometry/terrains.js` y los módulos de brochas/capas gestionan el terreno; el consumidor de TriangHor se trata en el capítulo 09. `nodes/water.js` registra el agua con variantes océano, lago/piscina, estanque y río. `nodes/fluid-container.js` registra el recipiente. `scene/water.js` administra representación y preview; `events/play-water.js`, `play-liquid.js`, `geometry/waterworld.js` y `fluids/` contienen rutas de agua histórica. La restauración conserva el estado **Deprecated** (CE-CF-CA-002-AM-002); consultar contratos de restauración y de preview.

## Century Fluids independiente

`vendor/century-fluids/package.json` declara `@century/fluids` 1.0.0. El núcleo independiente expone mundo voxelizado, extracción de superficie y puente Jolt. `src/engine/runtime/fluids/century-water.js` contiene `CenturyWaterRuntime`, usa `createWaterWorld`, `VoxelSurfaceCache`, `JoltFluidBridge` y `WaterHydrodynamics`. `water-policy.js` limita celdas y triángulos y calcula límites conservadores de cuerpos; valores por defecto de ese adaptador: celda 0.4 m, 16.000 celdas y 24.000 triángulos. No se ha localizado import/instanciación del adaptador en PlayMode, SceneGraph ni otro consumidor activo en `src/`; por tanto el solver voxelizado **no queda acreditado como integrado**. El adaptador presente no sustituye el estado contractual de pausa. No activar mediante este Gate documental.

<pre>Agua registrada → SceneGraph / PlayMode → rutas históricas
Biblioteca voxel → CenturyWaterRuntime → sin consumidor activo localizado</pre>

El coste de la simulación voxel depende de celdas activas, interfaces y cuerpos; el cache de superficie de la biblioteca no acredita mejoras del host sin mediciones. `game.water` figura como declaración deprecated pero no se publica en el literal del intérprete. No utilizarlo en scripts nuevos hasta reconciliar su autoridad.

**Impacto:** validar dominios físicos, cuerpos, superficies, preview y exportación. Preservar las evidencias independientes de la biblioteca sin extrapolarlas a Century Engine.
