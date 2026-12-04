Ratifico el alcance, arquitectura, mecanismos, restricciones y criterios de aceptación del Gate `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY`, conforme a las siguientes disposiciones:

## 1. SOURCE_BASELINE y continuidad

1. Establecer el último SOURCE_BASELINE de Render Stability S01-G001-CORR-001 como punto de partida, previa verificación de su integridad y de las modificaciones locales existentes.

2. Reconocer los resultados de QA local obtenidos, incluyendo la compilación satisfactoria del Editor y Runtime, las 55 comprobaciones Node satisfactorias y los fallos registrados durante las ejecuciones gráficas mediante SwiftShader e Intel.

3. Reconocer que los errores WebGL registrados corresponden a operaciones inválidas sobre recursos GPU y no a la superación de límites temporales de ejecución.

4. Conservar las obligaciones pendientes de S01-G001, CORR-001 y Materiales CORR-004, sin declararlas completadas ni trasladarlas unilateralmente.

5. Mantener la estabilización de las capacidades existentes como prioridad inmediata de Century Engine.

## 2. Propiedad y ciclo de vida de recursos GPU

6. Auditar integralmente el ciclo de vida de los recursos GPU durante la inicialización, utilización, pérdida, restauración y liberación del contexto WebGL2.

7. Investigar las operaciones `deleteBuffer` y `deleteVertexArray` registradas sobre recursos pertenecientes a una generación GPU anterior.

8. Auditar las rutas de liberación de recursos correspondientes a:

   - SceneResources.
   - SceneGraph.
   - Nodos de iluminación.
   - Helpers y gizmos editoriales.
   - Geometrías.
   - Materiales.
   - Texturas.
   - Shadow Maps.
   - Render Targets.
   - Adaptadores gráficos de Century Radiance.
   - Mecanismos internos de administración de recursos de Three.js.

9. Determinar mediante evidencia si los callbacks de liberación conservados por Three.js mantienen referencias a recursos invalidados durante la restauración del contexto.

10. Garantizar que los recursos GPU sean utilizados y liberados exclusivamente dentro de la generación gráfica correspondiente.

11. Diferenciar la propiedad y el ciclo de vida de los datos CPU de los recursos GPU derivados de estos.

12. Preservar las geometrías, materiales, texturas, referencias y demás datos de autoría durante las pérdidas y restauraciones del contexto gráfico.

13. Garantizar que los recursos compartidos no sean liberados mientras existan consumidores legítimos.

14. Evitar liberaciones duplicadas, callbacks obsoletos, referencias inválidas y reconstrucciones innecesarias.

15. Reutilizar los mecanismos existentes de administración de recursos. No introducir otro gestor de recursos GPU ni otra autoridad paralela de renderizado.

16. No interceptar, ignorar o bloquear artificialmente operaciones WebGL inválidas con el propósito de ocultar errores.

17. Acreditar la corrección mediante la ausencia efectiva de operaciones sobre recursos GPU pertenecientes a generaciones anteriores.

## 3. Recuperación gráfica y Shadow Manager

18. Garantizar la recuperación coherente de Renderer, SceneGraph y Century Radiance después de una pérdida real del contexto WebGL2.

19. Conservar las correcciones acreditadas relativas a la asignación, resolución, propiedad y envío de mapas de sombras.

20. Resolver el fallo correspondiente a la comprobación `production Shadow Manager GL clean`.

21. Determinar si el error observado durante Shadow Manager se origina dentro de su ejecución o en operaciones anteriores de liberación de recursos.

22. No modificar Shadow Manager indiscriminadamente cuando la causa del error corresponda a otra autoridad.

23. Garantizar que las operaciones de activación, desactivación, modificación y eliminación de luces mantengan la integridad gráfica.

24. Preservar los contratos de iluminación Static, Stationary y Movable.

25. Garantizar la estabilidad durante Build Lighting, Build Environment, Build All y sus operaciones de cancelación.

26. Garantizar que la entrada y salida de Play Mode no produzca conflictos entre sesiones gráficas, recursos compartidos y generaciones GPU.

27. Conservar las correcciones incorporadas en CORR-001 relativas a SkyMap, materiales ambientales y separación de la resolución visual respecto a los datos ópticos.

