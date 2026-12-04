Ratifico `CENTURY_SCRIPTING_S01_G001_CORR001_CA002_SOURCE_BASELINE.zip`, compuesto por 6.592 archivos, como SOURCE_BASELINE vigente de Century Engine.

Ratifico los resultados del QA local de Code, con 335 comprobaciones PASS, dos pruebas Electron aprobadas y las compilaciones de Editor y Runtime satisfactorias, reconociendo que las incidencias identificadas durante la validación manual impiden considerar culminada la intervención.

Ratifico la continuidad de `CE-SCRIPTING-CA-001-TYPED-NODE-API-AND-INTELLISENSE-AUTHORITY` y `CE-SCRIPTING-CA-002-INTERNAL-CODE-EDITOR-PRIORITY-AND-RUNTIME-BOUNDARY`, conservando íntegramente sus disposiciones, requisitos y obligaciones pendientes.

Ratifico la ampliación integral de CORR-001 conforme a las siguientes disposiciones:

### I. Estabilidad y experiencia editorial de Code

1. Se realizará una corrección integral de Code, abordando su arquitectura, comportamiento, presentación, mecanismos de escritura y experiencia de desarrollo.

2. La documentación contextual, las sugerencias de IntelliSense y la ayuda de parámetros deberán coordinar su posicionamiento, evitando superposiciones, obstrucciones, recortes e interferencias con la escritura.

3. Se garantizará el comportamiento correcto de estos elementos en ventanas acopladas, desacopladas, maximizadas y de dimensiones reducidas.

4. Se investigarán y resolverán las causas raíz de la desaparición, ocultación, sustitución o eliminación involuntaria de caracteres, independientemente del carácter introducido, su cantidad, velocidad de escritura o contexto sintáctico.

5. Se garantizará la integridad visual, documental y persistente del código, incluyendo secuencias repetitivas, comentarios, operadores, delimitadores, cadenas, caracteres especiales y escritura continua.

6. Se conservará CodeMirror como autoridad de las transacciones editoriales, sin sustituirlo, duplicar sus mecanismos ni introducir interceptaciones artificiales de teclado.

7. Se preservarán las correcciones anteriores relativas al cursor, selección, desplazamiento, Undo/Redo, persistencia, delimitadores y continuidad documental.

### II. IntelliSense semántico y contextual

8. IntelliSense deberá determinar el contexto semántico de cada expresión, argumento, asignación y acceso a miembros, utilizando las firmas y tipos de la API pública de Century.

9. Las sugerencias deberán corresponder al tipo esperado por el contexto, evitando presentar palabras reservadas, fragmentos, propiedades, métodos o referencias incompatibles como candidatos válidos.

10. Los parámetros que admitan referencias a nodos deberán presentar los nodos existentes compatibles, sus nombres, rutas, identificadores y variables correctamente tipadas.

11. Los parámetros que admitan tipos de nodos deberán obtener sus sugerencias directamente del catálogo nativo de Century, sin mantener catálogos paralelos.

12. Se aplicará el mismo principio a materiales, texturas, recursos de audio, escenas, Prefabs, animaciones, enumeraciones, señales y demás tipos de recursos o valores admitidos por la API.

13. Se garantizará la actualización contextual ante la creación, eliminación, renombrado, modificación, reasignación e instanciación de nodos y recursos.

14. Se completará la inferencia de tipos mediante variables, parámetros, retornos, asignaciones, jerarquías, propietarios, escenas anidadas, Prefabs y flujos dinámicos cuando exista evidencia suficiente para determinar sus tipos.

15. Las referencias ambiguas o dinámicas cuyo tipo no pueda determinarse deberán conservar un tipo seguro, sin generar especializaciones falsas.

### III. Culminación integral de Typed Node API

16. Se realizará una auditoría individual y exhaustiva de los 41 tipos de nodos nativos registrados en Century Engine.

17. Para cada nodo se identificarán sus capacidades productivas, propiedades, métodos, señales, recursos asociados, restricciones, mecanismos de actualización y responsabilidades dentro del Runtime.

18. Se implementarán las capacidades públicas específicas necesarias para controlar funcionalmente cada nodo mediante JavaScript, incluyendo aquellas que todavía no dispongan de una interfaz pública de scripting.

19. La intervención no se limitará a SkyMap, materiales, física, cámaras ni a ningún subconjunto de nodos. Su alcance comprenderá la totalidad del catálogo nativo.

20. Los nodos que admitan materiales deberán permitir su consulta, asignación y modificación mediante los mecanismos productivos correspondientes, respetando los recursos compartidos, slots, instancias, Shader Graph y autoridades de renderizado existentes.

21. Las propiedades y operaciones publicadas deberán producir efectos funcionales reales durante la ejecución, sin limitarse a modificar declaraciones de tipos, registros o datos desconectados de sus consumidores.

22. Se distinguirán expresamente las capacidades de gameplay de las operaciones exclusivamente editoriales, evitando publicar internamente mecanismos que no correspondan al Runtime.

23. Cada propiedad y método deberá disponer de tipos, parámetros, retornos, documentación, restricciones y comportamiento coherentes con su implementación.

24. Se conservará una única autoridad de capacidades públicas, garantizando la correspondencia entre los subsistemas productivos, Runtime, handles especializados, declaraciones, documentación e IntelliSense.

25. No se introducirán propiedades ficticias, métodos vacíos, señales sin emisores productivos, accesos indiscriminados a estructuras internas ni abstracciones innecesarias.

26. Se garantizará la invalidación correcta de referencias cuando los nodos sean destruidos, sustituidos, desactivados o pertenezcan a sesiones de ejecución finalizadas, conforme a sus contratos.

