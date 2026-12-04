Ratifico la continuación y consolidación integral del Gate `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY`, conservando los requisitos R01–R16, los Amendments ratificados y las obligaciones pendientes, conforme a las siguientes disposiciones:

## 1. Reconocimiento de evidencias

1. Ratifico los resultados satisfactorios acreditados mediante el último QA local:

   - Aplicación del parche de Three.js 0.186.1.
   - Compilación del Editor.
   - Compilación del Runtime.
   - Three.js Context Ownership: 15/15 comprobaciones PASS.
   - Restauraciones consecutivas del contexto WebGL2.
   - Liberación de geometrías sin operaciones sobre generaciones GPU obsoletas.
   - Recuperación de Shadow Manager.
   - Recuperación de Lightmaps, entorno y representación gráfica.
   - Comunicación de progreso y finalización efectiva de los runners ejecutados.

2. Reconozco que estas evidencias fueron obtenidas utilizando Intel UHD Graphics 605 mediante Direct3D11.

3. Reconozco que las 69 comprobaciones individuales de integración Radiance han pasado, pero que el resultado integral de la suite permanece en FAIL debido a cinco operaciones inválidas detectadas durante la liberación final de recursos GPU.

4. Reconozco el resultado favorable del QA visual reportado, sin utilizarlo como sustituto de las verificaciones internas del motor.

5. Reconozco los errores de interacción editorial registrados durante la utilización manual del Editor.

6. Establecer el último SOURCE_BASELINE de CORR-002 Continuation como punto de partida, previa verificación de su integridad y de las modificaciones locales existentes.

7. Preservar las evidencias satisfactorias, sin extender sus conclusiones a componentes o comportamientos todavía no verificados.

## 2. Consolidación del Amendment de propiedad gráfica

Ratifico la continuación de `CE-RENDER-CA-001-THREEJS-CONTEXT-GENERATION-AND-RESOURCE-OWNERSHIP`.

8. Extender el mecanismo de corrección versionado de Three.js a las familias de recursos cuya intervención esté respaldada por las evidencias obtenidas.

9. Reconocer los hallazgos de la auditoría de `WebGLTextures.js`, particularmente los callbacks de liberación asociados a texturas, texturas de profundidad y Render Targets.

10. Corregir la permanencia de callbacks vinculados a administradores gráficos pertenecientes a generaciones invalidadas.

11. Auditar y garantizar la integridad del ciclo de vida de:

   - Texture.
   - DataTexture.
   - CanvasTexture.
   - CubeTexture.
   - DepthTexture.
   - WebGLRenderTarget.
   - WebGLCubeRenderTarget.
   - Framebuffers.
   - Renderbuffers.
   - Recursos multisample.
   - Attachments de color y profundidad.

12. Corregir las cinco operaciones inválidas acreditadas durante el último QA gráfico:

   - Una operación deleteFramebuffer.
   - Una operación deleteRenderbuffer.
   - Tres operaciones deleteTexture.

13. Auditar los mecanismos de liberación asociados a `onTextureDispose`, `onRenderTargetDispose` y los callbacks de asociación de texturas de profundidad.

14. Garantizar que la invalidación de una generación GPU retire exclusivamente las asociaciones pertenecientes a dicha generación.

15. Preservar los datos CPU, imágenes originales, referencias, configuraciones y recursos de autoría necesarios para reconstruir las representaciones gráficas.

16. Preservar los mecanismos de reutilización de TextureSource y las referencias compartidas entre texturas.

17. Garantizar que la invalidación de un contexto no elimine asociaciones legítimas pertenecientes a otros renderizadores o contextos gráficos.

18. Auditar los recursos previamente utilizados que no se encuentren actualmente visibles o incorporados a la escena activa.

19. Garantizar la integridad durante pérdidas y restauraciones consecutivas del contexto WebGL2.

20. Evitar la acumulación de listeners, callbacks, cachés, referencias y recursos obsoletos.

21. Preservar las correcciones acreditadas relativas a Buffers, Vertex Array Objects y geometrías.

22. Extender el mecanismo existente `prepare-three-context-ownership.mjs`, evitando scripts de parcheado redundantes o gestores gráficos paralelos.

23. Garantizar que la corrección sea reproducible, idempotente, verificable y compatible con una instalación limpia de dependencias.

24. Preservar la versión, licencia, atribuciones y procedencia de Three.js.

25. No introducir modificaciones manuales no reproducibles sobre node_modules.

26. No interceptar, ignorar ni alterar artificialmente operaciones WebGL para impedir que los errores sean detectados.

