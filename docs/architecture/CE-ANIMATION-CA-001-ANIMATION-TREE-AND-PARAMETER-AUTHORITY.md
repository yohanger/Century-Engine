Ratifico `CENTURY_VIEWMODES_S01_G001_SOURCE_BASELINE.zip`, compuesto por 7.170 archivos, como SOURCE_BASELINE vigente de Century Engine.

## I. Cierre de Viewport View Modes

1. Ratifico la aprobación funcional de `CENTURY-ENGINE-VIEWPORT-VIEWMODES-S01-G001-INTEGRAL-RENDER-DIAGNOSTICS-AND-MATERIAL-FIDELITY`.

2. Ratifico su cierre excepcional conforme a las evidencias disponibles, conservando las obligaciones residuales relativas a materiales personalizados, transparencias, geometrías deformables, aislamiento de contribuciones ópticas y rendimiento sobre hardware real.

3. Se preservarán los contratos, implementación, pruebas y evidencias correspondientes a los trece View Modes.

4. Las obligaciones residuales no deberán considerarse verificadas ni canceladas por omisión.

## II. Recuperación del trabajo de Codex

5. Ratifico `CENTURY_ENGINE_GAMEPLAY_S01_G001_CONSUMERS_PARTIAL_SOURCE_BASELINE.zip` como fuente complementaria de recuperación del trabajo realizado por Codex.

6. Este archivo no sustituirá automáticamente al SOURCE_BASELINE vigente de Century Engine.

7. Se verificará el inventario y SHA-256 de ambas fuentes antes de proceder con su reconciliación.

8. Se clasificarán los archivos agregados, modificados y ausentes, identificando su procedencia, responsabilidad y relación con AnimationTree.

9. Se recuperarán las implementaciones de AnimationTree, su editor, Inspector, evaluador, persistencia y demás componentes relacionados que resulten arquitectónicamente válidos.

10. No se descartará ni reescribirá injustificadamente el trabajo funcional realizado por Codex.

11. Los cambios locales ajenos a AnimationTree deberán preservarse mediante un inventario y respaldo independiente, quedando pendientes de mi decisión.

12. No se incorporarán automáticamente modificaciones correspondientes a importadores FBX, STL, PLY, Code, Timeline ni otros sistemas ajenos al alcance autorizado.

13. Se conservará el runner consolidado de QA de Century Engine como autoridad de ejecución de pruebas.

14. Los archivos pertenecientes al proyecto independiente TriangHor que se encuentren mezclados en la raíz de Century no deberán incorporarse al SOURCE_BASELINE resultante.

15. Se preservará TriangHor 0.0.2 y su integración previamente aprobada.

16. No se eliminarán archivos del entorno local del usuario ni se perderán cambios durante el procedimiento de reconciliación.

## III. Amendment de arquitectura de AnimationTree

Ratifico `CE-ANIMATION-CA-001-ANIMATION-TREE-AND-PARAMETER-AUTHORITY` conforme a las siguientes disposiciones:

17. AnimationTree constituirá un nodo nativo e independiente de Century Engine.

18. Godot Engine 4.5 será la referencia técnica específica para su arquitectura, comportamiento, nomenclatura, evaluación y experiencia editorial.

19. Se consultarán su código fuente oficial, documentación y condiciones de licencia.

20. Se adaptarán sus mecanismos a la arquitectura y tecnologías existentes de Century Engine, sin incorporar Godot como dependencia del motor.

21. AnimationTree no constituirá una variante de Prefab, Event, Model ni ningún otro nodo existente.

22. Se distinguirán las siguientes responsabilidades:

- AnimationTree: nodo productivo responsable de la evaluación y estado de reproducción.
- AnimationNodeBlendTree: definición del grafo de animación.
- AnimationNode: unidad interna de evaluación del grafo.
- AnimationClip: recurso de animación consumido.
- Animation Parameters: parámetros de control de cada instancia.
- Animation Mixer: mecanismo productivo de evaluación y mezcla de animaciones.

23. La definición del grafo podrá compartirse entre múltiples instancias, mientras que sus parámetros y estados de ejecución deberán permanecer aislados.

24. AnimationTree deberá funcionar independientemente de Events, Prefabs y Scripting.

25. Events, Prefabs, Scripting y demás sistemas actuarán como consumidores de sus capacidades públicas cuando corresponda.

26. Se evitarán dependencias circulares entre los sistemas de animación, eventos, recursos y scripting.

