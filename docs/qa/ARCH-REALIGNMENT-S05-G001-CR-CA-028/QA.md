# CR-CA-028 — auditoría, implementación y QA

Fecha 29/11/2026. Autorización vigente del Gate principal, sin cierre ni aprobación de implementación.

## Entrada auditada

- Codex: 5,357 archivos, CRC PASS, SHA-256 d3de818b89e0178996215fc4f1f456e8a5ed6472b7bec25cd038ed6d1d15a81e.
- Baseline oficial anterior: 5,053 archivos, CRC PASS, SHA-256 20acc90c60bb1104ea35bcf98180309d1791548e8840464dcf557c56abf6b808. Codex añadió 305 rutas, retiró una: vendor/freemocap-main.zip. Se restaura el binario original byte por byte. Los demás cambios y evidencias de Codex se preservan. La fuente de trabajo de Windows no se ha inspeccionado más allá del ZIP recibido.
- UnrealEngine-4.1(4).zip: CRC PASS, SHA-256 e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df. SceneComponent.h, propiedad Mobility (127–129, 661–662). Referencia de responsabilidad, sin copiar código ni activos propietarios.
- Codex: compilación local, 139 Node Radiance, 11 host, 33 comprobaciones Electron y benchmark 540 muestras GPU históricos. Evidencias originales `docs/qa/ARCH-REALIGNMENT-S05-G001-LOCAL/`. La comparación p95 GPU en las seis fases frente a S06 pasó aproximadamente de 4.33/4.07/6.78/6.97/2.71/6.61 ms a 12.56/10.18/18.15/20.57/9.64/18.24 ms. El benchmark aislado no acredita el coste del host ni demuestra la causa raíz. No se declara resuelta la regresión.
- Dependencias: sin cambios de versiones o licencias. Three r186.1 MIT; TypeScript contratado 5.9.3 Apache-2.0; Vite 6.4.4 host /6.4.6 vendor MIT. Mantener avisos. No se añadieron librerías.

## Implementación en fuente

- `nodes/mobility.js`: fuente única de movilidad de nodo, jerarquía efectiva, normalización de luces anteriores, eliminación de inferencia por gi. Decisión conservadora no especificada: nodos espaciales sin movilidad explícita adoptan Movable salvo los tipos de movilidad fija; luces anteriores con mode conservan su movilidad equivalente. Un ancestro Movable vuelve móvil al descendiente, incluso si este declaró Static. No se interpreta gi:lightmap como Static. `receiveIndirect=false` excluye el receptor de atlas/ILC sin quitar su geometría del registro, rayos ni oclusión. Inspector, datos, scripting y snapshot consumen la propiedad. Stationary reservado a luces compatibles, no mallas. Las pruebas de prefabs, edición real y persistencia deben ampliarse y ejecutarse en Windows.
- `nodes/lighting-environment.js`, `environment-snapshot.js`: nuevos tipos con Inspectores y representación editorial, traducción de dimensiones mundiales, rechazo de jerarquía móvil para capturas/regiones y cizallamiento. Decisión de límites: un SkyMap, un Sky Light y una región de importancia activos por escena, según el contrato actual del módulo. Resolución HDR de fuente del módulo hasta cubemap 64; SkyMap consume una textura visual derivada. No se promete fidelidad de panorama original.
- `environment-session.js` subordinada a RadianceSceneSession, reutiliza ThreeEnvironmentAdapter, importadores HDR/EXR, ReflectionRegistry, visibilidad, PMREM y composición ambiental existente. SkyMap no añade contribución energética. Sky Light consume cubemap propio o del SkyMap, o captura explícita. La importación de visibilidad usa fingerprint, checksum, límites y validación; se conserva el archivo de capturas existente. Se integran las capas de material de forma acotada al dibujo y se restauran. No hay nueva iluminación física paralela. El recorrido y reconstrucción de bindings ambientales tras cambios de escena todavía requieren medición.
- `Build All` prepara cielo, hornea atlas/ILC y construye visibilidad/capturas, con publicación editorial conjunta; Build Lighting Only y Environment/Reflection Captures separados. Lightmass Importance Volume aporta bounds/peso a BakeSettings; la visibilidad utiliza los límites de esa región si existe. World Settings aporta resolución/presupuesto atlas y sondas/bytes ILC. El histórico conserva recursos ambientales como cadena; la persistencia/exportación del proyecto transporta el campo de environment. El protocolo de importación y paridad real del nuevo archivo requiere QA. La publicación atómica está en fuente; no se acredita transacción completa en Electron.
- Se mantiene LookPipeline y su ruta óptica existente; ThreeVisualAdapter se expone pero NO se convierte en ruta de producción. ShadowManager todavía no controla completamente los emisores prestados de Codex; no se declara autoridad de sombras consolidada. No se ha completado Lighting Info como informe independiente, configuración global de sombras, Post Process Volume de Radiance, SSR ni optimizaciones. No se introduce proveedor alternativo.
- Se reparan dos fixtures arquitectónicas de Codex que omitían clearLights y la inyección de RadianceSceneSession; se mantienen aserciones originales y se añaden comprobaciones de aislamiento. En loadScene, clearLights se incorpora a la misma frontera de liberación con captura de errores. La prueba de recepción añade un raycast real; el núcleo conserva geometría estática sin atlas y receptor móvil excluido del ILC. Las pruebas SkyMap/descriptor usan registro real pero doble de adaptador gráfico; no son pruebas de pixels.

