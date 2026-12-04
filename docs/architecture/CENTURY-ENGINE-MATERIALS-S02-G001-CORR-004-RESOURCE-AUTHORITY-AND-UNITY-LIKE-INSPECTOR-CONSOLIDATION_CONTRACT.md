Ratifico el alcance, arquitectura, mecanismos, restricciones, requisitos R01–R18 y criterios de aceptación del Gate `CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION`, conforme a las siguientes disposiciones:

## 1. SOURCE_BASELINE y continuidad

1. Ratifico mi aprobación funcional de CORR-003, conservando las evidencias obtenidas y reconociendo las verificaciones y obligaciones que permanecen pendientes.

2. Ratifico la adopción del SOURCE_BASELINE local `CENTURY_ENGINE_ARCH_REALIGNMENT_S05_G001_NATIVE_COMPATIBILITY_SOURCE_BASELINE.zip`, compuesto por 5,413 archivos y con SHA-256 `95f8207b015d6ee322546205b7cfc3a8c3fc916c02b0139a85c13312164a55bd`, como punto de partida de esta intervención.

3. Preservar y auditar las modificaciones realizadas localmente mediante Codex, evitando regresar a implementaciones anteriores o perder capacidades incorporadas.

4. Mantener Unreal Engine 4.1 como referencia arquitectónica primaria de Century Engine y como referencia funcional del Shader Graph respecto a la interacción con grafos.

5. Establecer la documentación oficial de Unity 5 y, complementariamente, la de versiones posteriores, como referencia técnica, funcional y editorial obligatoria para los sistemas de recursos, texturas, materiales e inspectores correspondientes.

6. Las capturas proporcionadas y la documentación oficial deberán utilizarse conjuntamente como criterios de aceptación. No limitar la implementación a reproducir superficialmente su apariencia.

## 2. Texture Importer

7. Consolidar el importador de texturas existente como autoridad única de interpretación, configuración y preparación de los recursos de imagen.

8. Separar Texture Type de Texture Shape, siguiendo el modelo de importación documentado por Unity.

9. Incorporar los tipos Default, Normal Map, Sprite (2D and UI) y Single Channel, garantizando que cada uno disponga de comportamiento efectivo y consumidores compatibles.

10. Auditar los tipos adicionales documentados por Unity, incluyendo Cursor, Cookie, Lightmap, Directional Lightmap y Shadowmask. No incorporarlos sin justificar su necesidad y soporte efectivo dentro de Century Engine.

11. Incorporar las formas 2D y Cube, conservando la importación de imágenes en cruz horizontal, cruz vertical y panoramas equirectangulares.

12. Organizar las propiedades del Texture Inspector mediante secciones contextuales, siguiendo la documentación y las referencias visuales de Unity.

13. Incorporar y consolidar las propiedades de importación compatibles:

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

14. Para las texturas Sprite, auditar e integrar las capacidades existentes relativas a Sprite Mode, Pixels Per Unit, Pivot y configuración de regiones. Reutilizar las herramientas y consumidores actuales sin desarrollar un editor paralelo.

15. Garantizar que las propiedades expuestas tengan efectos reales sobre la importación y utilización del recurso. No incorporar controles decorativos, valores ignorados por el motor ni configuraciones sin consumidor.

16. Mantener la configuración de importación separada del archivo de imagen original, preservando su identidad, resolución y contenido.

17. Incorporar Apply y Revert, validación de configuraciones, información técnica, dimensiones, formato, estimación de memoria cuando sea verificable y vista previa inferior con los canales compatibles.

18. Consolidar la aplicación de las configuraciones de textura actualmente distribuidas entre consumidores, preservando las restricciones particulares de cada contexto gráfico y evitando duplicación innecesaria de texturas.

## 3. Texturas ambientales y Skybox

19. Eliminar el acoplamiento conceptual entre la importación general de imágenes y su utilización específica como fuente ambiental.

20. Una textura Cube deberá representar un recurso de textura reutilizable, no un material ni una configuración exclusiva de SkyMap.

21. Mantener un único tipo de recurso Material gráfico y una única opción para su creación desde Project.

22. Skybox deberá permanecer como una familia de shaders seleccionables desde el Inspector del material, siguiendo el modelo documentado por Unity.

23. Garantizar que la compatibilidad entre texturas y materiales esté determinada por las propiedades del shader seleccionado.

24. Preservar los flujos de trabajo con HDR, EXR, cubemaps y las imágenes compatibles existentes.

25. Investigar la pérdida de nitidez observada en el cielo, diferenciando la resolución de la representación visual de la resolución empleada para el transporte lumínico y la iluminación ambiental.

