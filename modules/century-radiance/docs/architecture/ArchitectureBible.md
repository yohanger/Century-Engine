# Architecture Bible · Century Radiance Generation II

## 1. Principio rector

Una contribución óptica tendrá una sola autoridad activa. La arquitectura futura no sumará proveedores antiguos y nuevos sobre la misma energía. La sustitución se acreditará por Gate y conservará reversión hasta validar paridad. S00 construye la frontera; S01 incorpora la representación óptica CPU sin transferir aún ninguna autoridad desde Century Engine.

## 2. Capas y dependencias

```text
Consumer host
  owns WebGL2 context and scene data
        │
        ▼ public typed API
Century Radiance Core
  lifecycle · errors · capabilities · diagnostics
        │
        ├── WebGL2 backend
        │     owns only Radiance-created GPU resources
        │
        └── Worker client ── typed protocol ── Worker host
              transfer · progress · cancel · dispose · limits

Playground only
  Three.js rasterization and PBR base
```

Las dependencias apuntan hacia contratos internos. `src/` no importa Century Engine, Generation I, Vue, Electron, stores ni herramientas editoriales. Three.js es `peerDependency` y solo participa en el consumidor de validación durante S00–S01.

## 3. Autoridad y propiedad

| Dominio | Autoridad | Regla |
|---|---|---|
| Escena, nodos, jerarquía, identidad, transforms, serialización | Century Engine | Radiance consumirá descriptores futuros sin apropiarse de la escena. |
| Física, scripting, eventos, recursos, reloj, clima, viento y simulación atmosférica | Century Engine / World | Radiance consumirá snapshots y no duplicará simulación. |
| Rasterización y PBR base | Three.js | Una sola instancia resuelta por el consumidor. |
| Política y transporte óptico | Century Radiance | Directa, sombras, lightmaps, indirecta, Sky Light, Reflection Environment y composición según Gates futuros. |
| Contexto WebGL 2 | Consumidor | Radiance nunca lo crea ni lo destruye. |
| Recursos GPU/Worker creados por Radiance | Century Radiance | Reset y dispose deben liberarlos. |
| Construcción/horneado | Editor por solicitud explícita | Runtime solo consume resultados publicados. |

## 4. Ciclo de vida S00

`idle → initializing → ready → context-lost → ready` admite recuperación automática cuando el host restaura el contexto. `reset()` libera recursos y vuelve a `idle`. `dispose()` es terminal e idempotente. Inicializaciones repetidas en `ready` devuelven las mismas capacidades. Los errores tienen código estable y mensaje de diagnóstico.

El backend prueba recursos reales RGBA8 y, cuando `EXT_color_buffer_float` está disponible, RGBA16F. Restaura independientemente READ/DRAW framebuffer, textura de unidad 0, unidad activa y pixel unpack buffer. La pérdida de contexto invalida referencias sin intentar borrar objetos inválidos. La restauración reconstruye recursos si el módulo estaba activo.

## 5. Worker S00

Cada petición tiene identificador. El cliente transfiere la propiedad del `ArrayBuffer`, correlaciona progreso y resultado, propaga cancelación mediante `AbortSignal`, limpia listeners y termina el Worker en `dispose`. El host limita el tamaño de chunk entre 1 byte y 4 MiB, cede el event loop entre chunks y devuelve el buffer mediante una nueva transferencia de propiedad. El cliente limita cada diagnóstico a 30 s por defecto (timeoutMs configurable), rechaza todas las peticiones pendientes ante fallo de canal, limpia listeners y timers y termina el Worker. La siguiente petición explícita puede crear otro Worker; no se reenvían buffers cuya propiedad ya fue transferida.

OffscreenCanvas no se usa. Su presencia se diagnostica, pero su adopción requiere soporte comprobado y beneficio medido.

## 6. Política futura ya decidida

Hybrid será el modo predeterminado. Static, Stationary y Movable tendrán una contabilidad explícita de energía. Cambiar cámara, puerta u objeto móvil no solicitará bake. El bake será editorial, explícito, cancelable y publicará resultados completos y versionados. S01 materializa movilidad de primitivas y consultas; la política de energía y bake queda para S02–S08.

## 7. Referencia Unreal Engine 4.1

UE 4.1.1 fija la referencia técnica de separación, no una implementación para traducir. Se adoptan como patrones:

- Scene/World registra estado de luces y el Renderer consume proxies
- Editor exporta el trabajo estático y un proceso separado lo construye
- Runtime registra datos precalculados residentes y los objetos móviles consultan iluminación sin rehornear
- Sky Light y Reflection Captures se capturan, filtran y componen mediante una política central
- Post Process se evalúa por vista, prioridad, distancia y peso

La correspondencia de archivos y la adaptación a WebGL 2 están en `docs/architecture/UnrealEngine41Reference.md`.

## 8. Century Runtime

Century Runtime es el nombre oficial futuro. Runtime podrá depender de Core y módulos de ejecución, nunca de herramientas exclusivas del Editor. Editor y Runtime compartirán contratos puros en Core, no implementaciones duplicadas. S00 solo documenta esta dirección. Ningún paquete, ejecutable, directorio, configuración, interfaz o prueba se renombra en este Gate.

