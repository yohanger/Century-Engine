# CENTURY ENGINE — AnimationTree S01-G004

Ratifico `CE-ANIMATION-CA-007-INTERNAL-MOTION-CONTRACT-AND-ANIMATION-CONTROL-AUTHORITY` conforme a las siguientes disposiciones:

## I. Autoridad arquitectónica

1. Ratifico AnimationTree como autoridad exclusiva de evaluación, reproducción, mezcla y transición de animaciones.

2. Ratifico Events como autoridad del movimiento, navegación, comportamiento y ejecución de comandos de sus instancias.

3. Events deberá reconocer automáticamente la presencia de nodos AnimationTree dentro de los Prefabs utilizados como gráficos.

4. Events deberá comunicar los datos efectivos de movimiento mediante contratos internos, sin asumir responsabilidades correspondientes a la evaluación de animaciones.

5. AnimationTree será responsable de interpretar dichos datos y determinar los estados, animaciones y transiciones correspondientes.

6. Se sustituirán expresamente las disposiciones de `CE-ANIMATION-CA-002` que establecen la configuración editorial de las vinculaciones de locomoción desde Gráficos de Events.

7. Se conservarán las demás disposiciones contractuales vigentes que no entren en conflicto con esta nueva autoridad.

8. Se utilizará Unity Animator y su API como referencia técnica para la comunicación entre gameplay y animaciones, conservando la arquitectura propia de Century Engine y las capacidades existentes de AnimationTree.

9. Se aplicarán los principios EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.

## II. Integración interna con Events

10. Se eliminará de la sección Gráficos de Events cualquier interfaz destinada a configurar directamente las vinculaciones de locomoción de AnimationTree.

11. No deberán exponerse en dicha sección controles de parámetros, destinos, escalas, límites, locomoción automática ni configuraciones internas pertenecientes al sistema de animaciones.

12. La detección de AnimationTree y la comunicación con sus instancias deberán realizarse internamente.

13. Events deberá proporcionar los datos correspondientes al movimiento efectivo de sus instancias, incluyendo velocidad, dirección, desplazamiento, rotación y demás estados de movimiento acreditados por los contratos productivos.

14. AnimationTree deberá poder utilizar estos datos como fuentes de sus parámetros.

15. La asociación entre las fuentes automáticas y los parámetros de animación deberá configurarse desde el propio recurso BlendTree.

16. No se dependerá exclusivamente de coincidencias entre nombres de parámetros para establecer las vinculaciones automáticas.

17. Events no deberá conocer los nombres de los estados de locomoción ni determinar directamente qué animación corresponde a cada situación de movimiento.

18. Se garantizará el funcionamiento de personajes animados mediante movimiento automático, rutas, navegación y demás mecanismos productivos de Events.

19. Se evitarán búsquedas recurrentes de nodos, recursos y parámetros por fotograma cuando puedan resolverse mediante referencias e índices existentes.

20. Se garantizará la liberación y actualización de las vinculaciones internas al cambiar de gráfico, página, Prefab, escena o instancia.

## III. Herencia real de AnimationTree

21. Ratifico la jerarquía `Node3D → Mesh → AnimationTree`.

22. AnimationTree deberá heredar las propiedades, capacidades y mecanismos editoriales correspondientes a Mesh.

23. La herencia deberá materializarse tanto en el código productivo como en el Inspector, serialización, representación visual y API pública.

24. Se eliminarán las restricciones editoriales injustificadas que impidan mostrar propiedades heredadas debido a comprobaciones exclusivas de tipos concretos.

25. AnimationTree deberá conservar los controles visuales compartidos con Mesh y las primitivas cuando sus capacidades resulten aplicables.

26. El Inspector deberá proporcionar las secciones correspondientes a Transform, Mesh Filter, materiales, geometría, renderizado, Prefabs, Scripting y demás propiedades heredadas aplicables.

27. Mesh Filter deberá permitir seleccionar las geometrías compatibles y asignar recursos Mesh importados desde Project.

28. Las propiedades particulares de AnimationTree deberán incorporarse como una sección especializada, sin sustituir ni duplicar las propiedades heredadas.

29. Ratifico la propuesta visual del Inspector de AnimationTree presentada anteriormente como referencia obligatoria de implementación, ampliándola conforme al soporte de múltiples recursos BlendTree declarado en este Amendment.

## IV. Soporte de múltiples recursos BlendTree

30. AnimationTree deberá admitir la asignación de múltiples recursos BlendTree.