## IV. Nodo AnimationTree

27. Se incorporará AnimationTree al registro nativo de nodos de Century Engine.

28. Se integrará en el catálogo, jerarquía, Inspector, persistencia, duplicación, Undo/Redo, Prefabs y Runtime mediante los mecanismos productivos existentes.

29. AnimationTree deberá permitir identificar explícitamente la fuente de animaciones y los nodos destinatarios correspondientes.

30. La fuente de animación no deberá depender de búsquedas ambiguas ni de la existencia de un GameManager.

31. Se reutilizarán los clips, recursos de animación y mecanismos de reproducción existentes.

32. Se garantizará el funcionamiento con modelos animados y animaciones esqueléticas compatibles.

33. Se establecerán mecanismos de activación, desactivación, inicialización, actualización y liberación del evaluador.

34. Un AnimationTree sin configurar no deberá impedir la apertura, edición o ejecución de un proyecto.

35. Las referencias ausentes, grafos inválidos y clips incompatibles deberán generar diagnósticos específicos y recuperables.

36. No se introducirán animaciones ficticias ni resultados artificiales para compensar configuraciones incompletas.

## V. AnimationNodeBlendTree y nodos internos

37. Se implementará integralmente el grafo de animación tomando como referencia el comportamiento correspondiente de Godot.

38. Los nodos internos del grafo no deberán confundirse con los nodos de la jerarquía de escena.

39. Se incorporarán los siguientes tipos:

| Nodo | Responsabilidad |
|---|---|
| Animation | Evaluación de un clip de animación. |
| Output | Salida final del grafo. |
| Blend2 | Mezcla entre dos entradas. |
| Blend3 | Mezcla entre tres entradas. |
| BlendSpace1D | Mezcla o selección mediante un valor unidimensional. |
| BlendSpace2D | Mezcla o selección mediante un valor bidimensional. |
| OneShot | Reproducción temporal de una animación. |
| TimeScale | Control de velocidad temporal. |
| TimeSeek | Control de posición temporal. |
| Transition | Transiciones entre entradas. |
| StateMachine | Estados y transiciones de animación. |
| Add2 | Mezcla aditiva. |
| Add3 | Mezcla aditiva de tres entradas. |
| Sub2 | Mezcla sustractiva. |

40. Se conservará una única salida válida del grafo cuando corresponda a AnimationNodeBlendTree.

41. Se validarán las conexiones, tipos de puertos, referencias, entradas requeridas y dependencias entre nodos.

42. No se permitirán ciclos de evaluación inválidos en el BlendTree.

43. Los ciclos legítimos de una máquina de estados se gestionarán mediante su propia semántica de transición.

44. Se garantizará la evaluación coherente de grafos compuestos y recursos de animación anidados compatibles.

45. Se preservarán las referencias mediante identificadores estables para evitar que el cambio de nombre o posición editorial de un nodo destruya sus conexiones.

46. No se declarará funcional ningún tipo de nodo cuya semántica únicamente esté representada visualmente en el editor.

## VI. BlendSpace1D y BlendSpace2D

47. BlendSpace1D permitirá distribuir animaciones a lo largo de un eje numérico configurable.

48. BlendSpace2D permitirá distribuir animaciones dentro de un espacio de dos dimensiones.

49. Los valores de entrada determinarán las animaciones correspondientes y sus pesos de mezcla conforme al modo de interpolación seleccionado.

50. Se implementará la mezcla continua entre animaciones compatibles.

51. Se contemplarán los modos de selección discreta y demás variantes correspondientes a la semántica ratificada de Godot.

52. La modificación de un parámetro no deberá reiniciar indiscriminadamente los clips activos.

53. Se garantizarán pesos de mezcla coherentes, continuidad temporal y tratamiento correcto de los límites del espacio.

54. Los puntos, posiciones, rangos, conexiones y configuraciones deberán persistirse correctamente.

55. Se permitirá modificar los valores desde el Inspector, editor visual, Events y Scripting.

56. Los espacios de mezcla deberán permitir previsualizar sus resultados mediante los mecanismos productivos de animación.

## VII. StateMachine, OneShot y control temporal

57. StateMachine deberá permitir definir estados, transiciones y condiciones de avance.

58. Se incorporarán mecanismos de transición inmediata, fundido temporal y finalización conforme a las capacidades contractuales correspondientes.

59. Las transiciones deberán utilizar estados y parámetros válidos del grafo.

