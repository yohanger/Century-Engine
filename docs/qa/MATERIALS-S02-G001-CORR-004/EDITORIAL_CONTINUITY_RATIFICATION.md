# Ratificación de continuidad integral — Materiales, Texture Importer y Shader Graph

## I. Autoridad y continuidad

1. Ratifico la continuación integral del Gate `CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION`.

2. Mantengo íntegramente los requisitos R01–R18, las 88 disposiciones anteriormente ratificadas, los Amendments correspondientes y los criterios de aceptación vigentes.

3. Establecer `CENTURY_ENGINE_MATERIALS_S02_G001_CORR004_QA_RECONCILIATION_SOURCE_BASELINE.zip` como punto de partida, previa verificación de su integridad y de las modificaciones locales disponibles.

4. Reconozco las evidencias satisfactorias obtenidas:

   - Compilación anterior del Editor y Runtime.
   - Regresiones históricas de Materiales: 137/137 PASS.
   - Physics Material y conexiones Shader Graph: 8/8 PASS.
   - Physics Material Packages: 3/3 PASS.
   - Jolt WASM real: 14/14 PASS.
   - Material Inspector Electron: 13/13 PASS.
   - Asset Inspector Electron: 39/39 PASS.
   - Model Material Inspector Electron: 14/14 PASS.
   - Corrección de las advertencias propias de Vue.

5. Reconozco que los resultados funcionales satisfactorios no acreditan por sí solos el cumplimiento de los criterios editoriales establecidos.

6. No considero finalizada la presentación actual de Material Inspector ni Texture Inspector.

7. Mantener Unity 5 como referencia técnica, funcional y editorial obligatoria para Materiales y Texture Importer.

8. Mantener Unreal Engine 4.1 como referencia arquitectónica primaria del motor y referencia funcional de interacción de Shader Graph.

## II. Consolidación editorial de los inspectores

9. Auditar integralmente los inspectores actuales de Material, Texture, Shader y Physics Material.

10. Contrastar los inspectores con la documentación oficial, capturas y comportamiento de las herramientas correspondientes de Unity 5.

11. Utilizar las versiones posteriores de Unity únicamente como referencia complementaria cuando resulte necesario.

12. No limitar la intervención a cambios de colores, bordes, espaciado o apariencia superficial.

13. Reproducir la organización, jerarquía visual, densidad de información, mecanismos de edición y experiencia de autoría de las referencias establecidas, adaptándolas a la identidad visual de Century Engine.

14. Eliminar encabezados redundantes, tarjetas innecesarias, controles sobredimensionados, textos explicativos permanentes y elementos decorativos que dificulten la edición.

15. Mantener una presentación compacta, profesional, consistente y apropiada para un editor de videojuegos.

16. Reutilizar los componentes editoriales existentes siempre que satisfagan los requisitos.

17. Garantizar el comportamiento correcto de los inspectores al redimensionar, acoplar y desacoplar sus paneles.

18. Evitar desbordamientos horizontales, pérdida de foco y cambios involuntarios de selección durante las operaciones de autoría.

## III. Texture Importer

19. Consolidar el Texture Importer existente como autoridad única de interpretación y preparación de recursos de imagen.

20. Separar explícitamente Texture Type de Texture Shape.

21. Completar los tipos de textura obligatorios:

   - Default.
   - Normal Map.
   - Sprite (2D and UI).
   - Single Channel.

22. Mantener las formas 2D y Cube.

23. Auditar los tipos adicionales documentados por Unity y no incorporarlos sin consumidores efectivos ni justificación arquitectónica.

24. Consolidar las propiedades de importación:

   - Texture Type.
   - Texture Shape.
   - Mapping.
   - sRGB / Linear Color Space.
   - Alpha Source.
   - Alpha Is Transparency.
   - Wrap Mode.
   - Filter Mode.
   - Aniso Level.
   - Generate Mip Maps.
   - Max Size.
   - Format.
   - Compression, cuando disponga de soporte efectivo.

25. Garantizar que las propiedades disponibles dependan contextualmente del tipo y forma de textura seleccionados.

26. No mostrar configuraciones incompatibles con el recurso inspeccionado.

27. Garantizar que Normal Map utilice la interpretación de datos correspondiente y no se trate incorrectamente como textura de color.

28. Completar Single Channel mediante una representación efectiva del canal seleccionado y sus consumidores compatibles.

29. Consolidar Sprite Mode, Pixels Per Unit, Pivot y regiones mediante los mecanismos existentes de sprites y UI.

30. Reutilizar las capacidades actuales de edición de sprites, sin introducir un segundo editor paralelo.

