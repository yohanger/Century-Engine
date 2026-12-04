# CE-GAMEPLAY-CA-003 — Generic Gameplay Framework and Legacy Player Architecture Removal

Ratifico la realineación arquitectónica del Gameplay Framework de Century Engine, eliminando las restricciones, dependencias y mecanismos especializados heredados de su etapa inicial como editor de niveles.

Reconozco Century Engine como un motor de videojuegos basado en nodos, cuya arquitectura no debe estar condicionada por un género de videojuego, una plantilla FPS ni una representación específica del jugador.

## I. Autoridad contractual

1. Ratifico `CE-GAMEPLAY-CA-003-GENERIC-GAMEPLAY-FRAMEWORK-AND-LEGACY-PLAYER-REMOVAL` como Amendment de realineación arquitectónica.
2. Ratifico la sustitución de `CE-GAMEPLAY-CA-002-NATIVE-PLAYER-ACTIVATION-AND-SCENE-INDEPENDENCE`, conservando sus obligaciones funcionales compatibles con la nueva arquitectura.
3. Mantener las disposiciones compatibles de `CE-GAMEPLAY-CA-001-OPTIONAL-GAMEMANAGER-AND-NATIVE-GAMEPLAY-EXECUTION`.
4. Sustituir las disposiciones históricas incompatibles de S16, identidad del jugador, aparición, scripting, Database, InputMap y Gameplay Framework.
5. Mantener los contratos no afectados, especialmente los correspondientes a World Lifecycle, Camera Orchestration, Jolt Physics y persistencia.
6. Mantener Unreal Engine 4.1 como referencia arquitectónica primaria para la separación de responsabilidades.
7. Utilizar el código fuente de Unreal Engine exclusivamente como referencia técnica, sin incorporar código propietario de Epic Games ni infringir sus condiciones de licencia.
8. Mantener la arquitectura nativa basada en nodos de Century Engine.
9. No incorporar ECS ni sustituir el SceneGraph existente.

## II. Objetivo general

10. Eliminar la dependencia arquitectónica del motor respecto al concepto de jugador especializado.
11. Garantizar que cualquier nodo compatible pueda ejecutar lógica de gameplay independientemente de su tipo, representación, jerarquía y capacidades físicas.
12. Permitir el desarrollo de videojuegos sin GameManager, CharacterBody3D, Prefab FPS ni una entidad designada como jugador.
13. Consolidar las capacidades nativas del motor como mecanismos generales, independientes y componibles.
14. Eliminar las restricciones que obliguen al desarrollador a adaptar su videojuego a la arquitectura del antiguo controlador FPS.

## III. Auditoría obligatoria

15. Auditar el SOURCE_BASELINE vigente y las modificaciones locales disponibles.
16. Inventariar íntegramente el directorio `src/engine/runtime/player/`.
17. Auditar sus archivos, exportaciones, consumidores, dependencias y contratos.
18. Auditar las referencias relacionadas con `PlayerController`, `game.player`, `game.spawnPlayer()`, `playerNodeId`, `playerSpawnMode` y demás mecanismos especializados.
19. Auditar los servicios de entrada, física, cámara, interacción, ViewModel, inventario, Database, eventos y scripting que dependan directa o indirectamente de Player.
20. Auditar los flujos de creación de nodos, Prefabs, inicialización de escena, Play Mode, Runtime, exportación, LevelPackage y partidas guardadas.
21. Auditar las restricciones de Pointer Lock, foco, pausa y avance de simulación.
22. Identificar cuáles responsabilidades corresponden realmente al motor y cuáles pertenecen a la implementación particular del Prefab FPS.
23. Auditar las dependencias de Database respecto al jugador y comprobar qué datos poseen consumidores efectivos fuera del FPS.
24. Contrastar las responsabilidades identificadas con las fuentes correspondientes de Unreal Engine 4.1.
25. Clasificar cada mecanismo como conservable, generalizable, perteneciente a otro propietario arquitectónico o definitivamente obsoleto.
26. No eliminar funcionalidades contratadas por el simple hecho de encontrarse dentro de un módulo obsoleto.
27. Acreditar mediante evidencia las causas de los comportamientos heredados antes de efectuar su sustitución.

## IV. Eliminación de la arquitectura Player