## 4. Política general de QA asíncrono

28. Ratifico la adopción de un modelo de QA orientado a eventos, promesas y condiciones verificables de disponibilidad y finalización.

29. Establecer esta política como criterio general obligatorio para los nuevos tests y runners de Century Engine, así como para los existentes cuando sean auditados o intervenidos.

30. Eliminar las esperas temporales arbitrarias utilizadas como sustituto de una confirmación efectiva de disponibilidad o finalización.

31. Eliminar los límites temporales funcionales predeterminados de las pruebas locales cuando su duración dependa de la capacidad del hardware, carga del sistema, inicialización de dependencias o complejidad de la operación.

32. No establecer la velocidad de ejecución como criterio de aceptación de una prueba funcional.

33. Garantizar que las pruebas asíncronas esperen la resolución o rechazo efectivo de las operaciones correspondientes mediante Promise, async/await, eventos o los mecanismos de sincronización existentes.

34. No envolver artificialmente operaciones en promesas cuando estas no representen su finalización efectiva.

35. Garantizar que las promesas se resuelvan o rechacen conforme al contrato real de cada operación.

36. Registrar la duración de las pruebas como información diagnóstica, sin utilizarla como condición de aprobación funcional.

37. Conservar los criterios temporales exclusivamente en benchmarks y pruebas cuyo objetivo explícito sea evaluar rendimiento, latencia o comportamiento temporal.

38. Permitir que el usuario configure voluntariamente límites de ejecución cuando resulte necesario, sin convertirlos en restricciones obligatorias del QA local.

39. Permitir mecanismos de supervisión temporal para entornos CI, siempre que sean explícitos, configurables y diferenciados de los fallos funcionales.

## 5. Sincronización de operaciones

40. Garantizar que los runners esperen condiciones efectivas de disponibilidad y finalización durante:

   - Inicialización de Vite.
   - Apertura y preparación de Electron.
   - Carga de módulos.
   - Inicialización del motor.
   - Disponibilidad de WebGL2.
   - Compilación de shaders.
   - Carga e importación de recursos.
   - Inicialización y ejecución de Workers.
   - Construcción de iluminación.
   - Publicación de resultados.
   - Restauración del contexto gráfico.
   - Reconstrucción de recursos GPU.
   - Actualización de componentes editoriales.
   - Entrada y salida de Play Mode.
   - Finalización y liberación de procesos.

41. Garantizar que las pruebas no validen estados intermedios como si fueran resultados definitivos.

42. Esperar la publicación efectiva de los resultados correspondientes a la revisión y generación gráfica que se está verificando.

43. Impedir que resultados asíncronos obsoletos acrediten operaciones posteriores.

44. Reutilizar los eventos, promesas, estados y mecanismos de sincronización existentes antes de introducir nuevas abstracciones.

45. Evitar consultas continuas, ciclos de espera activos y operaciones de comprobación que produzcan costes injustificados de CPU.

46. Garantizar que los mecanismos de espera liberen sus listeners, suscripciones y referencias después de finalizar o cancelar la operación.

## 6. Cancelación y diagnóstico de operaciones bloqueadas

47. Incorporar o consolidar mecanismos de cancelación mediante AbortSignal, AbortController o los mecanismos equivalentes existentes.

48. Garantizar que el usuario pueda cancelar una ejecución local sin dejar procesos, servidores, Workers o ventanas Electron activos innecesariamente.

49. Detectar la terminación inesperada de los procesos y rechazar las operaciones pendientes con su diagnóstico correspondiente.

50. Exponer la etapa actual de ejecución, la operación pendiente y el último progreso verificable.

51. No declarar una prueba satisfactoria mientras existan operaciones obligatorias sin finalizar.

52. No confundir una operación lenta con una operación funcionalmente incorrecta.

53. No utilizar la ausencia de límites temporales como justificación para ocultar operaciones bloqueadas, promesas que nunca finalizan o defectos de sincronización.

54. Garantizar la limpieza de recursos mediante los mecanismos de finalización correspondientes, independientemente de que la prueba termine satisfactoriamente, falle o sea cancelada.

