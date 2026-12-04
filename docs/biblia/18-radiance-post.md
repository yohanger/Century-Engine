# Century Radiance y Post Processing

## Autoridad óptica

`vendor/century-radiance/package.json` declara @century/radiance 0.0.8-s07.2. El puente `src/engine/runtime/radiance/public-api.ts` reexporta la API de navegador; `session.js`, `environment-session.js`, `light-snapshot.js`, `spatial-snapshot.js` y `optical-material-snapshot.js` traducen estado productivo del host. `visual-api.ts` delimita operaciones visuales; `nodes/lighting-environment.js` registra SkyMap, Sky Light, Sphere/Box Reflection Capture y Lightmass Importance Volume. La geometría, transformaciones, recursos, cámara y estado editorial pertenecen a Century; no duplicar la planificación óptica de Radiance. Revisar CR-CA-029 y CE-RADIANCE-CA-002/003 para obligaciones de consumidores, trabajo de bake y edición de volúmenes.

## Perfil y volumen

`src/core/state/profiles.js`, `ProfileEditor.vue` y `ProfileSlot.vue` administran el recurso `.post`. `render/profiles.js` aplica efectos y overrides compatibles; `render/look.js` y `look-passes.js` mantienen composición productiva. `nodes/postvolume.js` registra peso, región, prioridad y propiedades de modulación. `postvolume-space.js` delega influencia en Radiance: el volumen exterior delimita toda influencia; la distancia de mezcla en metros mundiales avanza hacia el interior (CA-001). Modo instantáneo utiliza pertenencia; `blendTime` suaviza el peso espacial, no cambia la distancia. `volumeRender()` calcula la cámara mundial, filtra nodos visibles/activos y perfiles válidos, ordena por prioridad e ID y mezcla con el render de base.

<pre>Cámara / región → peso espacial → suavizado (blendTime)
                                     × multiplicador temporal
Perfil + overrides → composición ordenada → LookPipeline</pre>

`postvolume-behavior.js` implementa Constante (`steady`, multiplicador 1), Pulso, Respiración, Parpadeo, Intermitente, Perturbación y Custom. Intensidad mínima/máxima y velocidad se normalizan; variación, suavidad, fase y semilla modulan el comportamiento. `randomPostBehavior()` genera parámetros válidos en autoría; no recalcula valores aleatorios cada frame. El multiplicador es función del tiempo en segundos, independiente del contador de fotogramas. `PostVolumeBehavior.vue` ofrece gráfica del evaluador y controles. `ProfileEditor.vue` usa los controles compartidos de gradación: Lift/Gamma/Gain/Offset, temperatura, tinte, tono, selectores de color y overrides. El perfil local no debe cambiar de método de render ni activar AO/Bloom/DOF en Compatibility; revisar matriz de capacidades del capítulo 07.

## Evidencia y limitaciones

CA-POST-001/002, QA `postprocess-volume`. Candidato de Post Processing: 38 casos PASS dirigidos en entorno incompleto; build, vista real, Runtime, Undo/Redo y benchmarks pendientes. R33 continúa abierto: cambios estructurales que cruzan cero pueden reconstruir LookPipeline. No acreditar ahorro de GPU, mezcla espacial real, edición Box Reflection ni paridad de perfiles sin evidencia específica. No corregir compositor dentro de este Gate documental.
