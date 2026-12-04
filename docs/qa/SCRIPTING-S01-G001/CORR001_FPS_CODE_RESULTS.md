# Resultados R38–R57 — continuidad de CORR-001

Estado: implementación parcial; Gate abierto. La ratificación y el Ledger precedieron la intervención. Se preserva el alcance anterior, incluida la Queue de VS Code externo.

## FPS

La reproducción con Prefab productivo colocado mediante `instantiatePrefab`, sin cámara adquirida artificialmente ni GameManager asignado, no reproduce la inmovilidad completa reportada por el usuario. Antes de corregir, el fixture comprobó que W y el ratón funcionaban, pero detectó estado de acción residual al pausar. El filtrado de Ctrl tampoco admitía correctamente una tecla asignada a crouch. Se corrigieron en `inputmap.js` y `play-controls.js`: limpiar estado de acciones conservando la notificación de release, y admitir el modificador vinculado cuando el juego tiene foco. No se cambian la autoridad de cámara ni Jolt. 24 casos PASS y 18 comprobaciones Electron en la repetición dirigida. Falta el archivo real project.lfproj del incidente para verificar su configuración, referencias, scripts, cámara activa y foco. No se afirma que el incidente esté resuelto.

## Code

Pestañas independientes, cierre con protección, foco y atajos, Tab contextual, espacios/tabulaciones y Prettier, refinamiento de superficies y densidad. El proyecto de autoría permanece como referencia en PlayWorld y la edición queda protegida. El guardado individual actualiza solo el documento en el checkpoint confirmado, reconstruye project.lfproj a partir de ese checkpoint y conserva escenas y scripts ajenos sin confirmar. El indicador global de proyecto permanece conservador y no se limpia automáticamente al guardar solo un documento. Validación real de CodeMirror, IndexedDB, OPFS y archivo parseado: 26 checks PASS con SwiftShader. Diálogo de cierre: reenvío explícito de atributos al frame de AppWindow, sin advertencia Vue por data-ask. Quedan pendientes comprobaciones de guardado desde todas las variantes de cierre, ventana nativa y reinicio, y revisión visual local.

## QA

- Perfil acumulado `2026-12-02T05-10-33-574Z-480a12dd`: 415 PASS, 6 FAIL, 5/10 suites PASS, build Editor/Runtime PASS, sourceDifferences vacío. Dos aserciones históricas exigían la autoridad de guardado global y el proyecto temporal. Cuatro fixtures fallaron en creación de WebGL2 auto de Linux, no en sus verificaciones funcionales.
- Repetición histórica `2026-12-02T05-13-44-149Z-601dcf28`: 180/180 PASS, sourceDifferences vacío. Solo se modificaron dos archivos de pruebas para ajustar las aserciones al contrato aprobado y añadir comprobaciones de autoridad y cierre de documentos. No se alteraron fuentes productivas ni compilaciones entre ejecuciones.
- Repeticiones dirigidas secuenciales con SwiftShader: pestañas 1/1 (26 checks), FPS 24/24 (18 checks), integración editorial 4/4, paquete real 1/1 (64 checks). Logs y resultados en `fps-code-evidence/swiftshader`. Mantener separados del perfil original. Persisten advertencias CSP y de entorno Linux (DBus y caché gráfica).

## Obligaciones pendientes

Incidente FPS concreto (proyecto no aportado), revisión global de dirty tras guardado individual, cierre y persistencia en todas las variantes, QA local Windows, capacidades productivas y pruebas del catálogo, generalización contextual, rendimiento integral, CSP, ejecutable distribuido autónomo. No se cierra ni se reclasifica ninguna obligación a Queue adicional. No se declara PASS integral.
