Ratifico la continuación integral del Gate `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY`, conservando los requisitos R01–R16, las obligaciones anteriores y los criterios de aceptación establecidos, conforme a las siguientes disposiciones:

## 1. Evidencias y continuidad

1. Reconozco que la última entrega de CORR-002 constituye una implementación parcial y no satisface integralmente los criterios de aceptación.

2. Reconozco que la infraestructura de QA presenta deficiencias de comunicación, seguimiento y finalización que impiden validar adecuadamente sus resultados.

3. Reconozco las evidencias obtenidas mediante SwiftShader e Intel, relativas a operaciones de eliminación de recursos GPU pertenecientes a generaciones gráficas anteriores.

4. Reconozco los hallazgos de la auditoría de los archivos proporcionados de Three.js:

   - WebGLRenderer.js.
   - WebGLGeometries.js.
   - WebGLAttributes.js.
   - WebGLBindingStates.js.

5. Establecer el último SOURCE_BASELINE de CORR-002 como punto de partida, previa verificación de su integridad y de las modificaciones locales existentes.

6. Conservar todas las evidencias, contratos, archivos, requisitos y obligaciones pendientes de las intervenciones anteriores.

## 2. Amendment de propiedad de recursos gráficos

Ratifico `CE-RENDER-CA-001-THREEJS-CONTEXT-GENERATION-AND-RESOURCE-OWNERSHIP`, conforme a las siguientes disposiciones:

7. Mantener Three.js como autoridad tecnológica de sus mecanismos internos de administración gráfica.

8. Reconocer que la reconstrucción de los administradores internos de Three.js durante la restauración del contexto puede conservar callbacks de liberación vinculados a administradores de generaciones anteriores.

9. Autorizar la corrección controlada de dicho mecanismo cuando la auditoría de las fuentes y las evidencias disponibles acrediten su necesidad.

10. Priorizar una solución mediante mecanismos públicos o correcciones oficiales compatibles de Three.js cuando estos satisfagan íntegramente los requisitos.

11. Cuando resulte necesaria una modificación interna de Three.js, establecer un mecanismo de parcheado versionado, reproducible y documentado dentro del proyecto.

12. No depender de modificaciones manuales realizadas directamente sobre `node_modules`.

13. Garantizar que cualquier corrección aplicada a Three.js pueda reproducirse durante una instalación limpia de las dependencias.

14. Preservar la licencia, atribución, versión de procedencia e integridad de los componentes de terceros.

15. No actualizar indiscriminadamente Three.js ni sustituir su backend gráfico como mecanismo para resolver el defecto identificado.

16. No introducir un fork completo de Three.js cuando una corrección localizada resulte suficiente.

17. Auditar los posibles efectos de la corrección sobre Renderer, Century Radiance, TSL, materiales, shaders, sombras y demás consumidores existentes.

18. Mantener la corrección limitada a los mecanismos cuya intervención resulte necesaria y esté respaldada por evidencia.

## 3. Ciclo de vida GPU

19. Corregir la permanencia de callbacks asociados a administradores gráficos invalidados.

20. Garantizar que las referencias a Buffers, Vertex Array Objects, Textures, Render Targets y demás recursos GPU sean coherentes con la generación gráfica activa.

21. Garantizar que la invalidación de una generación GPU retire correctamente sus asociaciones y callbacks obsoletos.

22. Diferenciar la invalidación de recursos GPU de la destrucción de los datos CPU utilizados para reconstruirlos.

23. Preservar las geometrías, materiales, texturas, nodos y demás recursos originales del proyecto durante la recuperación gráfica.

24. Garantizar que la restauración del contexto permita reconstruir los recursos necesarios sin duplicar innecesariamente sus representaciones CPU.

25. Auditar los recursos que hayan sido renderizados anteriormente, aunque no se encuentren actualmente visibles o incorporados a la escena activa.

26. Garantizar la integridad de los recursos compartidos entre consumidores, vistas editoriales y sesiones gráficas compatibles.

27. Garantizar que la corrección no afecte negativamente a otros renderizadores o contextos que utilicen los mismos recursos CPU.

