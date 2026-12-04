# CENTURY ENGINE — AnimationTree S01-G004-CORR-001

Ratifico `CE-ANIMATION-CA-008-GRAPH-INTERACTION-AND-VISUAL-AUTHORING-AUTHORITY` conforme a las siguientes disposiciones:

## I. Autoridad arquitectónica

1. Ratifico el editor visual de AnimationTree como una herramienta principal de autoría de animaciones dentro de Century Engine.

2. El editor deberá proporcionar un entorno integral de creación, edición, organización, navegación y manipulación de grafos, superando las limitaciones de interacción actuales.

3. Se conservará íntegramente `CE-ANIMATION-CA-007-INTERNAL-MOTION-CONTRACT-AND-ANIMATION-CONTROL-AUTHORITY`, así como las demás autoridades contractuales vigentes que no entren en conflicto con esta corrección.

4. Se conservará la separación entre la máquina de estados, el árbol de animación y sus respectivas responsabilidades semánticas.

5. Ambas vistas deberán compartir los mecanismos de interacción visual que resulten comunes, evitando implementaciones fragmentadas o duplicadas.

6. Se aplicarán los principios EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.

7. Se reutilizarán prioritariamente las capacidades productivas existentes de Century Engine, particularmente las correspondientes a Shader Graph, historial, docking, controles visuales y administración de recursos.

8. No se desarrollará otro editor de grafos paralelo ni se incorporarán dependencias externas para sustituir las capacidades existentes.

## II. Referencias técnicas propias

9. Ratifico los siguientes proyectos de mi autoría como referencias técnicas para esta intervención:

   - `FSMRG_Editor-20261203T002239Z-1-001.zip`
   - `RGDLG_Editor-20261203T002312Z-1-001.zip`
   - `Scriptorium-20261203T002332Z-1-001.zip`

10. FSMRG Editor será la referencia técnica primaria para la edición de máquinas de estados, transiciones, conexiones, puntos de control, selección múltiple, grupos y comentarios.

11. RGDLG Editor será una referencia complementaria para la gestión de puertos, conexiones, creación de nodos, menús contextuales y organización visual.

12. Scriptorium será una referencia complementaria para las interacciones editoriales, manipulación colectiva, menús contextuales y modificación de extremos de conexiones.

13. Se auditarán los mecanismos productivos de los tres proyectos antes de adaptar sus capacidades.

14. Se recuperarán y adaptarán sus mecanismos compatibles con la arquitectura de Century Engine, evitando trasladar íntegramente sus editores, dependencias o sistemas de almacenamiento.

15. Se preservarán las atribuciones y la autoría correspondiente a cualquier código reutilizado.

16. Se auditarán las dependencias y licencias de terceros antes de incorporar código que no corresponda exclusivamente a mi autoría.

17. Shader Graph continuará siendo la referencia productiva interna para garantizar consistencia entre los editores visuales de Century Engine.

## III. Autoridad visual

18. Ratifico la totalidad de las propuestas visuales presentadas para la corrección integral del editor de AnimationTree como referencias obligatorias de implementación.

19. Se conservarán su organización, distribución, jerarquía visual, controles e interacciones, adaptándolos al sistema de diseño productivo de Century Engine.

20. Se ratifican particularmente las propuestas correspondientes a:

   - Espacio de trabajo principal del editor.
   - Menú contextual de creación de nodos.
   - Panel de parámetros con buscador.
   - Panel contextual de propiedades.
   - Selección múltiple mediante caja.
   - Comentarios y grupos.
   - Edición visual de cables.
   - Manipuladores de conexiones.
   - Menú contextual especializado de transiciones.

21. La implementación deberá mantener una identidad visual profesional, compacta, consistente y orientada a herramientas de desarrollo.

22. No se sustituirán las propuestas ratificadas por formularios convencionales, interfaces simplificadas ni elementos decorativos que carezcan de funcionalidad productiva.

23. Se priorizará el espacio disponible para la autoría del grafo.

24. Los paneles deberán poder mostrarse, ocultarse y redimensionarse mediante los mecanismos editoriales correspondientes.

