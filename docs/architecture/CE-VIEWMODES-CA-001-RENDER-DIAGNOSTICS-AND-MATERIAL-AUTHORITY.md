Ratifico `CENTURY_TRIANGHOR_INTEGRATION_S02_G001_SOURCE_BASELINE.zip`, compuesto por 7.038 archivos, como SOURCE_BASELINE vigente de Century Engine.

## I. Cierre de la integración de TriangHor

1. Ratifico la aprobación funcional de `CENTURY-TRIANGHOR-INTEGRATION-S02-G001-MOBILITY-INDEPENDENT-GEOMETRY-CONSUMER` conforme a mi validación y las evidencias de QA disponibles.

2. Ratifico su cierre excepcional, conservando expresamente las obligaciones residuales relativas a cobertura por tipo de nodo, Prefabs vinculados, streaming, contacto físico, rendimiento sobre hardware real y Runtime autónomo.

3. Las obligaciones residuales no deberán considerarse implementadas, verificadas ni canceladas por omisión.

4. Se preservarán íntegramente TriangHor 0.0.2, sus contratos, autoridad tecnológica, integración, pruebas y evidencias.

## II. Amendment de autoridad de View Modes

Ratifico `CE-VIEWMODES-CA-001-RENDER-DIAGNOSTICS-AND-MATERIAL-AUTHORITY` conforme a las siguientes disposiciones:

5. Unreal Engine 4.1 será la referencia técnica primaria para comprender la finalidad, comportamiento y organización arquitectónica de los View Modes.

6. Se utilizará el código fuente proporcionado como referencia técnica, sin incorporar código propietario, dependencias ni componentes de Unreal Engine a Century.

7. Century conservará sus autoridades tecnológicas existentes, incluyendo Three.js, Century Radiance, TriangHor y los sistemas nativos de materiales, geometría y renderizado.

8. Los View Modes deberán operar sobre información productiva del renderizador, los materiales y la geometría efectiva de la escena.

9. No se considerará un View Mode funcional aquel que únicamente aplique un filtro visual, color uniforme o representación que no corresponda a la información que pretende diagnosticar.

10. Cada modo deberá declarar sus características de renderizado, fuentes de información, capacidades, restricciones y mecanismos de restauración.

11. Se conservará una única autoridad para el registro, selección, disponibilidad y ejecución de los View Modes.

12. Los View Modes constituirán herramientas editoriales de visualización y diagnóstico, sin modificar destructivamente los recursos ni los datos de autoría del proyecto.

13. Se conservarán los trece modos existentes. No se incorporarán modos adicionales ajenos al alcance ratificado.

## III. Lit y fidelidad del renderizado

14. Lit deberá representar el renderizado normal del proyecto, incluyendo materiales, texturas, luces, sombras, reflejos, iluminación indirecta y efectos activos.

15. Lit constituirá la referencia visual para comprobar que los demás modos no introduzcan modificaciones persistentes en el renderizado.

16. Regresar a Lit deberá restaurar correctamente los materiales, shaders, luces, configuraciones y recursos productivos correspondientes.

17. Se garantizará la consistencia entre Lit y las condiciones normales de renderizado del Editor y Play Mode.

## IV. Unlit y autoridad de materiales

18. Unlit deberá conservar el color base y las texturas originales de los materiales, eliminando la contribución de la iluminación.

19. Se preservarán las coordenadas UV, transformaciones de textura, repetición, desplazamiento, colores de vértices, transparencia, opacidad, alpha test y divisiones de materiales correspondientes.

20. Se eliminarán de la representación Unlit las contribuciones de iluminación directa, indirecta, sombras, reflejos dependientes de iluminación y demás efectos que contradigan su finalidad.

21. Se reconciliarán el postprocesamiento, exposición, gestión de color y tone mapping para evitar que estos mecanismos distorsionen injustificadamente la representación del color base.

22. Se garantizará la compatibilidad con los materiales Standard, modelos importados, primitivas, mallas editables, Terrain y demás geometrías compatibles.

23. Se auditará Shader Graph para determinar cómo obtener su salida de color base sin ejecutar las contribuciones de iluminación correspondientes.

24. Se reutilizará la autoridad existente de compilación y representación de materiales, evitando crear un segundo sistema de materiales o un compilador paralelo.

25. Los materiales procedurales deberán conservar sus operaciones de generación de color cuando estas puedan separarse técnicamente de la iluminación.

26. Los shaders personalizados cuya salida de color base no pueda determinarse de manera verificable deberán declarar su cobertura parcial o incompatibilidad.

27. No se presentará un shader original iluminado como una representación Unlit válida.