31. Garantizar que Max Size afecte realmente la representación importada, preservando el archivo original.

32. Garantizar que Format y Compression representen formatos y mecanismos efectivamente soportados por el motor y el backend gráfico.

33. No introducir compresiones ficticias ni opciones de plataforma sin implementación efectiva.

34. Diferenciar dimensiones originales, dimensiones importadas, formato efectivo y consumo estimado de memoria cuando pueda determinarse.

35. Mantener los cambios pendientes de importación separados de la configuración aplicada.

36. Garantizar Apply y Revert, incluyendo validación, persistencia, Undo/Redo y actualización de consumidores.

37. Mantener una vista previa inferior profesional con dimensiones, información técnica y visualización de canales compatibles.

38. Evitar la decodificación repetida de imágenes y la creación innecesaria de texturas GPU durante la edición.

## IV. Material Inspector — Unity Standard Shader

39. Consolidar integralmente el Material Inspector tomando como referencia el Standard Shader de Unity 5.

40. Mantener un único tipo de recurso Material gráfico y una única opción Material dentro del catálogo de creación de recursos.

41. No recuperar las antiguas variantes independientes de materiales Blockout, Realistas, Skybox u otras categorías como tipos de recurso.

42. Mantener Shader como autoridad de las propiedades y capacidades disponibles.

43. Mantener Material como autoridad de los valores particulares y referencias asignadas a esas propiedades.

44. Organizar el Inspector mediante:

   - Cabecera compacta del recurso.
   - Selector Shader.
   - Rendering Mode.
   - Main Maps.
   - Secondary Maps.
   - Advanced Options.
   - Vista previa inferior.

45. Mostrar únicamente las secciones y propiedades correspondientes al shader seleccionado.

46. Consolidar la selección, búsqueda, asignación y sustitución de shaders nativos y shaders creados mediante Shader Graph.

47. Auditar las modalidades Opaque, Cutout, Fade y Transparent como referencias funcionales de Unity, integrando sus equivalentes cuando sean compatibles con el contrato gráfico de Century.

48. Garantizar que las modalidades de renderizado produzcan efectos reales sobre transparencia, profundidad, blending y representación gráfica.

49. Consolidar los mapas de superficie compatibles:

   - Albedo o Base Color.
   - Metallic.
   - Roughness.
   - Normal Map.
   - Height Map.
   - Occlusion.
   - Emission.
   - Detail Maps, conforme al soporte existente.

50. Mantener Roughness como propiedad del contrato PBR de Century, sin introducir Smoothness como segunda autoridad sobre la misma propiedad.

51. Consolidar los controles asociados a cada mapa, incluyendo intensidad, color, escala y demás parámetros efectivamente soportados.

52. Organizar Tiling, Offset y coordenadas UV conforme a la autoridad existente de texturas y materiales.

53. Auditar las propiedades avanzadas de renderizado disponibles y exponerlas mediante controles contextuales.

54. No incorporar propiedades sin representación efectiva en el shader o renderer correspondiente.

55. Garantizar que sustituir un shader no destruya injustificadamente los valores compatibles ni la identidad del Material.

56. Preservar los parámetros particulares de shaders personalizados y las propiedades expuestas desde Shader Graph.

57. Garantizar que la vista previa represente el material efectivo, incluyendo mapas, transparencia, emisión y demás propiedades compatibles.

58. Consolidar las miniaturas de Materiales dentro de Project, evitando utilizar esferas genéricas que no representen el contenido del recurso.

59. No crear un renderer independiente para cada miniatura o slot de material.

## V. Materiales desde el Inspector de nodos

60. Tomar Mesh Renderer y el Inspector integrado de materiales de Unity como referencias editoriales.

61. Consolidar la presentación de los slots de materiales de primitivas, mallas editables, modelos importados y demás consumidores compatibles.

62. Mostrar índice, nombre, miniatura, referencia y selector correspondiente a cada slot.

63. Permitir desplegar y editar directamente las propiedades del material desde el Inspector del nodo.

64. Reutilizar el mismo componente de edición empleado al seleccionar un Material desde Project.

65. No mantener inspectores de materiales independientes con implementaciones duplicadas.

66. Preservar la distinción entre material original importado, override local y recurso compartido.

67. Garantizar que los cambios sobre un Material compartido se propaguen correctamente a sus consumidores.

68. Evitar la creación automática de materiales duplicados durante operaciones ordinarias de edición.

69. Preservar las correspondencias entre submallas, slots, UV, texturas y propiedades originales de modelos OBJ, GLTF y GLB.