25. Se evitarán paneles flotantes innecesarios que interfieran con la manipulación de nodos, conexiones o elementos del grafo.

26. Se reutilizará el sistema productivo de docking, ventanas, controles, iconografía y estilos.

## IV. Creación contextual de elementos

27. Se incorporará el atajo Shift + A tanto en la máquina de estados como en el árbol completo de animación.

28. Shift + A deberá abrir directamente el menú contextual de creación junto a la posición del cursor.

29. El botón Crear deberá utilizar el mismo catálogo y mecanismo de creación.

30. Se incorporará un menú contextual accesible mediante clic derecho sobre el espacio vacío del grafo.

31. Se eliminarán los pasos intermedios innecesarios para acceder al catálogo de nodos.

32. El menú deberá incorporar un buscador con foco inicial automático.

33. El filtrado deberá actualizarse inmediatamente al introducir o modificar la consulta.

34. Se permitirá navegar por los resultados mediante las teclas de dirección, confirmar mediante Enter y cancelar mediante Escape.

35. El menú deberá organizar los elementos según sus responsabilidades funcionales.

36. Se conservará el acceso a la totalidad de los tipos de nodos productivos compatibles con el contexto correspondiente.

37. La máquina de estados deberá permitir crear estados, ramas de animación y mecanismos de mezcla compatibles, utilizando la arquitectura existente.

38. Cuando un tipo de nodo requiera una rama o subgrafo, el editor deberá proporcionar su creación mediante los mecanismos correspondientes, evitando conexiones semánticamente inválidas.

39. Comentarios y grupos deberán estar disponibles directamente desde el catálogo de creación.

40. Los elementos deberán crearse en la posición correspondiente del espacio del grafo, considerando correctamente el desplazamiento y nivel de zoom.

41. Se conservará la creación contextual de nodos al soltar una conexión sobre el espacio vacío.

42. El catálogo abierto desde una conexión deberá mostrar prioritariamente los elementos compatibles con el puerto o transición de origen.

## V. Selección y navegación del grafo

43. Se incorporará una autoridad compartida de selección de elementos para ambas vistas del editor.

44. Se garantizará la selección individual de nodos, estados, cables, comentarios y grupos.

45. Se incorporará la selección múltiple de elementos compatibles.

46. El arrastre mediante clic izquierdo sobre el espacio vacío deberá iniciar una selección rectangular.

47. El rectángulo de selección deberá representarse visualmente durante la operación.

48. La selección deberá calcularse correctamente independientemente del zoom y desplazamiento de la pizarra.

49. Shift + clic deberá permitir añadir elementos a la selección existente.

50. Ctrl + clic deberá permitir alternar la pertenencia de un elemento a la selección.

51. Arrastrar un elemento perteneciente a una selección deberá permitir mover conjuntamente los elementos seleccionados que admitan desplazamiento.

52. Se conservarán las posiciones relativas entre los elementos durante su movimiento colectivo.

53. El desplazamiento del grafo deberá realizarse mediante el botón central del ratón o Alt + clic izquierdo, respetando las convenciones productivas del motor.

54. La rueda del ratón deberá permitir modificar el zoom tomando como referencia la posición del cursor.

55. Se incorporarán mecanismos para encuadrar la selección y el contenido completo del grafo.

56. Se garantizará la navegación entre ramas, subgrafos y máquina de estados.

57. Las operaciones de navegación no deberán modificar el contenido persistente del recurso salvo las preferencias editoriales que correspondan.

58. No se permitirá que la navegación interfiera con la selección rectangular, el arrastre de nodos o la edición de conexiones.

59. Se garantizará una gestión correcta de la captura y liberación del puntero, incluyendo cancelaciones y pérdida de foco.

## VI. Atajos y productividad

60. Ratifico los siguientes mecanismos de interacción:

   - Shift + A: crear elementos.
   - Clic derecho: menú contextual.
   - Shift + clic: ampliar selección.
   - Ctrl + clic: alternar selección.
   - Ctrl + A: seleccionar todos los elementos editables.
   - Ctrl + C: copiar selección.
   - Ctrl + V: pegar selección.
   - Ctrl + D: duplicar selección.
   - Ctrl + Z: deshacer.
   - Ctrl + Shift + Z: rehacer.
   - Delete: eliminar selección.
   - F: encuadrar selección.
   - Home: encuadrar el grafo completo.
   - Escape: cancelar la operación activa.

