# S02-G002 — revisión de ejecución

Estado BLOCKED. No se modifica el alcance.

Baseline de trabajo: 8101 archivos, CRC y manifiesto 8/8, hashes locales 8101/8101.

## Cambios
- ThreeEnvironmentAdapter: reutiliza overlays y actualiza los receptores modificados por revisiones. Conserva comprobación de dependencias nativas, incluso sin revisión del registro; fallback a sincronización completa si cambia el recurso, material, generación o topología.
- QA Forward+ con Sphere y Box, sin cambiar preset. Cuatro casos de paridad de reflexión con Compatibility.
- QA autónomo: entrada de producción electron/runtime/main.cjs, Runtime compilado, IPC real, paquete generado por writePackage, dos arranques sin Editor ni Vite; 1024 píxeles de 1024 diferentes.
- Regresión de batching: aserción histórica anterior al coordinador GeometryDetail actualizada sin eliminar la comprobación de integración y con el resto de pruebas intactas.

## QA
Primera ejecución acumulada: 13/17 tareas PASS, 4 FAIL por Node 22.16 sin experimental-strip-types. Reejecución dirigida con NODE_OPTIONS=--experimental-strip-types: 8/8 PASS. Las tareas consolidadas corresponden a ambas ejecuciones, no a una corrida única; cambios intermedios exclusivos de fixtures y registro QA, sin cambiar implementación productiva. Las 23 comprobaciones de Runtime incluyen 18 del fixture de generación/paridad y 5 del ejecutable autónomo. Se preservan todos los fallos iniciales y correcciones del fixture. La reejecución de batching conserva aserciones y adapta la comprobación de integración textual obsoleta al coordinador real; prueba productiva previa de recuperación selectiva vigente.

## Límites
- No se acredita evaluación de salidas procedurales arbitrarias, transparencia por mezcla ni transporte especular completo. Se conserva la autoridad de Shader Graph y el subconjunto compatible ya comprobado.
- La recepción deformada conserva límites de pose; no se acredita oclusión de rayos de la geometría deformada. InstancedMesh/BatchedMesh aún no tienen vinculación óptica individual completa.
- Rect Area Light conserva el proveedor LTC nativo conforme a CR-CA-020; no se acredita transporte de área Lightmass ni sombras de área.
- Entorno incremental comprobado en fotogramas desacoplados y movimiento selectivo; se revisan las dependencias de todos los hosts para detectar cambios sin revisión. No se acredita complejidad sublineal ni ganancia temporal.
- Forward+ y Runtime autónomo ahora comprobados para capturas y escena de prueba; no equivalen a matriz completa de todas las combinaciones ni a distribución instalable en Windows.
- No se dispone de GPU física (/dev/dri ausente), distribución independiente posterior de Radiance ni The Room actual. No se presupone equivalencia del proyecto antiguo.
- CSP inseguro y mensajes DBus/ReadPixels del entorno preexistentes; no se declara ausencia absoluta de advertencias.
- S02-G002 sigue abierto, no se modifica el alcance ni se traslada a otro Gate.