31. Se sustituirá la limitación editorial y arquitectónica a un único recurso por una colección de referencias a recursos BlendTree.

32. Cada recurso deberá conservar su identidad, grafo, estados, parámetros, condiciones y reglas de evaluación independientes.

33. El Inspector deberá proporcionar una sección visual denominada Blend Trees, integrada en las propiedades particulares de AnimationTree.

34. Esta sección deberá permitir:

   - Añadir recursos BlendTree.
   - Asignarlos mediante arrastrar y soltar desde Project.
   - Seleccionarlos mediante el selector nativo de recursos.
   - Sustituir referencias.
   - Eliminar referencias.
   - Reordenar los recursos.
   - Abrir directamente el editor del recurso seleccionado.
   - Establecer un recurso como principal.
   - Identificar el recurso activo durante la previsualización o ejecución.

35. La colección deberá impedir referencias duplicadas injustificadas y validar los recursos asignados.

36. El recurso principal será el BlendTree utilizado inicialmente al activar AnimationTree.

37. El recurso activo será aquel que AnimationTree esté evaluando en un momento determinado.

38. Se establecerá una separación explícita entre el recurso principal configurado durante la autoría y el recurso activo durante la ejecución.

39. Cambiar el recurso activo durante la ejecución no deberá modificar automáticamente el recurso principal persistente.

40. Por defecto, AnimationTree evaluará un único BlendTree activo a la vez.

41. La asignación de múltiples recursos no deberá implicar la evaluación simultánea de todos ellos ni introducir automáticamente un sistema adicional de capas de animación.

42. Se preservarán las capacidades de mezcla existentes dentro de cada BlendTree.

43. Se permitirá cambiar el recurso activo mediante Event Commands y la API pública de AnimationTree.

44. Se permitirá regresar explícitamente al recurso principal.

45. El cambio de recurso deberá gestionar correctamente el ciclo de vida de los estados, parámetros, triggers, mezcladores, reproducciones y referencias correspondientes.

46. Los recursos inactivos no deberán continuar evaluando animaciones ni consumir recursos computacionales innecesarios.

47. Al activar un BlendTree se utilizarán sus valores iniciales y estado de entrada, salvo que exista una operación explícita y contractualmente definida que establezca otro comportamiento.

48. No se transferirán automáticamente parámetros entre recursos únicamente por compartir el mismo nombre.

49. Si no existe ningún recurso asignado, AnimationTree deberá permanecer en un estado válido e inactivo, conservando sus capacidades heredadas de Mesh.

50. La eliminación del recurso principal deberá resolver de manera explícita y visible la ausencia de dicha referencia, sin seleccionar silenciosamente otro recurso.

51. Se garantizará la independencia entre instancias de AnimationTree que compartan los mismos recursos BlendTree.

52. No se introducirán duplicaciones innecesarias de recursos, clips, geometrías, materiales ni datos de animación.

53. Se garantizará la persistencia de la colección de recursos y del recurso principal mediante los mecanismos productivos de serialización.

## V. Parámetros y condiciones de transición

54. BlendTree será la autoridad de definición de sus parámetros.

55. Los parámetros deberán admitir las fuentes manuales, programáticas y automáticas compatibles con los contratos existentes.

56. Se conservarán los tipos de parámetros existentes y se incorporará el tipo Trigger como disparador de transiciones.

57. Los triggers deberán disponer de mecanismos explícitos de activación, consumo y restablecimiento.

58. Los triggers no deberán confundirse con los mecanismos existentes de reproducción OneShot.

59. Se reutilizará y consolidará el sistema existente de condiciones múltiples por transición.

60. Cada cable de transición deberá admitir varias condiciones evaluadas conjuntamente mediante semántica AND.

61. Se conservarán y verificarán los operadores relacionales y de igualdad compatibles con cada tipo de parámetro.

62. El Inspector de transiciones deberá permitir añadir, editar y eliminar condiciones individualmente.

63. Los controles de edición deberán adaptarse automáticamente al tipo del parámetro seleccionado.

64. Se garantizará la validación de parámetros, operadores y valores incompatibles.

65. Se establecerán prioridades deterministas cuando varias transiciones resulten válidas simultáneamente.

66. Se preservarán las capacidades existentes de duración, interpolación, condiciones temporales y configuración de transiciones.

67. La evaluación de condiciones deberá utilizar los parámetros correspondientes al BlendTree activo.

