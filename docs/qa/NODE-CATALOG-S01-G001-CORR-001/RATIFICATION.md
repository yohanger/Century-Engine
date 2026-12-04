Ratifico `CENTURY_NODE_CATALOG_S01_G001_SOURCE_BASELINE.zip`, compuesto por 6.895 archivos, como SOURCE_BASELINE vigente de Century Engine.

Ratifico los resultados del QA local, reconociendo las 250 pruebas PASS, los 18 fallos de aserción históricos, el fallo de inicialización del fixture de cámaras y las seis suites aprobadas de las ocho ejecutadas.

Ratifico la continuidad del Gate de Catálogo de Nodos mediante una intervención correctiva integral de estabilidad, preservando las implementaciones anteriores y las obligaciones contractuales vigentes.

## I. Recuperación y apertura de proyectos

1. Se investigará y resolverá la causa que impide abrir el proyecto The Room debido a la excepción `No lightmap surfaces`.

2. Se utilizará el archivo original `project.lfproj` proporcionado como evidencia y fixture de reproducción, preservando íntegramente su contenido.

3. Century Engine deberá permitir crear, abrir, editar, guardar y ejecutar proyectos sin exigir la presencia de luces, SkyMap, Sky Light, geometría estática, superficies elegibles para lightmaps ni recursos de iluminación precalculada.

4. Century Radiance no constituirá una dependencia obligatoria para acceder a los datos de autoría de una escena cuando sus servicios ópticos no sean necesarios o sus recursos derivados no estén disponibles.

5. La ausencia de superficies elegibles para lightmaps constituirá una condición válida de la escena y no un error fatal de apertura.

6. Los lightmaps, atlas, capturas de reflexión y demás recursos derivados deberán validar su correspondencia con el estado actual de la escena antes de restaurarse.

7. Los recursos derivados obsoletos, incompatibles, incompletos o dañados deberán invalidarse de manera segura, permitiendo continuar la edición cuando los datos esenciales del proyecto sean válidos.

8. Se garantizará la liberación de los recursos GPU asociados a restauraciones fallidas, evitando fugas de memoria, referencias obsoletas y estados parcialmente inicializados.

9. No se modificarán automáticamente la movilidad, jerarquía, transformaciones, materiales, luces, geometría ni demás datos de autoría para satisfacer los requisitos de Radiance.

10. No se eliminarán automáticamente los datos originales ni los recursos almacenados como mecanismo de recuperación.

11. Se distinguirán los errores recuperables de recursos derivados, las dependencias ausentes, los recursos esenciales no disponibles y la corrupción efectiva de los datos del proyecto.

12. Los errores deberán proporcionar información específica sobre su origen, evitando mensajes genéricos que impidan identificar la incidencia.

13. Cuando un error esencial impida continuar de manera segura, el Editor deberá preservar los datos originales y ofrecer los mecanismos de recuperación existentes.

14. Se conservará Century Radiance como autoridad tecnológica de iluminación y reflexiones, sin introducir otro sistema óptico ni eliminar indiscriminadamente sus validaciones.

## II. Corrección integral del Prefab FPS

15. Se investigará y resolverá la altura excesiva de la cámara del Prefab FPS productivo de Century Engine.

16. Ratifico que la modificación manual de la posición de cámara presente en The Room fue realizada para compensar la incidencia original y no constituye su causa.

17. Se auditarán conjuntamente el origen del CharacterBody3D, las dimensiones y desplazamientos de CollisionShape3D, la representación física de Jolt, las transformaciones heredadas y la posición efectiva de Camera3D.

18. Se reconciliará la configuración inicial de la cámara con la altura de los ojos definida por los scripts productivos del jugador.

19. Se garantizará que el Prefab FPS pueda colocarse sobre una superficie y comenzar Play Mode con una altura natural y coherente respecto al suelo.

20. Se comprobará que no existan desplazamientos acumulados o duplicados entre el nodo raíz, el cuerpo físico, la cápsula y la cámara.

21. Se validarán las transiciones entre posición normal, agachado y recuperación de la altura original.

22. Se preservarán el movimiento, salto, gravedad, colisiones, interacción, InputMap y control de cámara del Prefab existente.

23. No se creará otro Prefab FPS ni se introducirán sistemas paralelos de movimiento, física o control de cámara.

