# Ratificación de consolidación final — Materiales CORR-004

01/12/2026. Disposiciones ratificadas, conservando íntegramente las autoridades anteriores.

1. Ratifico la continuidad integral de CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION.

2. Mantengo íntegramente los requisitos R01–R18, las 88 disposiciones originales, las 148 disposiciones complementarias y los Amendments correspondientes.

3. Establecer CENTURY_MATERIALS_CORR004_QA_FIX_SOURCE_BASELINE.zip como punto de partida, previa auditoría de integridad y modificaciones locales.

4. Reconozco las evidencias satisfactorias obtenidas durante las intervenciones anteriores y el último QA local.

5. Ratifico que el objetivo de esta intervención consiste en finalizar CORR-004, sin ampliar injustificadamente su alcance ni continuar generando revisiones parciales de componentes ya acreditados.

6. Garantizar que las miniaturas de materiales representen completamente la geometría utilizada para su visualización.

7. Corregir el recorte observado en la miniatura del material SkyMap, auditando el encuadre de cámara, la geometría, las dimensiones del contenedor y sus restricciones CSS.

8. Garantizar que la esfera quede completamente visible dentro de su área asignada.

9. Aplicar la corrección a todos los materiales y consumidores del mecanismo compartido de miniaturas.

10. Garantizar que los nombres de recursos permanezcan correctamente contenidos, evitando cortes arbitrarios de extensiones y desbordamientos.

11. Mantener consistencia entre Project, Material Inspector y los slots de materiales.

12. Preservar la representación efectiva del shader, mapas y propiedades del recurso.

13. No sustituir las miniaturas renderizadas por representaciones CSS aproximadas.

14. Eliminar el botón Load Preview del Material Inspector.

15. Cargar automáticamente la vista previa al seleccionar un material.

16. Actualizarla al modificar el shader, textura ambiental, Mapping o cualquier propiedad relevante.

17. Garantizar el funcionamiento automático de las vistas previas Standard, Skybox y shaders personalizados compatibles.

18. Reutilizar la infraestructura de preview, caché e invalidación existente.

19. Diferenciar los estados de carga, disponibilidad, ausencia de recurso y error.

20. Evitar que resultados asíncronos obsoletos sustituyan la vista previa vigente.

21. Garantizar la liberación efectiva de recursos al cambiar la selección, proyecto o Inspector.

22. No introducir renderizado permanente por fotograma cuando la vista previa no necesite actualizarse.

23. Mantener las políticas específicas de preview de VFX fuera de esta modificación.

24. Preservar las capacidades funcionales acreditadas de Default, Normal Map, Single Channel y Sprite.

25. Preservar Sprite Multiple, identidades de regiones, pivotes, atlas compartido y sus consumidores Sprite2D y Sprite3D.

26. Completar la auditoría de Cube como recurso reutilizable e independiente de SkyMap.

27. Auditar los formatos y mecanismos de compresión efectivamente soportados por Century y su backend gráfico.

28. No incorporar formatos, controles o modalidades de compresión sin representación efectiva.

29. Documentar las limitaciones técnicas acreditadas de las propiedades condicionadas al soporte del backend.

30. Preservar Tiling, Offset, Rendering Mode, Normal Strength, Occlusion Strength, Emission Color y Emission Intensity.

31. Reconciliar las obligaciones restantes relativas a mapas de superficie, Secondary Maps y Advanced Options conforme a sus contratos y consumidores efectivos.

32. Preservar los materiales compartidos, overrides locales, modelos importados y correspondencias entre submallas y slots.

33. Mantener Physics Material como recurso independiente y conservar sus evidencias de contacto físico real.

34. No introducir una segunda autoridad de materiales, importación, simulación física o iluminación.

35. Preservar las comprobaciones satisfactorias de interacción del grafo.

36. Completar y acreditar el Drag & Drop desde Project hacia Shader Graph en ventanas Electron independientes.

37. Garantizar el rechazo de recursos incompatibles sin modificar el grafo.