28. Eliminar íntegramente el directorio `src/engine/runtime/player/` después de resolver sus dependencias y consumidores.
29. Retirar el controlador especializado de jugador como autoridad central del Runtime.
30. Retirar la dependencia del motor respecto a una identidad global de jugador.
31. Eliminar `playerNodeId` como configuración persistente obligatoria de escena.
32. Eliminar `playerSpawnMode` y sustituir sus responsabilidades mediante los mecanismos generales de instanciación y ciclo de vida.
33. Retirar `game.player` como fachada especializada y obligatoria del gameplay.
34. Retirar `game.spawnPlayer()` una vez que sus capacidades compatibles puedan resolverse mediante las APIs generales de nodos y Prefabs.
35. Retirar los estados, validaciones, bindings y configuraciones exclusivos del sistema Player heredado.
36. Eliminar las dependencias residuales de GameMode respecto al tipo CharacterBody3D.
37. Eliminar la obligación de designar un personaje controlado en el Inspector de Escena.
38. No introducir aliases, adaptadores permanentes ni fachadas de compatibilidad injustificadas para conservar la arquitectura retirada.
39. No trasladar íntegramente el contenido de Player a otro directorio ni conservar sus responsabilidades bajo otra nomenclatura.
40. Reintegrar únicamente las capacidades generales necesarias en sus propietarios arquitectónicos correspondientes.
41. No crear otro controlador global especializado ni un sistema alternativo de Player.
42. No incorporar Pawn, Controller, PlayerController o equivalentes como nuevas clases obligatorias del motor.
43. Preservar la capacidad del desarrollador de implementar sus propios conceptos de jugador y controlador mediante scripting y composición.

## V. Arquitectura de nodos y gameplay

44. Mantener NodeRegistry, SceneGraph, NodeLifecycle y NodeScriptRuntime como autoridades de sus respectivas responsabilidades.
45. Garantizar que los nodos ejecuten su ciclo de vida independientemente de la existencia de un jugador.
46. Garantizar que cualquier nodo con scripting compatible pueda consultar entrada y ejecutar lógica de gameplay.
47. Mantener la identidad de los nodos independiente de su función dentro del videojuego.
48. Permitir que una primitiva, un objeto físico, una cámara, un personaje o cualquier nodo compatible pueda participar en mecanismos de control.
49. No exigir que una entidad sea CharacterBody3D para recibir entrada.
50. No exigir una entidad física para que exista lógica de gameplay.
51. Permitir escenas que contengan exclusivamente interfaces, cámaras, eventos o lógica de juego.
52. Mantener CharacterBody3D como nodo generalista de movimiento físico de personajes, sin implicar que representa al jugador.
53. Mantener StaticBody3D, RigidBody3D y demás nodos físicos bajo sus contratos correspondientes.
54. Mantener Jolt como autoridad exclusiva de simulación física.
55. Reutilizar las capacidades existentes de transformación, scripting, señales, eventos, instanciación y referencias.
56. No imponer políticas de control, locomoción, cámara o interacción que correspondan al desarrollador del videojuego.

## VI. InputMap y ejecución independiente

57. Mantener InputMap como autoridad general de acciones, bindings y estado de entrada.
58. Garantizar que InputMap funcione sin GameManager y sin una entidad designada como jugador.
59. Garantizar el acceso a la entrada desde los scripts de nodo compatibles.
60. Desacoplar teclado, ratón y demás dispositivos soportados del controlador FPS heredado.
61. Mantener la gestión de foco y enrutamiento de entrada conforme al contexto activo.
62. Convertir Pointer Lock en una capacidad explícita y opcional.
63. Eliminar la dependencia del avance de simulación respecto a Pointer Lock.
64. Garantizar que el Runtime pueda ejecutar lógica, animaciones, eventos, físicas y temporizadores sin capturar el ratón.
65. Mantener pausa, reanudación y paso de simulación bajo mecanismos explícitos del ciclo de vida.
66. Garantizar el funcionamiento de videojuegos con cursor visible e interacción mediante interfaces.
67. Preservar el comportamiento de captura y liberación del ratón para videojuegos que lo soliciten.
68. No duplicar listeners ni introducir una segunda autoridad de entrada.
69. Verificar la limpieza de estados de entrada ante pérdida de foco, cambio de escena, finalización de Play y destrucción de nodos.

## VII. GameMode y GameManager