60. Se garantizará que cada instancia conserve su propio estado activo, progreso y solicitudes de transición.

61. OneShot deberá permitir iniciar, interrumpir y gestionar la finalización de animaciones temporales.

62. Se conservará la animación base durante las operaciones de mezcla correspondientes.

63. TimeScale deberá controlar el avance temporal sin provocar reinicios injustificados.

64. TimeSeek deberá permitir solicitar posiciones temporales válidas.

65. Las solicitudes de reproducción, transición y control temporal deberán procesarse de manera determinista.

66. Se garantizará el comportamiento correcto ante pausas, reanudaciones, desactivación del árbol y finalización de la instancia.

## VIII. Autoridad de reproducción y mezcla

67. Se auditarán los mecanismos de AnimationMixer utilizados actualmente por Century.

68. Se reconciliará `BlendTreePlayer` con la autoridad productiva de reproducción de animaciones.

69. No se permitirán evaluadores independientes que escriban simultáneamente sobre los mismos huesos, transformaciones o propiedades sin una política explícita de composición.

70. Se establecerán las responsabilidades y precedencias correspondientes entre:

- AnimationTree.
- Reproducción directa de clips.
- Animaciones de Model.
- Timeline.
- FilmMaker.
- Events.
- Scripting.

71. Se preservará la autoridad de Timeline y FilmMaker sobre los canales temporales y cinematográficos que les correspondan.

72. Se evitarán conflictos de propiedad, reinicios involuntarios, pérdida de poses y actualizaciones duplicadas.

73. La mezcla deberá utilizar los mecanismos productivos compatibles de Three.js y Century.

74. Se preservarán las interpolaciones correspondientes a posiciones, rotaciones, escalas y propiedades animables soportadas.

75. Las operaciones aditivas y sustractivas deberán utilizar referencias y pesos apropiados, sin sustituirse por una mezcla lineal ordinaria.

76. No se declarará soporte para pistas, filtros, root motion u otras capacidades cuya implementación no esté acreditada.

## IX. Editor visual de AnimationTree

77. Se recuperará y completará `AnimationTreeEditor.vue` conforme a la arquitectura editorial existente.

78. Se utilizará Godot como referencia específica de experiencia de usuario.

79. Se reutilizarán los mecanismos de edición de grafos existentes cuando resulten compatibles.

80. El editor deberá permitir:

- Crear, eliminar, duplicar y renombrar nodos internos.
- Crear y eliminar conexiones.
- Organizar y navegar por el grafo.
- Seleccionar clips disponibles.
- Configurar parámetros y propiedades.
- Editar BlendSpace1D y BlendSpace2D.
- Editar estados y transiciones.
- Previsualizar animaciones.
- Identificar estados, conexiones y pesos activos.
- Deshacer y rehacer operaciones.
- Guardar y restaurar la definición del grafo.

81. Se integrará con los mecanismos existentes de ventanas, docking y editores de recursos.

82. No se implementarán ventanas, playgrounds ni herramientas paralelas innecesarias.

83. Se garantizará una presentación profesional, compacta y coherente con Century Engine.

84. No se incorporarán descripciones excesivas, elementos decorativos ni componentes visuales ajenos a la finalidad del editor.

85. La previsualización no deberá modificar destructivamente las transformaciones ni los datos originales del proyecto.

86. Los cambios realizados durante la previsualización deberán distinguirse de los cambios persistentes de autoría.

## X. Inspector y parámetros

87. Se recuperará y completará `AnimationTreeInspector.vue`.

88. El Inspector deberá mostrar la configuración productiva del nodo, su recurso de grafo, fuente de animaciones y parámetros disponibles.

89. Los parámetros procederán de la definición real del grafo.

90. Se conservarán sus identificadores, tipos, valores predeterminados, rangos y restricciones.

91. Se distinguirán los parámetros configurables de los estados de ejecución y propiedades de solo lectura.

92. Events y Scripting deberán consumir la misma autoridad de parámetros.

93. No se duplicarán manualmente los parámetros del grafo en distintos sistemas.

94. Se gestionarán correctamente los cambios de nombre, eliminación y modificación de parámetros referenciados por consumidores.

95. Las referencias inválidas deberán diagnosticarse sin modificar silenciosamente los comandos o scripts del usuario.

## XI. Independencia de Prefabs

96. Prefabs conservará íntegramente su definición como sistema genérico de reutilización de árboles de nodos.

