# CE-SCRIPTING-CA-002 — Internal Code Editor Priority and Runtime Boundary

Ratificado el 01/12/2026. Autorización literal: `Listo. CENTURY-ENGINE-SCRIPTING-S01-G001-CORR-001-INTEGRAL-QA-RECONCILIATION-AND-TYPED-API-COMPLETION autoriza comenzar`.

Entrada: `CENTURY_SCRIPTING_S01_G001_CORR001_RECOVERY_SOURCE_BASELINE.zip`, 6456 archivos, SHA-256 `b44c1efed5e88feb0ff1e1e17eddd92d76fad735a26537afa1079a2b469bdeea`. QA Windows dirigido 343/343 PASS, cuatro suites, sin diferencias en las fuentes cubiertas (SHA-256 `90c9d42ad16afe35da128634aa4ec6f5b36a0ea35c8f57880300a5f3fb84a527`).

## Disposiciones

1. Code es la autoridad editorial principal; conservar CodeMirror y la autoridad de recursos/persistencia existente.
2. VS Code externo queda en Queue: preservar integración, VSIX y regresiones existentes. Su activación/validación externa no condiciona el cierre activo.
3. Auditar transacciones, escritura, sincronización, documentos y extensiones de CodeMirror; reproducir pérdida de caracteres antes de atribuirle causa.
4. Corregir causas acreditadas; conservar cursor, selección, desplazamiento, Undo/Redo, completado, delimitadores, comentarios, persistencia y recuperación.
5. No crear almacenes de código, editores ni sincronizadores paralelos; conservar identidad del recurso y transacciones de CodeMirror.
6. Culminar capacidades públicas necesarias de 41 tipos nativos, con mecanismos reales del Runtime.
7. Culminar resolución contextual verificable, sin inferencias falsas.
8. Excluir Code, CodeMirror, IntelliSense, Inspector y VS Code del juego exportado.
9. Acreditar paridad de scripting/gameplay entre Play y juego exportado, sin Editor.
10. Medir latencia, generación, resolución, CPU, RAM, asignaciones y escalabilidad con muestras comparables; evitar trabajo innecesario por pulsación/frame.
11. Investigar CSP sin ocultar advertencias ni comprometer Scripting.
12. CA-001, 68 disposiciones y R80–R101 siguen vigentes salvo cambios explícitos de este Amendment.
13. Gate CORR-001 sigue activo con R16–R27: auditoría Code; integridad de caracteres; cursor/selección/scroll; completado/delimitadores/comentarios; Undo/Redo; sincronización; estado documental; persistencia/recuperación; IntelliSense; rendimiento; frontera Editor–Runtime; QA de entrada real Electron.
14. QA mediante catálogo y perfil `scripting-typed-node`, con unitarias, integración, regresión, Electron, build, Runtime exportado y rendimiento según alcance.
15. Aceptación: escritura continua íntegra, estado conservado, IntelliSense real, persistencia, estabilidad y rendimiento acreditados.
16. Entregables CHANGE acumulado, SOURCE_BASELINE, ledger seis hojas, inventario, SHA-256 y QA.
17. No cerrar con requisitos activos pendientes o verificación obligatoria sin acreditar. Obligaciones VS Code aplazadas identificadas en Ledger.
18. Viewport View Modes y consolidación general permanecen Queue.

## Gate activo

`CENTURY-ENGINE-SCRIPTING-S01-G001-CORR-001-INTEGRAL-QA-RECONCILIATION-AND-TYPED-API-COMPLETION`. El Amendment no crea otro Gate ni autoriza refactors ajenos. Preservar evidencia anterior y sus límites; no equiparar QA dirigido a cierre.
