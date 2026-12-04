# Ratificación de cierre excepcional de Materiales y apertura de Typed Node API

Ratificación del usuario de 01/12/2026. Se conserva la enumeración íntegra de sus disposiciones.

## I. Cierre de Materiales CORR-004

1. Ratifico la aprobación funcional y editorial de `CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION`.
2. Reconozco las evidencias satisfactorias del último QA local:
   - Compilación Editor y Runtime: PASS.
   - Suites consolidadas: 13/14 PASS.
   - Material Inspector: 30/30 PASS.
   - Asset Inspector: 56/56 PASS.
   - Model Material Inspector: 16/16 PASS.
   - Shader Graph: 16/16 PASS.
   - Jolt WASM real: 14/14 PASS.
   - Regresiones de carreteras: 25/25 PASS.
3. Reconozco que la última ejecución de VFX obtuvo 155 PASS y una incidencia ENVIRONMENT durante la navegación inicial de Electron, conservando las evidencias satisfactorias anteriores.
4. Ratifico el Amendment `CE-MATERIALS-CA-001-EXCEPTIONAL-CLOSURE-AND-ROADMAP-CONTINUITY`, limitado a permitir el cierre excepcional de CORR-004 y la continuidad del Roadmap.
5. Mantengo vigentes R01–R18, las 88 disposiciones originales, las 148 disposiciones complementarias, las 78 disposiciones de consolidación final y los Amendments correspondientes.
6. Autorizo conservar vinculadas al Gate original las obligaciones todavía no acreditadas:
   - Última ejecución completa de VFX Electron.
   - Drag & Drop entre ventanas nativas.
   - Paridad integral entre Editor, Play y Runtime exportado.
   - Diagnóstico definitivo de X4122.
   - Mediciones comparativas de rendimiento.
   - Cobertura contractual restante y formatos condicionados al soporte efectivo.
7. No declarar satisfechas dichas obligaciones ni trasladarlas unilateralmente a otros Gates.
8. Incorporar el último QA al SOURCE_BASELINE y actualizar la matriz contractual y el Ledger operativo.
9. Verificar la correspondencia de las fuentes locales mediante el inventario y la huella de QA disponibles.
10. Registrar CORR-004 como CERRADO EXCEPCIONALMENTE, sin modificar fuentes productivas durante su cierre documental.

## II. Autoridad de Typed Node API

11. Ratifico la continuidad de `CE-SCRIPTING-CA-001-TYPED-NODE-API-AND-INTELLISENSE-AUTHORITY`.
12. Mantengo íntegramente los requisitos 80–101 de `CE-CONSOLIDACION-FUNCIONAL-DECLARACION`.
13. Establecer el SOURCE_BASELINE resultante del cierre de Materiales como autoridad de partida.
14. Auditar todos los tipos de nodos registrados, sus contratos, implementación, capacidades públicas y consumidores.
15. Mantener JavaScript como lenguaje de scripting de Century Engine.
16. No imponer TypeScript al desarrollador de videojuegos.

## III. Arquitectura de la API pública

17. Mantener NodeHandle como interfaz común.
18. Definir interfaces especializadas para todos los tipos de nodos nativos.
19. Representar correctamente las capacidades comunes, heredadas y específicas.
20. Mantener una única autoridad para los tipos, sus propiedades, métodos, eventos, parámetros y documentación.
21. Garantizar que cada capacidad anunciada exista realmente en el Runtime.
22. Completar las capacidades públicas necesarias conforme al contrato de cada nodo.
23. No exponer directamente objetos internos de Three.js, Jolt ni otras dependencias como sustituto de la API pública.
24. Preservar la identidad, ciclo de vida, referencias y validez de los handles.
25. No crear jerarquías artificiales entre nodos que no compartan capacidades reales.
26. No reintroducir Player como autoridad global de gameplay.

## IV. Resolución contextual