97. AnimationTree será un nodo opcional que podrá formar parte de cualquier Prefab compatible.

98. No se añadirá una propiedad específica de BlendTree al formato general de Prefabs.

99. No se crearán variantes especiales de Prefabs para animaciones.

100. Un Prefab sin AnimationTree continuará funcionando conforme a sus contratos existentes.

101. Un Prefab podrá contener uno o varios AnimationTree.

102. Las instancias de un mismo Prefab podrán compartir la definición del grafo, pero no sus parámetros, tiempos, estados, mezcladores ni solicitudes de reproducción.

103. Se garantizará la resolución correcta de referencias internas cuando se instancien, dupliquen o restauren Prefabs.

104. Se preservarán las modificaciones particulares de cada instancia conforme a los contratos existentes.

105. No se introducirán responsabilidades de animación dentro del núcleo de Prefabs que correspondan exclusivamente a AnimationTree.

## XII. Integración con Events

106. Events deberá reconocer las capacidades AnimationTree presentes en los gráficos de la página activa.

107. Se reutilizarán los mecanismos productivos de construcción de gráficos mediante Prefabs.

108. La detección se realizará sobre la instancia visual correspondiente, no sobre la definición original compartida del Prefab.

109. Se permitirá descubrir los AnimationTree contenidos dentro de su jerarquía.

110. Cuando exista un único AnimationTree compatible, el editor podrá resolverlo automáticamente.

111. Cuando existan varios árboles, se permitirá seleccionar explícitamente el destinatario correspondiente.

112. Cuando no exista AnimationTree, el gráfico continuará funcionando normalmente.

113. La detección de AnimationTree no deberá activar indiscriminadamente otros comportamientos, scripts o sistemas físicos del gráfico visual.

114. Se incorporarán los siguientes comandos a la autoridad existente de Events:

- Set Animation Parameter.
- Get Animation Parameter.
- Bind Animation Parameter.
- Fire OneShot.
- Abort OneShot.
- Travel Animation State.
- Set Animation Tree Active.

115. Set Animation Parameter deberá permitir asignar valores compatibles con el tipo del parámetro.

116. Get Animation Parameter deberá permitir recuperar su valor mediante los mecanismos de variables existentes.

117. Bind Animation Parameter deberá permitir vincular parámetros con variables de Events, respetando sus ámbitos y ciclos de actualización.

118. Los comandos de OneShot y StateMachine deberán resolver los nodos internos correspondientes.

119. El editor de comandos deberá mostrar los árboles, parámetros, estados y solicitudes realmente disponibles.

120. No se obligará al usuario a introducir identificadores manualmente cuando estos puedan seleccionarse desde información productiva.

121. Se conservará la ejecución independiente de dos o más Events que utilicen un mismo Prefab como gráfico.

122. El cambio de página deberá liberar los evaluadores anteriores, resolver los nuevos destinatarios y gestionar las vinculaciones correspondientes.

123. No se mantendrán referencias obsoletas hacia gráficos destruidos o sustituidos.

124. Los comandos dirigidos a árboles ausentes o incompatibles deberán gestionarse mediante diagnósticos y resultados coherentes con la autoridad de Events.

## XIII. API de Scripting

125. Se ampliará `AnimationTreeHandle` mediante la autoridad existente de NodeHandle.

126. Se incorporarán operaciones públicas para:

- Consultar la disponibilidad y estado del árbol.
- Consultar sus parámetros.
- Establecer y recuperar valores.
- Activar y desactivar la evaluación.
- Ejecutar e interrumpir OneShot.
- Solicitar transiciones de estado.
- Consultar estados de reproducción compatibles.

127. Se proporcionarán mecanismos para resolver los AnimationTree de la jerarquía normal de escena y de los gráficos activos de Events.

128. El acceso a los árboles de gráficos visuales deberá realizarse mediante la autoridad de la instancia correspondiente.

129. No se expondrán objetos internos de Three.js como sustitución de la API pública de Century.

130. Las firmas propuestas `setParameter`, `getParameter`, `fire`, `abort`, `travel` y `getAnimationTree` deberán reconciliarse con las convenciones vigentes de la API.

131. Cualquier desviación de nomenclatura o comportamiento deberá justificarse documentalmente.

132. Se actualizarán las declaraciones TypeScript, IntelliSense, documentación pública, referencia de nodos y mecanismos de generación de tipos existentes.

133. Las operaciones deberán estar disponibles en los contextos de scripting compatibles de Editor, Play Mode y Runtime.