28. Evitar la acumulación de callbacks, cachés, referencias y recursos obsoletos durante pérdidas y restauraciones consecutivas.

29. No utilizar interceptores de WebGL para ignorar operaciones inválidas, alterar artificialmente sus resultados o impedir que los errores sean detectados.

30. No eliminar indiscriminadamente listeners, materiales o geometrías como mecanismo de recuperación.

31. No utilizar reinicios silenciosos del Editor ni reconstrucciones completas injustificadas del motor.

32. Acreditar la ausencia de operaciones inválidas sobre recursos GPU pertenecientes a generaciones anteriores.

## 4. Estabilidad gráfica del producto

33. Garantizar que la corrección resuelva el fallo registrado en `production Shadow Manager GL clean`.

34. Preservar las comprobaciones satisfactorias relativas a asignación, resolución, propiedad y envío de Shadow Maps.

35. Garantizar que la modificación de transformaciones, Mobility, materiales y propiedades de los nodos no provoque pérdidas injustificadas de la representación gráfica.

36. Garantizar la estabilidad durante la activación, desactivación, creación y eliminación de luces.

37. Garantizar la integridad durante Build Lighting, Build Environment, Build All y sus operaciones de cancelación.

38. Preservar el cielo configurado, materiales, sombras, reflexiones, Lightmaps y demás resultados válidos conforme a sus respectivos contratos.

39. Garantizar la recuperación efectiva después de pérdidas reales del contexto WebGL2.

40. Verificar las operaciones de entrada y salida de Play Mode, así como la coexistencia de las vistas editoriales correspondientes.

41. Conservar las correcciones ambientales incorporadas en CORR-001.

42. Mantener Century Radiance como autoridad única de iluminación, sombras, transporte lumínico y composición óptica.

43. No modificar internamente Century Radiance sin la autorización contractual específica correspondiente.

## 5. Consolidación del Amendment de QA

Ratifico la continuidad y aplicación efectiva de `CE-QA-CA-001-ASYNC-COMPLETION-AND-HARDWARE-INDEPENDENT-VALIDATION`.

44. Mantener el modelo de QA orientado a eventos, promesas y condiciones verificables de finalización.

45. Mantener la ausencia de límites funcionales predeterminados para las pruebas locales cuya duración dependa del hardware.

46. Reconocer que eliminar los límites temporales no autoriza que las pruebas permanezcan indefinidamente bloqueadas sin información, diagnóstico ni mecanismos de cancelación.

47. Garantizar que todas las operaciones asíncronas posean mecanismos efectivos de resolución, rechazo y cancelación.

48. Auditar las promesas que dependan de eventos externos cuya emisión no esté garantizada.

49. Garantizar la detección de errores de inicialización, operaciones rechazadas, procesos terminados inesperadamente y estados incompatibles con la continuación de las pruebas.

50. Reutilizar las autoridades y mecanismos de sincronización existentes antes de introducir nuevas abstracciones.

51. No sustituir las esperas arbitrarias por promesas que permanezcan pendientes indefinidamente sin mecanismos de diagnóstico.

52. Conservar los límites temporales explícitamente configurados para CI, supervisión, terminación de procesos y pruebas de rendimiento, diferenciándolos de los criterios de aceptación funcional.

## 6. Visibilidad y progreso de QA

53. Garantizar que todos los runners comuniquen inmediatamente el inicio de su ejecución.

54. Mostrar en tiempo real las etapas relevantes de preparación, inicialización, ejecución, validación y liberación.

55. Comunicar el inicio de cada prueba y su resultado individual cuando finalice.

56. No retener toda la información de ejecución hasta que termine la suite completa.

57. Mostrar la operación actualmente pendiente y la condición cuya satisfacción se está esperando.

58. Registrar el tiempo transcurrido como información diagnóstica, sin convertirlo en un criterio funcional de aprobación.

59. Incorporar mecanismos de comunicación periódica del estado cuando una operación prolongada no produzca eventos de progreso.

60. Garantizar que estos mecanismos de comunicación no introduzcan ciclos activos de espera, consultas excesivas ni costes injustificados de CPU.

