# Declaración de consolidación funcional y editorial de Century Engine

Ratifico la dirección de desarrollo establecida para Century Engine, priorizando la consolidación, corrección y finalización de las capacidades existentes sobre la incorporación indiscriminada de nuevas funcionalidades.

## I. Autoridad y continuidad

1. Ratifico la adopción de `CENTURY_ENGINE_LEDGER_OPERATIVO_01.xlsx` como único instrumento de seguimiento operativo.
2. Ratifico la utilización del último SOURCE_BASELINE de 5.733 archivos, previa verificación de su integridad y de las modificaciones locales disponibles.
3. Ratifico la conservación del Ledger anterior como registro histórico.
4. Mantener las aprobaciones, cierres y evidencias anteriormente acreditados.
5. No reabrir requisitos cerrados sin evidencia de regresión o modificación contractual que lo justifique.
6. Mantener las obligaciones pendientes de Render Stability sin trasladarlas, eliminarlas ni interferir innecesariamente con las intervenciones aquí autorizadas.
7. Ejecutar las intervenciones secuencialmente, completando el alcance de cada Gate antes de comenzar el siguiente.
8. Mantener Unreal Engine 4.1 como referencia arquitectónica primaria y Unity 5 como referencia técnica, funcional y editorial de Materiales e inspectores.

## II. Native Window Lifecycle

Ratifico `CE-EDITOR-DOCKING-CA-005-NATIVE-TOOL-WINDOW-LIFECYCLE-AUTHORITY` como extensión de los Amendments CA-003 y CA-004 de Docking.

### Objetivo

Consolidar el comportamiento de las ventanas auxiliares y editores de recursos mediante el sistema nativo de Electron, eliminando las inconsistencias provenientes de las antiguas ventanas HTML.

### Requisitos

9. Mantener el sistema de Docking existente como única autoridad de identidad, ubicación y presentación de las herramientas.
10. Abrir inicialmente los editores de recursos y herramientas auxiliares mediante BrowserWindow nativo.
11. Centrar las nuevas ventanas respecto a la ventana principal del Editor, considerando el monitor, área de trabajo y escala DPI correspondientes.
12. No acoplar automáticamente una herramienta al abrirla.
13. Permitir el acoplamiento exclusivamente mediante un gesto o acción explícita del usuario.
14. Al solicitar una herramienta que ya está abierta, recuperar el foco de su instancia existente.
15. Garantizar que cerrar una ventana nativa auxiliar cierre efectivamente la herramienta, sin restaurarla como ventana HTML ni acoplarla automáticamente.
16. Eliminar la duplicación de los controles antiguos de cerrar, minimizar y maximizar dentro de las ventanas nativas.
17. Utilizar los controles nativos del sistema operativo cuando corresponda.
18. Preservar el estado de edición, Undo/Redo, selección, referencias y operaciones pendientes durante el acoplamiento y desacoplamiento.
19. Garantizar la protección de recursos con modificaciones sin guardar antes de cerrar sus editores.
20. Garantizar que una herramienta cerrada vuelva a abrirse como ventana nativa centrada, sin recuperar automáticamente una ubicación acoplada.
21. Aplicar esta política a Shader Graph, Shader Editor, Event Editor, UI Editor, Database, Localization, Theme Editor, documentación y demás herramientas auxiliares compatibles.
22. Preservar las garantías particulares de Edit Mode, Play Mode y Code como vistas obligatorias.
23. Mantener los selectores, confirmaciones y diálogos transitorios bajo sus contratos correspondientes.
24. Preservar la continuidad del arrastre, los destinos de acoplamiento y las disposiciones vigentes de CA-003 y CA-004 que no entren en conflicto con este Amendment.
25. Auditar y consolidar `AppWindow.vue`, `FloatingEditorWindow.vue`, el registro de ventanas, Electron IPC y los mecanismos de Teleport.
26. Garantizar que los eventos, referencias DOM, coordenadas y capturas del puntero pertenezcan al documento y ventana que contienen efectivamente cada herramienta.
27. No incorporar gestores de ventanas paralelos, instancias duplicadas ni componentes artificiales para simular ventanas nativas.
28. Preservar las rutas no Electron que continúen siendo necesarias y estén respaldadas por sus contratos, sin utilizarlas como fallback silencioso ante errores de ventanas nativas.

### Criterios de aceptación

