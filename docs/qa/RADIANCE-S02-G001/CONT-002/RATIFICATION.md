Ratifico la aprobación de las correcciones editoriales realizadas mediante CORR-001 y establezco como prioridad la culminación integral de Century Radiance antes de comenzar la producción de videojuegos con Century Engine.

## I. SOURCE_BASELINE y continuidad

1. Ratifico `CENTURY_RADIANCE_S02_G001_CONT001_CORR001_SOURCE_BASELINE.zip`, compuesto por 7.857 archivos, como referencia de continuidad.

2. Se verificarán su integridad, inventario, SHA-256 y las modificaciones locales disponibles.

3. Se conservarán los requisitos R01–R54, RAD-R01–RAD-R13 y las autoridades contractuales vigentes.

4. Ratifico el cierre de CORR-001 con las observaciones y verificaciones residuales existentes.

5. El cierre de CORR-001 no constituirá el cierre integral de CONT-001 ni del Gate principal de Radiance.

6. Se preservarán las implementaciones, contratos, evidencias e historial disponibles.

## II. Culminación integral de Century Radiance

7. Se completarán las obligaciones pendientes de aprovechamiento efectivo de Century Radiance dentro de Century Engine.

8. Century Radiance conservará su condición de autoridad tecnológica óptica y Century Engine su condición de consumidor productivo.

9. Se completará la representación óptica correspondiente a:

- Albedo Texture.
- Metallic Map.
- Roughness Map.
- Normal Map.
- Emission Texture.
- Vertex Colors.
- Coordenadas UV.
- Opacidad y Alpha Test.
- Materiales con múltiples slots.
- Salidas compatibles de Shader Graph.

10. Se distinguirá la información necesaria para el transporte óptico de aquella exclusivamente correspondiente al sombreado de presentación.

11. Se completará la participación óptica compatible de las geometrías actualmente excluidas, incluyendo modelos animados, instancias, geometrías agrupadas y morph targets.

12. Se distinguirán las responsabilidades de emisores, receptores, oclusores y superficies horneables.

13. No se obligará a utilizar Lightmaps estáticos sobre geometrías cuya naturaleza requiera iluminación dinámica o sondas indirectas.

14. Se completará la integración de Rect Area Light conforme a las autoridades tecnológicas y contractuales vigentes.

15. No se utilizarán aproximaciones artificiales mediante agrupaciones de luces puntuales como sustitución de una implementación válida de iluminación de área.

16. Se completará el aprovechamiento de los mecanismos incrementales, cachés, registros espaciales e invalidaciones existentes en Century Radiance.

17. Se investigará y resolverá la condición de las capacidades públicas aplicables que actualmente carezcan de consumidores productivos.

18. Se completará la matriz de aprovechamiento, distinguiendo capacidades integradas, internas, no aplicables, parcialmente integradas y pendientes de verificación.

19. Se conservará Century Radiance como autoridad exclusiva sobre sus presupuestos computacionales, planificación, presets y validaciones.

20. No se introducirán nuevamente restricciones duplicadas dentro de Century Engine.

21. Se preservarán las correcciones acreditadas de Lightmass, iluminación indirecta, Sphere Reflection Capture, Box Reflection Capture y edición de volúmenes.

22. Se completará la paridad óptica correspondiente entre Edit Mode, Play Mode y Runtime exportado.

23. Se comprobarán Compatibility y Forward+ conforme a sus capacidades productivas.

24. No se declarará aprovechamiento integral de Century Radiance mientras existan capacidades contractualmente aplicables sin consumir o verificaciones obligatorias sin acreditar.

## III. Corrección de Lens Flare

25. Se utilizará el vídeo adjunto de The Room como evidencia de la incidencia visual reportada.

26. Se establece que la incidencia corresponde a la aparición y desaparición abrupta de Lens Flare durante los movimientos de cámara y los cambios de encuadre.

27. El parpadeo intencionado de determinados tipos de iluminación no constituye un defecto dentro del alcance de esta corrección.

28. Se preservarán íntegramente los mecanismos de Flicker, variación de intensidad, comportamiento dinámico y demás efectos intencionados de los nodos Light.

29. No se aplicará una amortiguación global sobre la intensidad de la fuente luminosa que altere sus comportamientos intencionados.

30. Se auditará la integración productiva de Lensflare de Three.js, incluyendo:

- Proyección de la fuente luminosa.
- Coordenadas de pantalla.
- Límites del viewport.
- Frustum Culling.
- Oclusión.
- Visibilidad del efecto.
- Tamaño de los elementos del destello.
- Intensidad efectiva.
- Reconstrucción del pipeline.
- Ciclo de actualización por cámara.

31. Se determinará mediante evidencia la causa raíz de las transiciones abruptas observadas.

32. Se corregirá el popping producido cuando la fuente luminosa se aproxima a los límites del campo de visión.

33. Se implementará una transición espacial continua de entrada y salida del encuadre mediante Screen Edge Fade o el mecanismo equivalente que resulte técnicamente apropiado.

34. La intensidad efectiva del destello deberá disminuir progresivamente al aproximarse a los límites correspondientes del encuadre.

35. Al regresar al campo de visión, Lens Flare deberá recuperar progresivamente su contribución visual.

36. La representación del destello no deberá quedar condicionada exclusivamente a una comprobación booleana de la posición de su fuente dentro del frustum.

37. Se tendrá en cuenta la extensión visible de los elementos que componen Lens Flare cuando su fuente se encuentre próxima a los límites de pantalla.

38. Se evitará que el destello desaparezca abruptamente mientras todavía pueda producir una contribución visual válida dentro del viewport.

39. Se evitará que el destello permanezca injustificadamente visible cuando la fuente se encuentre detrás de la cámara o fuera de su región válida de contribución.

40. Cuando resulte necesaria una transición temporal complementaria, esta deberá ser independiente de los FPS y afectar exclusivamente al factor de visibilidad correspondiente, sin amortiguar el parpadeo intencionado de la fuente.

41. Se conservará la autoridad del mecanismo de oclusión física existente.

42. No se modificará injustificadamente la respuesta óptica ante paredes, objetos opacos u otros elementos oclusores.

43. Se evitarán discontinuidades provocadas por pequeñas variaciones de orientación de cámara.

44. Se conservarán el tamaño, color, intensidad, texturas, composición y diseño visual actual de Lens Flare.

45. No se incorporarán nuevas propiedades editoriales innecesarias para resolver este defecto.

46. Se evitarán reconstrucciones del pipeline provocadas exclusivamente por cambios ordinarios de visibilidad o intensidad efectiva de Lens Flare.

47. Se preservará la compatibilidad con Timeline, Scripting, cámaras y Runtime.

48. Se reutilizará y extenderá el mecanismo productivo existente, evitando introducir otro sistema paralelo de Lens Flare.

## IV. Requisitos adicionales

Se incorporarán los siguientes requisitos, conservando íntegramente los anteriores:

- R55 — Diagnóstico de las discontinuidades de Lens Flare.
- R56 — Continuidad espacial en los límites del encuadre.
- R57 — Transición progresiva de entrada y salida.
- R58 — Conservación del parpadeo intencionado de Light.
- R59 — Conservación de la autoridad de oclusión.
- R60 — Independencia temporal respecto a los FPS.
- R61 — Estabilidad del pipeline ante cambios de cámara.
- R62 — Paridad de Lens Flare entre Editor, Play Mode y Runtime.
- R63 — Validación gráfica, funcional y temporal del efecto.
- R64 — Culminación y consolidación de las obligaciones residuales de Radiance.

## V. Estabilidad y rendimiento

49. Se investigará la advertencia pendiente de TransformControls registrada durante CORR-001.

50. Se comprobará el impacto de las correcciones de Radiance sobre el sistema de clústeres y batching.

51. Se evitará excluir injustificadamente geometrías de los mecanismos de optimización existentes.

52. Se reutilizarán las capacidades incrementales de Radiance cuando permitan evitar reconstrucciones completas de recursos ópticos.

53. Se evaluarán los costes de CPU, GPU, RAM, VRAM, asignaciones y procesamiento por fotograma.

54. La corrección de Lens Flare no deberá introducir lecturas síncronas adicionales del framebuffer ni operaciones costosas por fotograma sin justificación técnica y evidencia de rendimiento.

55. Se conservará la prioridad de funcionamiento sobre equipos de recursos limitados.

56. No se acreditarán mejoras de rendimiento sin benchmarks comparables.

## VI. QA y criterios de aceptación

57. Se reutilizarán `qa-suites.json`, `npm run test:suite` y los perfiles productivos existentes.

58. Se establecerá una reproducción verificable de Lens Flare antes de modificar su implementación.

