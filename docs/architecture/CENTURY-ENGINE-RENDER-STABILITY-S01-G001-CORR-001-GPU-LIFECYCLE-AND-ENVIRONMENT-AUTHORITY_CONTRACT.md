Ratifico el alcance, arquitectura, mecanismos, restricciones, requisitos R01–R14 y criterios de aceptación del Gate `CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-001-GPU-LIFECYCLE-AND-ENVIRONMENT-AUTHORITY`, conforme a las siguientes disposiciones:

## 1. Prioridad y continuidad del desarrollo

1. Establecer la estabilización de las capacidades existentes de Century Engine como prioridad inmediata del desarrollo.

2. Suspender temporalmente la incorporación de nuevas funcionalidades mientras los sistemas gráficos, materiales y recursos ambientales presenten defectos que comprometan su utilización.

3. Establecer el último SOURCE_BASELINE de Render Stability S01-G001 como punto de partida, previa verificación de su integridad y de las modificaciones locales existentes.

4. Reconocer que S01-G001 no ha superado integralmente los criterios de aceptación y que las obligaciones pendientes de Materiales CORR-004 permanecen vigentes.

5. Ratifico la intervención transversal de los componentes de materiales, texturas y representación ambiental estrictamente necesarios para resolver los defectos identificados.

## 2. Contexto gráfico y ciclo de vida GPU

6. Investigar y determinar mediante evidencia las causas de los errores WebGL `INVALID_OPERATION` registrados durante el QA local.

7. Auditar la propiedad, asignación, utilización, invalidación, liberación y reconstrucción de los recursos GPU durante las pérdidas y restauraciones del contexto gráfico.

8. Garantizar que ningún recurso perteneciente a una generación GPU anterior sea utilizado o eliminado incorrectamente desde una generación posterior.

9. Auditar específicamente los ciclos de vida de:

   - Buffers.
   - Vertex Array Objects.
   - Textures.
   - Render Targets.
   - Shadow Maps.
   - Lightmaps.
   - Environment Maps.
   - Programas y recursos asociados a shaders.

10. Corregir la recuperación de Shadow Manager después de restaurar el contexto WebGL2, conservando sus presupuestos, prioridades y mecanismos existentes.

11. Garantizar que Renderer, SceneGraph y Century Radiance mantengan un estado coherente durante las operaciones de recuperación gráfica.

12. Diferenciar las pérdidas reales del contexto WebGL2 de las invalidaciones de recursos, revisiones espaciales y estados ópticos.

13. No utilizar reinicios silenciosos, reconstrucciones indiscriminadas, excepciones ignoradas ni mecanismos que oculten errores gráficos.

## 3. Estabilidad de iluminación y representación ambiental

14. Garantizar que las modificaciones ordinarias de posición, rotación, escala, Mobility, visibilidad y propiedades de los nodos no provoquen la desaparición injustificada del cielo ni de la representación gráfica.

15. Separar la validez del entorno visual de las revisiones espaciales, los datos de iluminación construida y las capturas de reflexión.

16. Garantizar que la invalidación de un horneado no implique necesariamente la invalidación de la textura ambiental activa.

17. Preservar los últimos recursos gráficos válidos durante la preparación y publicación de sus sustitutos, siempre que continúen siendo compatibles con el estado actual de la escena.

18. Garantizar la integridad gráfica durante Build Lighting, Build Environment, Build All y sus correspondientes operaciones de cancelación.

19. Impedir que trabajos asíncronos obsoletos sustituyan resultados correspondientes a revisiones posteriores.

20. Preservar los contratos de iluminación Static, Stationary y Movable.

21. Garantizar que la activación, desactivación, modificación y eliminación de luces no provoquen reconstrucciones completas del sistema gráfico cuando una actualización parcial resulte suficiente.

## 4. Autoridad de SkyMap y materiales ambientales

22. Establecer Material como única autoridad de configuración gráfica ambiental consumida por SkyMap.

23. Retirar la opción Direct asset del Inspector de SkyMap y eliminar las rutas alternativas de asignación directa de imágenes que contradigan el modelo unificado de materiales.

24. Mantener un único tipo de recurso Material gráfico, independientemente del shader seleccionado.

25. Establecer Skybox como familia de shaders dentro del selector Shader del Material Inspector.

26. Garantizar que SkyMap consuma exclusivamente materiales con shaders ambientales compatibles.

27. Mantener Shader como autoridad de definición del comportamiento gráfico y Material como autoridad de los valores y referencias particulares.

