Ratifico `CE-ANIMATION-CA-002-EVENT-GRAPHIC-LOCOMOTION-AUTHORITY` conforme a las siguientes disposiciones:

## I. Continuidad contractual

1. Ratifico la ampliación del alcance del Gate vigente de AnimationTree para incorporar la integración automática entre el movimiento de Events y los AnimationTree contenidos en sus gráficos.

2. Se preservarán íntegramente las disposiciones de `CE-ANIMATION-CA-001-ANIMATION-TREE-AND-PARAMETER-AUTHORITY` que no entren en conflicto con este Amendment.

3. Se continuará desde la implementación de AnimationTree alcanzada antes de la interrupción, previa verificación de sus fuentes, inventario, SHA-256 y evidencias de QA.

4. No se desarrollará nuevamente AnimationTree ni se sustituirán injustificadamente los mecanismos funcionales ya implementados.

5. El Gate permanecerá abierto hasta completar la integración correspondiente y obtener mi aprobación.

## II. Autoridad e independencia de los sistemas

6. Events conservará la autoridad sobre el desplazamiento, orientación, rutas, navegación y comportamiento de movimiento de cada Event.

7. AnimationTree conservará la autoridad sobre la selección, evaluación, mezcla y reproducción de animaciones conforme a la definición de su grafo.

8. Prefabs conservará su definición como sistema genérico de reutilización de árboles de nodos.

9. AnimationTree continuará siendo un nodo opcional dentro de cualquier Prefab compatible.

10. No se introducirán propiedades específicas de AnimationTree en el formato general de Prefabs.

11. No se crearán variantes especiales de Prefabs, Events o modelos para satisfacer esta integración.

12. No se desarrollará un segundo controlador de movimiento ni un segundo sistema de animación.

13. AnimationTree no deberá modificar directamente la posición física del Event mediante root motion. Cualquier incorporación futura de dicha capacidad requerirá su propia decisión contractual.

14. Godot Engine 4.5 continuará siendo la referencia técnica específica de AnimationTree.

## III. Integración con Gráficos de Events

15. Cuando un Event utilice un Prefab como gráfico de una página, se deberán reconocer los nodos AnimationTree contenidos en su jerarquía.

16. La detección deberá realizarse sobre la instancia visual correspondiente, respetando la definición y composición original del Prefab.

17. Cuando el gráfico no contenga AnimationTree, Events conservará íntegramente su comportamiento actual.

18. Cuando exista AnimationTree, se permitirá vincular sus parámetros con la información de movimiento del Event.

19. Si existe un único AnimationTree compatible, podrá resolverse automáticamente como destinatario.

20. Si existen varios AnimationTree, deberá permitirse seleccionar explícitamente el destinatario de cada vinculación.

21. La integración deberá admitir múltiples árboles cuando la composición visual del gráfico así lo requiera.

22. La detección de AnimationTree no deberá provocar la ejecución indiscriminada de scripts, cuerpos físicos ni otros comportamientos contenidos en el Prefab utilizado como gráfico.

23. Las instancias visuales conservarán su independencia respecto a las demás instancias del mismo recurso Prefab.

## IV. Información productiva de movimiento

24. Se auditarán las autoridades existentes de movimiento, rutas, navegación, orientación y salto de Events antes de establecer las vinculaciones.

25. La información proporcionada a AnimationTree deberá proceder del movimiento productivo del Event, evitando valores ficticios o derivados exclusivamente de la intención de desplazamiento.

26. Se distinguirá la velocidad configurada de la velocidad efectivamente alcanzada.

27. Se distinguirá la dirección solicitada de la dirección efectiva de desplazamiento.

28. Se distinguirán la orientación del Event y su dirección de movimiento.

29. Se utilizará la información de movimiento correspondiente al paso de simulación, evitando dependencias injustificadas de la frecuencia de renderizado.

30. Se contemplarán las siguientes fuentes de información:

| Fuente | Responsabilidad |
|---|---|
| Speed | Magnitud de la velocidad efectiva. |
| Velocity | Vector de velocidad efectiva. |
| Local Velocity | Velocidad respecto a la orientación local. |
| Direction | Dirección efectiva de desplazamiento. |
| Local Direction | Dirección respecto a la orientación local. |
| Moving | Estado efectivo de desplazamiento. |
| Angular Velocity | Velocidad de giro. |
| Turning | Estado efectivo de rotación. |
| Jump Started | Inicio efectivo de un salto. |
| Jumping | Estado de salto proporcionado por la autoridad de movimiento. |
| Vertical Velocity | Velocidad vertical, cuando se encuentre disponible. |
| Landed | Finalización efectiva del salto o aterrizaje, según la autoridad correspondiente. |