24. La corrección deberá aplicarse a la plantilla productiva y sus mecanismos de inicialización, preservando las modificaciones intencionales realizadas por el usuario en instancias existentes.

## III. Estabilidad y limpieza de consola

25. Se retirará de la salida ordinaria el diagnóstico informativo `[Century/Docking] window-position` correspondiente a operaciones satisfactorias.

26. Se conservarán los diagnósticos necesarios para identificar errores efectivos de posicionamiento, desacoplamiento, restauración y gestión de ventanas.

27. Se investigará y resolverá la causa de las advertencias X4122 generadas durante la compilación de shaders, identificando las operaciones y subsistemas responsables.

28. No se considerará resuelta una advertencia gráfica mediante filtros de consola, supresión de mensajes o modificaciones numéricas que comprometan el resultado visual.

29. Se retomará la obligación contractual pendiente relativa a Content Security Policy, investigando el uso de `unsafe-eval` y las necesidades reales de ejecución del Editor y Runtime.

30. La resolución de CSP deberá preservar la funcionalidad de JavaScript, Code y los sistemas productivos de Century, sin debilitar sus mecanismos de seguridad ni ocultar advertencias.

31. Se revisarán los errores y advertencias propios relacionados directamente con las responsabilidades de esta intervención.

## IV. Reconciliación del QA histórico

32. Se investigarán y reconciliarán los tres fallos históricos de docking y los quince fallos de selección jerárquica identificados durante el QA de Catálogo.

33. Se resolverá el fallo de inicialización del fixture de cámaras correspondiente a `THREE.Vector3 is not a constructor`.

34. Se distinguirán las regresiones productivas de las incompatibilidades de fixtures, dependencias ausentes y aserciones obsoletas.

35. Se reutilizarán los componentes productivos y las dependencias reales del motor, evitando simulaciones incompletas que impidan acreditar el comportamiento efectivo.

36. No se eliminarán pruebas, debilitarán aserciones ni introducirán modificaciones artificiales en el código productivo para conseguir resultados satisfactorios.

## V. Requisitos de Century Engine

Ratifico los siguientes requisitos para la intervención correctiva:

- R01 — Recuperación funcional de la apertura de The Room.
- R02 — Independencia de luces y recursos ópticos opcionales.
- R03 — Validación e invalidación segura de lightmaps y recursos derivados.
- R04 — Recuperación controlada ante recursos y dependencias ausentes.
- R05 — Preservación de los datos originales del proyecto.
- R06 — Corrección de la altura efectiva del Prefab FPS.
- R07 — Reconciliación de CharacterBody3D, cápsula, cámara y scripts.
- R08 — Preservación de las modificaciones intencionales de instancias existentes.
- R09 — Retirada de diagnósticos informativos innecesarios de docking.
- R10 — Resolución de las advertencias X4122.
- R11 — Reconciliación de CSP bajo su autoridad contractual original.
- R12 — Reconciliación de las regresiones históricas de docking.
- R13 — Reconciliación de las regresiones de selección jerárquica.
- R14 — Recuperación del QA funcional de cámaras.
- R15 — QA de apertura, guardado, reapertura y Play Mode.
- R16 — Preservación de Catálogo, Code y Scripting.
- R17 — Actualización contractual, documental y del Ledger operativo.

## VI. QA y criterios de aceptación de Century

37. Se reproducirá la incidencia de The Room antes de aplicar su corrección y se conservará evidencia de su apertura posterior mediante el Editor real.

38. Se comprobará la apertura, guardado y reapertura de escenas vacías, escenas sin luces, escenas dinámicas y escenas con recursos ópticos obsoletos.

39. Se verificará que Build Lighting y Build All gestionen correctamente las escenas sin superficies elegibles, sin bloquear el Editor ni producir resultados ficticios.

40. Se comprobará que los recursos de iluminación válidos continúen funcionando correctamente después de implementar los mecanismos de recuperación.

41. Se verificará mediante Electron la posición efectiva de la cámara del Prefab FPS respecto al suelo, utilizando Jolt, los scripts productivos y entrada real.

42. Se ejecutarán regresiones de movimiento, cámara, colisiones, agachado, interacción, selección jerárquica, docking y transiciones Edit Mode y Play Mode.

43. Se comprobará que las correcciones no alteren los datos de autoría del proyecto ni introduzcan regresiones de persistencia.

