# CONT-002 — Resultado del candidato (03/12/2026)

## Diagnóstico y cambios
- Scripting: el contexto de prueba omitía animMethods. Se reutilizan nodesMethods, stepMethods y animMethods, _animInit y _animReset; se mantiene el resolvedor productivo de interfaces y se amplía la verificación del aislamiento de materiales. No se cambia el Runtime de Scripting. El fallo previo queda diagnosticado, no verificado funcionalmente después de la corrección.
- Reconexión: el fallo compuesto de native-pointer:4 no permite identificar la aserción exacta que falló. Auditoría estática detectó riesgos de hit testing de elementos cubiertos y clipping al abrir paneles. Se comparte resolución de destinos visibles; el encuadre automático responde al viewport en modo encuadrado, no durante arrastre ni tras navegación manual. Se protege la captura, se considera la posición de liberación y se difiere la actualización de propiedades durante el rectángulo. No se acredita que estos riesgos sean la causa exacta del fallo local.
- QA nativo: se conserva el flujo CDP real, con diagnóstico opt-in del hit, coordenadas, captura y estado; aserciones separadas de transición, reconexión de ambos extremos y de puertos, rechazo de destino ocupado, cancelación, borrado, Undo/Redo, selección rectangular y movimiento colectivo. Los gestos ampliados no se ejecutaron aquí; cobertura de grupos, comentarios, puntos de control, redimensionamiento, zoom y persistencia integral sigue incompleta. No hay captura visual nueva.

## Evidencia
- Entrada: 8419 archivos; hash ZIP c10fbd1abb7890fad223f53d73e7d046186db1675391e921aff1906ec4ca643a. QA anterior 1856 archivos, a5cbdcc784d3237ae13a79a41afd9134302a7c8ff8f471567c2e52c8dfdbd36e, coincide. 145 PASS / 2 FAIL, 92 comprobaciones internas PASS conservadas históricamente.
- Perfil dirigido: 22 PASS autoría; 141 PASS Scripting, 3 errores de entorno por Three.js y archivo Jolt sin resultado terminal; 2 errores de entorno Electron por Vite. Total 163 PASS; 5 fallos contabilizados por el runner como ENVIRONMENT, no regresiones funcionales acreditadas. Huella QA salida: 97c5515f9a0c0fe89506f75167a224c6f0edb3d038a11e9ce9448815c82f1429 (1856 archivos); sourceDifferences vacío. Node 22.16.0 Linux.
- Sintaxis de los bloques JavaScript intervenidos comprobada; no sustituye compilación Vue ni QA funcional. No nuevas dependencias ni cambios de contrato. Las dependencias faltantes bloquean Electron y Three.js. No se acredita cero advertencias propias en ejecución gráfica.
- Huella de build salida: 81006f2616bfe7ec4bde1ba0cfa08d1d8ddbb84b21b1ff22a9e08445be26ee3a (865 archivos). Cambió código de Editor: renovar host-build después de QA dirigido. No se repite Radiance, sus fuentes no se modificaron. La compilación anterior es evidencia histórica.

## Pendientes
Ejecutar en instalación local reconciliada:
`npm run test:suite -- animation-tree --only animation-graph-authoring --only scripting-typed-runtime --only animation-tree-electron`
Después de PASS, `npm run test:suite -- animation-tree --only host-build`.
No cerrar Gate. Mantener obligaciones de CA-007/008, docking, selección mixta, cobertura nativa integral, benchmarks, fidelidad visual, CSP, aprobación expresa. Fuente de continuidad parcial; equivalencia local limitada a inventario del QA.