61. Los atajos deberán respetar el contexto y foco del editor.

62. Los atajos del grafo no deberán interceptar injustificadamente la edición de campos de texto, parámetros, valores numéricos o controles especializados.

63. Se reutilizará la autoridad existente de atajos del motor cuando corresponda.

64. Se incorporarán operaciones de alineación horizontal, vertical y distribución de nodos seleccionados.

65. Copiar, pegar y duplicar selecciones deberá preservar las relaciones internas compatibles entre los elementos seleccionados.

66. Las copias deberán recibir identificadores independientes, evitando referencias duplicadas o inválidas.

67. Las operaciones de creación y duplicación deberán respetar las restricciones estructurales del grafo.

68. Se protegerán los elementos estructurales obligatorios que no puedan eliminarse o duplicarse válidamente.

## VII. Autoría integral de conexiones y transiciones

69. Se corregirán integralmente los mecanismos de selección, creación, edición, reconexión y eliminación de cables.

70. Tanto las transiciones de la máquina de estados como las conexiones del árbol completo deberán disponer de una superficie de interacción fiable.

71. La superficie interactiva del cable deberá garantizar su selección sin exigir una precisión excesiva del puntero.

72. La selección deberá funcionar correctamente con diferentes niveles de zoom.

73. El cable seleccionado deberá presentar una identificación visual inequívoca.

74. Se incorporarán manipuladores visuales para modificar el origen y destino de una conexión cuando su semántica lo permita.

75. El desarrollador deberá poder reconectar una transición existente sin eliminarla ni reconstruir manualmente sus propiedades.

76. Se garantizará la reconexión de ambos extremos.

77. Durante la reconexión deberán conservarse las condiciones, duración, prioridad, interpolación, configuración temporal, color y demás propiedades compatibles.

78. Se preservará la identidad de la transición siempre que la operación no implique una sustitución semántica del elemento.

79. Se incorporarán mecanismos de manipulación manual del recorrido de los cables.

80. Se permitirá desplazar segmentos de conexiones ortogonales.

81. Se permitirá añadir, mover y eliminar puntos de control.

82. Se incorporarán los siguientes estilos visuales de conexión:

   - Ortogonal.
   - Curvo.
   - Recto.

83. El estilo visual seleccionado no deberá modificar la semántica de evaluación del grafo.

84. Se permitirá restablecer el recorrido automático de una conexión.

85. Se garantizará la persistencia de recorridos, estilos, colores y puntos de control personalizados.

86. Se mejorará la separación visual de conexiones superpuestas y transiciones bidireccionales.

87. Se garantizará que cada conexión pueda seleccionarse y editarse independientemente.

88. Las operaciones sobre cables no deberán provocar desplazamientos involuntarios de la pizarra.

89. Se garantizará la eliminación de cables mediante Delete, menú contextual y los controles editoriales correspondientes.

90. La eliminación de una conexión deberá conservar los nodos involucrados, salvo solicitud explícita de eliminación conjunta.

91. La eliminación de un nodo deberá resolver sus conexiones dependientes mediante una operación coherente y reversible.

92. Se validará la compatibilidad de puertos, estados, destinos y tipos de conexión antes de confirmar una modificación.

93. Se impedirán conexiones estructuralmente inválidas, duplicadas o incompatibles con las reglas del evaluador.

94. La reconexión deberá conservar la conexión original hasta que se confirme un destino válido.

95. Una reconexión cancelada, interrumpida o inválida deberá restaurar íntegramente la conexión original.

96. Escape deberá cancelar el arrastre de una conexión sin perder sus datos.

97. Cuando se suelte una conexión sobre el espacio vacío, se permitirá abrir el catálogo contextual correspondiente.

98. La creación de un nodo desde una conexión deberá constituir una operación coherente de creación y vinculación.