70. Mantener GameMode como mecanismo interno de ejecución y políticas generales de gameplay.
71. Eliminar las responsabilidades de GameMode que presupongan un personaje, cámara FPS o jugador físico.
72. Mantener GameManager como recurso opcional.
73. Garantizar el funcionamiento del videojuego sin crear ni asignar un GameManager.
74. No crear automáticamente recursos GameManager.
75. Permitir que GameManager configure reglas generales únicamente cuando el desarrollador decida utilizarlo.
76. Preservar las capacidades generales de scripting, eventos y configuración que ya se encuentren contratadas.
77. No utilizar GameManager para satisfacer artificialmente dependencias de inicialización de nodos.
78. No introducir GameState, PlayerState, AIController, sistemas de replicación ni arquitecturas anticipadas de multijugador.
79. Mantener únicamente las responsabilidades necesarias y acreditadas del Gameplay Framework actual.

## VIII. Database — Generalización y eliminación de dependencias FPS

80. Auditar integralmente la organización, esquemas, categorías, registros y consumidores de Database.
81. Mantener Database como autoridad de los datos de gameplay del proyecto.
82. Eliminar su dependencia conceptual y funcional del Prefab First Person.
83. Eliminar las restricciones que obliguen a utilizar un jugador global para consumir datos de Database.
84. Garantizar que cualquier script o sistema autorizado pueda consultar los datos correspondientes mediante las APIs generales.
85. Mantener la identidad de los registros independiente de los nodos que los consumen.
86. Preservar las categorías y capacidades generales previamente contratadas.
87. Auditar estadísticas, atributos, inventario, equipamiento, objetos, parámetros de movimiento y demás datos especializados existentes.
88. Eliminar el acoplamiento de los registros con un único controlador FPS.
89. Permitir que diferentes nodos y sistemas consuman los mismos datos cuando corresponda.
90. Diferenciar los datos de configuración persistentes del estado mutable de una instancia durante el gameplay.
91. Evitar que modificar el estado de una entidad altere involuntariamente los datos compartidos del proyecto.
92. Mantener la persistencia, identidad, referencias y exportación de los registros.
93. Retirar únicamente categorías, campos y mecanismos definitivamente obsoletos después de resolver sus consumidores y reconciliar sus contratos.
94. No eliminar capacidades funcionales de Database sin proporcionar el mecanismo general correspondiente cuando estas continúen siendo obligatorias.
95. No sustituir Database por otro sistema paralelo de almacenamiento.
96. No convertir Database en una autoridad de movimiento, control físico, cámara o ejecución de scripts.
97. No introducir un sistema de atributos, inventario o estadísticas alternativo cuando las capacidades existentes puedan generalizarse.
98. Garantizar que Database pueda utilizarse en proyectos que no contengan el Prefab FPS.

## IX. Cámara, interacción y capacidades especializadas

99. Mantener Camera Orchestration como autoridad de las cámaras nativas, selección de vista y transiciones.
100. Eliminar cualquier requisito que obligue a disponer de un jugador para utilizar Camera3D.
101. Permitir cámaras independientes, cámaras asociadas a nodos y cámaras controladas mediante scripting.
102. Preservar Timeline, Cinematic y FilmMaker como consumidores conforme a sus contratos.
103. Auditar los mecanismos de interacción actualmente dependientes de Player.
104. Generalizar las capacidades de interacción compatibles para que puedan utilizarse desde los nodos y scripts correspondientes.
105. Auditar ViewModel y las capacidades relacionadas con objetos sostenidos y representación en primera persona.
106. Reintegrar estas capacidades bajo sus propietarios efectivos, sin imponerlas al Runtime general.
107. Preservar las capacidades de interacción y ViewModel previamente contratadas.
108. No ejecutar mecanismos especializados de FPS cuando el videojuego no los utilice.
109. No introducir dependencias gráficas o físicas adicionales para sustituir mecanismos existentes.

## X. Prefab First Person

110. Mantener el Prefab First Person como recurso ordinario de Project.
111. Retirar su condición implícita de implementación central del jugador de Century Engine.
112. Construir su comportamiento mediante nodos, scripts, recursos y capacidades públicas generales del motor.
113. Preservar su composición funcional mediante CharacterBody3D, CollisionShape3D, Camera3D y scripts.
114. Garantizar que pueda incorporarse a una escena y utilizarse directamente sin GameManager ni configuración obligatoria del Inspector de Escena.
115. Mantener locomoción, salto, carrera, agacharse, cámara e interacción conforme a sus contratos.
116. Eliminar sus dependencias de `game.player` y demás APIs heredadas que sean retiradas.
117. Permitir que sus scripts consulten directamente InputMap y las capacidades del nodo correspondiente.
118. Utilizar las APIs generales de Database cuando necesite datos de configuración.
119. Permitir su modificación, duplicación y reutilización como cualquier otro Prefab.
120. No generar otra plantilla FPS ni incorporar una implementación especial dentro del Runtime.
121. Garantizar que las capacidades utilizadas por el Prefab también estén disponibles para el desarrollador mediante las APIs públicas correspondientes.

