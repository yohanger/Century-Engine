# CORR-001 / CA-002 — Evidencia de continuidad de Code

Fecha: 01/12/2026 (hora local del proyecto). Estado: implementación parcial, Gate abierto. La autorización y alcance constan en CE-SCRIPTING-CA-002. El baseline de 6456 archivos fue cotejado íntegramente con su inventario antes de editar. QA Windows aprobado: 343/343, cuatro suites, fuentes 1768, SHA-256 90c9d42ad16afe35da128634aa4ec6f5b36a0ea35c8f57880300a5f3fb84a527. Evidencia original conservada en test-results/consolidated-qa/2026-12-02T03-01-12-073Z-39446828. El Amendment se documentó antes de editar; la actualización del ledger se realizó al consolidar la evidencia, no antes del código (desviación del orden documental exigido).

## Diagnóstico y cambios

- ScriptEditor sustituía el EditorState al navegar entre documentos, perdiendo cursor, selección e historial. Conserva el estado nativo por proyecto/recurso durante el montaje, restaura el snapshot de scroll y actualiza las facetas al reactivar. Evita reutilizar historial de otro proyecto. No se acredita conservación tras desmontaje total.
- La sincronización externa reemplazaba el documento completo. document-sync.js calcula un cambio incremental común y utiliza Text de CodeMirror, conserva lineSeparator, mapea selección e historial, no registra la edición externa como Undo local. La transacción de escritura conserva CRLF y verifica identidad antes de guardar en el store existente.
- jsintel.js insertaba paréntesis sin el registro nativo del delimitador. La aceptación de métodos utiliza insertCompletionText e insertBracket, compone los changes y conserva pickedCompletion, userEvent y los efectos de cierre. Se reproduce el cierre duplicado y se verifica la corrección. Una variante intermedia falló por RangeError de posición; se conserva evidencia.
- analysis.js asigna líneas a símbolos ordenados con un barrido, evitando prefijos por símbolo. No cambia el índice ni el mapeo provisional. Las comprobaciones históricas de arquitectura se reconcilian con la implementación nativa y se añaden fixtures reales de teclado.
- No se ha reproducido la pérdida de caracteres ordinarios reportada. No se da por resuelta ni se atribuye a un origen sin evidencia.
- No hay cambio de Runtime productivo, catálogo de capacidades ni VSIX en esta continuidad. VS Code externo se mantiene en Queue por CA-002; se conserva su puente y regresiones.

## Evidencia y QA

Todas las rutas siguientes son relativas a test-results/consolidated-qa/ salvo indicación. Se conserva cada resultado sin reescribir su estado.

| Ejecución | Resultado |
|---|---|
| 2026-12-02T03-12-11-106Z-d34cf81f | baseline 45/50 checks; 5 defectos reproducidos |
| 2026-12-02T03-14-32-533Z-0c50e12e | 50/50 checks |
| 2026-12-02T03-18-55-849Z-37f4545a | baseline ampliado 56/59; cierre duplicado, anotación y codificación de tecla Redo |
| 2026-12-02T03-20-09-465Z-408fd10d | candidato FAIL RangeError; histórica 180/180 |
| 2026-12-02T03-21-08-418Z-3841e189 | 2 casos PASS; 335/335 checks de teclado |
| 2026-12-02T03-22-36-275Z-c2c0ac75 | integral 392 PASS, 2 FAIL, 6/8 suites PASS; 372 checks PASS; build Editor/Runtime PASS; huella 1771 archivos, 1ff0d6c38c959724fa80d90a45c6ee3d4d688e930dff17497d4566fe060d56d2, sourceDifferences=[] |

Los dos FAIL integrales son fallos de arranque WebGL2 del Inspector multiscript y paquete de gameplay. El perfil fuerza backend auto si la tarea no especifica otro. No equivalen a aserciones funcionales fallidas. Repetición del grupo existente generic-gameplay-electron con SwiftShader: primero error MIME de Jolt al resolver @fs de node_modules enlazado fuera del proyecto. Tras disponer node_modules en ruta local (sin cambios en fuentes), 1/1 PASS, 64/64 checks de Play y ejecución real del paquete de juego con writePackage/openGame, Jolt, InputMap, cámara, guardado y restauración. Evidencia en test-results/scripting-ca002/package-{swiftshader,local-deps}.log y fixture correspondiente. No acredita ejecutable standalone ni ausencia absoluta de código editorial en distribución. El fixture multiscript tiene evidencia dirigida PASS en RECOVERY; no se ha reejecutado con backend correcto en esta revisión. CSP persiste. Sin supresión.

## Rendimiento

Raw samples: test-results/scripting-ca002/outline-benchmark.json. Node 22.16.0, 3 calentamientos, 7 pares de muestras alternadas, gc antes de cada medición. Entrada por función i: `// Región ${i}\nfunction fn${i}(x) { return x + ${i}; }\n`. Se compara outlineForDocument en el baseline exacto y el actual, con igualdad de resultados ordinarios y comentario incompleto (`'/*'+text`, posiciones desplazadas +2). Mediana 100: 0.409828→0.197568 ms; 500: 5.79833→0.683721 ms; 1000: 21.333105→0.987480 ms. Alcance: índice de métodos aislado; no representa latencia total, RAM, CPU, GPU ni retención de estados de múltiples documentos.

## Obligaciones vigentes

R01–R08: regresiones acreditadas; preservar evidencia. R09 capacidades específicas y R10 contexto dinámico: pendientes parcialmente. R11 rendimiento parcial. R12 empaquetado previo PASS, validación externa Queue por CA-002. R13 ejecución del paquete PASS dirigido, distribución autónoma pendiente. R14 integral FAIL/coverage BLOCKED; R15 docs/ledger actualizados. R16 auditoría parcial, R17 pérdida ordinaria sin reproducir, R18 cursor/selección probados en fixture, scroll/ventanas restantes pendientes. R19 comentarios y delimitadores probados; otros flujos pendientes. R20 Undo/Redo dirigido PASS. R21 sincronización dirigida PASS. R22 estado nativo en componente montado PASS, otros ciclos pendientes. R23 guardado/recovery integral pendiente. R24 IntelliSense parcial. R25 rendimiento parcial. R26 build Runtime PASS y paquete dirigido PASS, frontera completa pendiente. R27 entrada real de teclado PASS 335 checks, cobertura integral pendiente. CSP requiere diagnóstico y solución compatible con new Function de ejecución de scripts y compilación de UI; no se cambia la política por silenciar advertencia. Las obligaciones activas no se cierran. Viewport View Modes y consolidación general siguen Queue.