## Resultados ejecutados

| Prueba | Estado |
|---|---|
| TypeScript núcleo, alternativa 5.8.3 | PASS; no acredita versión exacta |
| Radiance Node | 141/141 PASS |
| Host radiance-integration Node | 14/14 PASS |
| Arquitectura no gráfica | 84/84 PASS |
| Baseline Codex, dos suites con fixtures obsoletas | 23/25 PASS, 2 FAIL reproducidos |
| Fronteras independientes Radiance | PASS |
| Sintaxis TS/JS/scripts de Vue y fixture seleccionados | PASS (no SFC compile ni typecheck consumidor) |
| npm ci host/vendor | FAIL ENOTCACHED zip-stream 4.1.1 / Vite 6.4.6 |
| Browser typecheck | BLOQUEADO: vite/client ausente |
| Build host | BLOQUEADO: vite no encontrado |
| Electron / WebGL real | BLOQUEADO: Vite ausente; no GPU física disponible |
| Benchmark y paridad actual | NO VERIFICADOS |

Logs originales en este directorio. Se amplía el runner gráfico existente con cinco comprobaciones reales adicionales (38 mínimo), incluyendo cambio de píxeles de SkyMap sin Sky Light, registro de dos capturas, Build All, región Lightmass y residencia ambiental. No se ejecutaron esas comprobaciones aquí. No se acredita importación visual del archivo HDR ni el comportamiento de cada nuevo nodo en Windows.

## QA local Windows CMD

Desde extracción limpia, instalar y compilar vendor antes de los tests host que importan dist:

```cmd
cd vendor\century-radiance
npm ci
npm run verify:manifest
npm run typecheck
npm test
set RADIANCE_QA_GPU=1
npm run qa:webgl
cd ..\..
npm ci
npm run test:suite -- radiance-integration
npm run test:suite -- radiance-integration-electron
npm run build
npm run electron:dev
```

Comprobar en proyecto vacío: crear geometría estática y móvil, padre móvil con hijo Static, asignar SkyMap HDR/EXR, comprobar fondo sin luz ambiental, crear Sky Light enlazado, Sphere/Box Capture, región de importancia, Build All, guardar/reabrir y exportar. Comprobar que mover objetos Movable no reconstruye atlas y que cambiar movilidad estática invalida activos. CapturedScene debe probarse por separado. Conservar logs y diagnóstico, comparar benchmark S08 de seis fases/540 muestras y los tests de composición visual. No aplicar npm audit fix fuera de alcance. La segunda limpieza no se autoriza.

## Estado contractual

R01/R04 movilidad y frontera en fuente con QA CPU parcial; R02/R03 Build/presupuestos en fuente con QA gráfico pendiente; R05 nodos y consumidores ambientales en fuente, no acreditados gráficamente; R06 composición ambiental en fuente, composición óptica integral pendiente; R07 persistencia en fuente, no acreditada en nueva ruta; R08 paridad pendiente; R09 pruebas parciales, regresión GPU sin resolver. S08 R01–R08 y S07 R09 conservados. No se presenta esta entrega como culminación; S05 y S09 siguen abiertos. No se exige otro Gate.