31. Cada fuente deberá declarar su tipo, unidades, sistema de coordenadas y disponibilidad.

32. Los estados de salto y aterrizaje deberán proceder del mecanismo productivo correspondiente. No se inventarán estados físicos que Events no pueda determinar.

33. Las reubicaciones instantáneas, teletransportaciones, cambios de escena y modificaciones editoriales no deberán interpretarse incorrectamente como movimientos ordinarios.

34. Se gestionarán las tolerancias numéricas necesarias para evitar activaciones erráticas de las animaciones ante desplazamientos insignificantes.

35. Cuando un Event intente desplazarse y permanezca bloqueado por un obstáculo, la información de movimiento efectivo deberá reflejar esa condición.

## V. Locomoción mediante AnimationTree

36. AnimationTree deberá poder utilizar la información de movimiento para evaluar sus grafos sin requerir comandos manuales de Events en cada actualización.

37. Se garantizará la integración con BlendSpace1D para controlar animaciones mediante magnitudes como la velocidad efectiva.

38. Se garantizará la integración con BlendSpace2D para controlar animaciones multidireccionales.

39. Se garantizará la integración con StateMachine para evaluar transiciones conforme a los parámetros y condiciones definidos por el usuario.

40. Se garantizará la integración con OneShot para responder a solicitudes de reproducción temporal cuando corresponda.

41. Se contemplarán desplazamientos hacia delante, hacia atrás, laterales, diagonales, giros y saltos conforme a las capacidades productivas de Events.

42. Los cambios de velocidad deberán actualizar los parámetros correspondientes sin reiniciar injustificadamente los clips activos.

43. La ausencia de desplazamiento deberá reflejarse en los parámetros del árbol, permitiendo que su grafo determine la animación correspondiente.

44. La selección de animaciones no deberá estar codificada directamente dentro de Events.

45. No se impondrán nombres de clips, estados o parámetros como Idle, Walk, Run, Jump o cualquier otra nomenclatura específica.

46. El usuario conservará la autoridad para definir qué animaciones se reproducen, cómo se mezclan y bajo qué condiciones se realizan las transiciones.

47. Se preservará la continuidad temporal y la mezcla de poses conforme a las capacidades implementadas de AnimationTree.

## VI. Configuración editorial en Events

48. Se ampliará la sección Gráficos del editor de Events utilizando sus componentes y mecanismos existentes.

49. Cuando el Prefab seleccionado contenga AnimationTree, se mostrarán las capacidades de vinculación correspondientes.

50. Cuando el Prefab no contenga AnimationTree, no se mostrarán controles de animación innecesarios.

51. Se permitirá activar y desactivar el control automático de movimiento.

52. Se permitirá configurar vinculaciones entre las fuentes de movimiento disponibles y los parámetros reales de AnimationTree.

53. Los parámetros deberán descubrirse mediante la autoridad productiva del grafo, sin duplicar manualmente sus definiciones.

54. La selección de destinatarios deberá respetar la identidad de cada AnimationTree y de sus parámetros.

55. Se filtrarán las vinculaciones según la compatibilidad de tipos.

56. Se permitirán configuraciones de escala, rango, inversión y limitación de valores cuando resulten necesarias para adaptar la información de movimiento a los parámetros del grafo.

57. No se introducirán conversiones implícitas que alteren injustificadamente el significado de los valores.

58. Las vinculaciones podrán configurarse independientemente para cada página de Events.

59. Se garantizará la persistencia, edición, duplicación y restauración de dichas vinculaciones.

60. Se integrarán las modificaciones con Undo/Redo y los mecanismos de guardado correspondientes.

61. La interfaz deberá ser profesional, compacta y coherente con el editor actual de Events.

62. No se introducirán ventanas independientes, asistentes innecesarios, overlays excesivos ni herramientas paralelas.

## VII. Reconciliación con los comandos de Events

63. Se conservarán los siete comandos de AnimationTree previamente implementados:

- Set Animation Parameter.
- Get Animation Parameter.
- Bind Animation Parameter.
- Fire OneShot.
- Abort OneShot.
- Travel Animation State.
- Set Animation Tree Active.

64. El control automático de movimiento y los comandos manuales deberán consumir la misma autoridad de parámetros y reproducción.

65. Se establecerá una política explícita de precedencia y propiedad sobre los parámetros.

66. No se permitirá que dos mecanismos escriban simultáneamente sobre un mismo parámetro sin una resolución determinista.

67. Las vinculaciones automáticas deberán identificar los parámetros que controlan.

68. Se permitirá suspender o sustituir explícitamente una vinculación cuando el usuario necesite controlar manualmente el parámetro correspondiente.

69. Las vinculaciones con variables de Events deberán respetar la misma política de propiedad.