70. Garantizar asignación, sustitución, desasignación, restauración, navegación al recurso original, Drag & Drop, persistencia y Undo/Redo.

71. Garantizar que editar un slot no modifique involuntariamente otros slots o materiales.

## VI. Skybox y recursos ambientales

72. Mantener la separación conceptual y funcional entre Texture, Material, Shader y SkyMap.

73. Mantener Skybox como familia de shaders seleccionables desde el Material Inspector.

74. Permitir que seleccionar un shader Skybox sustituya contextualmente las propiedades de superficie por las propiedades ambientales correspondientes.

75. Preservar los recursos HDR, EXR, Texture2D, cubemaps y proyecciones ambientales compatibles.

76. Garantizar que una textura Cube pueda reutilizarse independientemente de SkyMap.

77. Mantener Century Radiance como autoridad de iluminación y transporte lumínico.

78. Diferenciar la resolución visual del entorno de la resolución utilizada para los datos de iluminación ambiental.

79. No reducir arbitrariamente la nitidez de la representación visual del cielo.

80. Preservar las correcciones gráficas acreditadas en Render Stability.

81. No modificar los contratos de Century Radiance ni Renderer sin evidencia de necesidad y Amendment previo cuando corresponda.

## VII. Physics Material

82. Mantener Physics Material como recurso independiente del Material gráfico.

83. Preservar las capacidades acreditadas de creación, edición, asignación, desasignación, persistencia, Undo/Redo, exportación y contacto físico real.

84. Mantener Jolt Physics como autoridad exclusiva de simulación física.

85. Auditar las obligaciones pendientes de `CE-PHYSICS-CA-001-PHYSICS-MATERIAL-RESOURCE-AUTHORITY`.

86. No exponer Static Friction, Dynamic Friction, Friction Combine ni Bounce Combine sin soporte efectivo acreditado.

87. No volver a implementar mecanismos que ya hayan superado las verificaciones correspondientes.

88. Limitar las modificaciones editoriales a las necesarias para garantizar consistencia con los inspectores de recursos.

## VIII. Shader Graph

89. Completar integralmente la interacción de Shader Graph tomando como referencia Unreal Engine 4.1.

90. Garantizar desplazamiento libre del lienzo mediante clic derecho sostenido y arrastre.

91. Diferenciar el desplazamiento del lienzo de la apertura del menú contextual.

92. Garantizar zoom hacia la posición del cursor.

93. Garantizar selección individual, múltiple y rectangular de nodos.

94. Garantizar movimiento individual y colectivo de nodos seleccionados.

95. Garantizar el comportamiento contextual del cursor, foco, teclado y cancelación de gestos.

96. Garantizar creación, sustitución y eliminación de conexiones compatibles.

97. Mantener una única autoridad de validación de puertos, tipos, ciclos y restricciones de compilación.

98. Garantizar la apertura del buscador contextual al soltar una conexión sobre espacio vacío.

99. Filtrar el catálogo según la compatibilidad efectiva del puerto de origen.

100. Organizar los nodos mediante categorías y subcategorías con nomenclatura técnica en inglés.

101. Mantener el scroll del buscador independiente del zoom del lienzo.

102. Garantizar Drag & Drop de recursos compatibles desde Project, incluyendo ventanas Electron independientes.

103. Garantizar Undo/Redo, guardado, reapertura y conservación de coordenadas, conexiones y propiedades.

104. Mantener el título nativo `Shader Graph - nombre_archivo`.

105. Garantizar paridad funcional entre Shader Graph nativo y acoplado.

106. Mantener el grafo como fuente de verdad y el GLSL generado como representación derivada.

107. Preservar la integración entre Shader Graph, Shader Inspector, Material Inspector y Runtime.

108. No incorporar otro editor de grafos, compilador GLSL ni sistema paralelo de conexiones.

109. Conservar las obligaciones históricas de revisión de iconos y licencias para distribución conforme al aplazamiento ratificado.

## IX. Arquitectura y rendimiento

110. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.

111. Auditar los flujos, contratos, dependencias, consumidores, licencias y costes antes de implementar.

112. No incorporar dependencias nuevas ni abstracciones injustificadas.

113. No introducir otro Texture Importer, sistema de materiales, renderer, motor físico o administrador de recursos GPU.

114. Preservar los datos originales de autoría y evitar migraciones obligatorias injustificadas.

115. Evaluar CPU, GPU, RAM, VRAM, asignaciones, compilaciones de shaders y reconstrucciones de recursos.

116. Evitar recompilar shaders cuando únicamente cambien valores que puedan actualizarse mediante uniforms.