28. Se garantizará la actualización efectiva de Unlit cuando el usuario modifique materiales, texturas, colores o propiedades compatibles.

29. Unlit no deberá convertir indiscriminadamente las superficies en materiales blancos, grises o de colores uniformes cuando dispongan de información de color y textura válida.

## V. Lighting Only

30. Lighting Only deberá representar la influencia de la iluminación sobre superficies de albedo neutro.

31. Se conservarán las luces, sombras y contribuciones ópticas correspondientes a la finalidad del modo.

32. Se distinguirá Lighting Only de Unlit y de la representación normal Lit.

33. La representación deberá permitir evaluar la distribución de iluminación sin que el color base de los materiales dificulte su interpretación.

34. Se reconciliarán los mapas normales, propiedades de superficie y contribuciones indirectas conforme a la finalidad diagnóstica ratificada.

## VI. Wireframe y Triangles

35. Wireframe deberá representar las aristas de la geometría efectivamente utilizada por el renderizador.

36. Triangles deberá permitir identificar individualmente los triángulos efectivos de dicha geometría.

37. Ambos modos deberán reflejar los resultados de TriangHor, LodManager, clustering y las demás autoridades geométricas cuando corresponda.

38. No deberán mostrar exclusivamente la geometría original cuando el renderizador esté utilizando una representación optimizada diferente.

39. Se conservará la separación entre geometría de autoría, geometría de dibujo y geometría física de Jolt.

40. Se garantizará la representación de geometrías indexadas, no indexadas, grupos de materiales, instancias y Terrain cuando sean compatibles.

41. Los indicadores deberán distinguir los triángulos originales de los efectivos, evitando duplicaciones o conteos correspondientes a geometrías que no se estén dibujando.

## VII. LOD y Clusters

42. LOD deberá representar el nivel de detalle realmente seleccionado por LodManager.

43. Se distinguirán los niveles activos, las geometrías sin LOD y las representaciones directas utilizadas como respaldo.

44. Clusters deberá visualizar los clústeres nativos realmente generados y utilizados por Century.

45. Se garantizará la correspondencia con las geometrías de Terrain y demás consumidores compatibles.

46. No se generarán agrupaciones visuales artificiales exclusivamente para producir una apariencia de clustering.

47. Se reconciliarán las responsabilidades de TriangHor, ClusterMeshes, LodManager, Frustum Culling y Occlusion Culling.

48. No se modificarán injustificadamente sus políticas productivas para satisfacer los modos diagnósticos.

## VIII. Light Complexity

49. Light Complexity deberá representar información verificable sobre las luces que pueden afectar a las superficies de la escena.

50. Se distinguirán las luces activas, desactivadas, locales, direccionales y ambientales conforme a sus responsabilidades.

51. Se considerarán las restricciones espaciales, capas y condiciones de influencia disponibles.

52. Cuando la información proceda de candidatos calculados en CPU, deberá identificarse como una aproximación conservadora y no como un conteo exacto de luces por fragmento.

53. No se utilizarán cantidades ficticias ni se presentará el conteo de luces como una medición directa del coste GPU.

## IX. Depth y Normals

54. Depth deberá representar la profundidad efectiva obtenida mediante el renderizado diagnóstico correspondiente.

55. Se definirá expresamente el espacio, rango y representación de profundidad utilizados.

56. Se garantizará su funcionamiento con cámaras en perspectiva y ortográficas.

57. Normals deberá representar las normales reales de la geometría efectiva en el espacio de coordenadas declarado.

58. Se distinguirán las normales geométricas, interpoladas y modificadas por mapas normales cuando corresponda.

59. No se presentarán colores derivados de información ajena a la orientación efectiva de las superficies.

## X. Overdraw

60. Overdraw deberá representar la acumulación de fragmentos mediante un pase diagnóstico real.

61. Se reconciliarán las superficies opacas, transparentes, recortadas mediante alpha test y demás casos compatibles.

62. Se definirá el comportamiento del depth test, depth write y blending durante la ejecución del modo.

63. Se distinguirá la acumulación diagnóstica de fragmentos de las invocaciones efectivas de shaders y del tiempo de procesamiento GPU.

64. No se acreditará Overdraw como una medición exacta de rendimiento cuando el backend únicamente permita obtener una aproximación visual.

## XI. Shader Complexity

65. Se auditará integralmente la autoridad actual de Shader Complexity.

66. Se utilizará Unreal Engine 4.1 como referencia para comprender la relación entre instrucciones de shaders compilados, acumulación de complejidad y representación mediante escalas de color.

67. Se determinará qué información puede obtenerse realmente del backend gráfico de Century.

