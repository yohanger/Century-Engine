Ratifico `CENTURY_SCRIPTING_S01_G001_CORR001_INTEGRAL_SOURCE_BASELINE.zip`, compuesto por 6.721 archivos, como SOURCE_BASELINE vigente de Century Engine.

Ratifico la aprobación funcional de las correcciones anteriores de Code y Typed Node API conforme a mi validación manual, conservando las obligaciones contractuales y verificaciones pendientes.

Ratifico la continuidad de CA-001 y CA-002, incorporando las siguientes disposiciones dentro de CORR-001.

### I. Corrección prioritaria de Play Mode y Gameplay Framework

1. Se investigará y resolverá integralmente la incidencia que impide controlar al jugador y mover la cámara durante Play Mode, aun cuando el Prefab FPS se encuentre incorporado a la escena.

2. Se realizará una auditoría completa de la cadena de ejecución, desde la transición Edit Mode → Play Mode hasta el procesamiento efectivo de las entradas, scripts, movimiento físico y cámara.

3. Se verificará la materialización del Prefab FPS, sus nodos, jerarquías, identificadores, referencias, componentes y recursos de scripting asociados.

4. Se comprobará que los scripts FPS-Locomocion, FPS-Camara y FPS-Interaccion sean correctamente registrados, inicializados y ejecutados mediante el ciclo de vida nativo de los nodos.

5. Se verificará InputMap, la recepción de eventos de teclado y ratón, el foco del viewport, la captura del cursor y la distribución de entradas durante Play Mode.

6. Se comprobará el funcionamiento de CharacterBody3D, CollisionShape3D, Jolt y las operaciones de desplazamiento, velocidad, gravedad y colisión.

7. Se verificará la adquisición y autoridad de Camera3D, incluyendo el procesamiento del movimiento horizontal y vertical del ratón.

8. Se comprobará la configuración de World Settings, GameMode y GameManager cuando corresponda a sus responsabilidades contractuales, sin introducir dependencias artificiales entre estos sistemas y el Prefab FPS.

9. Se auditarán las modificaciones recientes de Typed Node API, resolución de referencias, handles especializados y NodeScriptRuntime para identificar posibles regresiones.

10. Se garantizará que el Prefab FPS existente funcione conforme a su contrato, sin crear otro jugador, duplicar scripts ni introducir mecanismos paralelos de movimiento, entrada o cámara.

11. Se comprobarán las transiciones Play, Pause, Resume y Stop, garantizando la correcta adquisición y liberación del foco, entradas, cámara, cuerpos físicos y recursos de ejecución.

12. Se verificará la paridad funcional entre Play Mode y el videojuego exportado, conservando la separación entre Editor y Runtime.

### II. Gestión profesional de documentos en Code

13. Se implementará la gestión de múltiples documentos mediante pestañas individuales, reutilizando la autoridad documental existente.

14. Cada pestaña deberá disponer de un mecanismo visible de cierre, indicador individual de modificación y estado de selección.

15. Cerrar una pestaña no deberá eliminar el recurso, cerrar Code ni afectar a otros documentos abiertos.

16. Los documentos con modificaciones pendientes deberán protegerse mediante las opciones Guardar, Descartar y Cancelar.

17. Se conservarán individualmente el cursor, selección, desplazamiento, historial Undo/Redo y demás estados editoriales correspondientes.

18. Se garantizará el aislamiento entre proyectos y documentos, evitando referencias obsoletas o estados heredados.

### III. Atajos e interacción editorial

19. Se utilizará VS Code como referencia visual y funcional para la experiencia de desarrollo de Code.

20. Tab y Enter deberán permitir aceptar la sugerencia seleccionada de IntelliSense.

21. Cuando no exista una sugerencia activa, Tab deberá aplicar sangría y Shift + Tab deberá reducirla.

22. Se incorporarán o reconciliarán los atajos de navegación, cierre de documentos, cambio de pestañas, búsqueda, guardado, formateo y activación de IntelliSense.

23. Los atajos deberán respetar el foco editorial y no interferir con las herramientas del motor ni con los controles de gameplay.

24. Se reutilizarán los mecanismos nativos de CodeMirror, evitando interceptaciones artificiales de teclado.

### IV. Configuración de sangría y formateo

25. Se incorporará una configuración persistente de sangría accesible desde la barra de estado de Code.

26. Se permitirá seleccionar entre espacios y tabulaciones, así como configurar su tamaño, incluyendo cuatro espacios y tabulaciones con ancho visual de cuatro columnas.

27. Se garantizará la correspondencia entre la configuración de CodeMirror, sangría automática y Prettier.

28. Cambiar las preferencias de sangría no deberá modificar involuntariamente el contenido existente.

29. La conversión del contenido entre espacios y tabulaciones deberá realizarse mediante una acción explícita.

### V. Autoridad de modificación y guardado

30. Se separará el estado de modificación de cada documento del estado global de modificación del proyecto.

31. Modificar nodos, materiales, escenas u otros recursos del proyecto no deberá presentar un script sin cambios como documento modificado.

32. Cada documento deberá determinar su estado mediante la comparación con su última revisión confirmada.

33. Guardar un script deberá confirmar su persistencia sin guardar involuntariamente otros cambios pendientes del proyecto.

34. Guardar el proyecto deberá reconciliar correctamente los documentos incluidos en dicha operación.

