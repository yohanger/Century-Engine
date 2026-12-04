# Entrega parcial — Materiales S02 G001

## Mecanismos intervenidos

- Graph: nombres ingleses del catálogo y controles principales; preservación de IDs y conexiones. `graphTextureProperty` y `assignGraphTexture` operan sobre el grafo existente. Se reutiliza MIME de Project. Una edición del grafo agrega la propiedad y nodo o modifica la referencia. Los valores predeterminados de texturas se conservan en grafo y metadatos GLSL; el material puede sobreescribirlos explícitamente. Se añade búsqueda del activo original y selector de material de vista previa sin selección implícita. Protección de referencia de textura y análisis de dependencias de LevelPackage.
- Inspector: selector Standard PBR explícito sobre ruta nativa UV, selector de shader anterior conservado; orden del shader y grupos de mapas/propiedades, miniatura y vista previa aproximada sin WebGL adicional. Se conservan controles de detalle, escurrimiento, propiedades físicas y slots.
- HDRI: nuevo recurso del tipo existente `.material`, con `mat.environment.assetId`, creado desde Project. SkyMap referencia `materialId` o conserva su fuente directa anterior. Resolución de referencia en `environment-snapshot.js` del host, entrega a sesión ambiental existente. Materiales ambientales excluidos de selectores de superficie/slots/carretera. Al eliminar el material activo/prefab se conserva su activo directo. No se ha modificado el vendor de Radiance.
- Drag & Drop: cobertura adicional en Canvas UI, SkyMap, formularios de escenas, UI, timeline y animación, campos de carretera. Se extiende el conjunto de tipos admitidos al catálogo actual. Se reutiliza el contrato de transferencia, validación por entradas reales y recursos compatibles. No se ha certificado cobertura exhaustiva.
- Preview: suspensión de RAF cuando no visible y elección explícita de material o valores del grafo. No se han medido CPU/GPU/RAM ni acreditado optimización cuantitativa.

## Decisiones de implementación sujetas a revisión

- Se añade creación diferenciada Skybox / HDRI Material desde el menú de recursos. No se convierte un material de superficie existente a ambiental, para no invalidar consumidores; se conserva fuente directa. No se implementó Unlit real. No se afirma que todos los tipos solicitados estén soportados.
- Se conserva la vista aproximada CSS del Inspector, no es prueba de iluminación física. El preview del grafo conserva su renderer anterior. El editor de grafo conserva su disposición base, con refinamiento de presentación y flujo; el rediseño visual completo queda pendiente de inspección y QA real.
- Se actualizan exclusivamente tres aserciones literales de etiquetas de interfaz en inglés, sin alterar pruebas de comportamiento; evidencias del baseline conservadas. Los tres fallos estáticos preexistentes permanecen. Se agrega suite de cinco pruebas sin dependencias nuevas.
- El ledger de este Gate se crea separado, como los ledgers previos de Materiales S01, preservando ledgers históricos sin cambios.

## Estado

Implementación parcial. Sin compilación verificada ni QA Electron/WebGL2. Pendientes: completar soporte de tipos (Unlit), auditoría completa de campos de referencia, validación de todas las rutas de serialización/exportación/Undo/Redo, paridad, drag & drop entre ventanas y rendimiento, validación visual y funcional en hardware objetivo. No trasladar obligaciones, no cerrar Gate ni iniciar View Modes sin nueva autorización conforme al proceso.
