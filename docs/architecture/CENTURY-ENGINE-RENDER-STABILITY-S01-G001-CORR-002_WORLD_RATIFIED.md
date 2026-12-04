Ratifico la continuación integral del Gate `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY`, conservando los requisitos R01–R16, las 200 disposiciones de la declaración integral anterior, los Amendments ratificados y las obligaciones pendientes, conforme a las siguientes disposiciones:

## 1. SOURCE_BASELINE y reconocimiento de evidencias

1. Establecer el SOURCE_BASELINE `CENTURY_ENGINE_RENDER_STABILITY_S01_G001_CORR002_INTEGRAL_PARTIAL_SOURCE_BASELINE(1).zip`, compuesto por 5,529 archivos, como punto de partida de esta intervención.

2. Verificar su integridad, procedencia y correspondencia con las modificaciones locales disponibles.

3. Reconozco los resultados funcionales satisfactorios reportados durante el último QA local:

   - La pantalla de carga espera la preparación de Century Radiance.
   - GameManager deja de constituir un requisito obligatorio.
   - SkyMap aparece en Edit Mode y Play Mode.
   - La navegación y los gizmos conservan su funcionamiento general.

4. Reconozco que dichos resultados no constituyen una aprobación integral de los componentes intervenidos.

5. Reconozco que Play Mode continúa presentando errores durante su inicialización y restauración.

6. Reconozco la excepción original actualmente identificada:

   `Error: Recurso mutable de otro contexto de escena`.

7. Reconozco la persistencia de las excepciones relacionadas con setPointerCapture y los diagnósticos late-lock.

8. Reconozco que la pérdida aparente del estado de Century Radiance no acredita por sí sola una pérdida real del contexto WebGL2.

9. Preservar las evidencias satisfactorias anteriores, incluyendo las 21 comprobaciones de propiedad GPU y las 71 comprobaciones de integración Radiance obtenidas mediante Intel UHD Graphics 605.

## 2. Amendment de integridad transaccional de los mundos

Ratifico `CE-WORLD-CA-001-TRANSACTIONAL-WORLD-LIFECYCLE-AND-RESOURCE-ISOLATION`, como extensión de CR-CA-025.

10. Mantener EditorWorld como autoridad de los datos y estados de autoría.

11. Mantener PlayWorld como representación temporal e independiente del mundo de ejecución.

12. Establecer que la entrada y salida de Play Mode constituyen transiciones transaccionales que deben completarse, rechazarse o cancelarse de manera coherente.

13. Garantizar que una transición fallida no destruya ni invalide injustificadamente los recursos necesarios para recuperar EditorWorld.

14. Reutilizar EditorPlaySession, PlayWorld, SceneGraph, SceneResources y los mecanismos de disponibilidad existentes.

15. Auditar integralmente las operaciones:

   - EditorPlaySession.begin().
   - EditorPlaySession.restoreWorld().
   - EditorPlaySession.end().
   - preparePlayResources().
   - enterPlayScene().
   - exitPlayScene().
   - loadScene().
   - syncAll().
   - syncEnvironment().
   - prepareSceneFrame().

16. Diferenciar las operaciones correspondientes a la carga ordinaria de escenas de aquellas destinadas a establecer, sustituir o restaurar un mundo de ejecución.

17. No utilizar indiscriminadamente las operaciones destructivas de carga de escenas durante las transiciones de Play Mode.

18. Garantizar que las operaciones de preparación, montaje, validación, activación, cancelación y liberación respeten la autoridad del mundo correspondiente.

19. No introducir otro administrador de mundos, otro SceneGraph ni un sistema paralelo de ejecución.

## 3. Propiedad de recursos entre EditorWorld y PlayWorld

20. Determinar mediante evidencia el recurso exacto que provoca la excepción registrada en SceneResources.assertOwner().

21. Auditar la ruta de ejecución correspondiente a:

   - SceneResources.assertOwner().
   - SceneResources.captureNode().
   - modelResources().
   - _rebuild().
   - syncObject().
   - syncAll().

22. Identificar el nodo, recurso, propietario original, propietario solicitado y mecanismo que introduce la referencia incompatible.

