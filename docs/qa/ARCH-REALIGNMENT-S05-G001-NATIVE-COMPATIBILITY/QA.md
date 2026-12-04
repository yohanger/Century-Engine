# S05-G001 — Compatibilidad funcional y reconciliación de registro

29/11/2026. Entrada recibida `CENTURY_ENGINE_ARCH_REALIGNMENT_S05_G001_ENTRY_SOURCE_BASELINE(1).zip`: 5037 archivos, CRC PASS, SHA-256 `4f70f9618244209b355a385e80dae40a7ce24382da93dd09592dc5797cfc3b44`. UE4.1 (4): CRC PASS, SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`. Se consultó `LightComponent.h` y `PointLightComponent.h` (responsabilidades de sombras, intensidad y atenuación) como referencia de arquitectura, sin incorporar fuentes privadas de Unreal. No se recibieron los cambios locales del directorio Windows ni su inventario; equivalencia local NO VERIFICADA. No se alteran CR-CA-026 ni los requisitos históricos incorporados por CR-CA-027. Los lockfiles, dependencias, Three.js r186 y licencias se conservan; se preserva el manifiesto anterior del vendor en `docs/history/S05-ENTRY-SOURCE-MANIFEST.json` dentro del vendor. La versión del paquete se mantiene en el contexto de S05/S09, no implica identidad byte a byte con la versión de entrada; la revisión se distingue por manifiesto y SHA-256.

## Cambios reales de código

- `LightRegistry.ts`: acepta decay 1 o 2, sin modificar el comportamiento de descriptores existentes sin campo (2). Alcance cero para Point/Spot significa influencia no acotada, requiere plano lejano de sombra finito explícito. Planos near/far se validan, no se confunden con la atenuación. `sampleDirect` mantiene el corte suavizado para rangos positivos y omite el corte para alcance ilimitado. La ruta existente de Lightmass/ILC consume este cálculo, sin segundo algoritmo. `influenceBounds` y `affectsBounds` representan conservadoramente luces locales ilimitadas. `ShadowManager` incorpora clipping en la identidad del plan. No se pretende equivalencia raster exacta sin fixture; Three puede ajustar la proyección nativa según alcance y tipo de luz. No se ha evaluado el coste de luces ilimitadas en GPU, y su pertenencia espacial puede abarcar toda la escena.
- `ThreeLightingAdapter.ts`: utiliza la atenuación declarada y el clipping derivado/expreso en su ruta nativa existente. NO VERIFICADO en WebGL2; conserva la creación de emisores en el adapter independiente y el rechazo de emisores del consumidor; adopción de emisores existentes pendiente. No se activa un segundo proveedor en el host.
- `light-snapshot.js`: captura decay nativo y rango cero, conserva pose, intensidad efectiva y clip de sombra. Mantiene bloqueos por cookie, valores inválidos y máscara de bake anterior; Rect Area y auxiliares siguen separados. No modifica objetos del host.
- `spatial-snapshot.js` y `session.js`: identidad WeakMap de geometría/material durante sesión; compara buffers exactos para decidir si reconstruir BLAS; reutiliza `setPrimitive` para refits y material/identidad; elimina primitivas antes de retirar geometrías/materiales no referenciados. Se conserva budget de snapshot de 32 MiB. La copia defensiva de geometría anterior y la captura nueva pueden coexistir transitoriamente; coste de comparación y captura O(total de datos inspeccionados), memoria auxiliar no medida. No se ejecuta por cámara ni por frame. Es reconciliación de inspección explícita, NO actualización de producción automática. Fallo de publicación parcial sigue reseteando el registro de inspección; no utilizarlo como contrato de publicación atómica de un Build, no acredita persistencia ni conservación del último bake válido.
- Pruebas existentes de rechazo de decay=1/rango=0 se actualizan por la ampliación real del contrato. Se conservan los rechazos de alcance negativo, atenuación inválida, falta de clipping en alcance cero y máscaras; se comprueban valores nativos concretos, no se debilitan aserciones. Se añaden dos casos de registro espacial, dos de iluminación y uno de Lightmass con Worker Node real. Fixture browser del host mantiene comparaciones pixel a pixel y verifica el nuevo soporte; fixture browser del vendor añade comparación de energía y propiedades del emisor. Las dos fixtures NO EJECUTADAS por falta de Vite/Three exactos.

## QA de esta ejecución

| Evidencia | Resultado y alcance |
|---|---|
| CORE-BUILD.txt | PASS núcleo TypeScript 5.8.3 alternativo, Node 22.16.0. No compilación exacta TS 5.9.3 ni browser. |
| BOUNDARIES.txt | PASS fronteras internas del módulo. |
| VENDOR-NODE.txt | 139/139 PASS, incluye Worker real de horneado. |
| HOST-NODE.txt | 11/11 PASS, con backend simulado y Worker Node real. |
| REGRESSION.txt | 18/18 PASS, retirada ambiental y viewport-world focal. No cubre toda la suite histórica. |
| TS-SYNTAX.txt | Sintaxis/transpilación aislada de dos TS browser y sintaxis JS/fixture PASS; no typecheck ni rasterización. |
| s05-host-offline.txt / s05-vendor-offline.txt | ENOTCACHED zip-stream 4.1.1 y vite 6.4.6, respectivamente. DNS registry.npmjs.org no resuelve en consulta directa. Se intentó descarga de tarball exacto por ruta web alternativa sin éxito. |
| VENDOR-TYPECHECK.txt | BLOQUEADO por falta de vite/client; núcleo alternativo sí acreditado. |
| HOST-BUILD.txt / VENDOR-WEBGL.txt | BLOQUEADO, Vite ausente. |
| HOST-ELECTRON.txt | Runner 0/1 FAIL por precondición Vite ausente, fixture no iniciada; no atribuir fallo al Renderer. |
| MANIFEST.txt | Inventario regenerado después del cambio; integridad, no QA óptico. |

No GPU física disponible (`/dev/dri` ausente). S08-R01 no acreditado; los JSON históricos S07 de 18:56 y 19:50 no tienen medición gameplay completa, y el resultado histórico completo de S06 no sustituye la regresión S07/S08. No se introducen optimizaciones de sombras/visual/SSR antes de la medición. No se afirman ahorros, mejora FPS, estabilidad prolongada o equivalencia GPU. Se conserva la referencia UE4.1 y no se altera calidad por defecto.

## Bloqueo y alcance restante

S09-R01 y R04 avanzan parcialmente; R02 Build, R03 World Settings, R05 nodos/inspectores, R06 composición PBR/Lightmaps/ILC/environment/visual, R07 persistencia/exportación, R08 paridad y R09 aceptación integral pendientes. Resolver adopción de emisores sin duplicidad, hooks PBR con ciclo de vida y geometrías LOD/Clusters, y composición compartida antes de retirar proveedores. No se autoriza cerrar ni transferir requisitos. No se implementa UI provisional. La entrega parcial se produce por limitación técnica del entorno y de la intervención, no por aceptación ni decisión de reducir el alcance. El Gate original permanece abierto y autorizado; no se requiere nueva ratificación para su continuación.

## QA local necesario

Extraer baseline completo en carpeta limpia. Desde raíz, `npm ci`, `npm run test:suite -- radiance-integration`, `npm run test:suite -- radiance-integration-electron`, `npm run build`. En `vendor\century-radiance`, `npm ci`, `npm run verify:manifest`, `npm run qa`; ejecutar WebGL normal y con traza Intel/SwiftShader según los Gates originales. Para R01, reproducir el procedimiento ya descrito en `vendor/century-radiance/docs/qa/S08-G001-BASELINE-QA.md` y exportar JSON de Medir gameplay (6 fases) con visual OFF, 540 muestras GPU y sin pendientes/dropped/disjoint; no basta repetir el benchmark CPU. Necesaria disponibilidad de dependencias exactas para validar y culminar transferencia óptica. No declarar S05 implementado aunque pasen pruebas de compatibilidad.
