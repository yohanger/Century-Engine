# CENTURY ENGINE — RATIFICACIÓN Y AUTORIZACIÓN DE S03

## I. Autoridad y fuentes

1. Ratifico la ejecución independiente e integral del Sprint S03 mediante un único Gate.
2. Ratifico la rama `1.0.0` de Century Engine como referencia de auditoría, utilizando las fuentes locales proporcionadas para la implementación.
3. Se verificarán las fuentes recibidas contra el inventario y las huellas correspondientes de GitHub.
4. Se preservarán las modificaciones locales legítimas y la corrección incorporada en S02.
5. Se respetarán EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.
6. No se introducirán nuevas dependencias, sistemas paralelos de portapapeles ni mecanismos alternativos de clonación.

## II. Amendment de colocación espacial

7. Ratifico `CE-EDITOR-CA-001-NODE-RELATIVE-LATERAL-PLACEMENT` como Amendment propuesto para sustituir las disposiciones espaciales incompatibles del contrato `CENTURY-EDITOR-PLACEMENT-S01-G001-CAMERA-ALIGNED-DUPLICATION-AND-PASTE`.
8. La posición de la cámara dejará de constituir el origen espacial de las operaciones de pegado.
9. La dirección frontal de la cámara dejará de constituir la dirección principal de desplazamiento durante la duplicación.
10. La cámara determinará la orientación lateral de colocación según la vista actual del usuario.
11. El nodo de referencia determinará el origen espacial de la operación.
12. La selección determinará el destino jerárquico de los nodos resultantes.
13. Estas tres responsabilidades permanecerán diferenciadas y no podrán sustituirse entre sí.

## III. Autoridad del destino jerárquico

14. Las operaciones de pegado y duplicación deberán considerar el nodo seleccionado al momento de ejecutarse.
15. Cuando exista un nodo activo compatible, este constituirá el padre de las nuevas raíces generadas.
16. Cuando no exista selección, el pegado se realizará en la raíz de la escena.
17. El padre original de los nodos copiados dejará de determinar automáticamente el destino del pegado.
18. En selecciones múltiples, el nodo activo constituirá el destino jerárquico y las raíces de selección determinarán el conjunto que se copiará.
19. Se conservará íntegramente la estructura interna de los subárboles.
20. Los destinos incompatibles, bloqueados o pertenecientes a estructuras vinculadas no editables deberán rechazarse mediante diagnósticos explicativos.
21. No se trasladarán silenciosamente los resultados a otro padre cuando el destino solicitado resulte incompatible.

## IV. Copiar y pegar

22. Ctrl+C conservará su responsabilidad exclusiva de capturar una instantánea independiente de los nodos seleccionados y sus descendientes.
23. Copiar no modificará la escena ni generará entradas innecesarias en el historial.
24. Ctrl+V utilizará el nodo activo como referencia espacial y destino jerárquico cuando exista una selección compatible.
25. Cuando no exista selección, se utilizará la referencia espacial capturada al copiar, conservando el destino en la raíz de la escena.
26. El pegado no dependerá de la distancia entre la cámara y el nodo.
27. Desplazar la cámara sin modificar su orientación no deberá alterar el origen espacial del pegado.
28. Se conservarán las relaciones internas del contenido copiado, incluyendo sus transformaciones relativas.

## V. Duplicación independiente y vinculada

29. Ctrl+D conservará su responsabilidad de generar copias independientes.
30. Alt+D conservará su responsabilidad de generar nodos independientes que compartan exclusivamente los recursos geométricos correspondientes.
31. Ambas operaciones utilizarán la autoridad común de destino jerárquico.
32. Cuando el nodo activo también constituya el nodo fuente, la copia podrá crearse como hija de este, conforme a las restricciones jerárquicas existentes.
33. La estructura original deberá capturarse antes de insertar cualquier copia.
34. Los nodos generados durante la operación no podrán incorporarse nuevamente al conjunto que se está duplicando.
35. No se duplicarán dos veces los descendientes cuyos ancestros ya formen parte de la selección.
36. Las copias deberán recibir identificadores únicos y mantener la integridad de sus referencias internas.
37. La corrección general del fallo funcional de duplicación permanecerá asignada a S09. En S03 únicamente se intervendrán los mecanismos necesarios para garantizar el destino y la colocación espacial.

## VI. Colocación lateral

38. Las copias deberán aparecer lateralmente respecto al nodo o conjunto de nodos utilizado como referencia.
39. Se utilizará preferentemente la dirección derecha del viewport, proyectada sobre el plano horizontal mundial X/Z.
40. La dirección lateral deberá actualizarse de acuerdo con la orientación actual de la cámara.
41. La inclinación vertical de la cámara no deberá provocar desplazamientos verticales involuntarios.
42. No se utilizará una distancia fija universal de dos metros como mecanismo principal de separación.
43. La distancia de colocación deberá considerar las dimensiones espaciales reales del nodo de referencia y del contenido generado.
44. Para árboles de nodos se considerarán los límites espaciales conjuntos de la geometría correspondiente.
45. Se propone una separación adicional predeterminada de 0.10 metros entre los límites proyectados del contenido original y la copia.
46. Cuando no existan límites geométricos válidos, se utilizará una separación lateral de respaldo de dos metros.
47. La separación deberá calcularse sobre la dirección lateral efectiva, considerando las transformaciones mundiales correspondientes.
48. Se conservará la altura mundial de referencia, sin introducir desplazamientos verticales derivados de la cámara.
49. No se incorporará un sistema de búsqueda de espacios libres ni detección general de obstáculos.
50. Snap no modificará automáticamente la colocación lateral.

## VII. Integridad de transformaciones