134. Se garantizará el tratamiento seguro de referencias obsoletas, parámetros inexistentes y tipos incompatibles.

135. No se crearán APIs paralelas para Events y Scripting cuando ambas puedan consumir las mismas capacidades productivas.

## XIV. Persistencia y ciclo de vida

136. Se establecerá la representación persistente del grafo, sus nodos, conexiones, parámetros y configuraciones.

137. Se distinguirán los datos de autoría de los estados transitorios de reproducción.

138. Se garantizará la persistencia durante el guardado, reapertura, duplicación e instanciación.

139. Se reconciliarán las operaciones correspondientes a Undo/Redo.

140. Se garantizará la inicialización y liberación durante cambios de escena, página, proyecto y transiciones Edit Mode y Play Mode.

141. Los estados transitorios no deberán persistirse accidentalmente como datos de autoría.

142. Se evitarán listeners, mezcladores, referencias, acciones y evaluadores huérfanos.

143. El Runtime exportado deberá utilizar la misma autoridad de evaluación que Play Mode.

144. No se incorporarán componentes editoriales innecesarios al videojuego distribuido.

## XV. Rendimiento

145. Se evaluarán los costes del grafo, mezcla de animaciones, actualización de huesos, resolución de parámetros y evaluación de estados.

146. Se evitarán recorridos completos de escenas y búsquedas repetitivas de nodos por fotograma.

147. Se reutilizarán las referencias, planes de evaluación y estructuras compatibles mientras continúen siendo válidos.

148. Se evitará recrear AnimationMixer, AnimationAction y estructuras temporales sin necesidad efectiva.

149. Los árboles inactivos no deberán producir costes injustificados de evaluación.

150. Se evaluará el comportamiento con múltiples instancias de personajes y Events animados.

151. Se medirán tiempos de CPU, RAM, asignaciones, escalabilidad y demás costes disponibles.

152. No se acreditarán mejoras de rendimiento sin benchmarks comparables.

## XVI. Requisitos del Gate

Ratifico los siguientes requisitos:

- R01 — Verificación de SOURCE_BASELINE y cambios locales.
- R02 — Recuperación controlada del trabajo de Codex.
- R03 — Preservación de modificaciones ajenas.
- R04 — Referencia arquitectónica y licencia de Godot.
- R05 — AnimationTree como nodo nativo independiente.
- R06 — Registro, catálogo y jerarquía.
- R07 — Autoridad del recurso de grafo.
- R08 — Validación y evaluación de conexiones.
- R09 — Animation, Output, Blend2 y Blend3.
- R10 — BlendSpace1D.
- R11 — BlendSpace2D.
- R12 — OneShot y control temporal.
- R13 — Transition y StateMachine.
- R14 — Mezcla aditiva y sustractiva.
- R15 — Autoridad de reproducción y AnimationMixer.
- R16 — Reconciliación con Timeline y FilmMaker.
- R17 — Editor visual integral.
- R18 — Inspector y parámetros.
- R19 — Previsualización productiva.
- R20 — Persistencia y Undo/Redo.
- R21 — Independencia conceptual de Prefabs.
- R22 — Aislamiento de instancias.
- R23 — Detección de AnimationTree en gráficos de Events.
- R24 — Comandos de Events y descubrimiento de parámetros.
- R25 — Vinculación con variables de Events.
- R26 — Cambios de página y liberación de instancias.
- R27 — API pública de Scripting.
- R28 — IntelliSense y documentación de API.
- R29 — Ciclo de vida y gestión de recursos.
- R30 — Paridad Editor, Play Mode y Runtime.
- R31 — Rendimiento y escalabilidad.
- R32 — QA funcional, gráfico y de regresión.
- R33 — Contratos, documentación, trazabilidad y Ledger.

## XVII. QA y criterios de aceptación

153. Se establecerá un baseline funcional antes de modificar el código productivo recuperado.

154. Se ejecutarán las pruebas de Codex que resulten válidas, identificando sus limitaciones y cobertura.

155. Se utilizarán modelos y clips de animación reales para verificar las mezclas productivas.

156. Se comprobarán poses intermedias, pesos, continuidad temporal y resultados sobre huesos y propiedades animables.

157. Se ejecutarán pruebas específicas de los catorce tipos de nodos internos declarados.

158. Se comprobarán conexiones inválidas, grafos incompletos, referencias ausentes y parámetros incompatibles.