99. No se incorporarán conexiones inválidas al recurso durante las operaciones temporales de previsualización.

## VIII. Menú contextual de cables

100. Se incorporará un menú contextual especializado al pulsar clic derecho sobre una conexión o transición.

101. El menú deberá proporcionar, según las capacidades del elemento seleccionado:

   - Propiedades.
   - Reconectar origen.
   - Reconectar destino.
   - Añadir punto de control.
   - Eliminar punto de control.
   - Tipo de cable.
   - Color.
   - Copiar condiciones.
   - Pegar condiciones.
   - Restablecer recorrido.
   - Eliminar conexión o transición.

102. Las opciones deberán adaptarse a la semántica del elemento seleccionado.

103. Las conexiones de datos o poses no deberán exponer propiedades exclusivas de las transiciones de estados.

104. Los mecanismos de copiar y pegar condiciones deberán validar su compatibilidad con los parámetros del grafo correspondiente.

105. Las propiedades de la transición deberán poder editarse desde el panel contextual correspondiente.

106. Se conservará la totalidad de las capacidades previamente ratificadas de condiciones múltiples, operadores tipados, prioridades, triggers y transiciones.

## IX. Comentarios y grupos

107. Se incorporará una autoría integral de comentarios y grupos en ambas vistas del editor.

108. Los comentarios deberán permitir:

   - Creación.
   - Edición de título.
   - Edición de contenido.
   - Cambio de color.
   - Redimensionamiento.
   - Desplazamiento.
   - Selección.
   - Duplicación.
   - Eliminación.

109. Los grupos deberán permitir:

   - Creación manual.
   - Creación a partir de una selección.
   - Edición de nombre.
   - Cambio de color.
   - Redimensionamiento.
   - Ajuste automático a los elementos contenidos.
   - Desplazamiento colectivo.
   - Selección.
   - Duplicación.
   - Eliminación.

110. La operación Agrupar selección deberá generar un grupo ajustado a los límites de los elementos seleccionados.

111. El desplazamiento de un grupo deberá trasladar los elementos pertenecientes a este, preservando sus posiciones relativas.

112. Se deberá evitar aplicar desplazamientos duplicados cuando un grupo y sus elementos estén seleccionados simultáneamente.

113. Se establecerá una autoridad coherente para la pertenencia de elementos a grupos.

114. La eliminación de un grupo deberá conservar por defecto los elementos contenidos.

115. La eliminación conjunta de un grupo y su contenido deberá corresponder a una operación explícita.

116. Se garantizará que comentarios y grupos no bloqueen injustificadamente la selección o manipulación de nodos y cables.

117. Los comentarios, grupos y recorridos personalizados serán datos exclusivamente editoriales.

118. Estos elementos no deberán intervenir en la evaluación de AnimationTree ni incrementar innecesariamente el coste del Runtime.

## X. Paneles, buscadores y propiedades

119. Se reorganizarán integralmente los paneles editoriales de AnimationTree conforme a las propuestas visuales ratificadas.

120. El panel de parámetros deberá incorporar un buscador visible en su parte superior.

121. Se permitirá filtrar parámetros por nombre y tipo.

122. Los parámetros deberán organizarse mediante secciones visualmente diferenciadas y plegables cuando corresponda.

123. Se conservará la edición de valores iniciales, fuentes manuales, fuentes automáticas y valores de previsualización.

124. Se utilizarán controles especializados según el tipo de dato.

125. Los parámetros normalizados o acotados deberán disponer de sliders y edición numérica de precisión cuando corresponda.

126. Los parámetros booleanos deberán utilizar controles de activación apropiados.

127. Los triggers deberán disponer de controles compatibles con su semántica.

128. Se incorporará un buscador en los selectores y paneles de clips de animación.

129. Se permitirá localizar y asignar clips utilizando los mecanismos productivos de selección de recursos.

130. Se permitirá arrastrar clips compatibles al grafo para crear o configurar elementos mediante las autoridades existentes.

131. El panel de propiedades deberá incorporar un buscador contextual.

132. Las propiedades deberán organizarse según el elemento seleccionado.

