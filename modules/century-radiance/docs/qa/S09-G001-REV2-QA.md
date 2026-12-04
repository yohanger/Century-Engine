# S09 — Revisión 2: compatibilidad del helper rectangular

## Evidencia y causa

REV1: 506/506 manifiesto, 7/7 integración Node, tsc vendor y compilaciones Vite Editor/Runtime locales PASS. Editor iniciado y proyecto creado según usuario y captura; no acredita el proveedor óptico nuevo. Electron 44.5.1 --version PASS; dos suites distintas terminan sin marcador, 0xFFFFFFFF y sin salida. Causa Electron NO VERIFICADA. Fixture navegador falla antes de los 12 checks al crear RectAreaLight. Registro en evidence/S09-G001-REV2.

Se cotejó light.js con source_baseline29.zip: mismas tres llamadas a areaFrame.update. API upstream r186 https://github.com/mrdoob/three.js/blob/r186/examples/jsm/helpers/RectAreaLightHelper.js implementa updateMatrixWorld, no update; dimensiones derivadas del emisor, helper hijo de la luz. La excepción del navegador coincide con esa incompatibilidad preexistente. Dependencia exacta local no disponible aquí. No demuestra que esta sea la causa de la terminación Electron.

## Cambio limitado

Dentro de S09-R04, S09-R09 y CR-CA-020: eliminar llamadas a método inexistente en sincronización y canales animados de ancho y alto. Mantener la actualización de matrices nativa, sin nuevos helpers, sin cambios en emisor, energía, orientación, visibilidad, propiedad, serialización ni recursos. Se conserva el fixture de integración con sus doce comprobaciones. Pruebas históricas de fuente se corrigen para rechazar API obsoleta. La aserción previa de energía fallaba ya en REV1, por referirse a una expresión que no existe; se sustituye por comprobación de la ruta syncLightEnergy existente y una aserción dinámica de la energía. Prueba real amplía dimensiones de matriz, apply/restore de animación y conservación de datos autorales. No cambiar algoritmo de iluminación ni optimizar antes de R01. Sin nuevas dependencias, versiones intactas. No cambios locales no publicados verificados.

## QA independiente

Sintaxis de tres archivos PASS. test-three-s02.mjs: 8 PASS, 1 SKIP (Three no instalado); REV1 7 PASS, 1 FAIL (regex energía), 1 SKIP. test-editor-ux-s01-g003.mjs: 13/13 PASS. Prueba de instancia real, navegador, Electron y compilación de REV2 pendientes. No afirmar que la excepción se resuelve en ejecución hasta QA local. No transferir autoridad ni cerrar S09. R01–R08 heredados vigentes.

## QA local

Desde raíz: node --test scripts/test-three-s02.mjs scripts/test-editor-ux-s01-g003.mjs; npm run dev -- --host 127.0.0.1 --port 44379 --strictPort; abrir http://127.0.0.1:44379/scripts/fixtures/editor/radiance-integration.html y obtener JSON. Verificar 12 checks y pass=true; luego evaluar Electron por separado. No repetir compilaciones REV1 para diagnosticar esta incidencia.
