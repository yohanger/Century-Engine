# Continuidad integral CORR-001 — CA-001 y CA-002

Entrada: SOURCE_BASELINE CA002, 6592 archivos, SHA-256 f4b173c678780178578ead65b7cfba8935e334d8ff35a3d12892a61ddfb24f72; inventario y copia de trabajo coincidentes. Ratificación: CORR001_INTEGRAL_RATIFICATION.md. R01–R37 y R80–R101 activos; VS Code externo en Queue.

## Diagnóstico y plan
- R28: CodeMirror `defaultPositionInfo` permite modo narrow superpuesto al listado. La integración debe seleccionar espacio disjunto, ocultando la documentación de completado si no cabe sin ocultar candidatos; la firma debe evitar competir con la lista. Mantener transacciones, accesibilidad y teclado nativos.
- R29–R31: `typedComplete` consulta valores de texto solo dentro de comillas; `completionSources` y JavaScript language data compiten con candidatos genéricos. Usar firmas y claves de recursos existentes, con una fuente contextual prioritaria y fallback ordinario exclusivamente cuando corresponda. No equiparar NodeLike a tipo del catálogo. Las rutas relativas no deben completarse con rutas de otra rama. Validar positivos y negativos.
- R32: JetBrains Mono incluye GSUB/calt; posible causa visual, no acreditada. Desactivar sustituciones contextuales en el área de texto, verificar render y documento con entrada real; mantener evidencia de los casos no reproducidos. Auditar `mask` para preservar offsets.
- R33–R36: inventariar tipos registrados y capacidades de sus consumidores. Reutilizar operaciones efectivas existentes; no exportar indiscriminadamente campos de Inspector ni descriptores de Timeline que no tengan paridad Runtime. Las asignaciones de recursos deben respetar compatibilidad y sesión de ejecución, y los cambios de material no deben editar el recurso compartido implícitamente.
- R37: ampliar QA productivo Electron para posición, candidatos y caracteres; conservar pruebas anteriores. Verificar distribución autónoma, seguridad CSP y rendimiento integral según contrato; no inferir PASS a partir de compilación.
