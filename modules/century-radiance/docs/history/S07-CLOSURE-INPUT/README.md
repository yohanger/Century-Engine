# Century Radiance

Fundación independiente de la autoridad de iluminación de Century. Esta entrega contiene la revisión 2 de `CENTURY-RADIANCE-S07-G001-VISUAL-COMPOSITION`. S06 está aprobado y cerrado; los apartados históricos conservan el estado de cada entrega.

## Estado

- Fundación S00 implementada por Codex; CORR-001 implementada, QA independiente parcial (17/17 Node con compilador alternativo)
- CORR-002: Playground técnico y exportación de diagnóstico implementados; 22/22 Node PASS con compilador alternativo; QA visual pendiente
- S00 aprobado y cerrado por el titular; verificaciones pendientes preservadas
- S01 aprobado y cerrado; 36/36 Node, 18/18 WebGL, Vite PASS local, limitaciones preservadas
- S02 aprobado y cerrado por titular; 47/47 Node independiente, QA local completo pendiente
- S03 aprobado y cerrado; limitaciones QA conservadas
- Sin integración con Century Engine
- Sin dependencia activa de Century Radiance Generation I
- Sin código, shaders ni activos de Unreal Engine
- S04 y CORR-001 aprobados y cerrados por titular; composición híbrida reportada en QA local; verificaciones gráficas pendientes preservadas
- S05 aprobado y cerrado contractualmente; QA local funcional, pruebas gráficas pendientes preservadas
- S06 CORR-002 fuente parcial; 109/109 Node PASS alternativo, QA gráfico pendiente, Gate abierto
- S07 autorizado, AO y MSAA incorporados en fuente; QA gráfico y rendimiento pendientes. S08 y posteriores no autorizados.

## Autoridades de la fundación

TypeScript gobierna CPU y ciclo de vida. GLSL ES 3.00 queda como autoridad GPU. WebGL 2 es el backend obligatorio inicial. Three.js conserva rasterización y PBR base y se declara como `peerDependency` exacta para evitar una segunda instancia. El contexto WebGL 2 lo crea el consumidor. Radiance crea, diagnostica, reinicia y libera sus propios recursos.

La referencia UE 4.1 se usa para fronteras y flujos: registro de luces, separación Editor/Lightmass/Runtime, datos precalculados residentes, Sky Light, Reflection Environment y composición por vista. La implementación es propia para TypeScript, GLSL, Three.js y WebGL 2.

## API pública de S00

```ts
import { CenturyRadiance, WebGL2Backend } from '@century/radiance'

const gl = canvas.getContext('webgl2')
if (!gl) throw new Error('WebGL 2 required')

const radiance = new CenturyRadiance(new WebGL2Backend(gl), {
  workerFactory: () => new Worker(workerUrl, { type: 'module' })
})

await radiance.initialize()
console.log(radiance.getDiagnostics())
await radiance.reset()
radiance.dispose()
```

S00 publica ciclo de vida, errores, capacidades, diagnóstico y un canal Worker verificable. No publica stubs de iluminación directa, Lightmass, lightmaps, SH, capturas o composición.

## Comandos

```text
npm ci
npm run verify:manifest
npm run verify:imports
npm run typecheck
npm test
npm run qa:webgl
npm run qa
npm run bench:spatial
npm run bench:lighting
npm run bench:lightmass
npm run dev
```

`npm run qa:webgl` descubre un navegador Chromium compatible (Edge, Chrome o Chromium) o utiliza `RADIANCE_QA_BROWSER`. Ejecuta SwiftShader y registra estado consumidor, GLSL, FBO, transferencia, cancelación, pérdida/restauración y liberación. Esa prueba no acredita una GPU física. Ver el [informe de QA de la corrección](docs/qa/S00-G001-CORR-001-QA.md).

## Playground

`npm run dev` abre el servidor; visita la URL local que imprime Vite (por defecto `http://127.0.0.1:4178/`). La raíz conduce al Playground. La escena PBR existente permanece independiente del núcleo. Copia el diagnóstico completo o exporta JSON; el registro de operaciones también puede copiarse y limpiarse. Las métricas RAF y CPU render son observaciones, no tiempo GPU. Ver [QA de CORR-002](docs/qa/S00-G001-CORR-002-QA.md).

## Estructura

- `src/api/` superficie pública, opciones y diagnóstico
- `src/core/` capacidades, lifecycle y errores
- `src/graphics/` contratos gráficos y backend WebGL 2
- `src/workers/` protocolo, cliente, host y entradas de Worker
- `src/scene/` registro óptico y revisiones
- `src/spatial/` BLAS/TLAS, geometría, matemáticas y paquetes binarios
- `src/lighting/` registro y planificador de sombras
- `src/lightmass/` controlador, contrato de resultado y transporte difuso CPU
- `adapters/three/` materialización nativa reutilizable (fuente)
- `benchmarks/` mediciones CPU reproducibles
- `examples/playground/` consumidor de validación con Three.js PBR
- `tests/` pruebas Node y navegador
- `tools/` build, QA, límites y manifiestos
- `docs/` contratos, arquitectura, Gate y roadmap
- `ledger/` manifiesto verificable de la entrega

Century Engine, Generation I y Unreal Engine 4.1 son fuentes externas de auditoría y no forman parte de este paquete.

## API de Scene & Spatial

