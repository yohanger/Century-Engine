# CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S05-G001-CENTURY-RADIANCE-NATIVE-INTEGRATION

AUTORIZADO · ABIERTO · IMPLEMENTACIÓN INCOMPLETA. 29/11/2026. CR-CA-027 ratificado. Entrada: SOURCE_BASELINE de cierre S04, SHA-256 c24740306ca8569036571625e0639b1c81ad908dfcac6ef5084c98711b99c5ad. Host 0.26.13, Radiance 0.0.8-s07.2. S04 cerrado excepcionalmente mediante CR-CA-026; no transferencia automática de sus incidencias.

## Objetivo, alcance y aceptación

Integración directa y exclusiva por contribución óptica, preservando el Renderer WebGL2 y autoridades del host. Se incorporan normativamente (no se sustituyen ni renumeran) los requisitos, mecanismos, exclusiones, pruebas y criterios del Gate `vendor/century-radiance/docs/gates/CENTURY-RADIANCE-S09-G001-NATIVE-LIGHTING-INTEGRATION-AND-EDITORIAL-WORKFLOW.md`, incluidos los R01–R08 trasladados de S08 y la regresión S07 R09. Prevalecen los 40 puntos de CR-CA-027 y los contratos compatibles anteriores. No se restaura el antiguo sistema de iluminación, cielo, clima o WebGPU. No se crean playgrounds, proveedores paralelos, abstracciones de geometría virtualizada ni otro Renderer. El Inspector de Scene no vuelve a asumir World Settings. Los recursos construidos pertenecen a la escena/configuración de autoría; la ejecución no hornea implícitamente.

## Estado de ejecución y criterios no satisfechos

| ID original | Estado de esta intervención |
|---|---|
| S09-R01 | Parcial: ajuste del ciclo de vida de la sesión de inspección y sus fixtures; sin transferencia óptica. |
| S09-R02 | Pendiente: Build, transacción, cancelación y publicación. |
| S09-R03 | Pendiente: parámetros lumínicos efectivos de World Settings. |
| S09-R04 | Pendiente: propiedad de los emisores existentes, movilidades y sombras. |
| S09-R05 | Pendiente: nodos/capturas/volúmenes efectivos y sus Inspectores. |
| S09-R06 | Pendiente: compatibilidad PBR/GLSL, Lightmaps, ILC, Environment y composición única. |
| S09-R07 | Pendiente: activos construidos persistentes, exportación e invalidación. |
| S09-R08 | Pendiente: paridad gráfica y funcional; sesiones de inspección distinguen identidad de escena, no acredita aislamiento óptico. |
| S09-R09 | Parcial: auditoría, Node y CPU de entrada; QA real y obligaciones trasladadas sin completar. |
| S08-R01 | NO VERIFICADO: regresión GPU visual OFF, seis fases, 540 muestras, antes de optimizar. |
| S08-R02/R08 | Parcial: benchmark CPU existente en ocho configuraciones, sin optimización. |
| S08-R03–R07 | Pendientes: sombras, composición, SSR, presupuestos y estabilidad real. |

## Medios y evidencia

Auditoría y logs: `docs/qa/ARCH-REALIGNMENT-S05-G001-ENTRY/QA.md`. R01 requiere la fixture existente descrita en `vendor/century-radiance/docs/qa/S08-G001-BASELINE-QA.md`. Verificar manifiesto, fronteras, typecheck exacto, Node, WebGL normal y traza Intel/SwiftShader, visual 720 y gameplay 540; conservar los criterios históricos. Añadir fixtures de integración directa en el catálogo host cuando se implemente la transferencia; no sustituirlas por mocks. Comparar escenas, resoluciones y condiciones. Sin aprobación ni cierre hasta satisfacer requisitos y ratificación del titular.

## Autorización

Ratificación literal registrada en `CR-CA-027-CENTURY-RADIANCE-DEFINITIVE-NATIVE-INTEGRATION.md`. No se exige otra autorización para continuar el mismo alcance. Esta intervención no culmina S05 ni reduce su alcance.

## Continuación ratificada — 29/11/2026