## 9. Gates y publicación

Cada Sprint requiere autorización independiente, implementación, QA reproducible, revisión y aprobación explícita. Un Gate implementado no está cerrado hasta la aprobación del titular. La integración comienza únicamente en S09. Retirar implementaciones anteriores exige sustitución acreditada y un Gate que lo autorice.

## 10. Scene & Spatial

`CenturyRadiance.scene` posee el registro óptico CPU, BLAS por geometría, TLAS por instancia y caché regional consultada. No posee jerarquía, cámara, objetos de física ni Three.js. Worker comparte la infraestructura S00 y transfiere paquetes de geometría/árbol. Consultar [SceneAndSpatial.md](SceneAndSpatial.md) para API, actualización, propiedad, límites y complejidad. S00 aprobado y cerrado por titular con QA pendiente preservado; S01 aprobado y cerrado por titular; ver histórico S01-CLOSURE.

## 11. Direct Lighting & Shadow Authority

El núcleo posee LightRegistry y ShadowManager, consumiendo el journal espacial de S01. El adaptador de Three.js materializa luces y gobierna shadow updates sin duplicar rasterización. El modelo y límites están en [DirectLighting.md](DirectLighting.md). S02 fuente implementada, QA parcial; no aprobado. Sky Light sigue en S06.

## Lightmass

S03 incorpora construcción explícita, snapshot óptico estático, BLAS reutilizado, TLAS privado de Worker, transporte difuso multirrebote y publicación HDR versionada. No consumo PBR de bake hasta S04. Véase [Lightmass.md](Lightmass.md). S02 aprobado/cerrado por titular con QA pendiente conservado.

## Lightmaps S04

See [Lightmaps.md](Lightmaps.md). S03 approved and closed with outstanding QA preserved. S04 CPU texel bake and atlas publication implemented; consumer indirect-only native lightmap source, selective static diffuse replacement pending. Gate remains open.

CORR-001 extends the same adapter with selected Static diffuse replacement source. See [StaticDiffuseComposition.md](StaticDiffuseComposition.md). Pinned browser acceptance remains pending; S04 open.

## Estado vigente S06 / preparación S07

S06 aprobado y cerrado por titular mediante CORR-006 rev4; ver docs/qa/S06-CLOSURE-QA.md. La composición visual S07 sigue sin implementación autorizada; su propuesta extiende la ruta Three.js, con una autoridad por contribución.

## Estado vigente S07 / preparación S08

S07 aprobado y cerrado por titular con excepción CR-CA-018. Composición visual de rev3 acreditada en fixtures, límites documentados. Benchmark gameplay R09 NO VERIFICADO, obligatorio en S08. S08 desbloqueado para preparación; no implementación autorizada.

## Apertura S08

S08 autorizado por titular. CR-CA-018 conserva R01 GPU obligatoria antes de optimizar; fuente funcional y perfiles de S07 sin cambios en esta apertura.

## Autoridad de integración nativa (CR-CA-019)

Ratificada por titular. S09 extenderá la infraestructura editorial existente con Build y World Settings, coordinará construcciones explícitas y conservará nodos/identidad, añadirá nodos nativos compatibles y compartirá autoridad óptica Radiance entre Editor y Runtime. Three.js, World y contexto conservan sus responsabilidades anteriores. No duplicar energía ni rehornear por movimiento. Retirada de proveedores previos solo tras auditoría y sustitución acreditada. Ver `docs/contracts/CR-CA-019-NATIVE-LIGHTING-AUTHORITY-AND-UNREAL-EDITORIAL-WORKFLOW.md` y borrador `docs/gates/CENTURY-RADIANCE-S09-G001-NATIVE-LIGHTING-INTEGRATION-AND-EDITORIAL-WORKFLOW.md`. S08 conserva alcance y R01 GPU pendiente. S09 no autorizado.

## Transición contractual CR-CA-020-INTEGRATED-PERFORMANCE-VALIDATION-AND-SPRINT-TRANSITION

S08 cerrado excepcionalmente, sin QA ficticio. Sus R01–R08 pasan a S09 con sus criterios íntegros. WebGL2 objetivo; WebGPU deprecated fuera de alcance, conservar archivos. Nodos complementarios se comunican por contratos; conservar luces rectangulares y efectos no equivalentes con proveedor exclusivo por contribución. S09 preparado, no autorizado; S10 bloqueado.


## CR-CA-021 — Realineación del host

La conservación del World meteorológico anterior queda sustituida por la retirada autorizada de sus responsabilidades ambientales. La integración S09 permanece suspendida hasta completar las fases secuenciales del host. Las autoridades de Radiance y las obligaciones trasladadas de S08 permanecen intactas. Contrato rector: `docs/architecture/CR-CA-021-SCENE-RESPONSIBILITY-REALIGNMENT-AND-LEGACY-ENVIRONMENT-REMOVAL.md` en la raíz de Century Engine.
