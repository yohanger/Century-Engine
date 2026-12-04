# CE-QA-CA-001 — Async completion and hardware-independent validation

Fecha: 30/11/2026. Formalización de las disposiciones 28–71 y 94 del Gate CORR-002, ratificadas expresamente por el titular (declaración literal conservada en su contrato). No constituye autorización de otra intervención.

## Precedencia

Sustituye únicamente los límites funcionales predeterminados y las esperas temporales usadas como sustituto de finalización, incluyendo el numeral 4 de S05-G001-QA-TRANSPORT-RATIFICATION en cuanto al carácter obligatorio de los presupuestos funcionales. Se conservan la clasificación, identidad del servidor, etapas, diagnósticos, limpieza, aserciones, CR-CA-027/028 y cierre excepcional CR-CA-030.

## Disposiciones

- QA local funcional sin vencimiento predeterminado; los límites explícitos del usuario/CI se clasifican TIMEOUT. Los presupuestos de limpieza/escalado de terminación no son criterios de rendimiento funcional.
- Esperar eventos, promesas y condiciones reales. La detección de estado sin evento disponible puede consultar a ritmo acotado; nunca aprobar por transcurso de tiempo. Las secuencias temporales que son parte del gesto o de una prueba de rendimiento se conservan cuando corresponda.
- Cancelación explícita, terminación de procesos, diagnóstico de último progreso, rechazo de errores y liberación obligatoria. No declarar PASS parcial ni ocultar excepciones. Una espera sin evento ni progreso puede requerir cancelación; no se puede inferir bloqueo de una demora sin evidencia.
- Mantener pruebas temporales explícitas, mecanismos de supervisión opcionales, estados PASS/FAIL/ENVIRONMENT/TIMEOUT/CANCELLED/BLOCKED y evidencia de origen de los fallos.
- Priorizar infraestructura compartida; auditar las fixtures existentes al intervenirlas. No se acredita cobertura general hasta verificar las rutas históricas.

## Aplicación

Gate vigente: CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY. Three.js y Radiance conservan autoridad. No se autorizan modificaciones internas de dependencias mediante esta formalización.

## Consolidación ratificada

Disposiciones 64–81 de `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002_CONSOLIDATION_RATIFIED.md`: publicar una única resolución terminal tras limpieza, preservando todas las comprobaciones y registrando errores de liberación. El progreso de cada comprobación no es resultado terminal.