`radiance.scene` registra geometrías, materiales y primitivas; `setGeometryAsync` utiliza el Worker y permite cancelar. `queryBounds`, `raycast` y `queryRegion` consultan datos sin reconstruir por cámara. Véase [contrato espacial](docs/architecture/SceneAndSpatial.md) y [QA S01](docs/qa/S01-G001-QA.md). El Playground muestra datos reales del registro; aún no implementa iluminación propia.

## Direct Lighting & Shadows

`radiance.lights` y `radiance.shadows` poseen políticas CPU; el adaptador `adapters/three/ThreeLightingAdapter.ts` materializa la iluminación directa sin depender de Three.js dentro de `src/`. Consulta [arquitectura](docs/architecture/DirectLighting.md) y [QA S02](docs/qa/S02-G001-QA.md). El Playground añade inspector, toggles, visualizadores, benchmark y diagnóstico. No hay iluminación indirecta ni Sky Light todavía.

## Lightmass

`radiance.lightmass.build(bakeSettings(quality, overrides))` construye un resultado explícito; `diagnostics()` informa validez/revisiones y `getResult()` devuelve una copia. El Playground permite construir/cancelar, visualizar muestras y exportar JSON. No integra todavía lightmaps en PBR. [Contrato Lightmass](docs/architecture/Lightmass.md) · [QA S03](docs/qa/S03-G001-QA.md).

## S04 — Lightmaps (closed with pending QA)

`radiance.lightmaps` builds independent HDR direct/indirect atlases using the existing Worker and explicit texel targets. Playground offers native indirect lightmap PBR mode, isolated irradiance debug, import/export and fixed-view benchmarks. Hybrid now selectively replaces native Static diffuse in source; native specular and dynamic direct remain. Pinned typecheck, shader execution and actual pixel QA pending. See [composition contract](docs/architecture/StaticDiffuseComposition.md). See [architecture](docs/architecture/Lightmaps.md) and [QA](docs/qa/S04-G001-QA.md). `npm run bench:lightmaps` runs CPU Worker benchmark. S03 is closed by holder; S04 and CORR-001 closed by holder with graphical QA explicitly pending.

## S05 — Indirect Lighting Cache

`radiance.indirect.build(bakeSettings('Preview'), volumeSettings)` creates a bounded SH volume in the existing Worker. `sample(primitiveId)` returns 12 interpolated coefficients for a covered Movable primitive, or null. Explicit build, no camera-triggered bake. `getResult`, `importResult`, `diagnostics`, `cancel`, `release` and lifecycle API. `npm run bench:indirect` measures CPU Worker and queries. See [architecture](docs/architecture/IndirectLightingCache.md) and [QA](docs/qa/S05-G001-QA.md). Conservative AABB masks can leave gaps; shader/pixels pending.

## S06 — Sky Light and Reflection Environment

`radiance.lights.setSky({enabled,intensity,cube:{size,rgb}})` supplies bounded linear HDR source for shared Lightmass/ILC. `radiance.reflections.set(descriptor)` registers sphere or axis-aligned box capture. `ThreeEnvironmentAdapter` uses explicit HDR cube captures and native PMREM, per-object weights and shader parallax. See [architecture and limits](docs/architecture/Environment.md), [QA](docs/qa/S06-G001-QA.md). Actual WebGL execution is not verified. SSR deferred, no new dependencies.

CORR-002: ruta compartida HDR con empaquetado binary16 a RGBA8, profundidad estática de capturas locales, identidad de texturas del consumidor y materiales compartidos aislados. Ver `docs/qa/S06-G001-CORR-002-QA.md`. No se declara QA WebGL ni cierre de S06.

### S06 CORR-003

Shared auxiliary capture preparation, shadow update state restoration, bounded capture attempt history and revision-driven composition in the controlled Playground. `npm run bench:environment-runtime` is a synthetic CPU selection benchmark, not actual rendering. See `docs/qa/S06-G001-CORR-003-QA.md`. Gate remains open; exact WebGL and the prior functional requirements remain unverified.


### S06 CORR-006 — revisión 2

Material ambiental persistente propio por receptor, separado de la identidad nativa, y diagnóstico de liberación GL tras restauración. QA de entrada local 131/131 Node, 90/94 WebGL normal y 91/98 traza en ambos backends. La corrección ambiental está en fuente; QA gráfico de salida, Static Diffuse y benchmark GPU pendientes. Ver `docs/qa/S06-G001-CORR-006-REV2-QA.md`. S06 abierto; S07 bloqueado.

### S06 CORR-006 — revisión 3

Intel rev2: 99/100 WebGL diagnóstico, tres fallos ambientales resueltos en fixtures. Liberación Lightmaps en pérdida real implementada; QA de salida ambos backends y benchmark pendientes. Ver QA revisión 3.

### S06 CORR-006 — revisión 4

Rev3 QA local gráfico completo en ambos backends, benchmark GPU 540/540; regresión incremental con Environment ON. Rev4 resuelve identidad de host del overlay para ILC y añade regresión combinada. QA local rev4 y benchmark de salida pendientes. Ver QA revisión 4.

## S07 — Visual Composition

Ajustes de vista, exposición manual y adaptación GPU acotada, Bloom HDR a 1/4 por eje, saturación/contraste, volúmenes globales y AABB, AO indirecto selectivo y MSAA HDR configurable según soporte. Desactivado por defecto para preservar S06. QA gráfico y coste pendientes. Ver `docs/architecture/VisualComposition.md` y `docs/qa/S07-G001-REV2-QA.md`.