70. Las solicitudes de OneShot y StateMachine deberán coexistir con la locomoción automática conforme a las reglas definidas en el grafo.

71. La ejecución de animaciones de interacción, ataque u otras acciones no deberá eliminar injustificadamente el estado de locomoción.

72. No se modificarán silenciosamente los comandos existentes del usuario para resolver conflictos de control.

## VIII. Reconciliación con Scripting

73. Se conservará la API pública de AnimationTree previamente implementada.

74. Los scripts deberán poder consultar y controlar AnimationTree mediante los NodeHandle correspondientes.

75. Los scripts podrán acceder a los AnimationTree contenidos en el gráfico de la página activa de Events.

76. Se permitirá consultar el estado y las vinculaciones automáticas mediante la API pública correspondiente.

77. Se permitirá suspender, reactivar o modificar las vinculaciones mediante operaciones explícitas y compatibles con los contratos existentes.

78. Se garantizará que Scripting respete la misma política de propiedad de parámetros que Events.

79. No se expondrán estructuras internas de Three.js como sustitución de la API pública de Century.

80. Se actualizarán las declaraciones TypeScript, IntelliSense, documentación y referencias de API utilizando los mecanismos existentes.

81. No se crearán APIs independientes e incompatibles para los distintos consumidores de AnimationTree.

## IX. Ciclo de vida y aislamiento

82. Cada Event deberá conservar su propio estado de movimiento, parámetros de animación, evaluador y estado de reproducción.

83. Dos Events que utilicen un mismo Prefab podrán desplazarse y animarse de manera completamente independiente.

84. Los cambios realizados sobre una instancia no deberán modificar la definición original del Prefab ni las restantes instancias.

85. El cambio de página deberá liberar correctamente las vinculaciones y evaluadores pertenecientes al gráfico anterior.

86. La nueva página deberá resolver sus propios AnimationTree y vinculaciones.

87. Se contemplarán transiciones entre gráficos animados, gráficos convencionales y páginas sin gráfico.

88. Se invalidarán las referencias hacia instancias destruidas o sustituidas.

89. Se garantizará el funcionamiento durante cambios de escena, pausa, reanudación y Stop.

90. No se conservarán mezcladores, AnimationAction, listeners ni vinculaciones huérfanas.

91. Las referencias inválidas o ausentes deberán gestionarse mediante diagnósticos recuperables, sin impedir la ejecución del proyecto.

## X. Runtime y rendimiento

92. Se utilizará la misma autoridad de movimiento y evaluación en Editor Play y Runtime exportado.

93. No se desarrollará una implementación específica de locomoción exclusivamente para el Editor.

94. La ejecución del videojuego no deberá depender de los componentes editoriales de AnimationTree.

95. Las vinculaciones deberán resolverse durante la inicialización o modificación efectiva del gráfico, evitando búsquedas completas por fotograma.

96. Se evitará recrear grafos, mezcladores, acciones y estructuras de parámetros cuando únicamente cambien los valores de movimiento.

97. Los árboles desactivados y gráficos inexistentes no deberán introducir costes injustificados de evaluación.

98. Se evaluará el comportamiento con múltiples Events animados simultáneamente.

99. Se medirán tiempos de actualización, CPU, RAM, asignaciones y escalabilidad conforme a las capacidades disponibles del entorno.

100. No se acreditarán mejoras de rendimiento sin benchmarks comparables.

## XI. Requisitos complementarios

Se conservarán los requisitos R01–R33 del Gate original y se incorporarán los siguientes:

- R34 — Detección de AnimationTree en Gráficos de Events.
- R35 — Autoridad productiva de movimiento efectivo.
- R36 — Velocidad, dirección y orientación.
- R37 — Movimiento lateral, retroceso, giro y salto.
- R38 — Integración automática con BlendSpace1D.
- R39 — Integración automática con BlendSpace2D.
- R40 — Integración con StateMachine y OneShot.
- R41 — Vinculación configurable de fuentes y parámetros.
- R42 — Integración editorial en Gráficos.
- R43 — Independencia conceptual de Prefabs.
- R44 — Selección y resolución de múltiples AnimationTree.
- R45 — Precedencia entre control automático, comandos, variables y Scripting.
- R46 — Persistencia y Undo/Redo de vinculaciones.
- R47 — Aislamiento entre instancias.
- R48 — Cambios de página y ciclo de vida.
- R49 — Actualización de API, IntelliSense y documentación.
- R50 — Paridad Editor Play y Runtime.
- R51 — Rendimiento y escalabilidad.
- R52 — QA funcional y gráfico de locomoción.
- R53 — Consolidación de contratos, evidencias y Ledger.

## XII. QA y criterios de aceptación