## XI. Scripting e IntelliSense

122. Reconciliar las declaraciones públicas de scripting con la retirada de las APIs Player heredadas.
123. Actualizar los consumidores internos, scripts nativos y recursos afectados.
124. No anunciar propiedades, métodos ni capacidades retiradas del Runtime.
125. Garantizar que los scripts puedan operar sobre los nodos mediante sus capacidades públicas existentes.
126. Mantener JavaScript como lenguaje de scripting.
127. Conservar la sincronización entre las declaraciones utilizadas por Code y VS Code.
128. Limitar esta intervención a las modificaciones de scripting necesarias para la realineación de Gameplay.
129. Mantener el Gate de Typed Node API e IntelliSense previamente autorizado para su ejecución posterior.
130. No trasladar obligaciones de Gameplay al Gate posterior de scripting.

## XII. Limpieza editorial y persistencia

131. Retirar del Inspector de Escena las configuraciones obligatorias de Player que hayan perdido su autoridad.
132. Retirar las opciones, mensajes, etiquetas y advertencias editoriales asociados a mecanismos eliminados.
133. Auditar Project Settings, World Settings, Database, documentación y menús afectados.
134. No trasladar las configuraciones retiradas a otros inspectores o recursos.
135. Reconciliar los formatos de persistencia con la arquitectura vigente.
136. Preservar los recursos, archivos e historial del proyecto.
137. No imponer migraciones históricas ni compatibilidad permanente injustificada en la etapa preestable.
138. No eliminar silenciosamente información de proyectos existentes.
139. Documentar cualquier incompatibilidad persistente que requiera una decisión adicional.
140. Garantizar exportación, LevelPackage y partidas guardadas conforme a los contratos aplicables.
141. Eliminar imports, dependencias, rutas muertas y pruebas obsoletas cuya retirada esté acreditada y reconciliada.
142. Preservar las comprobaciones funcionales históricas que continúen siendo válidas.

## XIII. Ciclo de vida y rendimiento

143. Mantener la separación transaccional entre EditorWorld y PlayWorld.
144. Garantizar que iniciar Play no requiera identificar ni crear un jugador.
145. Garantizar que el Runtime inicialice únicamente las capacidades necesarias.
146. Garantizar el funcionamiento durante cambios de escena, creación dinámica, destrucción y desactivación de nodos.
147. Garantizar la liberación de recursos, listeners y referencias al finalizar Play.
148. Evitar búsquedas globales reiteradas de jugadores, personajes o cámaras en cada frame.
149. Evitar duplicación de estado, controladores, cuerpos físicos y servicios.
150. Evaluar complejidad temporal, CPU, RAM, asignaciones y costes de inicialización.
151. Medir comparativamente los costes de la arquitectura anterior y la arquitectura resultante.
152. No acreditar optimizaciones sin mediciones reproducibles.
153. No modificar Century Radiance, Renderer ni dependencias ajenas al alcance.

## XIV. QA obligatorio

154. Ejecutar pruebas de ausencia de dependencias residuales del sistema Player retirado.
155. Verificar que no existan imports, consumidores ni rutas de ejecución que dependan de archivos eliminados.
156. Acreditar la ejecución real de una escena sin GameManager, sin jugador y sin CharacterBody3D.
157. Acreditar el movimiento de un cubo mediante scripting e InputMap.
158. Acreditar el control de un RigidBody3D mediante capacidades físicas reales de Jolt.
159. Acreditar el control de una cámara independiente.
160. Acreditar la ejecución de un juego con cursor visible y sin Pointer Lock.
161. Acreditar el avance de físicas, scripts, eventos y temporizadores sin captura del ratón.
162. Acreditar el funcionamiento del Prefab FPS original mediante las capacidades generales del motor.
163. Verificar todas las operaciones funcionales contratadas del Prefab.
164. Acreditar el funcionamiento de varios personajes y NPC sin una identidad global de jugador.
165. Acreditar la existencia simultánea de diferentes nodos que consuman entrada conforme a las reglas de enrutamiento vigentes.
166. Acreditar el consumo de datos de Database desde un nodo que no pertenezca al Prefab FPS.
167. Verificar la separación entre datos persistentes de Database y estado mutable de diferentes instancias.
168. Acreditar instanciación dinámica, referencias, destrucción y cambios de escena.
169. Verificar persistencia y reapertura del proyecto.
170. Exportar proyectos representativos sin GameManager y acreditar su funcionamiento en Runtime independiente.
171. Ejecutar ciclos repetidos de Play y Stop, comprobando restauración de EditorWorld y liberación de PlayWorld.
172. Ejecutar las regresiones afectadas de scripting, física, cámaras, Timeline, Prefabs, Database, eventos, InputMap y exportación.
173. Ejecutar pruebas negativas de referencias inválidas y capacidades incompatibles.
174. Utilizar componentes, nodos, recursos y APIs productivos.
175. No crear implementaciones auxiliares ni mecanismos artificiales para satisfacer las pruebas.
176. No sustituir comprobaciones funcionales por verificaciones exclusivamente estructurales.
177. Mantener cero advertencias propias y registrar separadamente las advertencias externas o históricas.
178. Mantener el runner consolidado, identificando inicio, progreso, finalización y resultados de cada prueba.
179. Entregar un perfil de QA específico que concentre las verificaciones afectadas.
180. Conservar las evidencias satisfactorias previas cuando sus dependencias permanezcan intactas.

