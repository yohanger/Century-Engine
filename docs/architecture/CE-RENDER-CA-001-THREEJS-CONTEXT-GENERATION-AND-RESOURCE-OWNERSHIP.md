# CE-RENDER-CA-001 — Three.js context generation and resource ownership

30/11/2026. Ratificado en la declaración de continuación integral de CORR-002, disposiciones 7–43 y 100–109. La declaración íntegra se conserva en `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002_CONTINUATION_RATIFIED.md`.

Se autoriza una corrección localizada, reproducible y vinculada a Three.js 0.186.1. No se autoriza un fork completo ni cambios manuales a dependencias. Se preservan las atribuciones y licencia de la dependencia, y las autoridades Renderer, SceneGraph y Radiance. La pérdida de contexto retira únicamente las asociaciones de la generación perdida sin destruir datos CPU ni emitir borrados GL de esa generación. La recuperación crea administradores nuevos. El parche debe comprobar versión y anclas, fallar explícitamente si no coinciden y aplicarse al código que realmente consume el bundle. La compatibilidad, instalación limpia y validación gráfica son criterios pendientes hasta su evidencia.

CE-QA-CA-001 se ratifica nuevamente: progreso inmediato y periódico, operaciones observables, rechazo ante errores y cancelación; sin plazo funcional predeterminado. La duración no acredita un bloqueo por sí sola. No sustituye obligaciones previas ni CR-CA-030.

## Consolidación ratificada

La declaración `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002_CONSOLIDATION_RATIFIED.md` extiende el mismo parche a texturas, Render Targets y asociaciones de profundidad. El registro debe ser débil, independiente por administrador y retirarse también en liberación ordinaria. Invalidar no ejecuta deallocation ni dispone recursos CPU. Se conserva la corrección de geometrías. El paquete ya parcheado debe poder actualizarse sin reinstalación. Los resultados finales de QA incluyen limpieza y no se publican antes de ella. R01–R16 permanecen vigentes.