27. Mantener Century Radiance intacto, salvo que una necesidad técnica acreditada requiera una autorización contractual adicional.

## 3. Ampliación contractual de interacción editorial

Ratifico `CE-EDITOR-INPUT-CA-001-POINTER-CAPTURE-AND-LOCK-LIFECYCLE-INTEGRITY`, autorizando su incorporación al alcance de CORR-002 conforme a las siguientes disposiciones:

28. Reconocer que los errores de Pointer Capture y Pointer Lock registrados constituyen defectos de interacción editorial que deben investigarse y corregirse.

29. Auditar las rutas de captura, utilización, transferencia y liberación del puntero dentro del Editor.

30. Localizar mediante evidencia el consumidor responsable de la excepción:

   `InvalidStateError: Failed to execute 'setPointerCapture' on 'Element'`.

31. Investigar las circunstancias que producen el diagnóstico:

   `[Century/Pointer] late-lock`.

32. No establecer una relación causal entre ambos defectos sin evidencia suficiente.

33. Auditar los mecanismos existentes:

   - `src/engine/runtime/input/pointer-capture.js`.
   - `src/core/editor/continuous-grab.js`.
   - Consumidores editoriales de Pointer Capture.
   - Consumidores editoriales de Pointer Lock.

34. Consolidar los mecanismos existentes conforme a EXTEND BEFORE DUPLICATE y Single Source of Truth.

35. No introducir otro administrador paralelo de entrada, captura de puntero o gestos editoriales.

36. Diferenciar Pointer Capture de Pointer Lock, preservando sus respectivas responsabilidades y contratos.

37. Garantizar que la captura del puntero únicamente se solicite cuando las condiciones del gesto, puntero y elemento correspondiente sean válidas.

38. Garantizar la liberación de la captura cuando el gesto finalice, sea cancelado o pierda legítimamente su autoridad.

39. Gestionar correctamente la recepción tardía de resultados asíncronos correspondientes a solicitudes de Pointer Lock anteriores.

40. Impedir que una solicitud obsoleta adquiera autoridad sobre un gesto posterior.

41. Auditar las condiciones de carrera entre:

   - pointerdown.
   - pointermove.
   - pointerup.
   - pointercancel.
   - lostpointercapture.
   - pointerlockchange.
   - pointerlockerror.
   - Pérdida de foco.
   - Cambio de ventana.
   - Destrucción del elemento consumidor.

42. Garantizar que los cambios de foco, cancelaciones y finalizaciones de gestos no dejen estados internos inconsistentes.

43. Preservar los comportamientos editoriales existentes de navegación, selección, transformación, gizmos, Edit Mesh, docking y demás consumidores intervenidos.

44. Garantizar que la entrada y salida de Play Mode mantenga correctamente la autoridad sobre la captura del puntero.

45. Auditar el fallo de captura del ratón registrado en `play-controls.js`, diferenciando las restricciones del fixture automatizado de los defectos reales del producto.

46. No eliminar indiscriminadamente los límites temporales correspondientes al comportamiento interactivo del motor.

47. Diferenciar los límites funcionales de QA de las restricciones temporales justificadas por los contratos de interacción del producto.

48. No ocultar excepciones mediante bloques catch indiscriminados, diagnósticos desactivados o mecanismos que permitan estados inválidos.

49. Acreditar la ausencia de excepciones no controladas de Pointer Capture y la correcta resolución de solicitudes tardías de Pointer Lock en las rutas verificadas.

## 4. Integridad de shaders y advertencias gráficas

50. Auditar las advertencias registradas durante el QA gráfico mediante Intel UHD Graphics 605.

51. Investigar específicamente la advertencia:

   `X4000: use of potentially uninitialized variable (f_lfMetricGlyph)`.

52. Auditar la función correspondiente en `src/engine/runtime/render/shaderlib.js` y sus consumidores.

53. Garantizar que todas las rutas de ejecución relevantes del shader produzcan resultados definidos conforme a su contrato.

54. Preservar la representación visual y funcional de los materiales de blockout y sus mecanismos de representación de medidas.

55. Investigar las advertencias X4122 relativas a precisión numérica.

56. Determinar si dichas advertencias se originan en código propio, shaders generados, dependencias externas o mecanismos de traducción y compilación gráfica.

57. Corregir las causas atribuibles al código propio cuando estén respaldadas por evidencia.

58. No modificar indiscriminadamente constantes, precisión de shaders, cálculos ópticos ni algoritmos gráficos con el único propósito de eliminar advertencias.

59. No desactivar la comprobación de errores de shaders ni ocultar mensajes del compilador gráfico.

