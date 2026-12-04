# S05-G001 — Integración de composición óptica sobre el Renderer nativo

29/11/2026. Entrada INSPECTOR_RESPONSIVE: 5.281 archivos, CRC y SHA-256 `67dc92e6480873f83b74e8c0033bcc1747d44a40fec54e94e32be16e076f0725` PASS. UE4.1 privada, hash `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`, consultada como referencia de responsabilidades, sin incorporar fuentes propietarias. No se acredita igualdad del árbol Windows. Ratificación íntegra y alcance conservados; CR-CA-027/028 vigentes. NO CIERRE.

## Evidencia local de entrada

38/38 transporte; 19/19 Inspector con PASS final en segunda ejecución. Build/Snap y Radiance presentan 20/20 y 38/38 comprobaciones internas, pero resultado global ENVIRONMENT por notificaciones de cambios de archivos. No se dispone de hashes del momento ni se conoce el proceso que produjo esas notificaciones. El selector de MaterialShader ocupaba 293 px a un ancho útil de 226 px, no detectado por la aserción general. Intel UHD 605: SkyMap modifica píxeles, Sky Light y capturas se registran, Build All publica recursos. No equivale a paridad ni autoridad completa. Advertencias X4000, X4122 y captura de ratón, CSP dev preservadas en logs. No nueva medición ni compilación local de salida.

## Implementación

- ThreeVisualAdapter añade `composeHDR`: entrada y salida prestadas del EffectComposer, mismo tamaño sin alias. Comparte las operaciones de exposición, umbral, blur y salida; no vuelve a rasterizar escena ni posee buffers HDR del host. Bloom usa dos targets 1/4 por eje y autoexposición dos de 1x1; se preservan controles del host (key, rango EV, velocidades, radio y exposición manual); no se promete equivalencia perceptual con UnrealBloomPass. El renderer mantiene OutputPass como ejecución de tone mapping y color space. El modo standalone conserva el contrato, pero la regresión de navegador no ha sido ejecutada. Se conserva el código anterior en el historial y `autoexposure.js`; la ruta de producción en esta revisión usa el adaptador sin dos proveedores simultáneos. La sustitución aún no está acreditada, de modo que no es retirada contractual definitiva.
- RadianceSceneSession posee la instancia visual por mundo/renderer; reset, release y dispose. El pase del host presta targets, consume configuración efectiva, y conserva los efectos independientes. GLSL de gradación de pantalla (ruedas, balance de blancos, hue, tintes, saturación, vibrance, contraste) trasladado al contrato del adaptador; LUT, grano, viñeta y aberración conservados. Selector de tone mapping reside en el adaptador, ejecución Three.js. Post Process Volume existente consume peso espacial compartido y mezcla perfiles; su configuración efectiva alimenta el nuevo pase. No se acredita mezcla integral de todos los volúmenes y paridad temporal.
- Lighting Info expone diagnóstico real de la sesión mediante panel World Settings existente; refresh explícito y al cambio de escena/editor/construcción, no polling por frame.
- Integridad QA: SHA-256 por archivo en lugar de invalidar por cualquier evento del watcher. Comparación de inventarios al principio y al final; diferencias reales durante eventos siguen invalidando. Se registran eventos de contenido idéntico y diferencias reales. No se acredita que todas las notificaciones Windows anteriores fueran metadatos. El watcher no garantiza detectar una modificación transitoria y revertida si el SO coalesce ambas notificaciones. Conservación de runner por etapas y aserciones.
- MaterialShader adapta el flex del receptor de recurso y del select, sin ocultar overflow. Fixture exige que la lista de desbordamientos esté vacía tanto individual como múltiple. CSS aislado Chromium con 206 px útiles: 112 px de overflow → 0; no Vue real.
- Fixtures gráficas ampliadas: 38 comprobaciones históricas de Radiance host + 3 nuevas (exposición HDR prestada, bloom targets propios, liberación al desactivar); 4 nuevas del adaptador en navegador (adaptación, reutilización, alias, disposición). La fixture histórica de Show Flags consulta el nuevo pase, conservando aserciones de la misma escena. No se modifican los 20 checks Build ni los 19 del Inspector salvo reforzar estos últimos.

