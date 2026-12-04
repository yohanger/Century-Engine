# Continuidad integral R38–R57

Entrada: `CENTURY_SCRIPTING_S01_G001_CORR001_INTEGRAL_SOURCE_BASELINE.zip`, 6721 archivos; SHA-256 `9915e3abcf97d78679c8b23b1cddfe4779e3425908fd6df01321784f78a61ed5`. ZIP y copia de trabajo verificados por entrada, sin diferencias. Dependencias recuperadas disponibles. La aprobación manual no cierra el Gate ni las obligaciones R01–R37 y R80–R101. VS Code externo continúa en Queue.

## Auditoría previa

- El QA de gameplay existente materializa dinámicamente dos prefabs y adquiere explícitamente la cámara. No acredita la colocación de un Prefab FPS en autoría, la cámara base ni el foco tras el cambio de dock.
- El Prefab First Person productivo contiene tres scripts asociados al CharacterBody3D, cámara hija principal y cápsula. Los scripts condicionan locomoción y mirada a la identidad de Camera3D activa. No corresponde resucitar un controlador global ni imponer GameManager. CA-003 prevalece sobre la identidad de jugador anterior de CA-002 de gameplay.
- El input exige foco del canvas o pointer lock, documento activo y ausencia de pausa/modal. App.vue mueve el viewport entre docks; la ruta de reubicación debe preservar foco exclusivamente cuando procede de juego, sin robarlo a otros editores.
- ScriptEditor mantiene snapshots nativos por identidad, pero presenta una sola pestaña y toma el estado de guardado del proyecto. Tab tiene sangría sin prioridad de autocompletado. El tema y Prettier fijan dos espacios. Se debe extender el checkpoint confirmado de IndexedDB y la escritura de project.lfproj; el autoguardado de trabajo no acredita guardado de documento. No persistir cambios ajenos al script mediante Guardar script.
- El código de autoría no puede modificarse mientras PlayWorld está activo. La proyección de documentos debe usar la autoridad de autoría y no el objeto temporal de PlayWorld. No se debe robar foco al juego por cambios reactivos de proyecto.

## Criterios

Reproducción del FPS autorado con entrada CDP, sin adquisición explícita ni GameManager, verificando cámara, movimiento físico y limpieza. No atribuir el síntoma del proyecto del usuario a una causa no reproducida. Pestañas con cierre y protección; Tab contextual, configuración de sangría y formateo, comparación individual contra checkpoint, persistencia selectiva comprobada. Mantener pruebas anteriores y verificar fuentes antes/después. Ninguna nueva obligación se traslada a Queue.