61. Permitir ejecutar las pruebas Electron en modo visible cuando se requiera inspección gráfica o diagnóstico manual.

62. Conservar el modo de ejecución oculto cuando corresponda a pruebas automatizadas que no requieran intervención visual.

63. Garantizar que ambos modos comuniquen su progreso mediante la terminal.

64. Reutilizar la infraestructura compartida de QA para proporcionar un comportamiento coherente entre las distintas suites.

65. No desarrollar runners paralelos para resolver deficiencias que correspondan a la infraestructura existente.

## 7. Finalización, bloqueo y cancelación

66. Garantizar que la inicialización de Vite, Electron, WebGL2, Workers y demás dependencias produzca estados verificables de disponibilidad o error.

67. Garantizar que las pruebas de pérdida y restauración del contexto comuniquen cada etapa de la operación.

68. Verificar previamente la disponibilidad de los mecanismos necesarios para provocar pérdidas controladas de contexto.

69. Garantizar que los listeners se registren antes de iniciar las operaciones cuyos eventos deben observar.

70. Evitar condiciones de carrera que puedan provocar la pérdida de eventos de finalización.

71. Garantizar que el cierre inesperado de Electron, Vite o cualquier proceso requerido rechace las operaciones pendientes.

72. Garantizar la cancelación mediante Ctrl+C y los mecanismos de cancelación programática correspondientes.

73. Garantizar que la cancelación libere los listeners, suscripciones, Workers, servidores y procesos utilizados durante la ejecución.

74. Diferenciar una operación lenta de una operación cuyo avance resulte imposible conforme a un estado de error verificable.

75. No clasificar una operación como bloqueada exclusivamente por el tiempo transcurrido.

76. Garantizar que los runners produzcan un resultado terminal cuando las operaciones correspondientes finalicen, fallen o sean canceladas.

77. Mantener la clasificación establecida:

   - PASS.
   - FAIL.
   - ENVIRONMENT.
   - TIMEOUT.
   - CANCELLED.
   - BLOCKED.

78. Identificar expresamente los defectos de la infraestructura QA, diferenciándolos de los defectos funcionales del motor.

79. No acreditar PASS mientras permanezcan comprobaciones obligatorias sin ejecutar o finalizar.

## 8. Integridad y alcance de las pruebas

80. Auditar los runners, fixtures y pruebas existentes para identificar esperas arbitrarias, límites funcionales predeterminados, promesas sin finalización y deficiencias de diagnóstico.

81. Completar la intervención de la infraestructura compartida y adaptar los runners especializados que todavía contradigan el Amendment de QA.

82. Preservar las aserciones, comprobaciones y cobertura histórica vigentes.

83. No debilitar pruebas ni modificar expectativas válidas para obtener resultados satisfactorios.

84. No introducir reintentos que oculten condiciones de carrera, errores gráficos o defectos intermitentes.

85. Incorporar regresiones que verifiquen:

   - Operaciones prolongadas que finalizan correctamente.
   - Resolución y rechazo de promesas.
   - Eventos de finalización.
   - Cancelación explícita.
   - Cierre inesperado de procesos.
   - Comunicación de progreso.
   - Liberación de recursos.
   - Resultados incompletos.
   - Detección de fallos funcionales reales.

86. Utilizar la prueba aislada `three-context-ownership-electron` como instrumento de diagnóstico y regresión de la dependencia gráfica.

87. No utilizar dicha prueba aislada como sustituto del QA integral de Century Engine.

88. Priorizar la resolución efectiva del defecto del producto sobre la incorporación indefinida de nuevas pruebas diagnósticas.

## 9. QA gráfico obligatorio

89. Ejecutar y acreditar las suites correspondientes a:

   - three-context-ownership-electron.
   - radiance-integration.
   - radiance-integration-electron.
   - asset-inspector-integrity.
   - asset-inspector-integrity-electron.
   - material-editor-refinement.
   - material-editor-unified-electron.
   - model-material-inspector-ux.
   - model-material-inspector-ux-electron.
   - Infraestructura compartida de QA.