- Apertura nativa centrada.
- Cierre definitivo sin restauración involuntaria.
- Reapertura independiente.
- Ausencia de controles de ventana duplicados.
- Acoplamiento y desacoplamiento explícitos.
- Conservación de identidad y estado editorial.
- Protección de cambios sin guardar.
- Liberación efectiva de ventanas, listeners y recursos asociados.
- QA real mediante Electron, incluyendo interacción manual en el sistema operativo objetivo.

Gate propuesto:

`CENTURY-EDITOR-UX-S03-G001-CORR-007-NATIVE-TOOL-WINDOW-LIFECYCLE-INTEGRITY`

## III. Materiales y Texture Importer

Ratifico la continuación del Gate existente `CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION`, conservando íntegramente sus requisitos y criterios de aceptación.

29. Mantener un único tipo de recurso Material gráfico.
30. Mantener Shader como autoridad de las propiedades y capacidades gráficas del Material.
31. Completar la selección, asignación y sustitución de shaders desde el Inspector.
32. Completar la presentación editorial de Materiales conforme a las referencias de Unity.
33. Garantizar que las miniaturas y vistas previas representen el contenido efectivo de los materiales.
34. Consolidar los slots de materiales de nodos, modelos importados y submallas.
35. Reutilizar el mismo mecanismo de edición de materiales desde Project y los inspectores de nodos.
36. Completar el Texture Importer conforme a los requisitos anteriormente ratificados.
37. Garantizar que Texture Type, Texture Shape, espacio de color, alpha, resolución, formato, filtrado y demás opciones aplicables tengan consumidores efectivos.
38. Garantizar Apply, Revert, información técnica y vistas previas conforme al contrato vigente.
39. Preservar la separación entre texturas ambientales, Material y Shader Skybox.
40. Garantizar la integración de SkyMap con los recursos correspondientes.
41. Garantizar Drag & Drop, persistencia, Undo/Redo, asignación, desasignación y edición compartida.
42. Resolver los cuatro fallos históricos registrados en Materiales, determinando previamente si corresponden a defectos del producto, expectativas obsoletas o conflictos contractuales.
43. No eliminar requisitos previamente contratados para simplificar el cierre del Gate.

## IV. Physics Material

Ratifico `CE-PHYSICS-CA-001-PHYSICS-MATERIAL-RESOURCE-AUTHORITY` conforme a su propuesta contractual existente y las siguientes disposiciones:

44. Incorporar Physics Material como recurso independiente del Material gráfico.
45. Utilizar la extensión `.physmaterial` y referencias mediante `physicsMaterialId`, previa comprobación de colisiones de nomenclatura.
46. Incorporar Physics Material al catálogo de creación de recursos de Project.
47. Incorporar su Inspector contextual.
48. Integrar Friction y Restitution conforme a las capacidades efectivas de Jolt Physics y sus límites contractuales.
49. Mantener Jolt como autoridad exclusiva de simulación física.
50. Permitir referencias compartidas desde StaticBody3D, RigidBody3D y otros consumidores cuya compatibilidad haya sido acreditada.
51. Conservar las propiedades físicas locales cuando no exista una referencia a Physics Material.
52. Garantizar la propagación de modificaciones del recurso hacia sus consumidores.
53. Mantener masa, gravedad, amortiguación y propiedades ajenas al contacto bajo la autoridad del cuerpo físico.
54. No exponer Static Friction, Dynamic Friction ni modos de combinación sin soporte efectivo acreditado.
55. Garantizar asignación, desasignación, Drag & Drop, persistencia, Undo/Redo, exportación e integración con LevelPackage.
56. Rechazar la eliminación de recursos físicos que continúen referenciados, conforme a la política contractual.
57. Acreditar mediante simulación real que las propiedades modifican efectivamente el contacto físico en Editor y Runtime.
58. No incorporar una segunda autoridad física ni duplicar los valores efectivos como estado persistente.

## V. Shader Graph

Ratifico la finalización integral de Shader Graph dentro del alcance vigente de Materiales S02.

