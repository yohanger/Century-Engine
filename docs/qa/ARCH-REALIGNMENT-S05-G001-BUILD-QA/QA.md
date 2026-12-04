# S05-G001 — Corrección Build y runner Electron

Fecha: 29/11/2026. Gate autorizado y abierto. Ratificación: `docs/architecture/S05-G001-BUILD-AND-ELECTRON-QA-RATIFICATION.md`.

## Entrada y límites

`CENTURY_ENGINE_ARCH_REALIGNMENT_S05_G001_INSPECTOR_SOURCE_BASELINE.zip`: 5.224 archivos; CRC PASS; SHA-256 `c01c760a223e814041a2c85ded91ba860e3837d0e7750752d2d88622cd384074`. Los hashes de los tres entregables anteriores coinciden con su archivo SHA-256. Se extrajo una copia limpia y se contrastó el workspace anterior (0 discrepancias de contenido). No se dispone del árbol local de Windows ni se acredita igualdad de sus bytes con el ZIP. No se modifican dependencias ni licencias, ni se opera Git. Referencia UE 4.1 SHA-256 `e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df`, consulta de `LevelEditorToolBar.cpp` (AddComboButton de Build y GenerateBuildMenuContent, líneas 93–97 y 144–178); no se incorpora código propietario.

## QA local recibido de la revisión de entrada

`local-inspector-build.txt`, Windows, Node 26.13.1 en evidencia previa. Occlusion Bake Bounds Integrity 49/49 PASS; Multi Inspector Universal Occlusion 48/48 PASS; Inspector Electron FAIL en comprobación 4 de confirmación de X; Radiance Integration Electron CANCELADO por interrupción manual (no FAIL funcional). Editor 939 módulos y 1m17s; Runtime 443 módulos y 24.63s: builds PASS. Primer `npm run electron` advierte build anterior; después de reconstruir, usuario confirma funcionamiento de `npm run electron`. Aprobación manual del Inspector expresa. Defecto visual Build reportado. CSP insegura en dev registrada en stderr, no se silencia ni se declara cero advertencias. Estas evidencias no acreditan la revisión nueva.

## Auditoría y mecanismo

- Build dentro de `.side` con `overflow-x:auto;overflow-y:hidden`: `position:absolute` queda recortado por el contenedor. No basta elevar z-index. Snap ya utilizaba Teleport/fixed. Se extrae su ciclo de vida y posicionamiento compartido en `src/components/toolbar-popup.js`, consumido por ambos controles. Se mide el panel y el área visible del disparador, ajusta arriba/abajo y horizontalmente, permite scroll interno, reposiciona por scroll/resize/ResizeObserver mientras abierto y cierra si el disparador deja de ser válido. Clic externo/Escape y restauración de foco. `Toolbar.vue` conserva los tres modos de Build, calidad, información y cancelación. Sin cambios en el controlador de construcción ni Radiance.
- Confirmación numérica: la raíz del fallo previo no está demostrada. Se mantienen NumberField/Vec3Field, edición e historial de producción. La fixture anterior usaba foco programático + input sintético + blur, sin foco efectivo de ventana. Ahora solicita foco efectivo y usa las teclas CDP nativas para seleccionar/escribir 2.5, confirmar por Tab, comprobar YZ, Undo y Redo, introducir 3.5, confirmar por Enter, comprobar una sola operación de historial. Se conservan las demás comprobaciones, ampliadas a 19. Se registran posición real, foco, valor del DOM e historial de eventos. No se repite el gesto en caso de fallo.
- Runner existente: resultados PASS exigen código de salida cero, un marcador inequívoco, resultado íntegro y mínimo de comprobaciones sin fallos declarados. Clasifica ENVIRONMENT, TIMEOUT, CANCELLED y FAIL; conserva logs y etapas; respeta contrato del runner nativo de docking especializado sin imponerle un campo no contratado. Se limita tiempo de arranque y ejecución, se solicita foco verificable solo cuando se requiere, se aísla el perfil de BrowserWindow, se espera el cierre del servidor, se utiliza `t.signal` en los tests focales. Ctrl+C abrupto del proceso padre puede impedir la publicación de informes; no se afirma resolver esa situación sin QA local. El mecanismo de entrada CDP acredita entrada nativa de Chromium en Electron, no puntero físico del sistema operativo. En fixtures focales `stableFixture:true` desactiva HMR en su servidor de QA y detecta modificación de fuentes / recarga; un cambio durante QA no produce PASS. Desarrollo normal y build de producción mantienen configuración previa.
- Fixture Build: Toolbar Vue productiva, hit-test, clics CDP, Escape, scroll, BrowserWindow.setContentSize, dimensiones 1000x650 → 520x340 → 1000x650, estados Play, acciones Build y Snap, calidad y World Settings. 20 comprobaciones requeridas. La frontera de Radiance está instrumentada únicamente en la fixture para observar el modo llamado por el coordinador real; no demuestra cálculo lumínico, no sustituye las 38 comprobaciones de integración gráfica. Calidad usa evento change DOM, no acredita apertura nativa del select del SO.