23. Auditar los mecanismos de creación, caché, clonación, reutilización y liberación de:

   - Geometrías.
   - BufferAttributes.
   - Materiales.
   - Texturas.
   - Uniforms.
   - Shader Materials.
   - Modelos importados.
   - InstancedMesh.
   - Recursos ambientales.
   - Recursos de terreno.
   - Agua y efectos ambientales.
   - Helpers y gizmos.
   - Mesh Clusters.
   - Recursos generados mediante TriangHor.
   - Recursos administrados por scripts.

24. Auditar las referencias globales, cachés estáticas y recursos mutables definidos a nivel de módulo que puedan cruzar entre contextos de escena.

25. Diferenciar los datos CPU inmutables que puedan compartirse legítimamente de los recursos y estados mutables que deban pertenecer exclusivamente a cada mundo.

26. Garantizar que la reutilización de recursos respete sus contratos de propiedad, mutabilidad y ciclo de vida.

27. Evitar la clonación indiscriminada de geometrías, materiales, texturas y datos que puedan compartirse de manera segura.

28. Garantizar que los recursos exclusivos de PlayWorld no modifiquen los datos correspondientes a EditorWorld.

29. Garantizar que la liberación de PlayWorld no destruya recursos que todavía pertenezcan legítimamente a EditorWorld.

30. Preservar SceneResources.assertOwner() como mecanismo de protección arquitectónica.

31. No eliminar, debilitar ni eludir las comprobaciones de propiedad para permitir artificialmente la ejecución de Play Mode.

32. No reasignar arbitrariamente la propiedad de recursos existentes para ocultar referencias incompatibles.

33. Corregir la causa que produce el conflicto, no la comprobación que permite detectarlo.

## 4. Integridad de Century Radiance durante las transiciones

34. Reconozco que loadScene() ejecuta las operaciones clearLights() y reset() sobre la sesión activa de Century Radiance antes de ejecutar el callback mediante el cual enterPlayScene() conserva la sesión editorial.

35. Reconozco que esta secuencia constituye una ruta capaz de invalidar el estado óptico editorial antes de completar la transición a PlayWorld.

36. Corregir el orden y las responsabilidades correspondientes a la conservación, suspensión, activación y liberación de las sesiones gráficas.

37. Garantizar que la sesión editorial no sea destruida o invalidada injustificadamente al preparar PlayWorld.

38. Garantizar que PlayWorld disponga de una sesión óptica válida conforme a sus propias necesidades y contratos.

39. Garantizar que la sesión de ejecución pueda liberarse sin afectar los recursos ópticos pertenecientes al mundo editorial.

40. Garantizar la conservación o recuperación efectiva de:

   - SkyMap.
   - Sky Light.
   - Luces directas.
   - Shadow Maps.
   - Lightmaps.
   - Iluminación indirecta.
   - Capturas de reflexión.
   - Oclusión ambiental.
   - Recursos HDR.
   - Postprocesamiento.
   - Datos ópticos construidos.

41. Preservar los resultados ópticos válidos previamente publicados cuando continúen siendo compatibles con el estado de la escena.

42. No exigir reconstrucciones completas de iluminación cada vez que se inicie, detenga o cancele Play Mode.

43. No utilizar Build Lighting, Build Environment o Build All como mecanismos obligatorios de recuperación ante transiciones ordinarias.

44. Diferenciar expresamente:

   - Pérdida real del contexto WebGL2.
   - Cambio de generación GPU.
   - Invalidación de una revisión espacial.
   - Reinicio de RadianceSceneSession.
   - Liberación de recursos ópticos.
   - Sustitución del mundo activo.
   - Fallo de inicialización de PlayWorld.

45. Garantizar que los diagnósticos permitan identificar cuál de estas condiciones se ha producido.

46. Mantener Century Radiance como autoridad única de iluminación, sombras, transporte lumínico y composición óptica.

47. Autorizar exclusivamente las correcciones necesarias en los mecanismos de integración del host.

48. Cualquier modificación interna de Century Radiance o extensión incompatible de sus contratos deberá justificarse mediante evidencia y someterse previamente a ratificación.

49. Conservar el cierre excepcional de Century Engine S05 y Century Radiance S09 conforme a CR-CA-030.

## 5. Inicialización y restauración transaccional de Play Mode

50. Garantizar que PlayWorld complete la preparación de sus recursos y dependencias obligatorias antes de iniciar el gameplay.