133. La selección de una transición deberá mostrar sus condiciones y propiedades correspondientes.

134. La selección de un nodo deberá mostrar únicamente las propiedades compatibles con su tipo.

135. La selección múltiple deberá proporcionar información y operaciones colectivas aplicables.

136. Los paneles deberán actualizarse correctamente cuando cambie la selección, el recurso activo o la vista del grafo.

137. Se incorporarán estados vacíos claros cuando no existan elementos o resultados compatibles.

138. No se deberán duplicar los controles ni las autoridades de edición existentes.

## XI. Previsualización y experiencia de autoría

139. Se conservarán y consolidarán los mecanismos productivos de previsualización de AnimationTree.

140. Se deberá identificar visualmente el estado activo durante la previsualización.

141. Se deberá representar la transición efectiva cuando corresponda.

142. Se permitirá modificar los valores de previsualización desde el panel de parámetros sin alterar involuntariamente sus valores iniciales persistentes.

143. La previsualización deberá utilizar el evaluador productivo de AnimationTree.

144. No se introducirán simulaciones independientes para representar resultados que no correspondan a la evaluación real.

145. Se conservará la capacidad de seleccionar y previsualizar los recursos BlendTree asignados a AnimationTree.

146. El recurso activo durante la previsualización no deberá sustituir involuntariamente el recurso principal persistente.

147. La edición visual no deberá invalidar innecesariamente la evaluación de animaciones.

## XII. Historial, persistencia y ciclo de vida

148. Se reutilizará la autoridad productiva de Undo/Redo.

149. Cada operación continua de arrastre deberá constituir una única transacción de historial.

150. El movimiento colectivo deberá registrarse como una única operación.

151. La creación, reconexión, eliminación y modificación de recorridos deberá ser reversible.

152. Agrupar, desagrupar, duplicar, pegar, alinear y distribuir elementos deberá integrarse con el historial.

153. Las operaciones canceladas no deberán generar entradas de historial injustificadas.

154. Se garantizará la persistencia de posiciones, tamaños, comentarios, grupos, conexiones y demás propiedades editoriales.

155. Se verificará la restauración íntegra de estos datos al guardar, cerrar y volver a abrir el recurso.

156. Se garantizará la limpieza del estado de selección, menús, operaciones temporales y referencias al cambiar de recurso, escena o ventana.

157. No se deberán perder condiciones, estados, parámetros ni propiedades de evaluación como consecuencia de operaciones exclusivamente visuales.

158. Se preservará la independencia entre las modificaciones editoriales y el estado de ejecución de AnimationTree.

## XIII. Rendimiento

159. Se evaluarán los costes de CPU, GPU, RAM, VRAM y asignaciones asociados al editor visual.

160. El movimiento de nodos deberá actualizar prioritariamente las conexiones y elementos afectados.

161. El movimiento colectivo deberá evitar reconstrucciones innecesarias del grafo completo.

162. La manipulación de cables deberá utilizar representaciones temporales hasta confirmar la operación.

163. Las búsquedas deberán actualizarse cuando cambien las consultas o los catálogos correspondientes.

164. Se evitarán serializaciones, operaciones de historial y escrituras persistentes por cada movimiento del puntero.

165. Se evitarán búsquedas recurrentes y asignaciones innecesarias durante las interacciones continuas.

166. Se conservará la separación entre datos editoriales y datos necesarios para evaluar animaciones.

167. No se introducirán renderizadores de grafos, motores de animación ni bibliotecas externas adicionales sin autorización expresa.

168. Se tendrán en consideración las limitaciones del hardware objetivo de Century Engine.

169. Cualquier afirmación de mejora de rendimiento deberá acreditarse mediante benchmarks comparables.

## XIV. Preservación de capacidades existentes

170. Se conservarán íntegramente las capacidades ratificadas en CA-007.

171. Se preservará la integración interna entre Events y AnimationTree.

172. Se preservará la ausencia de configuraciones editoriales de locomoción de AnimationTree dentro de Gráficos de Events.

173. Se conservarán las fuentes automáticas de movimiento definidas desde BlendTree.