68. Se garantizará la autoría de estados combinados, como caminar mientras se habla, mediante múltiples condiciones pertenecientes a una misma transición.

69. Ratifico la propuesta visual presentada para la máquina de estados, sus condiciones múltiples y la previsualización de parámetros como referencia obligatoria de implementación.

## VI. Reorganización integral de Event Commands

70. Se auditará la totalidad del catálogo productivo de Event Commands.

71. Se corregirá la organización de los comandos según sus responsabilidades funcionales.

72. Se evitará mantener comandos pertenecientes a sistemas especializados dentro de categorías genéricas o incompatibles con su finalidad.

73. Se conservarán los identificadores, contratos y mecanismos de ejecución existentes, salvo modificación expresamente justificada y ratificada.

74. La reorganización editorial no deberá introducir duplicaciones de comandos ni mecanismos alternativos de ejecución.

75. Se establecerá una categoría Animation claramente identificable dentro del selector de Event Commands.

76. Esta categoría deberá agrupar coherentemente los comandos correspondientes a AnimationTree y demás capacidades de animación existentes, diferenciando sus respectivos sistemas cuando corresponda.

77. Se incorporarán o consolidarán las operaciones de AnimationTree correspondientes a:

   - Set Parameter.
   - Get Parameter.
   - Play State.
   - Cross Fade State.
   - Travel To State.
   - Get Current State.
   - Set Trigger.
   - Reset Trigger.
   - Fire OneShot.
   - Abort OneShot.
   - Set Active.
   - Set Active BlendTree.
   - Get Active BlendTree.
   - Reset To Main BlendTree.

78. Los nombres definitivos deberán respetar la nomenclatura productiva de Century Engine.

79. Se reutilizarán los comandos existentes que proporcionen capacidades equivalentes.

80. Los formularios deberán permitir seleccionar el destinatario correspondiente, incluyendo el propio Event, otras instancias compatibles y los nodos accesibles mediante los contratos existentes.

81. Cuando exista un único AnimationTree válido en el destinatario, podrá resolverse automáticamente.

82. Cuando existan varios AnimationTree, deberá permitirse seleccionar explícitamente la instancia correspondiente.

83. Los selectores de parámetros, estados, recursos y OneShot deberán obtener sus opciones desde los recursos productivos correspondientes.

84. Se evitará obligar al desarrollador a escribir manualmente nombres de propiedades y estados cuando puedan seleccionarse desde un catálogo válido.

85. Se conservará la posibilidad de utilizar expresiones y referencias dinámicas cuando estén soportadas por el sistema de comandos.

86. Los comandos de consulta deberán integrarse con el sistema existente de variables y resultados de Events.

87. Los comandos que requieran esperar la finalización de una operación deberán utilizar los mecanismos de espera productivos existentes, sin introducir esperas arbitrarias.

88. Se garantizará la búsqueda, categorización, descripción y accesibilidad editorial de los comandos.

89. Ratifico las propuestas visuales presentadas para el catálogo de Event Commands y el formulario contextual de Set Animation Parameter como referencias obligatorias de implementación.

## VII. API pública de AnimationTree

90. Se auditará y consolidará la API pública existente de AnimationTree.

91. Se utilizará la API de Unity Animator como referencia conceptual para la separación entre modificación de parámetros, consulta de estados y reproducción directa.

92. Se conservarán las operaciones existentes que proporcionen estas capacidades.

93. Se incorporarán operaciones tipadas equivalentes a:

   - `setFloat()`
   - `getFloat()`
   - `setInteger()`
   - `getInteger()`
   - `setBool()`
   - `getBool()`
   - `setTrigger()`
   - `resetTrigger()`

94. Las operaciones tipadas deberán delegar en la misma autoridad utilizada por `setParameter()` y `getParameter()`.

95. No se crearán almacenes de parámetros independientes para cada método de acceso.

96. Se garantizará el funcionamiento de `playState()`, `crossFadeState()`, `travel()`, `getState()`, `listParameters()` y las operaciones existentes de OneShot.

97. Se incorporarán o consolidarán operaciones para consultar los recursos BlendTree asignados, consultar el recurso principal, cambiar el recurso activo y regresar al principal.

98. Se diferenciarán las operaciones de reproducción directa de estados respecto a las solicitudes que recorren las transiciones definidas en el grafo.

99. Las solicitudes explícitas de reproducción deberán establecer una semántica determinista respecto a la evaluación automática de transiciones.