## 7. Clasificación de resultados

55. Consolidar la clasificación de resultados de QA mediante los siguientes estados:

   - PASS: todas las comprobaciones obligatorias han sido satisfechas.
   - FAIL: se ha detectado un incumplimiento funcional o contractual.
   - ENVIRONMENT: existe un impedimento en el entorno de ejecución.
   - TIMEOUT: se ha superado un límite temporal explícitamente configurado.
   - CANCELLED: la ejecución ha sido cancelada.
   - BLOCKED: existe un prerrequisito incumplido que impide continuar.

56. No clasificar automáticamente un timeout, una dependencia ausente o un proceso externo indisponible como defecto funcional del motor.

57. No clasificar un defecto de implementación como problema del entorno cuando exista evidencia de una operación incorrecta.

58. Garantizar que los fallos del propio fixture, runner o infraestructura de QA puedan identificarse y diferenciarse de los defectos del motor.

59. Preservar los errores originales, stack traces, estados intermedios y evidencias necesarios para determinar el origen del fallo.

60. Garantizar que el resultado exterior del runner sea coherente con las comprobaciones ejecutadas y su estado de finalización.

61. No acreditar PASS mediante resultados parciales, comprobaciones omitidas o procesos terminados prematuramente.

## 8. Integridad de las pruebas

62. Auditar los tests unitarios, de integración, Electron, WebGL2 y los runners existentes para identificar mecanismos de sincronización dependientes de tiempos arbitrarios.

63. Priorizar la infraestructura compartida de QA, evitando repetir la misma solución en cada fixture.

64. Preservar todas las aserciones funcionales vigentes.

65. Corregir los defectos de los tests cuando estos contradigan los contratos reales de los componentes evaluados.

66. Descomponer las aserciones compuestas cuando resulte necesario para identificar con precisión las condiciones incumplidas.

67. No debilitar pruebas, eliminar comprobaciones obligatorias ni modificar expectativas válidas para obtener PASS.

68. No incorporar reintentos automáticos que oculten defectos, comportamientos intermitentes o condiciones de carrera.

69. Garantizar que las pruebas puedan fallar correctamente cuando el motor incumpla sus contratos.

70. Incorporar pruebas de regresión que acrediten el funcionamiento de la infraestructura asíncrona, incluyendo operaciones lentas, rechazo de promesas, cancelaciones, cierre inesperado de procesos y finalización incompleta.

71. Mantener los tests independientes de la velocidad del hardware siempre que su finalidad no sea medir rendimiento.

## 9. Requisitos del Gate

Establezco los siguientes requisitos obligatorios:

- R01 — Auditoría de propiedad y generación de recursos GPU.
- R02 — Corrección de callbacks y referencias gráficas obsoletas.
- R03 — Integridad de recursos compartidos y liberación.
- R04 — Recuperación efectiva de Shadow Manager.
- R05 — Ausencia de operaciones WebGL inválidas.
- R06 — Estabilidad gráfica durante operaciones editoriales.
- R07 — Preservación de las correcciones ambientales anteriores.
- R08 — Consolidación de la infraestructura asíncrona de QA.
- R09 — Eliminación de esperas temporales arbitrarias.
- R10 — Eliminación de límites funcionales predeterminados en QA local.
- R11 — Sincronización mediante eventos, promesas y condiciones verificables.
- R12 — Cancelación, finalización y liberación de procesos.
- R13 — Clasificación y diagnóstico preciso de resultados.
- R14 — Preservación de las aserciones y cobertura histórica.
- R15 — Regresión gráfica mediante SwiftShader e Intel.
- R16 — Trazabilidad, documentación y evidencias de aceptación.

## 10. Arquitectura y restricciones

72. Mantener Renderer como autoridad del contexto WebGL2 y ejecución gráfica.

73. Mantener Century Radiance como autoridad única de iluminación, sombras, transporte lumínico y composición óptica.

74. Mantener SceneGraph como autoridad del estado, jerarquía y transformaciones de los nodos.

75. Preservar la autoridad tecnológica de Three.js sobre sus mecanismos internos de administración gráfica.

76. No modificar directamente dependencias instaladas en `node_modules` como mecanismo de corrección del producto.