60. Diferenciar las advertencias propias de aquellas correspondientes a dependencias externas y al entorno de desarrollo.

61. Registrar la advertencia de Content Security Policy de Electron y determinar su alcance efectivo, sin asumir que desaparece correctamente en distribución únicamente por lo indicado en el mensaje.

62. No debilitar las políticas de seguridad ni modificar la arquitectura de seguridad de Electron fuera del alcance autorizado.

63. Mantener cero advertencias propias en los componentes intervenidos.

## 5. Integridad de la finalización de QA

Ratifico la continuidad de `CE-QA-CA-001-ASYNC-COMPLETION-AND-HARDWARE-INDEPENDENT-VALIDATION`.

64. Preservar la infraestructura de QA orientada a eventos, promesas y condiciones verificables de finalización.

65. Mantener la ausencia de límites funcionales arbitrarios predeterminados.

66. Preservar la comunicación inmediata de etapas, resultados individuales y operaciones pendientes.

67. Corregir la publicación prematura del resultado satisfactorio del fixture de integración Radiance.

68. Establecer que el resultado definitivo de una prueba únicamente pueda publicarse después de completar todas sus operaciones obligatorias, incluyendo la liberación de recursos.

69. Incorporar la finalización y limpieza como parte integral del ciclo de vida de las pruebas.

70. Verificar la ausencia de errores WebGL antes, durante y después de la liberación final de recursos.

71. Garantizar que las comprobaciones de propiedad GPU incluyan todas las operaciones realizadas durante el ciclo de vida completo del fixture.

72. No acreditar la integridad de las generaciones gráficas mediante una comprobación ejecutada antes de las operaciones de liberación que pretende validar.

73. Diferenciar claramente los resultados individuales de las comprobaciones y el resultado integral de la suite.

74. Garantizar que una suite con todas sus comprobaciones funcionales satisfactorias produzca FAIL cuando su finalización detecte un incumplimiento contractual.

75. Preservar las trazas originales, diagnósticos, errores gráficos y estados intermedios.

76. Evitar publicaciones terminales duplicadas o contradictorias.

77. Garantizar que los mecanismos de cancelación, terminación inesperada y limpieza mantengan resultados coherentes.

78. Conservar la clasificación establecida:

   - PASS.
   - FAIL.
   - ENVIRONMENT.
   - TIMEOUT.
   - CANCELLED.
   - BLOCKED.

79. Preservar todas las aserciones y comprobaciones históricas vigentes.

80. No debilitar pruebas, omitir comprobaciones ni modificar expectativas válidas para obtener PASS.

81. No introducir código artificial en el producto destinado exclusivamente a satisfacer los fixtures.

## 6. Pruebas de regresión gráfica

82. Extender `three-context-ownership-electron` para verificar, además de las geometrías, las familias de recursos gráficos intervenidas.

83. Incorporar comprobaciones de liberación de texturas y Render Targets después de restauraciones consecutivas del contexto.

84. Verificar recursos compartidos entre distintos renderizadores y contextos gráficos.

85. Verificar recursos visibles, ocultos y previamente retirados de la escena.

86. Acreditar que los recursos reconstruidos pertenecen a la generación gráfica activa.

87. Acreditar que `staleGpuOperations` permanece vacío durante todo el ciclo de vida de las pruebas, incluida su finalización.

88. Acreditar la ausencia efectiva de GL_INVALID_OPERATION atribuibles a los componentes intervenidos.

89. Preservar la comprobación `production Shadow Manager GL clean`.

90. Preservar la validación de píxeles, materiales, sombras, Lightmaps, reflexiones y representación ambiental.

91. Validar la integridad durante Build Lighting, Build Environment, Build All y sus operaciones de cancelación.

92. Validar las modificaciones ordinarias de transformaciones, Mobility, materiales y propiedades de iluminación.

93. Validar la entrada y salida de Play Mode y la coexistencia de vistas editoriales.

## 7. Pruebas de regresión editorial

94. Incorporar o extender las pruebas existentes de Pointer Capture, Pointer Lock y Continuous Grab.

95. Validar la captura legítima del puntero, finalización normal y cancelación de gestos.

96. Validar solicitudes asíncronas tardías, pérdida de foco y destrucción de consumidores.

97. Validar la coexistencia de gestos consecutivos sin transferencia indebida de autoridad.

98. Validar la navegación y transformación mediante los controles editoriales existentes.

99. Validar que la cancelación de un gesto no interrumpa injustificadamente las operaciones posteriores.

100. Acreditar la ausencia de excepciones no controladas durante las rutas verificadas.

101. Preservar los comportamientos y mecanismos editoriales previamente aprobados.

