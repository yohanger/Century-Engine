# Reconciliación de consumidores de Gameplay

Autoridad: CE-GAMEPLAY-CA-003. Base FPS_WORKING verificada byte por byte con el ZIP de 5.802 archivos y sus tres SHA-256. El árbol local del usuario no está disponible. No se modifica la autoridad de Jolt, SceneGraph o InputMap.

Se aborda primero la doble escritura de orientación por el mando: InputMap solo publica entrada y el script del nodo decide cómo consumirla. La política de orientación heredada en play-input.js debe retirarse; no se incorpora otra política central. Se preservan los scripts y datos autorales previos en sus fuentes.

La persistencia genérica debe utilizar identidades de instancia y nodo, no resolver referencias mediante el antiguo controlador. El formato previo captura únicamente Player y referencias de sus manos; extender el mismo backend de guardado, sin crear otro. No eliminar mecanismos cuyos consumidores todavía no estén sustituidos.

La compilación y la integración real requieren las dependencias de producción fijadas en package-lock.json; no están instaladas aquí. G001 no se cierra con resultados estructurales.

## Resultado del corte 01/12/2026

- `play-input.js`: retirada de escritura directa de orientación del mando; el script decide el consumo de ejes. La utilidad padLook queda sin consumidores en src y scripts, pendiente de limpieza integral. Los scripts autorales antiguos no se han migrado.
- `play-nodes.js` y `play-saves.js`: captura de instancias transitorias por identidad, validación de referencias, restauración con IDs y aplicación de estado antes del inicio de scripts. Se mantiene temporalmente el formato especializado Player; no hay restauración transaccional de todo el mundo, ni cobertura de nodos autorales, escenas reales o cargas fallidas en el Runtime. No utilizar como versión aprobada.
- QA seleccionado: 38 entrada/FPS + 64 física/reglas + 9 DB/guardado = 111/111 PASS. Primera ejecución 110/111: GM3-10 aislaba por extracción de fuente un método que ahora tiene una dependencia explícita. Reconciliado para importar métodos productivos y conservar sus aserciones originales. Cinco casos de guardado con dobles de frontera, no equivalentes a instanciación y restauración reales. Evidencias adjuntas.
- Se mantiene la falta de Vite, Three y Jolt instalados. Sin compilación ni QA Electron/Runtime en este corte; no se ha verificado árbol local del usuario ni rendimiento. La actualización del Ledger de este corte fue posterior a las modificaciones, no anterior como exige R184.
- G001 sigue abierto. No se ha eliminado Player ni sustituido la totalidad de sus consumidores. No se autoriza aplicar este checkpoint ni iniciar otros Gates por este documento.