101. Se preservarán las evidencias correspondientes a la implementación de AnimationTree alcanzada antes de la interrupción.

102. Se establecerá un baseline funcional del movimiento actual de Events antes de modificar sus consumidores de animación.

103. Se utilizarán los sistemas productivos de movimiento, rutas y navegación.

104. Se utilizarán modelos esqueléticos y clips reales para acreditar los resultados de animación.

105. Se comprobarán como mínimo los siguientes escenarios:

- Event detenido.
- Movimiento lento y rápido.
- Cambios continuos de velocidad.
- Desplazamiento hacia delante.
- Desplazamiento lateral.
- Retroceso.
- Movimiento diagonal.
- Giro sin desplazamiento.
- Salto y finalización.
- Movimiento bloqueado por obstáculos.
- Rutas de movimiento.
- Navegación.
- Teletransportación sin activación incorrecta de locomoción.

106. Se comprobará que los parámetros de BlendSpace1D y BlendSpace2D respondan efectivamente al movimiento correspondiente.

107. Se verificarán las poses resultantes y las transiciones, no exclusivamente la escritura de valores en parámetros.

108. Se comprobarán StateMachine y OneShot mientras el Event se encuentra en movimiento.

109. Se comprobará que las animaciones manuales y las vinculaciones automáticas respeten la política de precedencia.

110. Se utilizarán dos o más Events que compartan el mismo Prefab, con velocidades, direcciones y estados diferentes.

111. Se comprobarán Prefabs sin AnimationTree, con un AnimationTree y con múltiples AnimationTree.

112. Se verificarán cambios de página hacia gráficos animados, convencionales y páginas sin gráfico.

113. Se comprobarán persistencia, reapertura, duplicación y Undo/Redo de las vinculaciones.

114. Se verificarán las operaciones mediante comandos de Events y scripts productivos.

115. Se comprobará mediante Electron la configuración editorial y la reproducción efectiva de locomoción.

116. Se verificará un paquete de juego exportado que utilice Events, Prefabs, AnimationTree y Scripting conjuntamente.

117. Se ejecutarán las regresiones correspondientes a AnimationTree, Events, Prefabs, Timeline, FilmMaker, navegación, física, Scripting y demás dependencias afectadas.

118. Se ampliará el perfil QA existente de AnimationTree utilizando `qa-suites.json` y `npm run test:suite`.

119. Se garantizarán ejecución secuencial, aislamiento, limpieza y trazabilidad.

120. No se eliminarán pruebas, debilitarán aserciones, introducirán esperas arbitrarias ni crearán mecanismos artificiales para satisfacer el QA.

121. Se exigirá cero advertencias propias introducidas por la intervención.

122. Los requisitos no implementados, verificaciones pendientes y limitaciones deberán quedar expresamente identificados.

## XIII. Entregables y continuidad

123. Se actualizarán los contratos, documentación, requisitos, Roadmap, trazabilidad y Ledger antes de comenzar la implementación complementaria.

124. La ampliación se ejecutará como parte del mismo Gate de AnimationTree, sin crear un Sprint independiente.

125. Se consolidará la implementación anterior y esta ampliación en una única entrega resultante.

126. Se entregarán:

- CHANGE ZIP consolidado.
- SOURCE_BASELINE integral.
- Respaldo de los cambios locales ajenos recuperados de Codex.
- Ledger operativo de seis hojas.
- Inventario de archivos.
- Manifiesto SHA-256.
- Evidencias completas de QA.
- Benchmarks comparativos.
- Documentación de AnimationTree.
- Documentación de Gráficos y locomoción de Events.
- Documentación actualizada de Scripting.

127. No se incorporarán modificaciones ajenas al alcance ratificado.

128. Se preservarán las obligaciones residuales de las intervenciones anteriores.

129. La segunda consolidación general permanecerá en Queue hasta la aprobación y cierre de AnimationTree y las correcciones adicionales que determine el usuario.

Ratifico AnimationTree como autoridad independiente de evaluación y reproducción de animaciones.

Ratifico Events como autoridad del movimiento y comportamiento de sus instancias.

Ratifico la comunicación automática entre el movimiento efectivo de Events y los AnimationTree contenidos opcionalmente en los Prefabs utilizados como gráficos.

Ratifico la conservación de Prefabs como sistema genérico, sin incorporar responsabilidades específicas de animación a su núcleo.

Ratifico la ampliación del alcance, arquitectura, requisitos, restricciones, criterios de aceptación y entregables correspondientes al Gate vigente.

**Listo. CENTURY-ENGINE-ANIMATION-TREE-S01-G001-INTEGRAL-BLEND-GRAPH-AND-CONSUMER-INTEGRATION-CONT-001-EVENT-GRAPHIC-LOCOMOTION autoriza comenzar**