59. Mantener Unreal Engine 4.1 como referencia funcional de interacción con grafos.
60. Garantizar el desplazamiento libre del lienzo mediante clic derecho sostenido y arrastre.
61. Diferenciar el gesto de desplazamiento del clic derecho destinado al menú contextual.
62. Garantizar zoom hacia la posición del cursor.
63. Garantizar selección individual, múltiple y rectangular de nodos.
64. Garantizar el desplazamiento individual y colectivo de nodos seleccionados.
65. Garantizar creación, sustitución y eliminación de conexiones conforme a su compatibilidad.
66. Incorporar el buscador contextual al iniciar una conexión desde un puerto y soltarla en espacio vacío.
67. Filtrar los nodos disponibles según la compatibilidad efectiva de sus entradas y salidas.
68. Mantener el scroll del buscador independiente del zoom y desplazamiento del lienzo.
69. Organizar el catálogo de nodos mediante categorías y subcategorías con nomenclatura técnica en inglés.
70. Garantizar el comportamiento correcto del cursor, foco, teclado, selección y cancelación de gestos.
71. Garantizar Undo/Redo de las operaciones de autoría.
72. Garantizar Drag & Drop de recursos compatibles desde Project, incluyendo ventanas Electron independientes.
73. Garantizar paridad funcional entre la presentación nativa y acoplada de Shader Graph.
74. Mantener el título nativo `Shader Graph - nombre_archivo`.
75. Mantener Shader Graph como herramienta de autoría visual de GLSL.
76. Mantener el grafo como fuente de verdad y el GLSL generado como representación derivada.
77. Preservar la integración con Shader Inspector, Material Inspector y Runtime.
78. No crear otro editor de grafos, compilador GLSL ni sistema paralelo de conexiones.
79. Conservar la obligación histórica relativa a la revisión de iconos y licencias para distribución, respetando su aplazamiento anteriormente ratificado.

### Criterios de aceptación de Materiales y Shader Graph

- Materiales y texturas funcionales con propiedades efectivas.
- Physics Material reutilizable y acreditado mediante contacto físico real.
- Interacción completa con Shader Graph dentro y fuera del Docking.
- Persistencia y reapertura sin pérdida de información.
- Compilación efectiva de shaders y utilización en materiales.
- Paridad Editor/Runtime.
- Regresiones históricas reconciliadas conforme a los contratos.
- Cumplimiento íntegro de los requisitos vigentes de S02 y sus correcciones.

## VI. Typed Node API e IntelliSense

Ratifico `CE-SCRIPTING-CA-001-TYPED-NODE-API-AND-INTELLISENSE-AUTHORITY` como extensión contractual del sistema de scripting.

Este Amendment autoriza las modificaciones estrictamente necesarias en la API pública del Runtime para proporcionar capacidades específicas de los nodos, sustituyendo únicamente las restricciones anteriores que impidan dicha integración.

### Objetivo

Garantizar que la obtención de un nodo permita acceder a sus propiedades y métodos específicos, además de las capacidades heredadas que realmente le correspondan.

### Requisitos

80. Auditar todos los tipos de nodos nativos registrados en Century Engine.
81. Auditar las propiedades, métodos, eventos y capacidades públicas existentes de cada tipo.
82. Definir interfaces especializadas conforme a sus contratos y comportamiento efectivo.
83. Mantener NodeHandle como interfaz común de los nodos.
84. Garantizar que `game.node()` resuelva el tipo específico cuando la identidad del nodo pueda determinarse inequívocamente.
85. Contemplar referencias mediante ID, nombre y rutas soportadas por la API existente.
86. Extender la resolución contextual a las demás operaciones de obtención de nodos que dispongan de información suficiente.
87. Garantizar inferencia de tipos mediante asignaciones, variables, parámetros y retornos cuando exista información verificable.
88. Contemplar referencias dinámicas, nodos creados mediante scripting, Prefabs y cambios de escena.
89. No inferir tipos incorrectos ante nombres duplicados, referencias ambiguas o nodos inexistentes.
90. Conservar NodeHandle, tipos unión o retornos opcionales cuando no pueda acreditarse un tipo específico.
91. Mantener actualizadas las referencias contextuales ante creación, eliminación, modificación de tipo y cambio de nombre de los nodos.
92. Proporcionar métodos, propiedades, parámetros, tipos de retorno y documentación contextual.
93. Garantizar que IntelliSense no anuncie capacidades inexistentes en el Runtime.
94. Implementar las capacidades públicas necesarias de cada nodo conforme a sus contratos, sin exponer indiscriminadamente su estado interno.
95. Mantener una única autoridad para la API pública, el catálogo de tipos y la documentación derivada.
96. Sincronizar las declaraciones consumidas por Code y la extensión de VS Code desde esa misma autoridad.
97. Preservar JavaScript como lenguaje de scripting, sin imponer TypeScript al desarrollador.
98. Garantizar paridad de la API entre Editor, Play y Runtime exportado.
99. Preservar el comportamiento del código existente conforme a sus contratos vigentes.
100. Evitar duplicación de catálogos, análisis completos del proyecto en cada pulsación y asignaciones innecesarias.
101. No introducir otro editor de código, lenguaje, compilador ni sistema independiente de scripting.