77. Cualquier modificación interna de Century Radiance, Three.js o extensión incompatible de sus contratos deberá justificarse mediante evidencia y someterse previamente a ratificación cuando corresponda.

78. Conservar el cierre excepcional de Century Engine S05 y Century Radiance S09 conforme a CR-CA-030.

79. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.

80. No incorporar nuevas dependencias, frameworks de pruebas redundantes, gestores paralelos ni abstracciones injustificadas.

81. Evaluar los costes de CPU, GPU, RAM, VRAM, asignaciones y ciclos de vida considerando el hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM.

82. No acreditar optimizaciones sin benchmarks comparables.

## 11. QA y criterios de aceptación

83. Ejecutar y acreditar las pruebas de regresión correspondientes a:

   - radiance-integration.
   - radiance-integration-electron.
   - asset-inspector-integrity.
   - asset-inspector-integrity-electron.
   - material-editor-refinement.
   - model-material-inspector-ux.
   - Infraestructura de transporte y ejecución de QA.

84. Validar la pérdida y restauración controlada del contexto WebGL2 mediante los mecanismos existentes.

85. Validar la eliminación de nodos, geometrías, luces y helpers después de restaurar el contexto.

86. Garantizar que las pruebas de Shadow Manager superen todas sus comprobaciones, incluyendo la ausencia de errores WebGL.

87. Acreditar que `staleGpuOperations` no registre operaciones inválidas durante las rutas verificadas.

88. Validar las operaciones de construcción, cancelación, actualización de escena y Play Mode.

89. Acreditar que una operación funcionalmente válida pueda finalizar satisfactoriamente aunque su duración sea superior a los límites temporales utilizados anteriormente.

90. Validar que la cancelación explícita y los fallos reales continúen produciendo sus respectivos resultados.

91. Acreditar los resultados mediante pruebas automatizadas, compilación del Editor y Runtime, QA Electron, QA WebGL2 y QA funcional.

92. Diferenciar las evidencias obtenidas mediante SwiftShader de las obtenidas mediante Intel UHD Graphics 605, verificando el dispositivo gráfico utilizado efectivamente.

93. Mantener cero advertencias propias y ausencia de errores WebGL atribuibles a los componentes intervenidos.

## 12. Documentación y entregables

94. Formalizar previamente la política general de QA asíncrono mediante el Amendment correspondiente, sustituyendo exclusivamente las disposiciones incompatibles relativas a límites temporales funcionales y mecanismos de espera.

95. Registrar los requisitos, dependencias, mecanismos, criterios de aceptación y alcance antes de iniciar las modificaciones.

96. Actualizar el Ledger de seis hojas: ROADMAP, BACKLOG, DEPENDENCIES, GATES, EVIDENCE y TRACEABILITY.

97. Entregar CHANGE ZIP, SOURCE_BASELINE y SHA-256, excluyendo builds, cachés y dependencias instaladas.

98. Preservar los contratos, evidencias, archivos e historial existentes.

99. Separar expresamente los estados Implementado, Test PASS, Compilado, QA local PASS, Aprobado y Cerrado.

100. Declarar cualquier bloqueo, impedimento técnico, conflicto contractual o desviación del alcance.

## 13. Continuidad del desarrollo

Ratifico que las obligaciones pendientes de las intervenciones anteriores permanecen vigentes.

Ratifico que la simplificación del catálogo de luces, la rotación efectiva de SkyMap, su sincronización con Directional Light, Physics Material, View Modes y la segunda limpieza general no quedan autorizadas mediante esta corrección.

Ratifico que el objetivo de las pruebas no consiste en garantizar resultados satisfactorios, sino en detectar de manera precisa y reproducible los defectos existentes.

Un test debe fallar porque ha identificado un incumplimiento real, no porque la computadora necesite más tiempo para ejecutar una operación válida.

Ratifico la adopción de promesas, eventos y condiciones verificables de finalización como política general de sincronización de QA de Century Engine.

Ratifico que la prioridad continúa siendo estabilizar y terminar las capacidades existentes del motor antes de continuar ampliándolo.

Listo. CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY autoriza comenzar