28. Eliminar del Inspector de SkyMap los controles correspondientes a responsabilidades del importador de texturas y del material.

29. Garantizar la asignación, sustitución, desasignación, Drag & Drop, persistencia y Undo/Redo de materiales ambientales.

30. No introducir otro sistema de materiales, recursos ambientales paralelos ni mecanismos de compatibilidad histórica injustificados.

## 5. Texture Importer

31. Consolidar Texture Importer como autoridad de importación e interpretación general de imágenes, independientemente de su utilización posterior.

32. Eliminar la obligación de convertir una imagen en Cube para utilizarla mediante un shader ambiental compatible con texturas 2D.

33. Mantener Texture Type y Texture Shape como propiedades independientes, conforme al modelo documentado por Unity.

34. Conservar Cube como una representación legítima de textura cuando corresponda, sin convertirla en un requisito universal para materiales Skybox.

35. Permitir que imágenes PNG, JPG, HDR, EXR y demás formatos efectivamente soportados puedan utilizarse mediante los shaders compatibles correspondientes.

36. Trasladar las decisiones de proyección e interpretación ambiental a las propiedades definidas por el shader y configuradas mediante el material cuando corresponda.

37. Auditar e integrar las configuraciones pendientes del Texture Inspector ratificadas en CORR-004, evitando propiedades sin consumidores efectivos.

38. Preservar el archivo de imagen original y su identidad, independientemente de las configuraciones de importación y utilización.

39. Garantizar que las configuraciones Apply y Revert tengan un comportamiento efectivo, persistente y coherente con Undo/Redo.

40. No introducir nuevos tipos de recursos, importadores paralelos ni controles decorativos.

## 6. Resolución visual e iluminación ambiental

41. Investigar y corregir la pérdida de nitidez de los materiales ambientales provocada por la utilización de representaciones destinadas al transporte lumínico como fondo visual.

42. Diferenciar la resolución requerida para la representación del cielo de la resolución necesaria para iluminación ambiental, reflexiones y demás cálculos ópticos.

43. Preservar la calidad visual de la textura ambiental conforme a su configuración de importación y a las capacidades del Renderer.

44. No aplicar reducciones arbitrarias de resolución visual debido a restricciones correspondientes exclusivamente a los cálculos de iluminación.

45. Mantener Century Radiance como autoridad única de iluminación, sombras, transporte lumínico y composición óptica.

46. Cualquier extensión incompatible del contrato ambiental de Radiance deberá justificarse mediante evidencia y someterse previamente a ratificación mediante un Amendment específico.

## 7. Calidad editorial y experiencia de usuario

47. Adoptar la documentación oficial de Unity 5 y las referencias complementarias ya establecidas como criterios técnicos, funcionales y editoriales obligatorios para Texture Inspector y Material Inspector.

48. Conservar Unreal Engine 4.1 como referencia arquitectónica primaria de Century Engine.

49. Corregir la organización de los inspectores intervenidos, eliminando encabezados redundantes, propiedades internas innecesarias, controles duplicados y espacios injustificados.

50. Garantizar que cada propiedad aparezca exclusivamente en el contexto editorial correspondiente a su responsabilidad.

51. Mantener una presentación compacta, profesional y coherente entre los recursos de Project y los nodos consumidores.

52. Reutilizar los componentes editoriales existentes. No desarrollar interfaces paralelas para resolver necesidades que correspondan a mecanismos ya disponibles.

53. Acreditar la fidelidad funcional y editorial mediante evidencias comparables con las referencias proporcionadas.

## 8. Robustez de pruebas y runners

54. Corregir la preparación del runner `radiance-integration`, garantizando que las dependencias compiladas requeridas por sus pruebas se preparen mediante los procedimientos existentes.

55. No incluir archivos compilados, builds ni dependencias instaladas dentro del SOURCE_BASELINE para resolver deficiencias de preparación de QA.

56. Descomponer las aserciones compuestas cuando resulte necesario para identificar con precisión la condición que provoca un fallo, conservando íntegramente sus exigencias funcionales.

57. Investigar el fallo de Shadow Manager registrado en `radiance-integration-electron` y acreditar su resolución mediante pruebas reales.

58. Incorporar comprobaciones que detecten operaciones inválidas sobre recursos pertenecientes a generaciones GPU anteriores.