Ratificación íntegra: `S05-G001-CONTINUATION-RATIFICATION.md`. Baseline recibido SHA-256 `4f70f9618244209b355a385e80dae40a7ce24382da93dd09592dc5797cfc3b44`. S09-R04: se amplía el contrato de descriptor para atenuación inversa lineal y cuadrática, alcance ilimitado explícito y clipping de sombras, incluyendo transporte Lightmass real. S09-R01: reconciliación explícita de geometrías y materiales por identidad estable durante la sesión y contenido, refits de transformación, eliminación de referencias. No equivale a registro de producción automático por fotograma ni a persistencia por activos. S09-R06: composición del host y adopción nativa siguen pendientes; no se retiran ni duplican proveedores. S09-R02–R03, R05, R07, R08 y aceptación integral R09 siguen pendientes. S08-R01 GPU previo a optimizar no acreditado. No se autoriza reducción ni transferencia de alcance. Bloqueo de dependencias exactas y QA gráfico; avance funcional parcial, no cierre. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-NATIVE-COMPATIBILITY/QA.md`.

## Ejecución local desde NATIVE_COMPATIBILITY

Baseline local cotejado con los 5.053 archivos del ZIP oficial. Se instalaron las dependencias contratadas en Windows. La fixture histórica de S08-R01 obtuvo 540 muestras GPU válidas en dos ensayos en Intel UHD 605. Persiste la diferencia de rendimiento frente a S06 rev4. La fixture de inspección del host corre en Electron tras corregir los argumentos del lanzador. Se añadieron el alcance global al Post Process Volume existente y comprobaciones focales en los adaptadores de luces, Lightmaps e ILC. La integración de producción, las pruebas de aceptación de la escena nativa y el cierre permanecen pendientes. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-LOCAL/QA.md`.

La continuación conecta Radiance al dibujo de Century Engine y a la operación editorial de Lightmaps. SceneGraph conserva los emisores. Renderer ejecuta la política de Radiance en WebGL2. El horneado publica un atlas en la escena que consume la ruta PBR del Editor y el Runtime lógico. Las comprobaciones nativas y los requisitos pendientes constan en `docs/qa/ARCH-REALIGNMENT-S05-G001-LOCAL/INTEGRACION.md`.

## CR-CA-028 — continuidad autorizada, 29/11/2026

Amendment ratificado: `CR-CA-028-NATIVE-MOBILITY-AND-OPTICAL-INTEGRATION-COMPLETION.md`. Entrada local de Codex: 5,357 archivos, SHA-256 `d3de818b89e0178996215fc4f1f456e8a5ed6472b7bec25cd038ed6d1d15a81e`. Conservados los contratos originales, historial y evidencias. La autoridad de movilidad pasa al nodo espacial; la recepción de iluminación precalculada no determina movilidad ni oclusión. Se incorporan rutas en fuente de SkyMap, Sky Light, Sphere/Box Reflection Capture y Lightmass Importance Volume, Build All y construcción ambiental y presupuestos de atlas/ILC. El registro y transporte CPU tienen cobertura focal; los adaptadores gráficos nuevos no están acreditados por compilación exacta ni Electron. Se preservan LookPipeline y sombras nativas mientras la sustitución no pueda verificarse; la composición visual y Shadow Manager de producción siguen pendientes. No se elimina ni traslada alcance. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-CR-CA-028/QA.md`. S05/S09 abiertos; segunda limpieza bloqueada.

## Continuidad: simplificación del Inspector (29/11/2026)

Ratificación adicional `S05-G001-INSPECTOR-SIMPLIFICATION-RATIFICATION.md` y evidencia `docs/qa/ARCH-REALIGNMENT-S05-G001-INSPECTOR/QA.md`. La intervención retira controles generales del Inspector y sustituye el criterio espacial antiguo por Mobility; no cambia el alcance óptico contratado, no abre otro Gate ni constituye aprobación o cierre. QA local de CR-CA-028 conservado y nueva revisión pendiente de ejecución gráfica.

## Continuidad: Build y robustez del QA Electron (29/11/2026)

Ratificación: `S05-G001-BUILD-AND-ELECTRON-QA-RATIFICATION.md`. Se reconoce la aprobación funcional manual del Inspector, las suites locales 49/49 y 48/48, los builds locales y el inicio compilado reportado. Se conserva el fallo automatizado de confirmación X, el defecto de visibilidad de Build y la cancelación de Radiance Integration Electron. Se modifica la presentación de Build reutilizando el panel flotante de Snap y se refuerza el runner existente sin reducir aserciones. La revisión gráfica nueva permanece NO VERIFICADA. No se cambia la autoridad de iluminación, ni se cierra S05/S09, ni se trasladan requisitos. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-BUILD-QA/QA.md`.

## Continuidad: transporte HTTP y ciclo de vida de QA (29/11/2026)