## QA del entorno de trabajo (Linux, Node 22.16.0, npm 10.9.2)

| Verificación | Resultado | Evidencia |
|---|---|---|
| Runner/diagnóstico y commit numérico | 33/33 PASS | runner-numeric.txt |
| Regresión comparada de seis archivos Node (incluye el grupo anterior) | Entrada 67 PASS / 9 FAIL de 76; actual 73 PASS / 9 FAIL de 82; mismos fallos por nombre | focal-baseline.txt, focal.txt |
| Occlusion Bake Bounds Integrity | 49/49 PASS | occlusion.txt |
| Multi Inspector Universal Occlusion | 38 PASS, 1 archivo no ejecutado por falta de Three.js (Node lo informa como FAIL del archivo). No equivale a las 48 comprobaciones locales de entrada. | multi.txt |
| Sintaxis JS de archivos modificados / bloques Vue y HTML | 14 comprobaciones PASS (no compilación Vue) | syntax.txt |
| Dependencias exactas host | BLOQUEADO: npm ci offline ENOTCACHED zip-stream@4.1.1; DNS del registro sin resolución | install.txt |
| Build Editor/Runtime | BLOQUEADO: Vite no instalado | build.txt |
| Build/Snap Electron (20 checks) | NO VERIFICADO: ENVIRONMENT, Vite ausente | toolbar-build-popup-electron.txt |
| Inspector Electron (19 checks) | NO VERIFICADO: ENVIRONMENT, Vite ausente | node-inspector-professional-ux-electron.txt |
| Radiance Electron (38 checks) | NO VERIFICADO: ENVIRONMENT, Vite ausente | radiance-integration-electron.txt |
| GPU y rendimiento | Sin acceso físico / sin cambios ópticos / NO VERIFICADO | CR-CA-028 y requisitos históricos vigentes |

Los nueve fallos comparados existen en la entrada exacta; no se declaran corregidos ni se trasladan. El valor de foco/confirmación de X y la interacción efectiva del menú solo pueden acreditarse con la fixture real en entorno adecuado. No se modifica ningún test de transporte, render o QA de Radiance; no se modifican NumberField, Vec3Field ni historial. No se introducen reintentos de gestos ni silenciamiento de errores.

## Validación local obligatoria (CMD Windows)

Desde la raíz del SOURCE_BASELINE limpio. Si se aplica CHANGE, comprobar entrada exacta y preservar los cambios locales; no mezclar con revisiones anteriores. En carpeta nueva ejecutar `npm ci` y `cd vendor\century-radiance`, `npm ci`, `cd ..\..`. Ejecutar secuencialmente, sin otro servidor de Vite ni cambios de fuente durante el QA:

```bat
set LF_QA_REPORT_DIR=%CD%\qa-reports
npm run test:suite -- scene-fixture-diagnostics
npm run test:suite -- toolbar-build-popup-electron
npm run test:suite -- node-inspector-professional-ux-electron
npm run test:suite -- radiance-integration-electron
npm run test:suite -- occlusion-bake-bounds-integrity
npm run test:suite -- multi-inspector-universal-occlusion
npm run build
npm run electron
```

Aceptar solo con 20/20, 19/19, 38/38 verificaciones gráficas respectivas y resultados sin errores propios, más compilación y QA manual: abrir Build, comprobar todas las acciones visibles por encima del Viewport, cerrar con clic externo/Escape, desplazar/redimensionar barra, abrir Snap; comprobar X por Enter y clic fuera, Undo/Redo. Repetir los runners afectados en Linux si está disponible. Conservar los informes JSON y stderr completos. Cualquier FAIL requiere diagnóstico, no una aprobación automática por funcionamiento manual.

Estado: corrección implementada en fuente; QA gráfico local de esta revisión pendiente. Aprobación y cierre de la corrección no acreditados. S05 y S09 permanecen abiertos; no se relajan CR-CA-027, CR-CA-028 ni los requisitos de rendimiento.