100. Se garantizará el acceso a AnimationTree desde los handles productivos de Events y nodos.

101. Se preservará JavaScript como lenguaje autorizado de Scripting.

102. Se actualizarán las declaraciones de tipos, Typed Node API, documentación, IntelliSense y mecanismos editoriales correspondientes.

103. Los comandos visuales de Events y la API de Scripting deberán utilizar la misma implementación productiva de AnimationTree.

104. Los errores de referencia, tipo, estado, parámetro o recurso deberán comunicarse mediante los mecanismos de diagnóstico existentes, sin fallos silenciosos.

## VIII. Experiencia visual y editorial

105. Ratifico la propuesta visual presentada para Gráficos de Events, eliminando completamente la configuración editorial de locomoción perteneciente a AnimationTree.

106. Ratifico la propuesta visual de los parámetros de BlendTree, incluyendo la selección de sus fuentes automáticas y manuales.

107. Ratifico la propuesta visual de la máquina de estados y las condiciones múltiples.

108. Ratifico la propuesta visual del catálogo reorganizado de Event Commands y sus formularios contextuales.

109. Ratifico la propuesta visual del Inspector heredado de Mesh, incorporando la colección de recursos BlendTree y la identificación de los recursos principal y activo.

110. Todas las propuestas deberán respetar la identidad visual productiva de Century Engine.

111. Se reutilizarán los componentes, controles, estilos, mecanismos de docking y selectores de recursos existentes.

112. Se utilizarán sliders para parámetros normalizados o acotados cuando corresponda semánticamente, conservando la edición numérica de precisión.

113. No se introducirán formularios innecesarios, controles decorativos, interfaces paralelas ni elementos visuales ajenos al flujo de trabajo del desarrollador.

114. Las propuestas visuales ratificadas tendrán carácter obligatorio y no podrán sustituirse unilateralmente por interfaces simplificadas.

## IX. Rendimiento y ciclo de vida

115. Se evaluarán los costes asociados a CPU, GPU, RAM, VRAM y asignaciones de memoria.

116. Se evitará la evaluación de recursos BlendTree inactivos.

117. Se evitarán reconstrucciones innecesarias del grafo cuando cambien sus parámetros.

118. Se reutilizarán las referencias, índices y mecanismos de resolución existentes.

119. Se evitarán instanciaciones recurrentes de mezcladores y estructuras temporales durante la evaluación.

120. El cambio de BlendTree deberá liberar, suspender o reutilizar los recursos correspondientes conforme a sus responsabilidades y ciclo de vida.

121. No se incorporarán dependencias externas ni motores de animación paralelos.

122. Cualquier mejora de rendimiento deberá acreditarse mediante benchmarks comparables.

## X. QA y criterios de aceptación

123. Se reutilizarán `qa-suites.json`, `npm run test:suite` y el perfil acumulado de AnimationTree.

124. Se ampliarán las suites existentes según las responsabilidades intervenidas, preservando las evidencias vigentes.

125. Se verificará la ausencia de configuraciones de AnimationTree dentro de Gráficos de Events.

126. Se verificará la comunicación interna entre el movimiento efectivo de Events y AnimationTree.

127. Se utilizará un personaje productivo con los estados Idle, Walk, Talk y Walk & Talk.

128. Se comprobará la transición correcta entre dichos estados mediante movimiento automático y modificación de parámetros desde Events y Scripting.

129. Se verificarán condiciones múltiples, operadores tipados, prioridades y consumo de triggers.

130. Se verificarán la reproducción directa de estados, CrossFade, Travel y OneShot.

131. Se comprobará la totalidad de las operaciones públicas incorporadas o consolidadas.

132. Se verificará que la reorganización del catálogo de Event Commands no produzca regresiones en comandos existentes.

133. Se verificará la herencia efectiva de Mesh mediante sus componentes productivos y propiedades editoriales.

134. Se verificará la asignación, sustitución, eliminación, reordenamiento y apertura de múltiples recursos BlendTree.

135. Se utilizarán al menos dos recursos BlendTree funcionales dentro de un mismo nodo AnimationTree.

136. Se comprobará la selección persistente del recurso principal y su activación inicial.

137. Se comprobará el cambio de recurso activo mediante Inspector, Event Commands y Scripting.

138. Se verificará el regreso al recurso principal y la ausencia de modificaciones involuntarias de sus referencias persistentes.

139. Se comprobará que los recursos inactivos no continúen evaluando animaciones.

