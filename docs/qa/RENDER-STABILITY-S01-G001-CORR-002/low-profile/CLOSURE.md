# Cierre específico — PSX, Selection Highlight y CE-RENDER-CA-002

Gate: CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY.
Alcance: cierre documental específico, no cierre del objetivo 07 completo ni de CORR-002.

## Ratificación del usuario

Ratifico mi aprobación de las correcciones de integridad cromática de PSX y Selection Highlight, así como del Amendment `CE-RENDER-CA-002-LOW-PROFILE-CAPABILITY-CONSISTENCY`.

Ratifico las evidencias obtenidas:

- Compilación Editor y Runtime: PASS.
- PSX y Selection Highlight: 22/22 PASS.
- Play Render — Intel: 28/28 PASS.
- Play Render — SwiftShader: 28/28 PASS.
- Cero pruebas fallidas, omitidas, canceladas o bloqueadas en esta ejecución.

Autorizo su cierre documental específico, la consolidación de evidencias y la actualización del Ledger.

Ratifico la conservación de las obligaciones restantes de CORR-002, sin trasladarlas ni eliminarlas unilateralmente.

Este cierre no autoriza nuevas implementaciones.

## Evidencias y estado

Ejecución local: 30/11/2026, 21:48–21:51 (UTC-04); informe original conserva marcas UTC del 01/12/2026. Windows, Node v26.13.1. 4/4 suites PASS, 22/22 casos Node, 28/28 comprobaciones de fixture por backend, compilación Editor y Runtime PASS. Los wrappers Electron son casos separados de sus comprobaciones internas. No se suman como requisitos únicos.
Intel UHD Graphics 605 ANGLE D3D11 y SwiftShader ANGLE Vulkan acreditados explícitamente por consola.
Inventario QA: 1747 archivos; SHA-256 f61ca04f986a06ac4acb568ba90215bb188aa775319f6f4242deb4164f29d4d4. Coincide con low-profile/environment-summary.json del baseline; sourceDifferences vacío. No acredita identidad de archivos fuera del inventario.
El informe y consola originales se conservan sin modificación.
La evidencia anterior de integridad cromática (0 píxeles fuera de la región de resaltado alterados y 0 píxeles residuales en tres perfiles por backend) y las regresiones World 37/37 y Radiance 71/71 en ambos backends se conservan; no se atribuyen a la última ejecución selectiva.
CA-002: PASS para ausencia de gradación efectiva en Bajo, etiqueta, desactivación de controles y conservación de valores, Tone Mapping y exposición accesibles, restitución de gradación en Medio/Alto.

## Límites y continuidad

- Se cierran RS-C2-PSX-OUTLINE y RS-C2-LOW-PROFILE en su alcance aprobado. No se cierran los objetivos 02–10 globalmente. Objetivo 01 conserva su cierre anterior.
- La regresión dirigida RS-C2-TARGETED-REGRESSION queda acreditada con evidencia sucesiva, no constituye autorización de cierre adicional.
- Se mantienen advertencia CSP (presente en ambos runners Electron), X4122 histórica, 16 fallos/2 omisiones históricos Outline, 6 fallos históricos ViewBar, 4 fallos Materiales, cobertura restante de cancelación, disponibilidad, paridad óptica, puntero físico, distribución y mediciones comparativas CPU/GPU/RAM/VRAM. No se modifican ni trasladan requisitos.
- No se modifica código, tests, scripts, configuraciones, dependencias ni contratos históricos. Se añade este cierre, evidencia original y Ledger actualizado. No se requieren nuevas pruebas por estos cambios documentales.
- Los estados de ROADMAP/GATES previos se preservan como historial; los estados vigentes de BACKLOG/TRACEABILITY y DEPENDENCIES se reconcilian de forma acotada. EVIDENCE registra resultados posteriores.