59. Reproducir mediante pruebas de integración las operaciones observadas en el vídeo y las capturas proporcionadas:

   - Modificación de transformaciones de nodos.
   - Cambios de Mobility.
   - Activación y desactivación de luces.
   - Construcción de iluminación.
   - Cancelación de construcciones.
   - Asignación y sustitución de materiales ambientales.
   - Utilización de imágenes 2D mediante shaders Skybox compatibles.
   - Conservación del cielo durante modificaciones geométricas.
   - Pérdida y recuperación controlada del contexto WebGL2.
   - Entrada y salida de Play Mode.

60. Garantizar que los runners utilicen condiciones verificables de disponibilidad, ejecución, publicación y finalización.

61. Conservar evidencias de las generaciones GPU, revisiones de escena, recursos residentes, errores WebGL y resultados gráficos.

62. No introducir esperas arbitrarias, reintentos que oculten defectos, aserciones debilitadas ni código artificial para obtener PASS.

63. Mantener las comprobaciones históricas vigentes y acreditar la ausencia de regresiones en los componentes intervenidos.

## 9. Arquitectura y restricciones

64. Mantener Renderer como autoridad de ejecución gráfica y del contexto WebGL2.

65. Mantener Century Radiance como autoridad única de iluminación y composición óptica.

66. Mantener SceneGraph como autoridad del estado, jerarquía y transformaciones de los nodos.

67. Mantener Texture Importer, Shader y Material dentro de sus respectivas responsabilidades.

68. Autorizar las correcciones necesarias en los mecanismos de integración del host.

69. Conservar el cierre excepcional de Century Engine S05 y Century Radiance S09 conforme a CR-CA-030.

70. No modificar internamente Century Radiance sin una autorización contractual específica cuando corresponda.

71. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.

72. No incorporar dependencias nuevas, abstracciones injustificadas, sistemas experimentales ni refactorizaciones ajenas al alcance.

73. Evaluar los costes de CPU, GPU, RAM, VRAM, asignaciones y ciclos de vida considerando el hardware objetivo Intel Pentium Silver N5030, Intel UHD Graphics 605 y 4 GB de RAM.

74. No acreditar optimizaciones sin benchmarks comparables.

## 10. Entregables y criterios de aceptación

75. Registrar y actualizar los contratos, dependencias, Gate y Ledger antes de iniciar las modificaciones correspondientes, conforme al orden documental establecido.

76. Acreditar los resultados mediante pruebas automatizadas, compilación del Editor y Runtime, QA Electron, QA WebGL2 y QA funcional.

77. Validar el comportamiento gráfico mediante SwiftShader e Intel UHD Graphics 605, diferenciando los resultados de cada dispositivo.

78. Exigir ausencia de errores WebGL atribuibles a los componentes intervenidos y cero advertencias propias.

79. Garantizar que las operaciones editoriales ordinarias no provoquen pérdidas injustificadas del cielo, materiales, sombras ni estado gráfico.

80. Actualizar el Ledger de seis hojas: ROADMAP, BACKLOG, DEPENDENCIES, GATES, EVIDENCE y TRACEABILITY.

81. Entregar CHANGE ZIP, SOURCE_BASELINE y SHA-256, conservando archivos, contratos, evidencias e historial.

82. Separar expresamente los estados Implementado, Test PASS, Compilado, QA local PASS, Aprobado y Cerrado.

83. No declarar completado ningún requisito cuya implementación o validación permanezca pendiente.

84. Cualquier impedimento técnico, conflicto contractual o desviación del alcance deberá declararse y someterse a ratificación.

## 11. Continuidad del desarrollo

Ratifico que la simplificación del catálogo de luces, la rotación efectiva de SkyMap, su sincronización opcional con Directional Light, la incorporación pendiente de Physics Material, la corrección de View Modes y la segunda limpieza general conservan sus respectivas obligaciones y no quedan autorizadas mediante este Gate.

Ratifico que no se trasladarán unilateralmente requisitos obligatorios a futuras intervenciones ni se utilizarán nuevos Gates para sustituir obligaciones pendientes.

Ratifico que la prioridad de Century Engine consiste en estabilizar, consolidar y terminar las capacidades existentes antes de continuar ampliando el motor.

El objetivo no es acumular funcionalidades, sino disponer de una herramienta profesional, coherente, estable y efectivamente utilizable para la producción de videojuegos.

Listo. CENTURY-ENGINE-RENDER-STABILITY-S01-G001-CORR-001-GPU-LIFECYCLE-AND-ENVIRONMENT-AUTHORITY autoriza comenzar