38. Acreditar la paridad funcional entre Shader Graph nativo y acoplado.

39. Verificar foco, captura del puntero, selección, cancelación de gestos y liberación de recursos.

40. Garantizar persistencia, Undo/Redo, guardado y reapertura.

41. Acreditar la compilación efectiva del GLSL generado y su utilización desde Material Inspector y Runtime.

42. Mantener el grafo como fuente de verdad y el GLSL como representación derivada.

43. No crear otro editor de grafos ni compilador.

44. Incorporar las evidencias satisfactorias del último QA de Asset Inspector y VFX.

45. Auditar y reconciliar las dos regresiones históricas de carreteras identificadas anteriormente.

46. Determinar si los fallos corresponden a defectos productivos, limitaciones del entorno o expectativas incompatibles con los contratos vigentes.

47. Investigar las advertencias gráficas X4122 y determinar su procedencia mediante evidencia.

48. Corregir las advertencias propias dentro del alcance vigente, sin silenciarlas.

49. Mantener diferenciadas las advertencias históricas de Electron, dependencias y componentes externos.

50. No debilitar aserciones ni modificar producción artificialmente para obtener PASS.

51. Acreditar paridad entre Editor, Play Mode y Runtime exportado para los recursos intervenidos.

52. Evaluar los costes de generación automática de previews y miniaturas.

53. Verificar CPU, GPU, RAM, VRAM, asignaciones, contextos WebGL y liberación de recursos.

54. Evaluar el comportamiento al navegar por carpetas con múltiples materiales y texturas.

55. Verificar que los cambios de propiedades no provoquen reconstrucciones o compilaciones innecesarias.

56. Realizar mediciones comparativas bajo condiciones equivalentes.

57. Considerar el hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM.

58. No acreditar mejoras de rendimiento sin evidencia.

59. Auditar conjuntamente todas las obligaciones pendientes antes de implementar.

60. Consolidar las correcciones en una intervención integral, evitando entregas fragmentadas innecesarias.

61. Mantener materials-corr004 como perfil principal de QA.

62. Incorporar las comprobaciones adicionales necesarias al runner existente.

63. Preservar las pruebas satisfactorias cuya vigencia pueda acreditarse.

64. Ejecutar compilación del Editor y Runtime, pruebas automatizadas, QA Electron y QA WebGL2 según corresponda.

65. Incorporar comprobaciones visuales de las miniaturas completas y previews automáticas.

66. Verificar la ausencia del botón Load Preview y la actualización automática efectiva.

67. Utilizar mi entorno local para las verificaciones que requieran el hardware y las dependencias disponibles.

68. Consolidar las solicitudes de QA local para evitar repeticiones innecesarias.

69. Mantener cero advertencias propias.

70. Reconciliar individualmente la matriz R01–R18, las 88 disposiciones originales y las 148 disposiciones complementarias.

71. Diferenciar requisitos implementados, verificados, aprobados, condicionados al soporte técnico y pendientes.

72. No declarar satisfechas obligaciones sin evidencia suficiente.

73. No trasladar obligaciones pendientes a otros Gates sin autorización expresa.

74. Actualizar la documentación y el Ledger operativo de seis hojas.

75. Entregar CHANGE ZIP, SOURCE_BASELINE, SHA-256, inventario de cambios y evidencias definitivas.

76. Preservar contratos, Amendments, archivos, atribuciones e historial.

77. Solicitar la aprobación funcional y editorial final de CORR-004 una vez satisfechos sus criterios de aceptación.

78. No iniciar Typed Node API ni las intervenciones posteriores antes del cierre correspondiente.

Ratifico que esta intervención debe consolidar las obligaciones restantes de Materiales CORR-004, incluyendo la corrección de las miniaturas y la automatización de sus vistas previas.

Ratifico la conservación de las capacidades acreditadas y la prohibición de ampliar injustificadamente el alcance.

Listo. CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION autoriza comenzar
