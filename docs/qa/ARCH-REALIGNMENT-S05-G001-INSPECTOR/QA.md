# S05 — Simplificación del Inspector y movilidad de la geometría

Fecha: 29/11/2026. Gate principal existente, autorización ratificada. Entrada CR-CA-028, SHA-256 `12cf70570c7f20f0d0a23ad5d6b9d2337b9ba9f67169b34d9f71ecc43fe7aa5e`, 5,211 archivos. ZIP extraído sin errores. Se comparó contra extracción limpia del archivo exacto, no contra la carpeta temporal de otra revisión. No se dispone del árbol local de Windows; la sincronización ejecutada allí no se presume incorporada. Sin cambios de versiones, licencias ni dependencias. Unreal Engine 4.1 se conserva como autoridad de referencia; no se importa código de terceros.

## Evidencia local de entrada

Registro del titular `local-cr-ca-028.txt`: npm ci del vendor y host PASS, manifiesto 526/526, typecheck núcleo/navegador y build vendor PASS, Node 141/141, host 14/14, Electron WebGL2 38 comprobaciones (un test), build Editor 1m17s y Runtime 26.22s. Arranque por electron:dev y electron FAIL por copia de `media/game-api.d.ts` desactualizada. La carpeta local conserva el nombre NATIVE_COMPATIBILITY; los recuentos coinciden con CR-CA-028 pero no se acredita igualdad byte por byte. Host: 21 vulnerabilidades (7 moderadas, 13 altas, 1 crítica) y avisos de dependencias; vendor 0 vulnerabilidades. No se ejecutó audit fix. Esta evidencia no acredita la nueva revisión.

## Implementación y decisiones

- Inspector individual y múltiple: se elimina el bloque Propiedades del nodo, controles Visible/Estático/DontDestroyOnLoad/Bloqueado y CSS, tooltips y dependencias exclusivos. El estado Activo independiente se conserva en cabecera; multiselección ofrece Mobility con intersección de opciones, estado mixto y recepción indirecta independiente. Se preservan selección, bloqueo y visibilidad por la jerarquía, visibilidad del terreno por su autoridad existente, API y Timeline. No se retiran los sistemas de bloqueo ni visibilidad; la llave de Visible ya no se muestra en el Inspector, pero se conserva su contrato de animación.
- `multi-inspector.js`: campos retirados ya no son editables desde la ruta de multiselección; Mobility y receiveIndirect reutilizan validación, historial y rollback existentes.
- `occlusion-static.js` y `camera-occlusion.js`: candidato solo si tipo soportado y movilidad efectiva Static. Las marcas antiguas static/batchStatic ya no clasifican el nodo. Se mantienen pruebas de material, visibilidad, límites, firma geométrica y testigo opaco. Se resuelve movilidad una vez por máscara de cámara usando el resolver existente. Cambiar Mobility desde autoría invalida el horneado de oclusión (también multiselección). Complejidad adicional: construir índice O(N) por máscara con pares y memoizar ancestros; no se atribuye mejora de CPU/GPU ni se ha medido impacto en escenas grandes.
- `cluster-mesh.js` y streaming: clústeres de escena transmitida resuelven movilidad de su propia lista de objetos, no consultan la antigua marca de oclusión. Se conserva LOD y la agrupación independiente de geometría.
- `static-batch.js`: conserva opción global y opt-in por objeto (`batchStatic`, participación de batching), solo raíz Static compatible y sin recepción indirecta. Retira lectura obsoleta `gi`. No transforma una malla móvil en estática. Si el nodo marcado cambia Mobility desde API, se desmonta el batch mediante su mecanismo existente; no se promete reagrupar automáticamente. El control se denomina Agrupar geometría (batch), no Estático. Se conserva el opt-in existente y no se fuerza una migración de datos históricos. Las marcas static antiguas quedan sin consumidores activos.
- DontDestroyOnLoad no se puede configurar como propiedad de Inspector; se preservan API de gameplay, datos antiguos y comando de evento declarativo existente porque es consumidor del mismo host de gameplay (no una segunda propiedad editorial). No se retira una capacidad de eventos previamente contratada. Esta interpretación y la conservación de datos antiguos son decisiones de implementación declaradas.
- `node scripts/sync-extension.mjs` ejecutado; declaraciones fuente y copia de la extensión idénticas por bytes y SHA-256. Parser compartido idéntico; script ejecutado dos veces. Se conserva el VSIX histórico; el empaquetador existente regenerará el paquete al detectar el cambio de fuente, no se ha falsificado su hash ni empaquetado aquí.
- Se actualizan únicamente aserciones/fixtures que dependían de controles o clasificación retirados, preservando aserciones no afectadas. Se corrige inyección del renderer en dos fixtures antiguos de batching/oclusión para consumir `vp.pipeline.renderer`, conservando las pruebas de readback simulado, desmontaje y agrupación. Los logs previos y las pruebas históricas no afectadas se mantienen.

