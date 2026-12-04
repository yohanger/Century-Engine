# Renderizado, perfiles y materiales

`src/engine/runtime/viewport/viewport.js` mantiene la vista y delega el pipeline en `src/engine/runtime/render/renderer.js`, cuya clase Renderer crea `THREE.WebGLRenderer`, LookPipeline y el monitor de rendimiento. `render/config.js` normaliza el backend a WebGL. Forward+, Mobile y Compatibility son conjuntos de capacidades y presets sobre WebGL2, no backends distintos. Las antiguas rutas WebGPU no están presentes en esta fuente; no se publican como opción vigente.

<pre>SceneGraph → Viewport → configuración / look / entorno
                      ├─ render WebGL
                      └─ Century Radiance / LookPipeline</pre>

`render/pbr.js`, `material-resource.js`, `model-material.js`, `native-maps.js`, `surface-detail.js`, `shaderlib.js` y `src/core/state/materials.js` separan la gestión de materiales compartidos y los materiales de modelos importados. `src/core/shadergraph/compile.js` y `nodes.js` mantienen compilación y catálogo de Shader Graph. El modelo de autoría no es la instancia GPU.

`render/profiles.js`, `look.js`, `look-passes.js`, `postvolumes.js`, `autoexposure.js` y `dof.js` participan en la composición visual. `src/engine/runtime/bake/` contiene trazado, planificación, protocolo Worker y publicación de iluminación horneada; `src/core/state/lighting-build.js` orquesta la herramienta editorial. No prometer tiempos de frame por presencia de opciones.

**Impacto:** revisar diferencias de backend, materiales, shaders, sombras, render targets, disposal y memoria. Pruebas de iluminación, model-material y diagnóstico; paridad visual y GPU pendientes de ejecución.


## Cuantización PSX temporal
`render/config.js` normaliza `psxContinuous` (false por defecto). El viewport conserva una fase bidimensional en los uniforms PSX, la avanza una vez por fotograma renderizado y la pone a cero al desactivar. `render/pbr.js` desplaza la cuadrícula de cuantización antes de redondear y resta ese desplazamiento después. No muta vértices ni recompila programas por frame; conserva la ruta de materiales previamente compatible con snap (primitivas/mallas nativas). La propiedad se preserva al cambiar presets. Los perfiles de render no equivalen a backends: la ruta vigente es WebGL2. La prueba Mesa/EGL del bloque GLSL aísla la cuantización; no acredita rendimiento GPU real ni el pipeline integrado.

## Autoridad de perfiles

| Método | Preset productivo | Restricción |
|---|---|---|
| Forward+ | `forward` | Presupuesto de escritorio; AO, efectos compatibles y reconstrucción espacial |
| Mobile | `mobile` | Preset medio, AO desactivado, resolución fija |
| Compatibility | `compat` | Apariencia clásica; no activar AO/Bloom/DOF por perfil local |

`render/config.js` fija `backend: 'webgl'`; TAA y resolución dinámica retirados. `render/performance-controller.js` ajusta presupuesto sin prometer FPS. Ver [Radiance y Post Processing](#/biblia-18-radiance-post) para composición óptica y límites.
