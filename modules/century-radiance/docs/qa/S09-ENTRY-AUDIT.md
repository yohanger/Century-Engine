# Auditoría de entrada S09 · 28/11/2026

Motor `source_baseline29.zip` SHA-256 50e9c2308c3f05bdb7133e9cce6e001535201a9dab105360c42002bd4c97fb85; CRC sin error, 4944 archivos físicos; vendor/century-radiance 481 archivos idénticos a CR-CA-019, 480 manifiesto. Fuente local no publicada NO VERIFICADA. Motor 0.26.13, módulo 0.0.8-s07.2. No se ejecutó build ni QA del motor en esta formalización. Inventario de puntos de integración (no afirmar cobertura exhaustiva de todos los consumidores):

| Ruta del host | Hallazgo / mecanismo a extender |
|---|---|
| src/engine/runtime/nodes/light.js | registro light con omni/spot/directional/area y THREE.RectAreaLight; conservar IDs, helpers, flare, animación y propiedades; evitar doble luz |
| src/engine/runtime/scene-graph.js | instancia BakeRuntime, updateProbes y dispose; adaptar ciclo de vida compartido |
| src/engine/runtime/render/viewport.js | WebGLRenderer, LookPipeline, AmbientLight, editorSun, ReflectionProbe, worldIrradiance, wetReflections, rama WebGPU; inventariar exclusiones editoriales y contribuciones |
| src/engine/runtime/render/look.js | EffectComposer, OutputPass, UnrealBloomPass, GTAOPass, SSRPass, AutoExposurePass, grading y otros efectos; una sola ruta de salida, conservar efectos no equivalentes, evaluar SSR existente |
| src/engine/runtime/nodes/postvolume.js y render/postvolumes.js | nodo ya registrado y mezcla por influencia; conservar perfiles y formas; adaptar valores sin duplicar mezcladores |
| src/core/state/bake.js | runBake, cancelBake, clearBake, progreso, activos DB y restauración ante fallo; extender transacción existente |
| src/engine/runtime/bake/runtime.js y render/pbr.js | BakeRuntime, ProbeField, encode/decode, inyección SH; exclusión selectiva por contribución |
| src/components/Toolbar.vue y ScenePanel.vue | toolbar existente y controles de horneado/configuración; extender Build y World Settings |
| src/engine/runtime/scene/environment.js y world/lighting.js | World conserva selección solar/estado; adaptar suministro óptico sin duplicar simulación |
| src/engine/runtime/events/play-light.js | preservar comandos y semántica de edición runtime |
| src/engine/runtime/scene/node-lifecycle.js, nodes/registry.js | ciclo y registro de nodos, conservar contratos |
| src/core/project.js, src/core/exporter.js, src/engine/runtime/package/* | normalización, formatos, exportación y consumo; asegurar compatibilidad sin migración destructiva |

Dependencias lock: host Three 0.186.1 MIT, TS 5.9.3 Apache-2.0, Vite 6.4.4 MIT, Vue 3.5.43 MIT, Electron 44.5.1 MIT. Radiance Three 0.186.1 peer MIT, TS 5.9.3 Apache-2.0, Vite 6.4.6 MIT (playground). Host package no declara Radiance; exports del módulo apuntan a dist, adaptadores Three en adapters/three; resolver frontera pública, Worker y empaquetado sin segunda copia Three ni dependencia nueva sin justificación. Licencias según lock, no auditoría legal exhaustiva. Referencia UE4.1 privada SHA ea52ca166d2dfa57a6be26fa106256520296463d177cfd3912f89f9d69c00bae, LevelEditorToolBar.cpp (Build y calidad), WorldSettings.h (LightmassSettings), ReflectionCapture.h, LightmassImportanceVolume.h y PostProcessVolume.h; principios, no copiar fuentes/activos. Conflictos rect area, efectos no equivalentes y WebGPU resueltos en autoridad por CR-CA-020; mecanismos específicos sujetos a comprobación de compatibilidad.

Antes del primer cambio funcional completar inventario detallado de consumidores, hooks de materiales, escenas de exportación, recursos, costes, contratos y pruebas afectadas; comprobar baseline host y vendor, capturar medición previa a optimizar. Si emerge conflicto no resuelto, detener esa intervención y presentar Amendment. No QA de motor nuevo acreditado.