174. Se preservará la herencia `Node3D → Mesh → AnimationTree`.

175. Se conservará el soporte de múltiples recursos BlendTree, recurso principal y recurso activo.

176. Se preservarán las operaciones públicas de AnimationTree y los comandos correspondientes de Events.

177. Se conservarán las condiciones múltiples, operadores, prioridades, parámetros tipados, triggers y mecanismos OneShot.

178. Se preservarán Play State, CrossFade State, Travel y demás capacidades de reproducción existentes.

179. No se introducirán modificaciones ajenas al alcance en Post Processing, Century Radiance, Shader Graph, Events, Scripting ni otros sistemas productivos.

180. La reutilización de componentes compartidos deberá someterse a las regresiones correspondientes.

## XV. QA funcional y visual

181. Se reutilizarán `qa-suites.json`, `npm run test:suite` y el perfil acumulado `animation-tree`.

182. Se ampliarán las suites existentes según las responsabilidades intervenidas, evitando crear runners paralelos.

183. Se reproducirán las incidencias reportadas antes de aplicar las correcciones, siempre que el entorno lo permita.

184. El QA deberá utilizar los componentes productivos de AnimationTree y sus respectivas autoridades.

185. Se verificará mediante interacción real de teclado y ratón la apertura del menú de creación mediante Shift + A en ambas vistas.

186. Se verificará la búsqueda, navegación y creación contextual de nodos.

187. Se verificará la selección individual, múltiple y rectangular.

188. Se verificará el movimiento colectivo con diferentes niveles de zoom y desplazamiento.

189. Se verificará la selección de conexiones mediante sus superficies interactivas.

190. Se verificará la reconexión de origen y destino conservando las propiedades existentes.

191. Se comprobará que una reconexión inválida o cancelada preserve la conexión original.

192. Se verificará la modificación de segmentos, estilos y puntos de control.

193. Se comprobará la eliminación de conexiones mediante Delete y menú contextual.

194. Se verificará la creación contextual de nodos al soltar conexiones sobre el espacio vacío.

195. Se verificarán conexiones superpuestas y transiciones bidireccionales.

196. Se comprobará la edición, persistencia y reutilización de condiciones múltiples.

197. Se comprobará la creación, edición, redimensionamiento, desplazamiento y eliminación de comentarios y grupos.

198. Se verificará que el movimiento de grupos no produzca desplazamientos duplicados.

199. Se comprobarán las operaciones de copiar, pegar, duplicar, alinear y distribuir elementos.

200. Se verificará Undo/Redo de las operaciones individuales y colectivas.

201. Se verificará la búsqueda de parámetros, clips y propiedades.

202. Se comprobará la gestión de foco y atajos durante la edición de campos de texto y controles especializados.

203. Se comprobará la persistencia íntegra del grafo al guardar y volver a abrir los recursos.

204. Se verificará la previsualización utilizando el evaluador productivo.

205. Se verificarán las regresiones correspondientes a múltiples BlendTree, Events, Mesh, Prefabs, Timeline, Scripting y Shader Graph cuando resulten afectados.

206. Se ejecutará QA funcional y visual mediante Electron.

207. Se obtendrán evidencias visuales de ambas vistas del editor y de las operaciones principales.

208. Se realizarán benchmarks comparables de navegación, selección, movimiento colectivo y edición de conexiones.

209. Se garantizarán ejecución secuencial, dependencias explícitas, aislamiento y limpieza efectiva de las pruebas.

210. Se conservarán las evidencias vigentes y se reejecutarán las suites afectadas y sus dependencias.

211. No se eliminarán pruebas, debilitarán aserciones, introducirán esperas arbitrarias ni modificarán artificialmente los componentes productivos para satisfacer el QA.

212. Se exigirá cero advertencias propias introducidas por la intervención.

213. Se diferenciarán expresamente los estados PASS, FAIL, BLOCKED, ENVIRONMENT, SKIP, CANCELLED y TIMEOUT.

214. La existencia de manejadores de eventos, declaraciones, componentes o comprobaciones estáticas no será suficiente para acreditar interacciones que requieran ejecución real.