117. Evitar actualizaciones globales cuando una modificación localizada resulte suficiente.

118. Considerar el hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM.

119. No acreditar optimizaciones sin benchmarks comparables.

120. No trasladar obligaciones pendientes de Gameplay, Render Stability u otras intervenciones al alcance actual sin autorización expresa.

## X. QA integral y colaboración

121. Mantener `materials-corr004` como perfil consolidado de QA.

122. Preservar todas las pruebas históricas aplicables y las evidencias satisfactorias cuya vigencia pueda acreditarse.

123. Auditar conjuntamente los componentes afectados antes de realizar nuevas entregas.

124. Separar las comprobaciones funcionalmente independientes para evitar que un fallo aislado oculte otros defectos.

125. Registrar individualmente PASS, FAIL, BLOCKED, ENVIRONMENT, SKIP, CANCELLED y TIMEOUT.

126. Utilizar condiciones verificables de disponibilidad y finalización, evitando esperas arbitrarias.

127. Garantizar QA funcional real de los inspectores, no exclusivamente comprobaciones estructurales de sus componentes.

128. Verificar la aplicación efectiva de las configuraciones de textura sobre sus consumidores.

129. Verificar compilación y representación efectiva de materiales Standard, Skybox y personalizados.

130. Verificar transparencia, mapas, UV, parámetros, overrides, referencias compartidas y persistencia.

131. Verificar las operaciones reales de selección, movimiento, navegación y conexión en Shader Graph mediante Electron.

132. Incorporar las regresiones VFX y demás consumidores afectados que correspondan al alcance vigente.

133. Verificar paridad entre Editor, Play Mode y Runtime exportado.

134. Incorporar evidencias visuales de Material Inspector y Texture Inspector y contrastarlas con las referencias establecidas.

135. Diferenciar el cumplimiento funcional de la aprobación editorial.

136. Mantener cero advertencias propias, conservando separadamente las advertencias históricas y externas.

137. No debilitar pruebas, silenciar excepciones ni introducir mecanismos artificiales para obtener PASS.

138. Utilizar mi entorno local para ejecutar las verificaciones que no puedan completarse en el entorno de implementación.

139. Consolidar las solicitudes de QA local, evitando ciclos innecesarios de compilación y transferencia.

## XI. Entregables y cierre

140. Actualizar la documentación y el Ledger operativo antes de implementar.

141. Mantener la trazabilidad de R01–R18 y de todas las disposiciones anteriormente ratificadas.

142. Conservar contratos, Amendments, archivos, atribuciones, historial y evidencias anteriores.

143. Entregar CHANGE ZIP, SOURCE_BASELINE, Ledger operativo de seis hojas, SHA-256 e inventario de cambios.

144. Excluir builds, cachés y dependencias instaladas.

145. Diferenciar Implementado, Test PASS, Compilado, QA local PASS, Aprobado y Cerrado.

146. No presentar cortes parciales como resultados definitivos.

147. No declarar finalizado CORR-004 mientras permanezcan requisitos obligatorios sin implementar o acreditar, salvo ratificación expresa de cierre excepcional.

148. No iniciar Typed Node API, Contextual IntelliSense, View Modes ni la segunda consolidación general hasta obtener el cierre correspondiente de CORR-004.

## XII. Criterios de aceptación

La intervención deberá acreditar:

- Material Inspector profesional y funcional conforme a las referencias de Unity 5.
- Texture Inspector profesional y Texture Importer con configuraciones efectivas.
- Una única autoridad de Material, Shader y Texture Importer.
- Edición de materiales integrada desde Project y los inspectores de nodos.
- Miniaturas y vistas previas representativas del recurso efectivo.
- Materiales compartidos, locales e importados correctamente gestionados.
- Physics Material funcional, preservando las evidencias obtenidas.
- Shader Graph con interacción equivalente a las referencias ratificadas de Unreal Engine 4.1.
- Paridad Editor/Runtime.
- Persistencia, Undo/Redo y Drag & Drop funcionales.
- QA integral y aprobación editorial expresa.

Ratifico la consolidación integral de Materiales, Texture Importer, Physics Material y Shader Graph conforme a las disposiciones declaradas.

Ratifico que superar las pruebas automatizadas no constituye por sí solo una aprobación de la experiencia editorial.

Ratifico que el objetivo consiste en establecer herramientas profesionales de autoría de recursos, no en reproducir superficialmente la apariencia de Unity.

Ratifico la conservación íntegra de los requisitos, contratos, Amendments y obligaciones vigentes.

Listo. CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION autoriza comenzar