68. Se distinguirán las instrucciones compiladas, lecturas GLSL, accesos a texturas, operaciones aritméticas, ramificaciones, iteraciones y costes derivados del overdraw.

69. No se presentarán las lecturas estáticas del código GLSL como instrucciones efectivamente ejecutadas por la GPU.

70. Cuando el backend no permita obtener estadísticas exactas del shader compilado, se utilizarán métricas justificadas y expresamente identificadas como aproximaciones.

71. Se preservarán las capacidades diagnósticas específicas existentes para Terrain y nubes volumétricas cuando sus resultados estén respaldados por información productiva.

72. Se comprobará que materiales y shaders de diferente complejidad produzcan resultados coherentes con las métricas utilizadas.

73. No se fabricarán valores de complejidad para materiales cuya información no pueda determinarse.

## XII. Indirect Lighting

74. Indirect Lighting deberá utilizar información procedente de Century Radiance y de las contribuciones indirectas efectivamente disponibles.

75. Se distinguirán la iluminación directa, iluminación indirecta, lightmaps, sondas, Sky Light, reflexiones y demás mecanismos ópticos correspondientes.

76. Se impedirá que la iluminación directa sea presentada incorrectamente como iluminación indirecta.

77. Se conservará Century Radiance como autoridad exclusiva de sus mecanismos ópticos.

78. No se implementará un segundo sistema de iluminación indirecta exclusivamente para satisfacer este View Mode.

79. Cuando no existan datos indirectos o una salida diagnóstica verificable, el modo deberá representar esa condición correctamente.

80. La ausencia de recursos de iluminación no deberá impedir la apertura del proyecto ni comprometer el funcionamiento del Viewport.

## XIII. Integración editorial

81. Se conservarán los mecanismos existentes de selección de View Modes y su integración con las preferencias editoriales.

82. Se revisará la presentación del selector, nombres, indicadores y leyendas correspondientes.

83. Las leyendas deberán proporcionar información útil, compacta y relacionada directamente con el modo activo.

84. No se introducirán descripciones excesivas, textos decorativos ni overlays que obstruyan innecesariamente el Viewport.

85. Se preservarán los gizmos, selección, navegación, cuadrícula, herramientas de transformación y operaciones de Edit Mesh.

86. La activación de un View Mode no deberá modificar la selección de nodos, cámara editorial, geometría original, materiales persistentes ni estado de ejecución.

87. Se garantizará la continuidad funcional durante los cambios de escena, apertura de proyectos y transiciones Edit Mode y Play Mode.

88. Los View Modes no deberán alterar el renderizado normal del videojuego exportado ni introducir herramientas editoriales en el Runtime distribuido.

89. Se conservarán las preferencias correspondientes utilizando la autoridad de sesión editorial existente.

## XIV. Gestión de recursos y rendimiento

90. Se auditará el ciclo de vida de los materiales diagnósticos, shaders temporales, buffers, render targets y recursos GPU.

91. Se reutilizarán los recursos compatibles cuando su estado continúe siendo válido.

92. Se evitará recompilar shaders, reconstruir geometrías o crear materiales por fotograma cuando no exista una modificación efectiva.

93. Se garantizará la invalidación correspondiente ante modificaciones de materiales, texturas, geometría y configuración del renderizador.

94. Los cambios de modo deberán restaurar y liberar correctamente los recursos correspondientes.

95. Se garantizará que las excepciones durante un pase diagnóstico no dejen materiales sustituidos, luces desactivadas ni estados gráficos inconsistentes.

96. Se evaluarán los costes de CPU, GPU, RAM, VRAM, compilación de shaders, asignaciones y cambios de estado conforme a las capacidades del entorno.

97. No se acreditarán mejoras de rendimiento sin benchmarks comparables.

## XV. Requisitos del Gate

Ratifico los siguientes requisitos:

- R01 — Auditoría integral de los trece View Modes.
- R02 — Referencia técnica de Unreal Engine 4.1.
- R03 — Autoridad única de diagnóstico y renderizado editorial.
- R04 — Fidelidad de Lit.
- R05 — Fidelidad de color y textura en Unlit.
- R06 — Compatibilidad de Unlit con materiales y Shader Graph.
- R07 — Preservación de transparencia, UV y atributos.
- R08 — Lighting Only funcional.
- R09 — Wireframe de geometría efectiva.
- R10 — Triangles de geometría efectiva.
- R11 — LOD real.
- R12 — Light Complexity verificable.
- R13 — Depth efectivo.
- R14 — Normals efectivas.
- R15 — Overdraw mediante pase diagnóstico.
- R16 — Shader Complexity con métricas justificadas.
- R17 — Clusters nativos.
- R18 — Indirect Lighting bajo la autoridad de Radiance.
- R19 — Reconciliación con TriangHor, LOD, clustering y culling.
- R20 — Actualización e invalidación de recursos diagnósticos.
- R21 — Restauración íntegra de estados y materiales.
- R22 — Gestión de recursos GPU y rendimiento.
- R23 — Integración editorial y presentación profesional.
- R24 — Preservación de gizmos, selección y modelado.
- R25 — Separación Editor, Play Mode y Runtime.
- R26 — QA funcional, gráfico y de regresión.
- R27 — Documentación, contratos, trazabilidad y Ledger operativo.