## QA de esta intervención

| Verificación | Resultado |
|---|---|
| Suite focal occlusion-bake-bounds-integrity | 49/49 PASS (Node, GPU simulado) |
| Arquitectura GeometryDetail | 7/7 PASS |
| VS Code default script editor | 4/4 PASS |
| Regresión comparable de 11 archivos de prueba | Entrada 149 PASS, 25 FAIL, 2 SKIP (176); salida 162 PASS, 15 FAIL, 2 SKIP (179). Ningún nombre de fallo nuevo; 10 fallos anteriores resueltos, 3 nuevas comprobaciones. |
| Sintaxis de fuentes JS y bloques de script Vue/HTML modificados | 27/27 PASS (no compilación SFC) |
| npm ci offline host | FAIL ENOTCACHED zip-stream 4.1.1 |
| Cámara/oclusión con Three real | BLOQUEADO por dependencia Three ausente |
| VS Code workspace | BLOQUEADO por Vite ausente |
| Compilación, empaquetado VSIX, arranque Electron, QA DOM/WebGL de esta revisión | NO VERIFICADOS |
| Rendimiento GPU/CPU de esta revisión | NO VERIFICADO |

Los 15 fallos existentes corresponden a aserciones históricas de espaciado, SceneTree, cámara, escalera, material (lluvia retirada) y configuración de batching. No se modifica la funcionalidad fuera de alcance para obtener PASS. Ver logs comparables y nombres exactos; no se atribuye causa raíz general. Radiance vendor sin cambios, se conserva QA local acreditado de la entrada.

## QA local Windows

Desde raíz de una extracción limpia, con las dependencias ya instaladas en esa extracción (`npm ci` si faltan):

```cmd
npm run test:suite -- occlusion-bake-bounds-integrity
npm run test:suite -- multi-inspector-universal-occlusion
npm run test:suite -- node-inspector-professional-ux-electron
npm run test:suite -- radiance-integration-electron
npm run build
npm run electron:dev
```

Antes de la fixture de Radiance, ejecutar npm ci y npm test dentro de vendor/century-radiance si dist y dependencias no existen. Probar Inspector individual y selección múltiple, comprobar ausencia de los cuatro controles y de la sección, verificar Mobility y Receive Indirect, estado Activo, ocultar/desocultar y desbloquear desde jerarquía, y el caso padre Movable/hijo Static en horneado. Verificar arranque y regeneración VSIX sin necesidad de sincronización manual. Conservar logs íntegros. La suite de cámara real y las fixtures gráficas deben acreditar el comportamiento, no solo la presencia de propiedades.

## Estado

Corrección solicitada implementada en fuente, QA focal Node PASS, no aprobada ni cerrada. S05/S09 continúan abiertos; pendientes de composición óptica LookPipeline, Post Process Volume, Shadow Manager, evaluación SSR/sombras, rendimiento, persistencia/paridad integral y pruebas locales de la revisión. No se trasladan requisitos. No se ha operado Git.