### IV. Runtime, arquitectura y rendimiento

27. Se mantendrá JavaScript como lenguaje de scripting de Century Engine.

28. Se conservará la arquitectura basada en nodos especializados y composición de comportamientos mediante múltiples scripts, sin introducir ECS ni sistemas paralelos.

29. Se garantizará la paridad funcional de scripting entre Play Mode y el videojuego exportado, sin incorporar Code, CodeMirror, IntelliSense, Inspector, VS Code ni otras herramientas exclusivamente editoriales al Runtime distribuido.

30. Se completará la investigación y resolución de las advertencias CSP, respetando las necesidades de ejecución y seguridad del motor, sin silenciar advertencias ni debilitar sus mecanismos.

31. Se evaluará y optimizará el rendimiento de Code y Typed Node API, incluyendo latencia de escritura, generación de sugerencias, resolución contextual, consumo de CPU y RAM, asignaciones, tamaño de declaraciones y escalabilidad.

32. Se evitarán recorridos innecesarios del proyecto por pulsación, procesamiento redundante por fotograma, duplicación de registros y regeneración injustificada de información contextual.

33. Se aplicarán los principios EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth, reutilizando las capacidades existentes y respetando las autoridades tecnológicas y contractuales de Century Engine.

### V. Requisitos adicionales

Ratifico la incorporación de los siguientes requisitos al Gate vigente:

- R28 — Posicionamiento coordinado de sugerencias, documentación y ayuda de parámetros.
- R29 — IntelliSense dirigido por el tipo esperado del argumento.
- R30 — Filtrado semántico de sugerencias incompatibles.
- R31 — Integración con el catálogo nativo y referencias reales del proyecto.
- R32 — Integridad visual, documental y persistente de todos los caracteres.
- R33 — Auditoría individual de las capacidades públicas de los 41 nodos.
- R34 — Implementación efectiva de propiedades, métodos y señales pendientes.
- R35 — Sincronización integral entre Runtime, declaraciones, documentación e IntelliSense.
- R36 — QA funcional de las capacidades específicas de cada nodo.
- R37 — QA de posicionamiento visual y escritura continua mediante Electron.

Estos requisitos complementan R01–R27, R80–R101 y las disposiciones previamente ratificadas, sin sustituir ni reducir sus obligaciones.

### VI. QA y criterios de aceptación

34. Se reutilizarán `qa-suites.json`, `npm run test:suite` y el perfil acumulado `scripting-typed-node`, ampliando su cobertura conforme al alcance integral de la intervención.

35. Se elaborará una matriz de trazabilidad de los 41 nodos que identifique cada capacidad pública, su implementación productiva, declaración, documentación y evidencia funcional.

36. Se ejecutarán pruebas unitarias, de integración, regresión, Electron, compilación, Runtime exportado y rendimiento, utilizando los componentes productivos del motor.

37. La validación de escritura deberá comprobar tanto el contenido documental como la representación visual de los caracteres. Las comprobaciones de texto almacenado no serán suficientes para acreditar su visibilidad.

38. La validación de IntelliSense deberá incluir contextos positivos y negativos, referencias compatibles e incompatibles, cambios dinámicos, navegación por teclado y posicionamiento efectivo de sus elementos visuales.

39. La validación de Typed Node API deberá comprobar los efectos reales de las operaciones sobre sus respectivos subsistemas. La existencia de una interfaz o declaración no constituirá evidencia suficiente de implementación funcional.

40. Se conservarán las evidencias vigentes y se repetirán únicamente las suites afectadas y sus dependencias durante el desarrollo, culminando con el QA integral correspondiente.

41. No se eliminarán pruebas, debilitarán aserciones, silenciarán errores ni introducirán mecanismos artificiales para obtener resultados satisfactorios.

42. Toda mejora de rendimiento deberá estar respaldada por benchmarks comparables. Toda incidencia de entorno deberá identificarse expresamente, sin presentarla como PASS.

### VII. Ejecución integral, entregables y cierre

43. Ratifico la ejecución de la totalidad del alcance mediante una única intervención integral dentro de CORR-001, sin subdivisiones, nuevos Gates ni entregas parciales planificadas.

44. La implementación deberá comprender tanto las nuevas correcciones como la totalidad de los requisitos activos pendientes de Scripting.

45. Si se requieren dependencias o archivos adicionales, deberán solicitarse específicamente, evitando sustituir tecnologías o abandonar requisitos por limitaciones subsanables del entorno.

46. VS Code externo permanecerá en Queue, conservando su implementación existente y las obligaciones aplazadas conforme a CA-002.

47. Se actualizarán los contratos, documentación, matriz de capacidades, trazabilidad y Ledger operativo de seis hojas.

48. Se entregará el CHANGE ZIP acumulado, SOURCE_BASELINE integral, Ledger, inventario, SHA-256 y evidencias completas de QA, preservando el historial y excluyendo builds, cachés y dependencias instaladas.

49. No se solicitará la aprobación ni el cierre de Scripting mientras existan requisitos activos pendientes de implementación o verificaciones obligatorias sin acreditar.

50. Viewport View Modes y la segunda consolidación general permanecerán en Queue hasta la culminación, aprobación y cierre formal de Scripting.

Ratifico que el objetivo de esta intervención es culminar Scripting como un sistema funcional, especializado, coherente y estable de Century Engine, y no únicamente corregir incidencias aisladas, ampliar declaraciones o conseguir resultados satisfactorios en pruebas insuficientes.

**Listo. CENTURY-ENGINE-SCRIPTING-S01-G001-CORR-001-INTEGRAL-QA-RECONCILIATION-AND-TYPED-API-COMPLETION autoriza comenzar**