## XVI. QA y criterios de aceptación

98. Se establecerá un baseline funcional y gráfico de los trece modos antes de realizar modificaciones productivas.

99. Se identificarán individualmente los modos funcionales, parcialmente funcionales, incorrectos y no verificados.

100. Se utilizarán escenas representativas con materiales Standard, texturas, Shader Graph, modelos importados, Terrain, transparencias, luces y geometrías optimizadas.

101. Se comprobará mediante Electron que Unlit conserve las texturas originales al modificar, activar, desactivar o eliminar las luces de la escena.

102. Se utilizarán comparaciones de píxeles, regiones de imagen y referencias visuales para acreditar la fidelidad de los resultados.

103. Se comprobará la correspondencia entre los triángulos dibujados, Wireframe, Triangles y los indicadores de rendimiento.

104. Se verificarán las representaciones de LOD, Clusters, Depth, Normals, Light Complexity, Overdraw, Shader Complexity e Indirect Lighting mediante sus respectivas autoridades productivas.

105. Se comprobarán cambios sucesivos y repetidos de View Modes, verificando la restauración íntegra de Lit.

106. Se ejecutarán pruebas de invalidación por cambios de materiales, texturas, geometría, iluminación y escenas.

107. Se verificarán las transiciones entre Edit Mode y Play Mode, incluyendo navegación, selección, gizmos, modelado y recuperación del renderizador.

108. Se ejecutarán las regresiones correspondientes a materiales, Shader Graph, TriangHor, Terrain, Radiance, docking, cámaras, FPS y Runtime.

109. Se reutilizarán `qa-suites.json` y `npm run test:suite`, incorporando un perfil específico para Viewport View Modes.

110. Se conservarán las evidencias anteriores vigentes y se repetirán las suites afectadas y sus dependencias.

111. Se garantizará la ejecución secuencial, aislamiento y limpieza efectiva de las pruebas.

112. No se considerarán suficientes las comprobaciones estáticas para acreditar el resultado visual de un View Mode.

113. No se eliminarán pruebas, debilitarán aserciones, ocultarán advertencias ni introducirán mecanismos artificiales para satisfacer el QA.

114. Se exigirá cero advertencias propias introducidas por la intervención.

115. Las limitaciones del backend gráfico, capacidades parciales y verificaciones pendientes deberán quedar expresamente identificadas.

## XVII. Restricciones arquitectónicas y continuidad

116. Se aplicarán los principios EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.

117. No se introducirán nuevos renderizadores, pipelines gráficos, sistemas de materiales, motores de iluminación ni dependencias externas.

118. No se modificarán los algoritmos internos de TriangHor, Century Radiance y Jolt fuera de sus autoridades contractuales.

119. No se incorporarán refactorizaciones ajenas a la finalidad de los View Modes.

120. Se conservarán las obligaciones residuales correspondientes a Scripting, Catálogo, estabilidad, TriangHor y las intervenciones anteriores.

121. Se actualizarán los contratos, documentación, Roadmap, trazabilidad y Ledger operativo de seis hojas antes de proceder con la implementación.

122. Se ejecutará la totalidad de la intervención mediante un único Gate, sin subdivisiones ni entregas parciales planificadas.

123. Se entregarán CHANGE ZIP, SOURCE_BASELINE integral, Ledger, inventario, SHA-256, benchmarks y evidencias completas de QA, incluyendo las correspondientes capturas y comparaciones gráficas.

124. La segunda consolidación general permanecerá en Queue hasta la aprobación y cierre formal de Viewport View Modes.

Ratifico el cierre excepcional de la integración de TriangHor, conservando sus obligaciones residuales.

Ratifico la totalidad del alcance, arquitectura, requisitos, restricciones, criterios de aceptación y entregables correspondientes a Viewport View Modes.

**Listo. CENTURY-ENGINE-VIEWPORT-VIEWMODES-S01-G001-INTEGRAL-RENDER-DIAGNOSTICS-AND-MATERIAL-FIDELITY autoriza comenzar**