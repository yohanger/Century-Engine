# Plan de ejecución CONT-001
Baseline ratificado: 7699 archivos, CRC PASS, SHA-256 f73824a3d78ae20e237380de7276b1b4a78e99bef8a4788a5be0fc452afd300b. Todas las huellas de los archivos extraídos coinciden. 1836 entradas de directorio no son archivos. Se conserva el ZIP ratificado, sin importar fuentes anteriores.

## Autoridades
La biblioteca es autoridad de presets, restricciones, planificación de atlas, sondas, transporte y validación de recursos. El host conserva solicitudes de usuario, datos de escena, persistencia y presentación. No eliminar límites globales. Diferenciar muestras de lote y de operación; presupuestar resultados y verificar contadores reales. Se reutiliza el transporte y Worker existentes, sin añadir dependencia.

Lightmass Importance Volume: limitar el dominio de las sondas cuando existe una región de interés, sin retirar oclusores ni emisores externos; usar límites mundiales efectivos. Validar identidad del volumen restaurado respecto a la planificación actual. Edición rectangular: reutilizar EditSession, selección de caras, transformaciones y Snap, persistir parámetros espaciales (no malla arbitraria), preservar semántica OBB/AABB, historial y jerarquía. Los cambios de material/geometría necesitan respetar la representación del transporte y el registro espacial, no fingir soporte mediante flags. Se conservará la matriz de paridad previa y se trazará evidencia específica por requisito.

## QA
Baseline: perfil radiance-parity dirigido (biblioteca, integración, presupuesto, identidad). Instalación estándar offline bloqueada por binario Linux de firma VSIX no disponible; instalación aislada con --ignore-scripts y preparación Three oficial, binarios Vite/Electron adjuntos. No acredita distribución VSIX. Ejecutar suites afectadas de biblioteca, host, Electron y builds; no considerar entorno físico verificado. El Gate sigue abierto hasta acreditar el alcance completo y obtener aprobación.