## XV. Entregas y restricciones

181. Aplicar EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.
182. No crear otro Gameplay Framework ni sustituir integralmente la arquitectura de nodos.
183. No introducir módulos, abstracciones o dependencias anticipadas.
184. Actualizar los contratos, documentación y Ledger operativo antes de implementar.
185. Mantener `CENTURY_ENGINE_LEDGER_OPERATIVO_01.xlsx` como base de seguimiento operativo y conservar sus actualizaciones vigentes.
186. No duplicar obligaciones ya existentes en el Ledger.
187. Entregar CHANGE ZIP, SOURCE_BASELINE, Ledger actualizado de seis hojas y SHA-256.
188. Documentar explícitamente los archivos retirados y el mecanismo reproducible para aplicar sus eliminaciones, sin exigir operaciones manuales ambiguas.
189. Conservar el historial de los archivos retirados en los baselines anteriores.
190. Excluir builds, cachés y dependencias instaladas.
191. Preservar las disposiciones vigentes de autoría e higiene.
192. Diferenciar implementación, compilación, Test PASS, QA local PASS, aprobación y cierre.
193. No trasladar unilateralmente obligaciones pendientes.
194. No iniciar Materiales, Physics Material, Shader Graph ni Typed Node API antes de completar y cerrar esta intervención.

## XVI. Criterios de aceptación

Se considerará satisfecha la realineación arquitectónica cuando:

- Century conserve íntegramente su arquitectura basada en nodos.
- El directorio `player/` y las dependencias arquitectónicas heredadas hayan sido retirados.
- El Runtime funcione sin jugador, personaje, GameManager ni Prefab FPS.
- Cualquier nodo compatible pueda ejecutar lógica y consultar entrada mediante las capacidades generales.
- Database funcione independientemente del FPS y del concepto de jugador global.
- La simulación no dependa de Pointer Lock.
- El Prefab First Person funcione como una composición ordinaria de capacidades públicas del motor.
- Las capacidades funcionales contratadas se conserven bajo sus autoridades correspondientes.
- Editor y Runtime exportado presenten paridad funcional.
- No existan mecanismos duplicados, dependencias residuales ni regresiones sin resolver dentro del alcance.
- Las pruebas funcionales y los criterios de rendimiento correspondientes estén acreditados.

## XVII. Aprobación y autorización

Ratifico mi aprobación de `CENTURY-EDITOR-UX-S03-G001-CORR-008-RESOURCE-CREATION-AND-EDITOR-ACTIVATION-SEPARATION`, incluyendo la reconciliación de QA de Timeline.

Ratifico su cierre documental, conservando las verificaciones manuales, advertencias y mediciones pendientes conforme a las evidencias existentes.

Ratifico la sustitución del Gate anteriormente autorizado de Native Player Activation and Scene Independence por el Gate de realineación arquitectónica general aquí declarado.

Ratifico íntegramente el Amendment, alcance, mecanismos, requisitos, restricciones, criterios de aceptación y entregables declarados.

Ratifico que esta intervención constituye una consolidación de la arquitectura existente y no la creación de otro motor ni otro Gameplay Framework.

Listo. CENTURY-ENGINE-GAMEPLAY-S01-G001-GENERIC-GAMEPLAY-FRAMEWORK-AND-LEGACY-PLAYER-REMOVAL autoriza comenzar