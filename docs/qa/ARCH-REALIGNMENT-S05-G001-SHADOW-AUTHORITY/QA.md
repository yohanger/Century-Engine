# S05-G001 — Shadow Authority — revisión parcial

## Entrada y autoridad

- AO_HELPERS, 5361 archivos, CRC PASS, SHA-256 `024e01ccfa9be91c984cacdb52656bb2ab6566edfbea9474844efcd85dbe3b3c`.
- UE 4.1 de referencia, SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`. DirectionalLightComponent.h y ShadowSetup.cpp: cobertura/cascadas, resolución, coste, mezcla. No se copia código ni se cambia licencia.
- CR-CA-027/028/029 y ratificación de 39 disposiciones. Gate autorizado y abierto; no hay cierre ni traslado.
- QA local de entrada: 49/49 Electron, 144/144 núcleo, 526 manifiesto, Editor y Runtime compilados. Typecheck FAIL: 62 errores tras instalar solamente raíz, resolución de three sin declaraciones. El package/lock de Radiance declara @types/three 0.186.0. Instalación exacta del módulo requerida. Equivalencia completa del árbol local no verificada. npm audit de raíz: 21 vulnerabilidades reportadas; no se cambia lock ni se ejecuta audit fix.
- Defecto manual de sombras en intersección: cortes claros y granulado, sin atribuir el problema a caras no iluminadas. Capturas y log conservados.

## Diagnóstico e implementación

Hecho: el adaptador omitía proyección y sesgos al aplicar descriptores a emisores prestados. El snapshot leía valores derivados del objeto Three, y el host configuraba cámaras, sesgos y filtro. En playground, la cámara y los sesgos se aplicaban desde Radiance. Se unifica applyShadowProjection para propios, prestados, observadores y capturas HDR. Se conserva pose y energía de los emisores prestados, y se restaura el estado prestado al liberar. El host entrega solicitudes normalizadas y estados de Timeline y gameplay, no parámetros extraídos de la cámara de sombras. El flag runtime se limpia al salir de Play; no se cambia el dato autoral. Se conserva el presupuesto del planificador y no se añaden mapas ni rasterización de escena para esta intervención.

Decisión de implementación: valores implícitos compartidos de extensión 9 m (antes 60), bias -0.00015 (antes -0.0004), normal bias .02 (antes .04). Se conservan valores explícitos de escena. La cobertura direccional implícita pasa de 120 a 18 m; a 512, texel .234375 a .03515625 m. Las luces locales sin rango también tienen clipping de sombras acotado por la solicitud implícita. Puede requerir ajustar cobertura explícita para escenas grandes; no se acredita la decisión como mejora global. PCFShadowMap se selecciona en Radiance; PCFSoftShadowMap está obsoleto en WebGL desde r182 (https://github.com/mrdoob/three.js/wiki/Migration-Guide). No se añade proveedor paralelo ni CSM. La causa completa de los cortes blancos, efecto de AO y equivalencia visual requieren reproducción gráfica controlada. No se declara resuelto el síntoma visual.

## QA de esta revisión

- Core compilado con TypeScript global 5.8.3, no el 5.9.3 del lock. 144/144 Node PASS.
- Host: 17/17, referencias de gameplay 15/15, transporte 39/39, oclusión 49/49. Total focal 264/264. No sustituye QA gráfico.
- Timeline comparativo: entrada 21 PASS / 7 FAIL; actual 22 PASS / 7 FAIL. Se preservan las seis comprobaciones históricas fallidas de canales/volumetría y el fallo de fixture integral (mock THREE.Color). No se acredita suite integral de Timeline.
- Manifiesto 527/527 y fronteras de módulo PASS.
- Fixture host: 49 anteriores + cinco de proyección/direccional/intersección/estabilidad/retorno, 54 requeridas. Fixture Lighting.browser conserva comprobaciones y añade equivalencia propios/prestados en escena de intersección. NO VERIFICADAS.
- Instalación exacta offline: host zip-stream@4.1.1 ENOTCACHED, vendor vite@6.4.6 ENOTCACHED. Typecheck browser TS2688 vite/client; builds exactos bloqueados (Vite ausente), Electron no ejecuta escena. No GPU física. No nuevos benchmarks, no mejora de rendimiento acreditada.

## Rendimiento y alcance restante

La corrección conserva número y resolución de targets planificados. Mayor precisión teórica no equivale a reducción de GPU. El rastreo conservador de casters sigue con coste por geometría/material y posibles invalidaciones por deformación. CSM distribuye cobertura pero añade vistas/rasterización y transiciones; su coste no está acreditado en UHD605. SSR exige buffers de pantalla, control de visibilidad y cobertura, composición con reflection captures y evaluación de calidad/coste. Las dos evaluaciones quedan abiertas, no se toma decisión de exclusión. S08-R01 requiere comparar las 540 muestras de referencia bajo condiciones equivalentes y S08-R02–R08 siguen vigentes. No se acredita la regresión de S07 ni paridad integral.

Auditoría residual: mezcla óptica de volúmenes todavía incluye lerp del host; los recursos ambientales ya tienen importación/exportación, pero la totalidad de persistencia, invalidación selectiva y paridad aún no está acreditada. Build conserva modos all/lighting/environment sin todas las operaciones independientes contratadas. Reflection Environment/Specular Occlusion, Post Process Volume, World Settings, exposición editorial y recursos deben culminarse y probarse; QA gráfico, rendimiento, advertencias y catálogo (autorización específica pendiente) no se consideran cerrados. CR-CA-027/028/029 y todos los requisitos históricos permanecen obligatorios. Esta revisión no satisface la culminación integral solicitada.

## Ejecución local

Instalar dependencias del vendor según lock (`cd vendor\century-radiance`, `npm ci`, `npm run verify:manifest`, `npm run typecheck`, `npm test`, `npm run qa:webgl`). Desde raíz `npm run test:suite -- radiance-integration-electron` (54 comprobaciones), `npm run build`. Reproducir manualmente la intersección con luces y materiales equivalentes, comparar con la fixture Lighting.browser y aislar AO manteniendo parámetros idénticos. Medir los escenarios históricos de S08 en GPU física. No aprobar por una captura ni por la existencia de la API.

## Ledger

Se parte del ledger externo AO_HELPERS, más reciente que su copia interna, y se publica la misma revisión en ambos lugares sin eliminar historial. Se añaden trazas y estados sin sustituir las filas previas. Los bloqueos son explícitos; S05 y S09 abiertos y limpieza bloqueada.