## 8. QA integral obligatorio

102. Ejecutar y conservar evidencias de las suites correspondientes a:

   - three-context-ownership-electron.
   - radiance-integration.
   - radiance-integration-electron.
   - asset-inspector-integrity.
   - asset-inspector-integrity-electron.
   - material-editor-refinement.
   - material-editor-unified-electron.
   - model-material-inspector-ux.
   - model-material-inspector-ux-electron.
   - Pointer Capture y Pointer Lock.
   - Infraestructura compartida de QA.

103. Ejecutar las suites adicionales cuya necesidad resulte de los componentes efectivamente intervenidos.

104. Acreditar la compilación del Editor y Runtime.

105. Validar el funcionamiento reproducible del mecanismo de parcheado sobre la versión exacta de Three.js utilizada por Century.

106. Diferenciar los resultados obtenidos mediante SwiftShader e Intel UHD Graphics 605.

107. Verificar el dispositivo gráfico efectivamente utilizado durante cada ejecución.

108. Acreditar la estabilidad funcional del producto mediante QA manual, sin utilizarla como sustituto de las pruebas automatizadas.

109. No considerar satisfecho un requisito únicamente porque el defecto correspondiente no resulte visible durante una sesión manual.

## 9. Arquitectura, alcance y restricciones

110. Mantener Unreal Engine 4.1 como referencia arquitectónica primaria de Century Engine.

111. Mantener Renderer como autoridad de ejecución gráfica y del contexto WebGL2.

112. Mantener Three.js como autoridad tecnológica de sus mecanismos internos de administración gráfica.

113. Mantener Century Radiance como autoridad única de iluminación, sombras, transporte lumínico y composición óptica.

114. Mantener SceneGraph como autoridad del estado, jerarquía y transformaciones de los nodos.

115. Mantener los mecanismos existentes de entrada como autoridades de Pointer Capture y Pointer Lock, conforme a sus respectivas responsabilidades.

116. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.

117. No introducir dependencias nuevas, gestores paralelos, abstracciones innecesarias ni refactorizaciones ajenas al alcance.

118. Evaluar los costes de CPU, GPU, RAM, VRAM, asignaciones, listeners y ciclos de vida.

119. Considerar el hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM.

120. No acreditar optimizaciones sin benchmarks comparables.

121. Conservar el cierre excepcional de Century Engine S05 y Century Radiance S09 conforme a CR-CA-030.

## 10. Documentación y entregables

122. Registrar los Amendments, requisitos, mecanismos, dependencias y criterios de aceptación antes de intervenir las fuentes.

123. Actualizar el Ledger de seis hojas: ROADMAP, BACKLOG, DEPENDENCIES, GATES, EVIDENCE y TRACEABILITY.

124. Conservar las evidencias de QA anteriores y registrar los resultados correspondientes a esta intervención.

125. Entregar CHANGE ZIP, SOURCE_BASELINE y SHA-256, excluyendo builds, cachés y dependencias instaladas.

126. Preservar los contratos, archivos, atribuciones e historial del proyecto.

127. Aplicar las disposiciones establecidas de autoría, nomenclatura e higiene de código.

128. Separar expresamente los estados Implementado, Test PASS, Compilado, QA local PASS, Aprobado y Cerrado.

129. Declarar cualquier impedimento técnico, bloqueo, conflicto contractual, desviación o verificación pendiente.

130. No declarar completado CORR-002 mientras permanezcan requisitos obligatorios sin implementar o acreditar.

## 11. Prioridad y continuidad

Ratifico que esta intervención constituye la consolidación de CORR-002 y no la apertura de una nueva corrección destinada a sustituir sus obligaciones.

Ratifico que las verificaciones visuales satisfactorias no invalidan los defectos detectados mediante pruebas automatizadas.

Ratifico que la estabilidad de un motor comprende no solamente su representación gráfica, sino también la integridad de sus datos, recursos, memoria, operaciones asíncronas, interacciones y ciclos de vida.

Ratifico que las pruebas deben acreditar el comportamiento completo de los componentes, desde su inicialización hasta su liberación definitiva.

Ratifico que las obligaciones pendientes de S01-G001, CORR-001 y Materiales CORR-004 permanecen vigentes.

Ratifico que la simplificación del catálogo de luces, la rotación efectiva de SkyMap, su sincronización con Directional Light, Physics Material, View Modes y la segunda limpieza general permanecen fuera del alcance autorizado.

Ratifico que la prioridad de Century Engine continúa siendo estabilizar, consolidar y terminar sus capacidades existentes antes de continuar ampliando el motor.

Listo. CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY autoriza comenzar