51. La colocación se calculará en espacio mundial y se convertirá al espacio local del padre correspondiente.
52. Se reutilizarán las autoridades existentes de matrices mundiales, transformación local y validación jerárquica.
53. Se preservarán las orientaciones y dimensiones visuales siempre que puedan representarse mediante el modelo de transformaciones existente.
54. Los padres trasladados, rotados y escalados deberán considerarse correctamente.
55. Las matrices singulares y las transformaciones incompatibles que produzcan shear deberán rechazarse explícitamente.
56. No se modificarán los Transform de los nodos originales para facilitar la colocación de sus copias.
57. No se alterarán las dimensiones predeterminadas de Mesh, responsabilidad reservada a S11.

## VIII. Integración editorial

58. Los atajos de teclado, el menú contextual de Jerarquía y los comandos existentes deberán consumir las mismas autoridades productivas.
59. No se introducirán comandos redundantes para operaciones que ya existen.
60. Las denominaciones que hagan referencia al pegado delante de la cámara deberán actualizarse para representar el comportamiento real.
61. Los nuevos nodos deberán seleccionarse correctamente y reflejarse en el Inspector y la Jerarquía.
62. El árbol de destino deberá hacerse visible reutilizando los mecanismos existentes de expansión.
63. No se intervendrá la navegación jerárquica mediante teclado ni la expansión recursiva, correspondientes a S04 y S05.

## IX. Integridad de datos e historial

64. Se conservarán los scripts, propiedades, materiales, recursos, geometrías y configuraciones de los nodos.
65. Las referencias internas deberán remapearse conforme a los nuevos identificadores.
66. Las referencias externas conservarán las reglas establecidas en sus respectivos contratos.
67. Se respetará el contrato `LF-NODE-SIGNALS-EDITOR-S06-G004`.
68. Se preservarán las restricciones de Prefabs, escenas vinculadas, Mesh Subtract y figuras de colisión.
69. Cada operación exitosa deberá generar una única entrada coherente de Undo/Redo.
70. Las operaciones rechazadas no deberán dejar nodos huérfanos, recursos parciales, conexiones inválidas ni modificaciones residuales.
71. Undo/Redo deberá restaurar correctamente la estructura jerárquica y los datos correspondientes.

## X. Rendimiento

72. La captura de subárboles deberá evitar recorridos recursivos redundantes sobre nodos recién generados.
73. Se reutilizarán las capacidades existentes de cálculo de límites geométricos.
74. Los límites espaciales se calcularán únicamente cuando la operación los requiera.
75. No se introducirán procesamiento permanente por frame, cachés innecesarias ni nuevas asignaciones persistentes.
76. No se modificarán los algoritmos de renderizado, simulación física ni iluminación.
77. No se acreditarán mejoras de rendimiento sin evidencia comparable.

## XI. QA y criterios de aceptación

78. Se incorporará el perfil `editor-s03` utilizando `qa-suites.json` y el runner existente.
79. Se reutilizarán las suites de colocación espacial, portapapeles, Signals e historial.
80. Se actualizarán exclusivamente las expectativas históricas sustituidas por el Amendment.
81. Se verificará el pegado con y sin destino seleccionado.
82. Se verificará la duplicación independiente y vinculada.
83. Se verificará la conservación de árboles, selecciones múltiples y referencias internas.
84. Se verificarán padres trasladados, rotados, escalados y destinos incompatibles.
85. Se verificará la colocación desde diferentes orientaciones de cámara.
86. Se verificará que trasladar la cámara manteniendo su orientación no desplace la referencia espacial.
87. Se verificarán nodos pequeños, grandes, subárboles y nodos sin geometría.
88. Se verificará la ausencia de superposición proyectada entre el contenido de referencia y su copia cuando existan límites geométricos válidos.
89. Se verificará Undo/Redo y la limpieza efectiva de operaciones rechazadas.
90. Se ejecutarán las pruebas funcionales correspondientes mediante Electron y los componentes productivos.
91. Se conservarán las evidencias vigentes y se evitarán compilaciones redundantes.
92. Los resultados se registrarán diferenciando PASS, FAIL, BLOCKED, ENVIRONMENT, SKIP, CANCELLED y TIMEOUT.

## XII. Entrega y cierre

93. Se actualizarán los contratos, la documentación técnica y el Ledger de seis hojas correspondientes.
94. Se entregará un único CHANGE ZIP con los archivos completos modificados y nuevos, conservando sus rutas originales.
95. Se incluirán inventario, SHA-256 y evidencias disponibles.
96. No se incluirán builds, cachés, dependencias instaladas ni archivos ajenos al Sprint.
97. No se realizarán commits, pushes ni modificaciones remotas sobre GitHub.
98. La publicación y la QA local serán realizadas por el usuario.
99. La entrega no constituirá aprobación ni cierre automático del Sprint.
100. S04–S14 permanecerán fuera del alcance autorizado.

## Ratificación final

Ratifico las 100 disposiciones declaradas para S03.

Ratifico la sustitución de la colocación basada en la posición y dirección frontal de la cámara por una colocación lateral relativa al nodo, orientada según la vista actual del usuario.

Ratifico la separación entre autoridad espacial, autoridad jerárquica y orientación editorial.

Ratifico el Amendment `CE-EDITOR-CA-001-NODE-RELATIVE-LATERAL-PLACEMENT`, conservando las disposiciones anteriores que no entren en conflicto.

Ratifico la implementación integral de S03 mediante un único Gate, sin adelantar responsabilidades de S04–S14.

Listo. CE-EDITOR-S03-G001-HIERARCHICAL-OPERATION-DESTINATION autoriza comenzar.