35. Undo/Redo deberá actualizar el estado de modificación cuando el contenido coincida o deje de coincidir con su revisión guardada.

36. Se distinguirá entre cambios pendientes, guardado confirmado, recuperación automática y errores de persistencia.

37. Se reutilizará la autoridad existente de almacenamiento, recursos y persistencia de Century, sin crear sistemas paralelos ni comprometer la integridad de `project.lfproj`.

### VI. Refinamiento visual y funcional de Code

38. Se realizará un refinamiento integral de Code tomando como referencia directa la experiencia editorial de VS Code, tanto en diseño como en comportamiento.

39. Se revisarán las pestañas, explorador, barra de actividades, menús, iconografía, índice de métodos, minimapa, barra de estado, menús contextuales, navegación y distribución del espacio.

40. Se mantendrá una interfaz profesional, compacta, coherente y orientada al desarrollo, evitando elementos decorativos innecesarios, descripciones excesivas y estilos visuales artificiales.

41. Se garantizará la consistencia entre Code acoplado, desacoplado, maximizado y restaurado.

42. Se preservarán las correcciones anteriores de IntelliSense, documentación contextual, integridad de caracteres, delimitadores y continuidad documental.

43. VS Code será una referencia editorial, no una nueva dependencia. Su integración externa permanecerá en Queue conforme a CA-002.

### VII. Requisitos adicionales

Ratifico la incorporación de los siguientes requisitos:

- R38 — Gestión de múltiples documentos y pestañas.
- R39 — Cierre individual y protección de cambios pendientes.
- R40 — Navegación y atajos editoriales.
- R41 — Aceptación de IntelliSense mediante Tab.
- R42 — Configuración persistente de sangría.
- R43 — Formateo conforme a las preferencias editoriales.
- R44 — Estado individual de modificación y guardado.
- R45 — Persistencia independiente de documentos.
- R46 — Refinamiento visual y funcional integral inspirado en VS Code.
- R47 — QA funcional, visual y de regresión de Code.
- R48 — Diagnóstico integral de la regresión de Play Mode.
- R49 — Validación de materialización y configuración del Prefab FPS.
- R50 — Reconciliación del ciclo de vida y ejecución de los scripts FPS.
- R51 — Validación de InputMap, foco y captura del ratón.
- R52 — Validación funcional de CharacterBody3D y Jolt.
- R53 — Validación de Camera3D y control de la cámara.
- R54 — Reconciliación de las autoridades del Gameplay Framework.
- R55 — Validación de transiciones y limpieza del estado de ejecución.
- R56 — QA funcional integral del jugador FPS mediante entrada real.
- R57 — Paridad funcional del gameplay en el Runtime exportado.

Estos requisitos complementan las obligaciones previamente ratificadas, sin sustituirlas ni reducirlas.

### VIII. QA y criterios de aceptación

44. Se reutilizarán `qa-suites.json`, `npm run test:suite` y el perfil acumulado `scripting-typed-node`, ampliando su cobertura según las responsabilidades afectadas.

45. Se reproducirá la incidencia del jugador antes de aplicar su corrección, conservando evidencia de la causa raíz y del comportamiento posterior.

46. El QA del jugador utilizará el Prefab FPS productivo, sus scripts reales, InputMap, Jolt, Camera3D y el Play Mode de Century.

47. Se comprobará mediante entrada real de teclado y ratón que el jugador pueda desplazarse, rotar la cámara, interactuar con el entorno y respetar las colisiones.

48. No se considerará suficiente la existencia de declaraciones, registros, simulaciones aisladas ni comprobaciones estáticas para acreditar el funcionamiento del jugador.

49. Se ejecutarán pruebas funcionales de las pestañas, cierre, guardado independiente, sangría, formateo, autocompletado y atajos de Code.

50. Se conservarán las evidencias anteriores vigentes y se repetirán únicamente las suites afectadas y sus dependencias, culminando con el QA integral correspondiente.

51. Se mantendrán las obligaciones pendientes de Typed Node API, IntelliSense contextual, CSP, rendimiento y Runtime distribuido.

52. No se eliminarán pruebas, debilitarán aserciones, silenciarán errores ni modificarán artificialmente componentes productivos para satisfacer el QA.

### IX. Ejecución integral y cierre

53. Se establece la recuperación funcional de Play Mode y del jugador FPS como prioridad inmediata de la intervención.

54. Se ejecutará la totalidad del alcance dentro de CORR-001, sin abrir otro Sprint, subdividir la intervención ni crear sistemas paralelos.

55. Se actualizarán los contratos, documentación, trazabilidad y Ledger operativo de seis hojas antes de proceder con las modificaciones correspondientes.

56. Se entregará el CHANGE ZIP acumulado, SOURCE_BASELINE, Ledger, inventario integral, SHA-256 y evidencias completas de QA.

57. No se solicitará el cierre definitivo de Scripting mientras existan requisitos activos pendientes o regresiones funcionales sin resolver.

58. Viewport View Modes y la segunda consolidación general permanecerán en Queue hasta la culminación, aprobación y cierre formal de Scripting.

**Listo. CENTURY-ENGINE-SCRIPTING-S01-G001-CORR-001-INTEGRAL-QA-RECONCILIATION-AND-TYPED-API-COMPLETION autoriza comenzar**