159. Se verificarán BlendSpace1D y BlendSpace2D mediante valores representativos de sus rangos.

160. Se comprobarán OneShot, transiciones, StateMachine y operaciones temporales.

161. Se verificarán las mezclas aditivas y sustractivas mediante resultados funcionales, no exclusivamente mediante sus pesos numéricos.

162. Se comprobará el editor visual mediante Electron, incluyendo conexiones, edición, previsualización, persistencia y Undo/Redo.

163. Se comprobarán Prefabs convencionales sin AnimationTree.

164. Se comprobarán Prefabs con uno y varios AnimationTree.

165. Se utilizarán dos Events que compartan un mismo Prefab animado y posean valores de reproducción diferentes.

166. Se verificará que modificar un parámetro de una instancia no altere la otra.

167. Se comprobarán los siete comandos de Events y sus correspondientes mecanismos de selección y vinculación.

168. Se verificarán cambios de página hacia gráficos animados, gráficos convencionales y páginas sin gráfico.

169. Se comprobará la API pública de Scripting mediante scripts productivos.

170. Se verificarán IntelliSense, declaraciones de tipos y correspondencia entre API declarada e implementada.

171. Se comprobará la ausencia de conflictos de reproducción con Model, Timeline y FilmMaker.

172. Se verificarán las transiciones Edit Mode y Play Mode, pausa, reanudación y Stop.

173. Se comprobará un paquete de juego exportado utilizando AnimationTree, Events y Scripting.

174. Se ejecutarán regresiones de Prefabs, Events, materiales, cámaras, FPS, Timeline, FilmMaker, View Modes, TriangHor y persistencia conforme a las dependencias afectadas.

175. Se reutilizarán `scripts/qa-suites.json` y `npm run test:suite`.

176. Se incorporará un perfil específico para AnimationTree, con suites diferenciadas por responsabilidad.

177. Se garantizará la ejecución secuencial, aislamiento, limpieza y trazabilidad.

178. Se conservarán las evidencias anteriores vigentes.

179. No se eliminarán pruebas, debilitarán aserciones, introducirán esperas arbitrarias, ocultarán errores ni crearán mecanismos artificiales para satisfacer el QA.

180. Se exigirá cero advertencias propias introducidas por la intervención.

181. Los requisitos no implementados, resultados parciales y limitaciones deberán identificarse expresamente.

## XVIII. Restricciones, entregables y continuidad

182. Se aplicarán los principios EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.

183. No se desarrollará un segundo sistema de animación paralelo a las autoridades existentes.

184. No se introducirán nuevas dependencias externas sin autorización expresa.

185. No se modificarán los contratos de Prefabs para convertir AnimationTree en una capacidad obligatoria.

186. No se incorporarán modificaciones ajenas al alcance ratificado.

187. Se conservarán las atribuciones, fechas de autoría y condiciones de licencia correspondientes.

188. Se actualizarán los contratos, documentación, Roadmap, trazabilidad y Ledger antes de proceder con la implementación.

189. La intervención se ejecutará integralmente mediante un único Gate, sin subdivisiones ni entregas parciales planificadas.

190. Se entregarán:

- CHANGE ZIP.
- SOURCE_BASELINE integral.
- Respaldo independiente de cambios locales ajenos.
- Ledger operativo de seis hojas.
- Inventario de archivos.
- Manifiesto SHA-256.
- Evidencias completas de QA.
- Benchmarks comparativos.
- Documentación de AnimationTree, Events y Scripting.
- Referencias técnicas y atribuciones correspondientes.

191. Se preservarán todas las obligaciones residuales de las intervenciones anteriores.

192. La segunda consolidación general permanecerá en Queue hasta que se apruebe y cierre AnimationTree y se atiendan las correcciones adicionales que determine el usuario.

Ratifico el cierre excepcional de Viewport View Modes, conservando sus obligaciones residuales.

Ratifico la recuperación controlada del trabajo de Codex, sin sustituir indiscriminadamente el SOURCE_BASELINE vigente.

Ratifico AnimationTree como nodo nativo e independiente de Century Engine, tomando Godot Engine 4.5 como referencia técnica específica.

Ratifico la totalidad del alcance, arquitectura, requisitos, restricciones, criterios de aceptación y entregables declarados.

**Listo. CENTURY-ENGINE-ANIMATION-TREE-S01-G001-INTEGRAL-BLEND-GRAPH-AND-CONSUMER-INTEGRATION autoriza comenzar**