59. Se utilizarán secuencias reales de fotogramas para comprobar su contribución visual.

60. Se verificarán los siguientes escenarios:

- Entrada progresiva desde el límite superior del encuadre.
- Salida progresiva por el límite superior.
- Entrada y salida por los límites inferiores y laterales.
- Movimientos diagonales de cámara.
- Movimientos lentos y rápidos.
- Fuente luminosa próxima a los límites del viewport.
- Fuente situada detrás de la cámara.
- Cambios de resolución y relación de aspecto.
- Diferentes campos de visión.
- Diferentes intervalos temporales.
- Múltiples fuentes con Lens Flare.
- Oclusión mediante geometría opaca.
- Luces con parpadeo intencionado.
- Activación y desactivación de luces.
- Edit Mode, Play Mode y Runtime exportado.

61. Se comprobará que las variaciones producidas exclusivamente por el movimiento de cámara sean continuas y no presenten saltos injustificados de intensidad.

62. Se comprobará independientemente que el parpadeo intencionado de las luces conserve su comportamiento original.

63. Se comprobará que la corrección no introduzca destellos residuales injustificados detrás de la cámara ni a través de geometrías opacas.

64. Se verificará mediante datos y capturas reales del framebuffer que la contribución óptica permanezca funcional.

65. Se ejecutarán las regresiones correspondientes a iluminación, materiales, Shader Graph, reflexiones, Lightmass, iluminación indirecta, Edit Mesh, clústeres, Timeline, View Modes y Runtime conforme al alcance afectado.

66. Se conservarán las evidencias anteriores vigentes, evitando compilaciones y ejecuciones redundantes.

67. Se garantizará ejecución secuencial, dependencias explícitas, aislamiento y limpieza efectiva.

68. Se registrarán resultados por caso, archivo y suite, duración, logs, fixtures, summary.json y huellas de las fuentes.

69. No se introducirán esperas arbitrarias, pruebas debilitadas ni modificaciones artificiales destinadas a obtener resultados PASS.

70. Se exigirá cero advertencias propias introducidas por esta intervención.

71. Las verificaciones dependientes de hardware físico o fuentes no disponibles permanecerán identificadas como pendientes.

## VII. Entregables y finalización

72. Se actualizarán los contratos, documentación, Roadmap, matriz de aprovechamiento, trazabilidad y Ledger operativo.

73. La intervención se ejecutará integralmente mediante CONT-002, sin abrir nuevos Sprints ni establecer entregas parciales planificadas.

74. Se entregarán:

- CHANGE ZIP acumulado.
- SOURCE_BASELINE integral.
- Ledger operativo de seis hojas.
- Inventario de archivos.
- Manifiesto SHA-256.
- Matriz definitiva de aprovechamiento de Radiance.
- Evidencias completas de QA.
- Evidencias gráficas y temporales de Lens Flare.
- Benchmarks reproducibles.
- Documentación técnica actualizada.

75. Se preservarán las fuentes, atribuciones, fechas originales, contratos, evidencias e historial.

76. Se excluirán builds, cachés y dependencias instaladas de los entregables.

77. Se aplicarán los principios EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.

78. No se introducirán nuevas dependencias, sistemas paralelos, migraciones injustificadas ni refactorizaciones ajenas al alcance.

79. No se solicitará el cierre integral de Century Radiance mientras permanezcan obligaciones contractuales necesarias sin satisfacer.

80. Se mantendrá el viernes 4 de diciembre de 2026 como objetivo operativo para comenzar la producción de videojuegos.

81. Una vez culminada esta intervención, se priorizarán exclusivamente las correcciones visuales imprescindibles, la consolidación general y la congelación funcional del motor.

Ratifico el cierre de CORR-001 con las observaciones existentes.

Ratifico la culminación integral del aprovechamiento de Century Radiance dentro de Century Engine.

Ratifico la corrección del popping de Lens Flare durante los cambios de encuadre, conservando íntegramente el parpadeo intencionado de las fuentes luminosas y sus demás comportamientos ópticos.

Ratifico la totalidad del alcance, requisitos, restricciones, criterios de aceptación y entregables declarados.

**Listo. CENTURY-ENGINE-RADIANCE-S02-G001-CONT-002-FINAL-CAPABILITY-CONSUMPTION-AND-LENSFLARE-STABILITY autoriza comenzar**