27. Garantizar que `game.node()` permita determinar el tipo específico cuando la referencia sea inequívoca.
28. Contemplar ID, nombre y rutas admitidas por la API vigente.
29. Extender la resolución contextual a las demás operaciones de obtención de nodos.
30. Contemplar variables, asignaciones, parámetros, retornos, referencias dinámicas y nodos instanciados mediante Prefabs.
31. Garantizar el tratamiento correcto de referencias ambiguas, nombres duplicados, nodos inexistentes y handles invalidados.
32. No inferir tipos específicos sin información suficiente.
33. Utilizar interfaces comunes, tipos unión o retornos opcionales cuando corresponda.
34. Actualizar la información contextual al crear, eliminar, renombrar o modificar nodos y al cambiar de escena.
35. Preservar la semántica efectiva de búsqueda de nodos del Runtime.

## V. IntelliSense

36. Reutilizar el sistema de inteligencia de código existente.
37. Mantener paridad entre Code y la extensión de VS Code.
38. Generar las declaraciones y documentación derivada desde una única autoridad.
39. Proporcionar autocompletado contextual de propiedades y métodos.
40. Proporcionar documentación, firmas, parámetros y tipos de retorno.
41. Garantizar navegación hacia las declaraciones correspondientes.
42. Proporcionar diagnósticos coherentes con las capacidades efectivas del nodo.
43. Preservar la edición de JavaScript, los decoradores editables y el Inspector de scripts.
44. No crear otro analizador, editor, lenguaje o sistema paralelo de scripting sin necesidad técnica acreditada.

## VI. Rendimiento y restricciones

45. Aplicar SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE.
46. Evitar recorridos completos del proyecto por cada pulsación.
47. Reutilizar los índices, registros y mecanismos de invalidación existentes.
48. Evaluar costes de inicialización, memoria, resolución de referencias y actualización contextual.
49. No introducir trabajo de inferencia editorial dentro del bucle de ejecución del juego.
50. Preservar la paridad entre Editor, Play y Runtime exportado.
51. No introducir dependencias injustificadas ni modificaciones ajenas al alcance.
52. No acreditar mejoras de rendimiento sin mediciones comparables.

## VII. QA integral

53. Elaborar un inventario completo de tipos nativos y capacidades públicas.
54. Verificar individualmente las interfaces de todos los tipos inventariados.
55. Ejecutar pruebas positivas y negativas de resolución contextual.
56. Verificar que IntelliSense no anuncie miembros incompatibles con el tipo del nodo.
57. Verificar referencias dinámicas, Prefabs, jerarquías, duplicados y cambios de escena.
58. Ejecutar las capacidades públicas sobre los componentes productivos del Runtime.
59. Acreditar la actualización contextual efectiva dentro de Code y VS Code.
60. Preservar las regresiones aplicables de Gameplay, scripting, eventos, señales y decoradores editables.
61. Verificar compilación, ejecución y exportación.
62. Incorporar las pruebas al runner consolidado existente.
63. Mantener cero advertencias propias y no debilitar pruebas para obtener PASS.

## VIII. Entregables y aceptación

64. Actualizar documentación y Ledger antes de implementar.
65. Conservar contratos, Amendments, fuentes, atribuciones e historial.
66. Entregar CHANGE ZIP, SOURCE_BASELINE, Ledger operativo de seis hojas, SHA-256, inventario y evidencias.
67. Diferenciar implementado, compilado, Test PASS, QA local PASS, aprobado y cerrado.
68. No iniciar Viewport View Modes ni la segunda consolidación general antes del cierre correspondiente.

Ratifico el cierre excepcional de Materiales CORR-004, conservando expresamente sus obligaciones pendientes.

Ratifico el alcance integral de Typed Node API y Contextual IntelliSense conforme a las disposiciones declaradas.

Listo. CENTURY-ENGINE-SCRIPTING-S01-G001-TYPED-NODE-API-AND-CONTEXTUAL-INTELLISENSE autoriza comenzar