51. Garantizar que la preparación no acredite falsamente la disponibilidad del mundo de ejecución.

52. Mantener diferenciados los estados de preparación, ejecución, detención, cancelación, fallo y restauración.

53. Reutilizar los mecanismos de disponibilidad establecidos en CE-EDITOR-STARTUP-CA-001.

54. Garantizar que las transiciones obsoletas o canceladas no publiquen resultados correspondientes a mundos anteriores.

55. Preservar durante la entrada y salida de Play Mode:

   - Proyecto de autoría.
   - Escena activa.
   - Nodos y jerarquías.
   - Transformaciones.
   - Selección.
   - Cámara editorial.
   - Herramienta activa.
   - Gizmos.
   - Historial Undo/Redo.
   - Configuraciones editoriales.
   - Referencias de recursos.
   - Materiales.
   - Terrain.
   - Estado óptico válido.

56. Garantizar que las modificaciones efectuadas durante el gameplay no se persistan involuntariamente sobre los datos de autoría.

57. Garantizar que las inicializaciones fallidas permitan recuperar completamente EditorWorld.

58. Garantizar que los fallos durante la restauración conserven los diagnósticos originales y no oculten estados inconsistentes.

59. Garantizar que todas las operaciones de finalización y liberación sean coherentes ante solicitudes repetidas de detención o cancelación.

60. No declarar restaurado el mundo editorial mientras existan recursos obligatorios indisponibles o errores de recuperación pendientes.

61. No utilizar reinicios silenciosos del Editor como mecanismo de recuperación.

## 6. Paridad gráfica entre vistas

62. Completar las obligaciones pendientes de paridad gráfica entre Edit Mode, Play Mode y Runtime independiente.

63. Preservar la corrección funcional reportada respecto a la representación de SkyMap en ambas vistas.

64. Auditar las diferencias restantes entre drawDirect(), drawObserver() y los mecanismos de composición gráfica existentes.

65. Garantizar la representación de las capacidades ópticas habilitadas bajo condiciones comparables.

66. Conservar las diferencias legítimas de cámaras, herramientas editoriales, Show Flags y estados de gameplay.

67. Garantizar la correcta propiedad de texturas, Framebuffers, Render Targets y demás recursos correspondientes a cada contexto gráfico.

68. No compartir directamente objetos GPU entre contextos WebGL2 incompatibles.

69. No introducir otro pipeline, otra autoridad de iluminación ni mecanismos de composición redundantes.

## 7. Pointer Capture y Pointer Lock

Ratifico la continuidad de `CE-EDITOR-INPUT-CA-001-POINTER-CAPTURE-AND-LOCK-LIFECYCLE-INTEGRITY`.

70. Localizar mediante evidencia el consumidor exacto responsable de la excepción setPointerCapture registrada en el bundle compilado.

71. Utilizar las fuentes originales, source maps o mecanismos de diagnóstico verificables para identificar la ruta real de ejecución.

72. Auditar los consumidores propios y los controles nativos de Three.js, incluyendo TransformControls y OrbitControls cuando corresponda.

73. Corregir las solicitudes inválidas de captura del puntero.

74. Corregir las condiciones de carrera relacionadas con solicitudes tardías de Pointer Lock.

75. Impedir que solicitudes obsoletas interfieran con gestos posteriores o cambios de autoridad entre EditorWorld y PlayWorld.

76. Garantizar la integridad durante:

   - Navegación mediante clic derecho.
   - Navegación mediante botón central.
   - Traslación, rotación y escala.
   - Selección de nodos.
   - Edit Mesh.
   - Docking.
   - Cambios de foco.
   - Cancelación de gestos.
   - Entrada y salida de Play Mode.

77. Preservar las capacidades de interacción que funcionan actualmente.

78. No introducir otro administrador de entrada.

79. No ocultar excepciones, desactivar diagnósticos ni ignorar condiciones inválidas.

## 8. Conservación de las correcciones anteriores

80. Preservar CE-GAMEPLAY-CA-001 y el carácter opcional de GameManager.

81. Preservar CE-EDITOR-STARTUP-CA-001 y el funcionamiento efectivo de la pantalla de carga.

82. Completar las verificaciones pendientes de disponibilidad, cancelación y recuperación de recursos.

83. Preservar CE-RENDER-CA-001 y las correcciones acreditadas de propiedad de recursos GPU.