Ratificación: `S05-G001-QA-TRANSPORT-RATIFICATION.md`. BUILD_QA: tres TIMEOUT locales antes de ejecutar las fixtures y 17/17 Node PASS. Se sustituye la detección de disponibilidad basada en consola y transformación HTML por un endpoint de identidad exclusivo de QA; se incorporan presupuestos por etapa y evidencia de transporte/proceso/limpieza. Se conservan byte a byte las tres fixtures y sus mínimos de aceptación. 38/38 pruebas de diagnóstico y transporte real en Node; QA Electron y builds bloqueados en entorno de trabajo. No se acredita la revisión gráfica en Windows ni Linux. S05/S09 abiertos; el catálogo no se modifica. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-QA-TRANSPORT/QA.md`.

## Continuidad: responsividad del Inspector (29/11/2026)

Ratificación: `S05-G001-INSPECTOR-RESPONSIVE-RATIFICATION.md`. QA_TRANSPORT local Windows: 38/38 diagnóstico, 20/20 Build/Snap, 38/38 Radiance, Inspector 17/19 (1 FAIL por desbordamiento estrecho, 1 no ejecutada); 0 TIMEOUT. La fila de acciones del Inspector individual reproduce el desbordamiento en Chromium con el CSS y tipografía originales; se corrige la distribución usando la consulta de contenedor existente. Las 19 comprobaciones se conservan y la responsividad se exige también en selección múltiple. No se cambia el runner, no se acredita todavía el QA Electron de la nueva revisión. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-INSPECTOR-RESPONSIVE/QA.md`. S05/S09 abiertos, catálogo pendiente de autorización posterior.

## Continuación de composición óptica (29/11/2026)

Ratificación adicional `S05-G001-OPTICAL-COMPOSITION-RATIFICATION.md`. Entrada INSPECTOR_RESPONSIVE, SHA-256 `67dc92e6480873f83b74e8c0033bcc1747d44a40fec54e94e32be16e076f0725`. Composición HDR prestada, gradación y selección de tone mapping en el adaptador de Radiance; preservación de los efectos independientes. QA de contenido de fuentes y corrección residual de MaterialShader. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-OPTICAL-COMPOSITION/QA.md` para mecanismos, resultados, decisiones, compatibilidad y pendientes. Autoridad de sombras/AO, validación óptica, recursos, presupuestos, benchmarks y demás obligaciones permanecen abiertas. No se considera integración definitiva ni se autoriza cierre. No se traslada alcance.

## CR-CA-029 — autoridad óptica completa (29/11/2026)

Ratificación: `CR-CA-029-CENTURY-RADIANCE-COMPLETE-OPTICAL-AUTHORITY.md`. Entrada OPTICAL_COMPOSITION y evidencia local 119/119 con builds satisfactorios y advertencias conservadas. Se conecta Shadow Manager al dibujo prestado, al contexto de observación y a capturas HDR; se retira GTAO activo y se integra el prepass/consumo PBR del AO de Radiance. La planificación, resolución y prioridad pertenecen a Radiance, Three ejecuta. Se conservan las obligaciones CR-CA-027/028, S07–S09 y QA; no se acredita equivalencia gráfica, rendimiento, compilación exacta ni cierre. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-CR-CA-029/QA.md`.

## Continuación CR-CA-029 — aislamiento de helpers en AO

QA local de CR-CA-029: manifiesto, typecheck, 144 Node, 39 transporte, 20 Build/Snap, 19 Inspector y ambos builds satisfactorios; Radiance Electron falla al actualizar RectAreaLightHelper en el prepass de AO. Se corrige la exclusión de ramas y materiales no elegibles en el adaptador existente sin cambiar proveedor. La fixture exige 49 comprobaciones (48 originales conservadas y una nueva). QA gráfico de la corrección no ejecutado por dependencias ausentes; no se acredita cierre. Evidencias: `docs/qa/ARCH-REALIGNMENT-S05-G001-CR-CA-029-AO-HELPERS/QA.md`. Contratos y obligaciones sin cambios.

## Continuación de autoridad de sombras y culminación integral

Ratificación `S05-G001-FINAL-AUTHORITY-RATIFICATION.md`. Entrada AO_HELPERS; QA local 49/49 gráfico, 144/144 núcleo, compilaciones satisfactorias, typecheck FAIL y defecto manual de sombras. Proyección, sesgos y filtro pasan a la misma ruta del adaptador de Radiance para emisores propios, prestados y capturas. Se preservan solicitudes de scripting y Timeline. No se acredita equivalencia visual ni culminación; permanecen obligaciones de CR-CA-027/028/029 y S07–S09. Ver `docs/qa/ARCH-REALIGNMENT-S05-G001-SHADOW-AUTHORITY/QA.md`.


## Cierre excepcional vigente — CR-CA-030-S05-S09-EXCEPTIONAL-CLOSURE

El titular aprueba la implementación actual y el QA focal. **APROBADO · CERRADO EXCEPCIONALMENTE**. Los estados abiertos anteriores son históricos. Requisitos pendientes conservados, sin transferencia automática ni acreditación artificial; nuevas ampliaciones suspendidas. Autoridad: `docs/architecture/CR-CA-030-S05-S09-EXCEPTIONAL-CLOSURE.md` (ruta raíz del host); evidencia `docs/qa/ARCH-REALIGNMENT-S05-G001-CLOSURE/QA.md`. Segunda limpieza habilitada para auditoría/propuesta, no código. S10 no autorizado.