44. Se reutilizarán `qa-suites.json` y `npm run test:suite`, incorporando un perfil específico para la corrección y sus dependencias.

45. Se conservarán las evidencias vigentes, evitando ejecuciones y compilaciones redundantes.

46. Toda incidencia de entorno, fallo funcional o verificación pendiente deberá quedar expresamente identificada.

## VII. Amendment independiente de TriangHor

Ratifico `TH-CA-002-MOBILITY-INDEPENDENT-GEOMETRY-OPTIMIZATION` conforme a las siguientes disposiciones:

47. TriangHor conservará su condición de biblioteca independiente y agnóstica respecto a Century Engine, renderizadores, sistemas físicos y autoridades de movilidad.

48. La optimización de triángulos no dependerá de que un objeto esté clasificado como Static, Stationary o Movable.

49. Se distinguirán expresamente la movilidad del objeto, sus transformaciones espaciales, las modificaciones geométricas y los cambios topológicos.

50. Las transformaciones de posición, rotación y escala del objeto no deberán provocar reconstrucciones innecesarias de la geometría optimizada cuando el resultado local siga siendo válido para los criterios de calidad establecidos.

51. Se auditará el dominio geométrico actual de TriangHor, incluyendo su orientación a campos de alturas y terrenos.

52. Se ampliarán, cuando corresponda, sus capacidades para procesar geometrías arbitrarias, conservando las operaciones productivas existentes y evitando sistemas de simplificación paralelos.

53. Las geometrías deformables deberán tratarse conforme a sus restricciones topológicas, atributos y mecanismos de invalidación, sin presentar como compatible una capacidad que no haya sido implementada y verificada.

54. Se preservarán la integridad geométrica, los límites topológicos, los atributos necesarios y la calidad visual dentro de los criterios de simplificación establecidos.

55. Se reutilizarán los mecanismos existentes de procesamiento incremental y Worker cuando resulten compatibles con el dominio geométrico ampliado.

56. Se evaluarán la reducción efectiva de triángulos, calidad geométrica, tiempos de procesamiento, consumo de RAM, asignaciones y escalabilidad mediante benchmarks comparables.

57. La intervención se realizará exclusivamente sobre el proyecto independiente TriangHor y sus contratos.

58. No se modificará Century Engine, su copia vendorizada de TriangHor, sus adaptadores, sus consumidores ni sus contratos de integración durante esta intervención.

59. Cualquier integración futura de la biblioteca actualizada en Century requerirá su propia autorización contractual.

60. La implementación de TriangHor permanecerá bloqueada hasta disponer de su SOURCE_BASELINE independiente completo, incluyendo código fuente, contratos, pruebas, benchmarks e historial correspondiente, y verificar su integridad.

## VIII. Entregables y continuidad

61. Se actualizarán los contratos, documentación, trazabilidad, Roadmap y Ledger correspondientes antes de proceder con las modificaciones autorizadas.

62. Century Engine y TriangHor mantendrán entregables, evidencias y autoridades independientes.

63. Se entregarán los respectivos CHANGE ZIP, SOURCE_BASELINE, inventarios, SHA-256, Ledgers y evidencias completas de QA, preservando los archivos e historial existentes.

64. No se introducirán nuevas dependencias, migraciones injustificadas, sistemas paralelos ni refactorizaciones ajenas a los respectivos alcances.

65. Cada intervención deberá ejecutarse integralmente mediante su propio Gate, sin subdivisiones ni entregas parciales planificadas.

66. Se preservarán las obligaciones residuales de Scripting conforme a CA-003, evitando considerarlas satisfechas por omisión.

67. Viewport View Modes y la segunda consolidación general permanecerán en Queue hasta la aprobación y cierre de la corrección de Century.

Ratifico la recuperación funcional de The Room como prioridad inmediata, seguida de la corrección del Prefab FPS, la estabilidad del Editor, la limpieza de consola y la reconciliación del QA.

**Listo. CENTURY-ENGINE-NODE-CATALOG-S01-G001-CORR-001-PROJECT-RECOVERY-AND-EDITOR-STABILITY autoriza comenzar**

Ratifico la intervención independiente de TriangHor, condicionando expresamente su ejecución a la disponibilidad, verificación y ratificación de su SOURCE_BASELINE completo.

**Listo. TRIANGHOR-S08-G001-MOBILITY-INDEPENDENT-GEOMETRY-OPTIMIZATION autoriza comenzar**