84. Preservar la corrección versionada y reproducible de Three.js 0.186.1.

85. Preservar las correcciones correspondientes a materiales, texturas, SkyMap y resolución ambiental.

86. Mantener las obligaciones pendientes relativas a las advertencias X4122, CSP y demás diagnósticos atribuibles a los componentes intervenidos.

87. No reintroducir la advertencia X4000 corregida anteriormente.

88. No modificar componentes funcionales sin una necesidad acreditada.

## 9. Robustez y representatividad de QA

Ratifico la continuidad de `CE-QA-CA-001-ASYNC-COMPLETION-AND-HARDWARE-INDEPENDENT-VALIDATION`.

89. Reconozco que las pruebas satisfactorias anteriores no han reproducido suficientemente las condiciones de la escena utilizada durante el QA manual.

90. Ampliar el fixture existente play-world-resource-integrity.html sin eliminar sus comprobaciones vigentes.

91. Incorporar escenas de integración que representen condiciones reales de producción mediante recursos existentes:

   - Primitivas.
   - Geometrías modificadas mediante Edit Mesh.
   - Modelos importados.
   - Materiales compartidos.
   - Materiales locales y overrides.
   - Modelos con múltiples slots.
   - Texturas compartidas.
   - Shaders personalizados.
   - Terrain.
   - Agua.
   - Luces Static, Stationary y Movable.
   - SkyMap.
   - Sky Light.
   - Lightmaps.
   - Iluminación indirecta.
   - Reflection Captures.
   - Mesh Clusters.
   - Nodos compatibles de gameplay.

92. Determinar y reproducir específicamente la combinación de recursos responsable de la excepción de propiedad observada.

93. No limitar la validación del aislamiento entre mundos a una única primitiva o escena elemental.

94. Incorporar comprobaciones de propiedad antes, durante y después de las transiciones.

95. Verificar la identidad, mutabilidad, referencias y liberación de los recursos correspondientes a cada mundo.

96. Incorporar pruebas de fallo durante las diferentes etapas reales de preparación y montaje de PlayWorld.

97. Verificar que EditorWorld pueda recuperarse después de una preparación fallida, cancelada o interrumpida.

98. Verificar que Century Radiance conserve o recupere efectivamente sus recursos ópticos.

99. Validar entradas y salidas consecutivas de Play Mode.

100. Validar escenas con GameManager, sin GameManager y con referencias explícitas inválidas.

101. Validar cambios de escena durante la ejecución y la posterior restauración del mundo editorial.

102. Validar la coexistencia de Edit Mode y Play Mode con recursos gráficos activos.

103. Verificar que las operaciones de Play Mode no modifiquen los datos persistidos de autoría.

104. Verificar que la liberación final no produzca operaciones GPU inválidas.

105. Verificar que no existan acumulaciones injustificadas de listeners, Workers, referencias, materiales, texturas y Render Targets después de transiciones consecutivas.

106. Validar los gestos del puntero durante la utilización real del Editor y sus transiciones.

107. Mantener todas las aserciones históricas vigentes.

108. No debilitar pruebas, eliminar comprobaciones obligatorias ni introducir código artificial destinado exclusivamente a obtener PASS.

## 10. Runners y finalización efectiva

109. Reutilizar y extender las suites correspondientes a:

   - architecture-realignment-resource-isolation.
   - architecture-realignment-viewport-world.
   - architecture-realignment-viewport-world-electron.
   - radiance-integration.
   - radiance-integration-electron.
   - three-context-ownership-electron.
   - integral-pointer-recovery.
   - integral-pointer-recovery-electron.
   - GameMode y Gameplay Framework.
   - Inicialización y disponibilidad del Editor.
   - Materiales y recursos.
   - Runtime independiente.

110. Ejecutar las regresiones adicionales exigidas por la declaración integral anterior.

111. Mantener el modelo de pruebas basado en promesas, eventos y condiciones verificables de disponibilidad y finalización.

112. No introducir límites temporales funcionales arbitrarios dependientes de la velocidad del hardware.

113. Garantizar la comunicación efectiva del progreso y las operaciones pendientes.

114. Garantizar la resolución, rechazo, cancelación y liberación de los recursos utilizados por cada prueba.

115. Publicar el resultado definitivo únicamente después de completar todas las comprobaciones obligatorias y la liberación final.