215. La fidelidad visual respecto a las propuestas ratificadas deberá someterse a mi aprobación expresa.

## XVI. Baseline, restricciones y entregables

216. Se utilizará `CENTURY_ANIMATION_TREE_S01_G004_CANDIDATE_SOURCE_BASELINE_PARTIAL.zip` como referencia de continuidad, previa verificación de su SHA-256 e inventario.

217. Se reconciliará dicha referencia con las fuentes productivas más recientes disponibles, preservando las modificaciones locales.

218. No se asumirá equivalencia entre el candidato anterior y mi instalación local sin evidencia correspondiente.

219. Se verificarán los SHA-256, inventarios e integridad de los tres proyectos de referencia proporcionados.

220. Se auditarán los contratos, código, flujos, consumidores, dependencias, licencias y costes antes de proceder con las modificaciones.

221. Se actualizarán los contratos, documentación, Roadmap, requisitos, trazabilidad y Ledger operativo antes de la implementación correspondiente.

222. Se conservarán íntegramente los requisitos R01–R40 de la propuesta ampliada del Gate.

223. La totalidad de la intervención deberá ejecutarse mediante un único Gate integral de corrección, sin subdivisiones, Sprints adicionales ni entregas parciales planificadas.

224. No se incorporarán migraciones injustificadas, dependencias anticipadas, playgrounds, sistemas paralelos ni refactorizaciones ajenas al alcance.

225. Se preservarán las fuentes, atribuciones, fechas originales, contratos, evidencias, pruebas e historial.

226. Se entregarán:

   - CHANGE ZIP consolidado.
   - SOURCE_BASELINE resultante.
   - Ledger operativo de seis hojas.
   - Inventario integral de archivos.
   - Manifiesto SHA-256.
   - Evidencias completas de QA.
   - Logs y summary.json.
   - Benchmarks comparables.
   - Evidencias visuales obtenidas mediante Electron.
   - Documentación actualizada del editor de AnimationTree.
   - Documentación de atajos e interacciones.
   - Documentación de conexiones, comentarios y grupos.
   - Trazabilidad de los mecanismos reutilizados desde los proyectos de referencia.

227. Se excluirán builds, cachés y dependencias instaladas de los entregables.

228. Si las fuentes disponibles no permiten acreditar un SOURCE_BASELINE integral, deberá declararse expresamente su carácter parcial.

229. Se conservarán las obligaciones residuales de CA-007 y de las intervenciones anteriores.

230. Cualquier conflicto contractual deberá resolverse mediante un Amendment previo.

231. Los bloqueos de fuentes, entorno, dependencias y verificaciones pendientes deberán declararse expresamente.

232. No se considerará terminada, aprobada ni cerrada la intervención sin acreditar los criterios de aceptación correspondientes.

Ratifico FSMRG Editor, RGDLG Editor y Scriptorium como referencias técnicas propias y autorizo la adaptación de sus mecanismos compatibles con Century Engine, preservando las atribuciones y restricciones correspondientes.

Ratifico FSMRG Editor como referencia técnica primaria para la autoría visual de máquinas de estados y conexiones.

Ratifico la totalidad de las propuestas visuales presentadas para el espacio de trabajo, menús contextuales, parámetros, propiedades, selección múltiple, comentarios, grupos y edición de cables como referencias obligatorias de implementación.

Ratifico la consolidación de las interacciones comunes entre la máquina de estados y el árbol completo, preservando sus respectivas autoridades semánticas.

Ratifico la incorporación integral de los mecanismos de creación, selección, desplazamiento, reconexión, modificación, eliminación, organización, búsqueda e historial declarados.

Ratifico la conservación íntegra de CA-007, incluyendo múltiples recursos BlendTree, integración interna con Events, API pública y herencia de Mesh.

Ratifico la totalidad del alcance, arquitectura, requisitos, restricciones, entregables y criterios de aceptación mediante un único Gate integral de corrección.

**Listo. CENTURY-ANIMATION-TREE-S01-G004-CORR-001-INTEGRAL-GRAPH-AUTHORING-AND-EDITOR-UX autoriza comenzar**