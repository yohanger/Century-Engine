# CORR-001 — visibilidad, selección y regresión óptica

Gate autorizado: CENTURY-ENGINE-RADIANCE-S02-G001-CONT-001-CORR-001-VOLUME-EDIT-UX-AND-REFLECTION-REGRESSION.

Baseline: CENTURY_RADIANCE_S02_G001_CONT001_SOURCE_BASELINE.zip (7775 archivos, SHA-256 28e771fa9bc96c23109eb86a13b84f3da1cbf6f9017247206fa476c2d064ccfb). Manifiesto de ocho entregables y correspondencia de las 7775 fuentes de trabajo verificados. QA local previo: FAIL en contribución de Sphere/Box; exclusión de receptor deformed-or-instanced. El contador boundMeshes solo representa bindings durante el dibujo, no una prueba independiente de ausencia de receptores.

Objetivo: preservar la representación editorial de cajas mediante el overlay existente, selección de superficies y normal restringida con EditSession. Verificar ambos lados, perspectiva/ortográfica, ratón, G, Snap, Undo/Redo y persistencia. Conservar AABB/OBB, semántica óptica, exclusiones y contrato de CA-003. Investigar conflicto de autoridad entre clústeres de geometría y receptores ópticos: el consumidor no admite BatchedMesh y el clúster oculta su fuente original. Preservar la ruta directa nativa de clústeres para las mallas que necesitan su identidad óptica; no retirar globalmente el sistema geométrico. No implementar las restantes capacidades pendientes de CA-003 en esta corrección.

QA: primero reproducción funcional sobre fuente original; luego perfil radiance-parity, regresiones relevantes de malla y clústeres. Evidencias reales del framebuffer y eventos de entrada; no reemplazar material, geometría o aserción de contribución del fixture. Separar entorno local Windows y SwiftShader disponible. Gate permanece no aprobado hasta validación del usuario.