26. No reducir arbitrariamente la calidad de la textura visual debido a las restricciones de resolución de los datos utilizados para iluminación.

27. Cualquier modificación que entre en conflicto con el contrato ambiental de Century Radiance deberá declararse previamente y someterse a ratificación mediante el Amendment correspondiente.

## 4. Material Inspector

28. Consolidar el Inspector de materiales siguiendo la documentación oficial del Standard Shader de Unity y las referencias visuales proporcionadas.

29. Utilizar una cabecera compacta, selector Shader, propiedades contextuales, mapas de textura alineados, controles asociados y vista previa inferior.

30. Organizar las propiedades compatibles mediante las secciones Rendering Mode, Main Maps, Secondary Maps y Advanced Options, evitando encabezados redundantes y tarjetas informativas innecesarias.

31. Auditar las modalidades de renderizado, transparencia, mapas de superficie, coordenadas UV, Tiling, Offset y propiedades avanzadas disponibles en Century. Exponerlas conforme a sus contratos reales.

32. Conservar Roughness como propiedad del contrato PBR de Century, sin introducir simultáneamente autoridades redundantes mediante Smoothness.

33. Garantizar que Shader sea la autoridad de definición de propiedades y Material la autoridad de sus valores particulares.

34. Reutilizar el mismo editor de propiedades de material desde Project, los nodos de escena, los modelos importados y los demás consumidores compatibles.

35. Garantizar que los materiales compartidos propaguen correctamente sus modificaciones a los consumidores correspondientes.

36. Preservar los mecanismos de materiales locales, overrides e instancias existentes, evitando duplicaciones automáticas e injustificadas.

37. Mejorar las miniaturas de materiales en Project, mostrando una representación coherente con las propiedades gráficas del recurso y evitando esferas genéricas que no representen su contenido.

## 5. Materiales desde los nodos

38. Reorganizar la presentación de materiales desde el Inspector de nodos tomando como referencia Mesh Renderer y el Inspector integrado de materiales de Unity.

39. Mostrar los slots de materiales mediante una presentación compacta, con índice, nombre, miniatura, referencia y selector de recurso.

40. Permitir desplegar las propiedades del material directamente desde el Inspector del nodo, reutilizando el mismo componente de edición empleado para los recursos de Project.

41. Garantizar la asignación, sustitución, desasignación, restauración y edición de materiales mediante los mecanismos existentes.

42. Preservar las correspondencias entre submallas y slots de materiales importados, incluyendo sus texturas originales y propiedades heredadas.

43. Garantizar Drag & Drop, selección, navegación hacia el recurso original, persistencia y Undo/Redo.

44. No modificar involuntariamente otros materiales o slots durante operaciones de edición local.

## 6. Physics Material

45. Ratifico la incorporación de Physics Material como recurso independiente del Material gráfico, estableciendo una separación explícita entre las autoridades de renderizado y simulación física.

46. Incorporar una opción Physics Material desde Project, con su Inspector contextual y soporte de referencias reutilizables.

47. Integrar las propiedades de fricción y restitución mediante las capacidades existentes de Jolt Physics.

48. Auditar la viabilidad de Static Friction, Dynamic Friction, Friction Combine y Bounce Combine tomando como referencia la documentación oficial de Unity.

49. No exponer propiedades o modos de combinación que carezcan de representación efectiva en Jolt y en su integración actual con Century.

50. Asignar los materiales físicos desde los componentes de colisión o cuerpos físicos compatibles, preservando la autoridad del sistema físico existente.

51. Mantener la masa, gravedad, amortiguación y demás propiedades del cuerpo fuera del contrato de Physics Material cuando no correspondan a las propiedades de contacto.

52. Garantizar la propagación de modificaciones de recursos compartidos, persistencia, Drag & Drop, Undo/Redo y paridad Editor/Runtime.

53. Formalizar previamente la extensión del contrato de recursos físicos mediante el Amendment correspondiente, sin desarrollar otro motor físico ni mecanismos paralelos.

## 7. Shader Graph

54. Preservar y completar las modificaciones locales realizadas mediante Codex, tomando como referencia el comportamiento de los grafos de Unreal Engine 4.1.

55. Garantizar selección individual y múltiple, desplazamiento del lienzo, zoom, movimiento de nodos, conexiones, navegación y estados contextuales del cursor.

56. Garantizar que el cursor de desplazamiento aparezca exclusivamente cuando corresponda al gesto realizado.

57. Mantener el scroll del buscador de nodos independiente del zoom y desplazamiento del lienzo.

58. Organizar el catálogo de nodos mediante categorías y subcategorías coherentes, utilizando nomenclatura técnica en inglés.

59. Garantizar la búsqueda contextual desde los puertos, filtrando los nodos según la compatibilidad real de sus entradas y salidas.

