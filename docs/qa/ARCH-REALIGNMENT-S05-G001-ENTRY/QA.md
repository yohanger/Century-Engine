# S05-G001 — Auditoría y evidencia de entrada

Fecha: 29/11/2026. SOURCE_BASELINE S04 cierre c24740306ca8569036571625e0639b1c81ad908dfcac6ef5084c98711b99c5ad; CRC PASS, 5023 archivos. Referencia privada Unreal Engine 4.1 (4) SHA e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df; CRC PASS. Cambios locales Windows no suministrados: NO VERIFICADOS. No se asume identidad de los directorios de desarrollo del usuario con la entrada.

## Auditoría de autoridades, consumidores y compatibilidad

| Frontera | Hecho acreditado por código | Obligación sin completar |
|---|---|---|
| `runtime/radiance/session.js`, SceneGraph, Viewport | Inspección no óptica; antes la identidad de contexto no incluía la escena Three. | Integrar instancia óptica por contexto, lifecycle y actualización incremental. |
| `nodes/light.js`, `render/lightlib.js`, `light-snapshot.js`, `ThreeLightingAdapter.ts` | Emisores nativos con identidad, targets, scripts/timeline, flares, decay y alcance; adapter rechaza emisores existentes; snapshot excluye decay distinto de 2, alcance no finito, cookies y bakedOff. | Extender propiedad/adopción de emisores y preservar comportamiento; no duplicar emisores ni alterar unidades unilateralmente. |
| `render/pbr.js`, `ThreeLightmapAdapter.ts`, `ThreeIndirectAdapter.ts` | Host utiliza hooks GLSL propios; adaptadores rechazan hooks personalizados. Lightmap clona geometría/material; ILC rechaza lightMap. | Composición de hooks, buffers, geometría y propiedad; coordinar LOD/Clusters y materiales sin duplicar contribuciones. |
| `spatial-snapshot.js` | Snapshot de inspección acotado (32 MiB), omite instanciados, skinned, arrays y otros; reinicia registry. | Registro persistente e incremental con IDs/fingerprints estables; inventario de omisiones y cobertura de escenas. |
| `ThreeEnvironmentAdapter.ts`, `ThreeVisualAdapter.ts`, `render/look.js` | Environment requiere exclusividad envMap y entorno; Visual es dueño de su rasterización a pantalla, limitado por dimensiones, target/scissor/XR; host posee GTAO, exposición, Bloom, color, DoF, PSX, ViewModel y reconstrucción. | No insertar dos pipelines ni duplicar energía; separar contribuciones, compartir entrada HDR/depth y preservar efectos sin equivalente. |
| `postvolume.js`, perfiles `.post`, Show Flags | Volúmenes y configuración editorial existentes. | Conectar a autoridad Radiance sin duplicar volumen ni mutar parámetros persistidos desde flags. |
| World Settings, nodo registry, Inspector, Toolbar | World Settings contiene selección GameMode; Build lumínico legado fue retirado. | Extender configuración y controles existentes; nodos con consumo real y transacción Build. |
| `core/state/project.js`, package/host, export, SceneResources | Persistencia explícita de campos y ownership por contexto; no hay transacción de horneado anterior activa que se pueda reutilizar sin reconstruirla. | Activos construidos, publicación atómica, cancelación y reutilización/exportación. |
| ShadowManager | Perfil Compatibility 512, 2 luces, 7 vistas, 9×512² texels; membresía incremental existente. | Medir GPU antes de optimizar, conservar sombra/visibilidad y presupuestos. |

UE 4.1: `WorldSettings.h` líneas 31–122 (FLightmassWorldInfoSettings) y 225 (DefaultGameMode); `LevelEditorActions.cpp` 460–478 (Build All/Lighting), 562–569 y 2503–2506 (calidad de construcción); `LightComponentBase.h` 28–62 (intensidad/color y permisos de sombras). Referencias de responsabilidades, no código copiado. Dependencias: Three 0.186.1 común (MIT); TypeScript 5.9.3 (Apache-2.0), Vite Radiance 6.4.6 y host 6.4.4 (MIT), tipos Three MIT. Avisos originales conservados; no nuevas dependencias ni cambios de lock. No se trasladan incidencias S04. La compatibilidad completa de los shaders y activos no está acreditada.