116. Diferenciar defectos del producto, defectos del fixture y bloqueos del entorno.

117. Mantener la clasificación PASS, FAIL, ENVIRONMENT, TIMEOUT, CANCELLED y BLOCKED.

118. Acreditar la compilación del Editor y Runtime.

119. Acreditar los resultados gráficos mediante SwiftShader e Intel UHD Graphics 605, diferenciando las evidencias correspondientes.

120. No utilizar resultados de pruebas anteriores como evidencia de que una nueva implementación funciona correctamente.

## 11. Rendimiento y arquitectura

121. Mantener Unreal Engine 4.1 como referencia técnica, arquitectónica y editorial primaria.

122. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.

123. Mantener SceneGraph, SceneResources, Renderer, Century Radiance, EditorPlaySession, GameMode y PlayerController dentro de sus respectivas responsabilidades.

124. Evaluar los costes de preparación, conservación y restauración de los mundos en CPU, GPU, RAM y VRAM.

125. Evitar mantener indiscriminadamente dos mundos completos con todos sus recursos GPU residentes cuando no resulte necesario.

126. Considerar como hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM, especialmente mediante el perfil Compatibility.

127. No acreditar optimizaciones ni reducciones de consumo sin benchmarks comparables.

128. No introducir nuevas dependencias, autoridades redundantes, mecanismos experimentales ni abstracciones injustificadas.

129. No realizar refactorizaciones ajenas al alcance autorizado.

130. Mantener cero advertencias propias en los componentes intervenidos.

## 12. Documentación y entregables

131. Formalizar CE-WORLD-CA-001 y actualizar la documentación contractual antes de intervenir las fuentes.

132. Mantener las disposiciones compatibles de CR-CA-025 y los demás Amendments ratificados.

133. Actualizar el Ledger antes de implementar, conforme al procedimiento establecido.

134. Conservar las seis hojas obligatorias: ROADMAP, BACKLOG, DEPENDENCIES, GATES, EVIDENCE y TRACEABILITY.

135. Registrar individualmente la causa raíz identificada, los recursos afectados, el mecanismo de corrección y las evidencias correspondientes.

136. Preservar los contratos, archivos, atribuciones, fechas originales, evidencias e historial.

137. Aplicar las disposiciones de autoría, nomenclatura e higiene de código ratificadas.

138. Entregar CHANGE ZIP, SOURCE_BASELINE, Ledger y SHA-256.

139. Excluir builds, cachés y dependencias instaladas de los entregables.

140. Separar expresamente los estados Implementado, Test PASS, Compilado, QA local PASS, Aprobado y Cerrado.

141. Declarar cualquier bloqueo, desviación contractual, limitación técnica o requisito pendiente.

## 13. Criterios de aceptación y continuidad

Ratifico que CORR-002 no podrá considerarse integralmente completado mientras permanezcan defectos que impidan iniciar, ejecutar, detener o restaurar correctamente Play Mode.

Ratifico que la protección de propiedad de SceneResources debe conservarse y que corresponde corregir los mecanismos que infringen sus contratos.

Ratifico que Century Radiance no debe perder injustificadamente su estado como consecuencia de las transiciones entre EditorWorld y PlayWorld.

Ratifico que la solución debe abordar las causas arquitectónicas de los defectos identificados, no limitarse a corregir sus síntomas visuales.

Ratifico que los resultados satisfactorios de la pantalla de carga, GameManager opcional y representación ambiental deben preservarse.

Ratifico que la corrección debe acreditarse mediante pruebas representativas de escenas reales, no exclusivamente mediante escenas elementales.

Ratifico que las obligaciones pendientes de S01-G001, CORR-001, CORR-002 y Materiales CORR-004 permanecen vigentes.

Ratifico que la simplificación del catálogo de luces, la rotación efectiva de SkyMap, su sincronización con Directional Light, Physics Material, View Modes y la segunda limpieza general permanecen fuera del alcance de implementación de esta intervención.

Ratifico que la prioridad continúa siendo estabilizar Century Engine para comenzar la producción de videojuegos, sin ampliar indefinidamente sus capacidades.

Listo. CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-002-GPU-RESOURCE-OWNERSHIP-AND-ASYNC-QA-INTEGRITY autoriza comenzar