60. Mantener el título nativo de la ventana siguiendo el formato `Shader Graph - nombre_archivo`.

61. Mantener Shader Graph como herramienta de autoría visual de GLSL, utilizando el grafo como fuente de verdad y el código generado como representación derivada.

62. Conservar la integración entre Project, Shader Graph, Shader Inspector y Material Inspector.

63. Ratifico la conservación temporal de los iconos utilizados actualmente por Shader Graph durante el desarrollo. Su sustitución y revisión para distribución quedan expresamente fuera del alcance de CORR-004, sin eliminar la obligación histórica correspondiente ni acreditar su autorización para distribución.

## 8. Robustez de QA

64. Corregir el fallo del fixture `asset-inspector-integrity-electron` conforme al contrato real de los materiales, considerando la naturaleza opcional de determinadas propiedades y conservando las comprobaciones funcionales de Undo/Redo.

65. Auditar y completar las pruebas de interacción de Shader Graph realizadas mediante Codex.

66. Separar las comprobaciones funcionales de las comprobaciones estrictamente editoriales, evitando que diferencias tipográficas irrelevantes invaliden pruebas de comportamiento.

67. Sustituir las esperas arbitrarias por condiciones verificables de disponibilidad, estabilidad y finalización de operaciones.

68. Establecer presupuestos temporales coherentes con las fases internas de los runners y el hardware objetivo del motor.

69. Garantizar la liberación de procesos, ventanas Electron, servidores Vite, contextos WebGL y recursos utilizados durante QA.

70. Incorporar diagnósticos suficientes para identificar la operación, estado y condición que provocan un fallo.

71. No introducir reintentos que oculten errores, aserciones debilitadas, excepciones ignoradas ni mecanismos artificiales para obtener PASS.

72. Corregir la advertencia propia de Vite relacionada con la importación estática y dinámica simultánea de `filesystem.js`, auditando previamente sus consumidores y dependencias.

73. Acreditar mediante pruebas reales la integración entre Project, Inspector, Texture Importer, Material, Physics Material, Shader Graph, SkyMap y los consumidores correspondientes.

74. Conservar las comprobaciones históricas vigentes y garantizar que las pruebas puedan ejecutarse de manera reproducible en el hardware objetivo.

## 9. Restricciones arquitectónicas

75. Mantener Century Radiance como autoridad única de iluminación, sombras, transporte lumínico y composición óptica.

76. Mantener Renderer como autoridad de ejecución gráfica y Jolt Physics como autoridad de simulación física.

77. No reabrir Century Engine S05 ni Century Radiance S09, conforme a CR-CA-030.

78. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.

79. No introducir nuevas dependencias, sistemas paralelos de materiales, importadores redundantes, compiladores adicionales ni abstracciones injustificadas.

80. Evaluar los costes de CPU, GPU, RAM, VRAM, asignaciones y ciclos de vida, teniendo en cuenta el hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM.

81. No acreditar mejoras de rendimiento sin benchmarks comparables.

82. Preservar los contratos, evidencias, archivos, historial y obligaciones pendientes. Cualquier desviación deberá justificarse y someterse a ratificación.

## 10. Entregables y aceptación

83. Acreditar los resultados mediante pruebas automatizadas, compilación del Editor y Runtime, QA Electron, QA WebGL2, QA funcional y evidencias visuales.

84. Mantener cero advertencias propias en los componentes intervenidos, distinguiendo las advertencias históricas de terceros.

85. Actualizar el Ledger de seis hojas: ROADMAP, BACKLOG, DEPENDENCIES, GATES, EVIDENCE y TRACEABILITY.

86. Entregar CHANGE ZIP, SOURCE_BASELINE y SHA-256, excluyendo builds, cachés y dependencias instaladas.

87. Separar expresamente los estados Implementado, Test PASS, Compilado, QA local PASS, Aprobado y Cerrado.

88. No declarar finalizada esta etapa mientras permanezcan requisitos obligatorios sin implementar o acreditar, salvo ratificación expresa de un cierre excepcional.

Ratifico que el objetivo de CORR-004 consiste en finalizar y consolidar la experiencia de autoría de texturas, materiales, materiales físicos y shaders de Century Engine, tomando como referencia el funcionamiento documentado de Unity y Unreal Engine 4.1.

No se pretende continuar ampliando indefinidamente estos sistemas, sino establecer herramientas profesionales, coherentes, estables y preparadas para la producción de videojuegos.

Ratifico que la corrección de los modos de visualización del Viewport será la siguiente intervención independiente y que la segunda limpieza general permanece fuera del alcance de este Gate.

Listo. CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION autoriza comenzar