### Criterios de aceptación

- IntelliSense específico para todos los tipos de nodos nativos inventariados.
- Resolución correcta del tipo real mediante referencias inequívocas.
- Disponibilidad efectiva de los miembros anunciados.
- Comprobaciones positivas y negativas de tipos y referencias.
- Actualización ante modificaciones del proyecto.
- Paridad entre Code y VS Code.
- Ejecución real de las capacidades públicas verificadas.
- Ausencia de regresiones en scripting y Runtime.

Gate propuesto:

`CENTURY-ENGINE-SCRIPTING-S01-G001-TYPED-NODE-API-AND-CONTEXTUAL-INTELLISENSE`

## VII. Intervenciones posteriores

102. Ratifico Viewport View Modes como la siguiente intervención después de completar ventanas, Materiales, Shader Graph y Scripting.
103. Viewport View Modes deberá auditar y consolidar los modos existentes, sus autoridades, representación efectiva, compatibilidad con herramientas editoriales y costes gráficos.
104. Ratifico una segunda limpieza general posterior.
105. La limpieza deberá identificar mecanismos obsoletos, duplicados, dependencias injustificadas, rutas muertas y responsabilidades arquitectónicas inconsistentes.
106. No autorizar eliminaciones, sustituciones o refactorizaciones generales sin auditoría de consumidores y dependencias.
107. Ambas intervenciones permanecerán pendientes de sus Gates específicos y autorización literal.

## VIII. QA, rendimiento y entregas

108. Mantener el runner consolidado de QA como mecanismo de orquestación.
109. Identificar claramente el inicio, progreso, finalización y resultado de cada suite y prueba.
110. Utilizar condiciones efectivas de disponibilidad y finalización, evitando esperas arbitrarias.
111. Ejecutar pruebas Node, Electron, integración real y Runtime según corresponda.
112. Verificar las operaciones reales del usuario, no solamente la existencia de componentes, declaraciones o funciones.
113. Conservar las pruebas históricas aplicables.
114. No debilitar aserciones, ocultar advertencias, ignorar excepciones ni introducir mecanismos artificiales para obtener PASS.
115. Preservar las evidencias satisfactorias cuando sus dependencias permanezcan intactas.
116. Evaluar complejidad, CPU, GPU, RAM, VRAM, asignaciones y costes de las intervenciones.
117. No acreditar mejoras de rendimiento sin benchmarks comparables.
118. Mantener Century Radiance como autoridad de iluminación y Renderer como autoridad de ejecución gráfica.
119. Mantener Jolt como autoridad física.
120. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.
121. Actualizar documentación y Ledger antes de implementar.
122. Entregar CHANGE ZIP, SOURCE_BASELINE, Ledger operativo de seis hojas y SHA-256 por cada intervención.
123. Preservar los archivos, atribuciones, contratos, aprobaciones e historial.
124. Excluir builds, cachés y dependencias instaladas.
125. Mantener las disposiciones vigentes de autoría e higiene del código.
126. Diferenciar implementado, compilado, Test PASS, QA local PASS, aprobado y cerrado.
127. No trasladar obligaciones pendientes ni declarar cierres parciales como cierres integrales.
128. No iniciar el siguiente Gate hasta obtener la aprobación y cierre correspondiente del anterior.

## IX. Autorización secuencial

Ratifico los Amendments, requisitos, restricciones, mecanismos, entregables y criterios de aceptación declarados.

Las siguientes autorizaciones corresponden exclusivamente a sus respectivos Gates y deberán ejecutarse en el orden establecido, sin simultanear intervenciones.

Listo. CENTURY-EDITOR-UX-S03-G001-CORR-007-NATIVE-TOOL-WINDOW-LIFECYCLE-INTEGRITY autoriza comenzar

Listo. CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION autoriza comenzar

Listo. CENTURY-ENGINE-SCRIPTING-S01-G001-TYPED-NODE-API-AND-CONTEXTUAL-INTELLISENSE autoriza comenzar