90. Validar pérdidas y restauraciones consecutivas del contexto gráfico.

91. Validar la liberación de geometrías que permanezcan visibles y de aquellas que hayan sido retiradas de la escena antes de restaurar el contexto.

92. Validar la creación y eliminación de luces, geometrías, helpers y recursos compartidos después de la restauración.

93. Validar la coexistencia de distintos contextos gráficos cuando compartan recursos CPU.

94. Acreditar que `staleGpuOperations` no registre operaciones inválidas en las rutas verificadas.

95. Acreditar la ausencia efectiva de `GL_INVALID_OPERATION` atribuibles al defecto intervenido.

96. Garantizar que la restauración gráfica preserve los resultados visuales correspondientes.

97. Diferenciar las evidencias obtenidas mediante SwiftShader de las obtenidas mediante Intel UHD Graphics 605, verificando el dispositivo efectivamente utilizado.

98. Validar una instalación limpia de dependencias y la aplicación reproducible de cualquier corrección autorizada de Three.js.

99. Acreditar la compilación del Editor y Runtime, así como la paridad de los consumidores correspondientes.

## 10. Arquitectura y restricciones

100. Mantener Renderer como autoridad del contexto WebGL2 y ejecución gráfica.

101. Mantener SceneGraph como autoridad de los nodos, jerarquía, transformaciones y estado de la escena.

102. Mantener Century Radiance como autoridad óptica.

103. Mantener Three.js como autoridad tecnológica de sus mecanismos internos de renderizado.

104. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.

105. No incorporar nuevas dependencias, frameworks redundantes, gestores gráficos paralelos ni abstracciones injustificadas.

106. Evaluar los costes de CPU, GPU, RAM, VRAM, asignaciones, referencias y ciclos de vida.

107. Considerar el hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM.

108. No acreditar optimizaciones sin benchmarks comparables.

109. Conservar el cierre excepcional de Century Engine S05 y Century Radiance S09 conforme a CR-CA-030.

## 11. Documentación y entregables

110. Registrar los Amendments, requisitos, mecanismos, dependencias y criterios de aceptación antes de iniciar las modificaciones.

111. Actualizar el Ledger de seis hojas: ROADMAP, BACKLOG, DEPENDENCIES, GATES, EVIDENCE y TRACEABILITY.

112. Entregar CHANGE ZIP, SOURCE_BASELINE y SHA-256, excluyendo builds, cachés y dependencias instaladas.

113. Conservar los mecanismos reproducibles de corrección de dependencias dentro de los archivos fuente correspondientes.

114. Preservar los contratos, archivos, evidencias e historial del proyecto.

115. Mantener cero advertencias propias en los componentes intervenidos.

116. Separar expresamente los estados Implementado, Test PASS, Compilado, QA local PASS, Aprobado y Cerrado.

117. Declarar cualquier bloqueo, impedimento técnico, conflicto contractual o desviación del alcance.

118. No declarar completado CORR-002 mientras permanezcan requisitos obligatorios sin implementar o acreditar.

## 12. Prioridad y continuidad

Ratifico que esta intervención constituye la continuación integral de CORR-002 y no la apertura de una nueva corrección destinada a sustituir sus obligaciones.

Ratifico que la infraestructura de QA debe ser independiente de la velocidad del hardware, pero también debe comunicar su progreso, detectar errores, finalizar correctamente y permitir la cancelación.

Una promesa que permanece indefinidamente pendiente sin diagnóstico ni posibilidad de intervención no constituye una solución profesional de sincronización.

Ratifico que las pruebas deben detectar defectos reales del motor y que su modificación nunca deberá utilizarse para ocultarlos.

Ratifico que la simplificación del catálogo de luces, la rotación efectiva de SkyMap, su sincronización con Directional Light, Physics Material, View Modes y la segunda limpieza general permanecen fuera del alcance autorizado.

Ratifico que la prioridad continúa siendo estabilizar y terminar las capacidades existentes de Century Engine, evitando la acumulación de implementaciones parciales y correcciones que no resuelvan los problemas del producto.

Listo. CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY autoriza comenzar