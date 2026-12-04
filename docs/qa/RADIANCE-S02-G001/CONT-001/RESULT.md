# CONT-001 — Resultado y uso

Gate abierto, cobertura contractual BLOCKED. Diez tareas PASS, 184 casos Node, cinco casos Electron, 158 comprobaciones gráficas; sourceDifferences=[]. Los resultados anteriores conservan su alcance histórico.

## Cambios
- WorkPolicy.ts define presets y límites de solicitud públicos; World Settings consume la misma definición. 8192 muestras por lote, máximo de 32768 resultados por planificación con reserva conservadora de 1 KiB por registro y verificación del tamaño real de salida de 32 MiB. El límite de dos millones de rayos y ocho millones de evaluaciones de luces se conserva. No se acredita que el límite de salida represente el máximo de memoria simultánea; todavía se ensambla la colección completa.
- Atlas real de 8205 muestras Preview, dos lotes, 131280 trayectorias; resultado importable. Se conserva el rechazo cuando el presupuesto total real no alcanza. Los límites de otras responsabilidades ópticas todavía requieren reconciliación.
- resolveVolumeSettings usa la región de Lightmass Importance Volume en la planificación de sondas, no elimina geometría externa del registro; se rechaza restauración de archivo de sondas con límites incompatibles con la región de importancia actual. Caso Node con 8 sondas. No acredita todas las políticas de invalidación o QA gráfico específico de densidad.
- Edit Mesh reutiliza EditSession. Seleccionar Box Reflection Capture o Lightmass Importance Volume, entrar en Edit Mesh, seleccionar una cara y pulsar G; introducir distancia numérica o utilizar desplazamiento existente y confirmar. El desplazamiento se restringe a la normal; la cara opuesta permanece fija. props.volumeBounds representa los seis límites locales; por defecto la caja unitaria anterior sigue siendo válida sin almacenar una malla. Se conserva el transform del nodo y no se convierte a Primitive. Edit Mesh rechaza transform degenerada, reflexión y cizallamiento; el AABB de importancia exige ejes mundiales alineados. PostProcessVolume box usa el mismo mecanismo, como derivado óptico autorizado en cláusula 93; su QA específico pendiente. No se modifican Trigger, Navigation ni CollisionShape3D. No están acreditados input nativo/Snap ni reapertura de escena del editor.
- La prueba óptica Box verifica descriptor consumido, contribución aislada y restauración desde paquete. La imagen adjunta presenta recortes reales de framebuffer, no una escena completa. No acredita equivalencia visual integral.

## Pendientes
No se completó la representación de materiales texturizados, cobertura de geometrías animadas/instancias/múltiples materiales, Rect Area Light ni el aprovechamiento incremental de adaptadores. No se atribuye soporte adicional a esas capacidades. Matriz de exports explícitos y referencias textuales (no análisis exhaustivo de llamadas transitivas), matriz histórica preservada. No se acredita 100% de aprovechamiento. No se dispone de GPU física/equipo objetivo ni referencia independiente posterior verificada. No se cerrará el Gate.

## Instalación y evidencias
Baseline 7699 archivos; CRC y SHA verificados. Instalación offline estándar falló por dependencia de firma Linux de VSIX; instalación con --ignore-scripts y preparación oficial de Three, binarios Vite/Electron recuperados. QA previo de volumen bloqueado por WebGL2, corregido mediante backend SwiftShader en el perfil existente. Conservadas evidencias de ambos intentos. Advertencias CSP y del entorno gráfico/DBus conservadas; no se acredita cero advertencias integral. Se preserva la distribución vendorizada dist que ya pertenece al SOURCE_BASELINE y constituye entrypoint público de @century/radiance y sus Workers; se actualizan sus artefactos necesarios, incluida nueva definición WorkPolicy. No se incluyen nuevos builds de Editor/Runtime, dependencias instaladas ni cachés. Historial del ZIP ratificado íntegro.

## Reproducción local
npm run test:suite -- radiance-parity
npm run build
npm run electron

Aplicar CHANGE sobre el ZIP ratificado de 7699 archivos. El perfil devuelve BLOCKED por cobertura, incluso si sus diez tareas pasan. La comparación con la biblioteca independiente se limita a la copia vendorizada que contiene el ZIP.