## Intervención acreditada

Se conserva la sesión de inspección existente. Su frontera de preparación incluye ahora identidad de escena, renderer y contexto WebGL2; invalida una preparación pendiente al cambiar de escena y comprueba el contexto tras cada await de geometría. Se corrige el fixture anterior que todavía inyectaba `vp.renderer`, sustituyéndolo por `vp.pipeline.renderer`; la prueba de backend usa el contrato real de renderer, y se añaden dos pruebas de transición de escena con el mismo renderer. No se modifica el proveedor óptico, ni se introduce UI sin consumo. Diagnóstico sigue `native-host` / `staging-scene-inspection`. **La integración nativa no está terminada.**

## QA

- `host-integration-node.txt`: entrada 4 PASS/3 FAIL; `host-suite.txt` / `host-after.txt`: 9/9 PASS (dobles de backend). `host-regression.txt`: 18/18 PASS, S01 y viewport-world focales.
- Núcleo vendor compilado con TypeScript global 5.8.3 (no versión contratada 5.9.3), Node 22.16.0; pruebas vendor 136/136 PASS (`vendor-node.txt`), fronteras y manifiesto PASS. No es typecheck browser exacto.
- `benchmark-cpu.txt`: ocho configuraciones, 120 frames cada una; CPU AMD EPYC 9V74. No rasterización, materiales ni GPU. No nueva optimización ni mejora comparativa atribuida a los cambios. 8 receptores/4 móviles incluso registra 1.218 ms incremental frente a 1.162 ms completo en esta ejecución. No extrapolar a UHD 605.
- `host-install.txt` / `vendor-install.txt`: dependencias exactas ausentes (zip-stream 4.1.1 y Vite 6.4.6); build host bloqueado por Vite ausente, runner Electron no arranca fixture (`host-build.txt`, `host-electron.txt`). No es fallo gráfico reproducido. Los logs S04 de Windows siguen históricos y no acreditan S05.
- R01 GPU: NO VERIFICADO. El precedente S09 REV2 registró fallo de paridad visual, REV3 no acreditado; no se declara resuelto. No retirar proveedores antes de acreditar sustitución. No ejecutar optimizaciones antes de R01.

## Reproducción local de entrada

Sobre carpeta limpia del baseline, `cd vendor\century-radiance`, `npm ci`, `npm run verify:manifest`, `npm run build`, `npm run dev`. En la fixture histórica existente, reproducir exactamente `vendor/century-radiance/docs/qa/S08-G001-BASELINE-QA.md`: PBR base, visual OFF, Compatibility, directa/sombras ON, sun/point Stationary activos, spot OFF, 8 primitivas/96 triángulos, 749×334 si reproducible. CapturedScene Sky, Capture Scene Sky, Aplicar Sky Light; Build Environment Visibility; Lightmaps Hybrid y Build Lightmaps; ILC SH L0–L1 ON y Build Indirect Lighting Cache; sphere room-sphere centro (-2,1.5,0), radio 4; box room-box mismo centro, semiextensiones (4,2,4), rotación cero, prioridad 1, blend 1 ambas. Build Reflection Captures, IBL ON. Confirmar atlas válido, 6 meshes ligados, 600 probes/572 útiles de referencia, dos capturas residentes válidas; Medir gameplay (6 fases), conservar foco, exportar JSON con COMPLETE y pending=0. Validar 540 muestras GPU, dropped/disjoint/pending=0, fullUpdates=0 durante movimiento y comparar p50/p95 RAF/GPU y composición CPU contra `docs/qa/evidence/S06-G001-CORR-006/rev4-local-gameplay.json` dentro del vendor. No es un nuevo playground. La medición permite iniciar optimizaciones, no acredita integración óptica en el host.

Desde raíz host, `npm ci`, `npm run test:suite -- radiance-integration`; con dependencias exactas disponibles, `npm run test:suite -- radiance-integration-electron` y `npm run build`. Runners históricos no sustituyen los escenarios reales de S05.

S05 y S09 abiertos. No se ha completado el alcance y no se recomienda cierre excepcional ni transferencia de obligaciones.