140. Se verificará la independencia entre instancias, incluyendo aquellas que compartan los mismos recursos.

141. Se comprobará la persistencia, reapertura, duplicación y Undo/Redo.

142. Se comprobará la limpieza del estado al cambiar de página, gráfico, Prefab, recurso y escena.

143. Se ejecutará QA funcional y visual mediante Electron.

144. Se garantizará la paridad entre Editor, Preview, Play Mode y Runtime exportado.

145. Se ejecutarán las regresiones correspondientes a Events, Prefabs, Mesh, AnimationTree, Timeline, Scripting y demás consumidores afectados.

146. Se garantizarán ejecución secuencial, dependencias explícitas, aislamiento y limpieza efectiva de las pruebas.

147. No se eliminarán pruebas, debilitarán aserciones, ocultarán errores ni introducirán mecanismos artificiales para satisfacer el QA.

148. Se exigirá cero advertencias propias introducidas por la intervención.

149. No se considerarán suficientes las comprobaciones estáticas para acreditar capacidades que requieran ejecución productiva.

150. La fidelidad visual de las interfaces deberá someterse a aprobación expresa del usuario.

## XI. Fuentes, restricciones y entregables

151. Se utilizará `CENTURY_ENGINE_GAMEPLAY_S01_G001_CONSUMERS_PARTIAL_SOURCE_BASELINE(5).zip` como fuente de entrada, previa verificación de SHA-256, inventario y reconciliación con las autoridades contractuales vigentes.

152. Se preservarán las modificaciones locales existentes y la implementación correspondiente a Post Processing.

153. Se auditarán los contratos, código, dependencias, consumidores, licencias y costes antes de proceder con las modificaciones.

154. Se actualizarán los contratos, documentación, Roadmap, requisitos, trazabilidad y Ledger operativo.

155. La totalidad de esta intervención deberá ejecutarse mediante un único Gate integral, sin subdivisiones, Sprints adicionales ni entregas parciales planificadas.

156. No se introducirán refactorizaciones ajenas al alcance, dependencias anticipadas, playgrounds ni sistemas paralelos.

157. No se incorporarán migraciones ni mecanismos de compatibilidad histórica injustificados.

158. Se preservarán las fuentes, atribuciones, fechas originales, contratos, pruebas, evidencias e historial.

159. Se entregarán:

   - CHANGE ZIP consolidado.
   - SOURCE_BASELINE resultante, identificando expresamente cualquier limitación de integridad documental o disponibilidad de fuentes.
   - Ledger operativo de seis hojas.
   - Inventario integral de archivos.
   - Manifiesto SHA-256.
   - Evidencias completas de QA.
   - Benchmarks comparables.
   - Evidencias visuales de las interfaces.
   - Documentación actualizada de AnimationTree.
   - Documentación del catálogo de Event Commands.
   - Documentación de la API pública y Typed Node API.

160. Se excluirán builds, cachés y dependencias instaladas de los entregables.

161. Las obligaciones residuales correspondientes a intervenciones anteriores deberán conservarse en el Ledger bajo sus autoridades originales.

162. Cualquier conflicto contractual, requisito pendiente, bloqueo de entorno o limitación técnica deberá declararse expresamente.

163. No se considerará terminado, aprobado ni cerrado el Gate sin acreditar sus criterios de aceptación correspondientes.

Ratifico Events como consumidor de AnimationTree, eliminando de su sección Gráficos cualquier responsabilidad editorial correspondiente a la configuración de animaciones.

Ratifico AnimationTree como autoridad independiente de evaluación, reproducción, mezcla, parámetros y transiciones.

Ratifico el soporte de múltiples recursos BlendTree por nodo AnimationTree, incluyendo la selección persistente de un recurso principal y el cambio del recurso activo mediante las autoridades productivas.

Ratifico la reorganización integral del catálogo de Event Commands y la consolidación de la API pública de AnimationTree tomando como referencia conceptual Unity Animator.

Ratifico la totalidad de las propuestas visuales presentadas, incluyendo su ampliación correspondiente a múltiples recursos BlendTree.

Ratifico el alcance, arquitectura, requisitos, restricciones, entregables y criterios de aceptación de esta intervención mediante un único Gate integral.

**Listo. CENTURY-ANIMATION-TREE-S01-G004-INTEGRAL-MOTION-CONTRACT-API-MULTI-BLENDTREE-AND-INHERITED-INSPECTOR autoriza comenzar**