## QA de salida

Node 22.16.0: 141/141 vendor (núcleo compilado con TS global 5.8.3, no 5.9.3 exacto), 15/15 host, 39/39 transporte, 49/49 oclusión. Fronteras vendor y manifiesto 526/526 PASS. Compilación exacta host y browser bloqueada: npm ci offline ENOTCACHED zip-stream@4.1.1 y vite@6.4.6; resolución DNS fallida en entorno previo. Typecheck browser falla por vite/client ausente, no se acredita tipo de adaptador. `transpileModule` solo comprueba sintaxis TS. Build host Vite no disponible. Tres informes Electron ENVIRONMENT antes de ejecutar fixtures. Chromium instalado tampoco pudo crear contexto WebGL2 HDR (incluso SwiftShader); no se acredita compilación GLSL ni render real del nuevo adaptador. No GPU física, no FPS/optimización acreditados. Se conservan resultados históricos y no se declaran corregidos fallos ajenos. Costes estimados: 2*ceil(w/4)*ceil(h/4)*8 bytes para Bloom + 16 bytes para exposición (sin overhead de driver); 3 pases bloom, 1 medición AE y 1 salida conjunta; el host conserva HDR, depth y OutputPass. No benchmark comparable de calidad/coste de esta implementación.

## Requisitos restantes (no se eliminan ni trasladan)

- S09-R01/R04: ShadowManager de producción incompleto. El host conserva el comportamiento de sombras nativas; aplicar `sync()` directamente cambiaría resoluciones, mapas nativos y denegaría emisores según presupuestos del módulo. Debe resolverse adopción sin degradar geometría dinámica, máscaras y calidad. AO de Radiance no admite todos los hooks PBR del host, deformación, PSX, alpha y layouts; GTAO permanece activo para no perder contribuciones sin QA. S09-R06 parcial; la ruta HDR nueva no se considera aceptada. Persisten requisitos de Specular Occlusion, mezcla óptica integral y equivalencia/paridad.
- S09-R02/R03: Lighting Info ampliado; builds independientes de mapas/ILC/capturas y todos los presupuestos/controles globales no están completos. S09-R05: nodos en fuente y evidencia local focal; catálogo nuevo requiere auditoría/autorización separada. S09-R07/08: validar reimportación/exportación de todos recursos ambientales, aislamiento y paridad óptica integral. S09-R09/S08 R01–08: GPU de referencia histórica, no nueva comparable; resolver regresión, evaluar sombras avanzadas y SSR (condicionados), presupuestos y estabilidad prolongada, 540/720 muestras, QA Intel/SwiftShader/Windows/Linux. Advertencias propias, fallos aplicables y fuente estable deben acreditarse. No se traslada alcance.

## QA local de esta revisión

En CMD, cerrar Editor y Vite, usar SOURCE_BASELINE completo o aplicar CHANGE sobre INSPECTOR_RESPONSIVE exacto después de comparar hashes y preservar cambios locales. `npm ci` en raíz y vendor según lockfile. No actualizar versiones. Ejecutar:

```bat
cd vendor\century-radiance
npm run verify:manifest
npm run verify:imports
npm run typecheck
npm test
npm run qa:webgl
cd ..\..
set LF_QA_REPORT_DIR=%CD%\qa-reports
npm run test:suite -- scene-fixture-diagnostics
npm run test:suite -- toolbar-build-popup-electron
npm run test:suite -- node-inspector-professional-ux-electron
npm run test:suite -- radiance-integration-electron
npm run build
npm run electron
```

Objetivos focales 39+20+19+41=119 checks, sin ENVIRONMENT y sin regresiones; WebGL del vendor con todas las comprobaciones (incluye las 4 nuevas). Validar escena realista con AE y bloom, Show Flags, transición de Post Process Volume, Build, carga y Play/Runtime, no confundir con cierre. Para QA completo seguir criterios históricos S07/S08/S09 (incluidos GPU y estabilidad), que no quedan satisfechos por estas pruebas. S05 y S09 abiertos; segunda limpieza bloqueada.
