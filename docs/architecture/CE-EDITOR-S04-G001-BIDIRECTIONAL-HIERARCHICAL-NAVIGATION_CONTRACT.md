# Century Engine — S04 · Navegación jerárquica bidireccional

Gate único: `CE-EDITOR-S04-G001-BIDIRECTIONAL-HIERARCHICAL-NAVIGATION`.

Autoridad: declaración de 70 disposiciones ratificada por el usuario, incluida la autorización literal «Listo. CE-EDITOR-S04-G001-BIDIRECTIONAL-HIERARCHICAL-NAVIGATION autoriza comenzar.»

Referencia: rama `1.0.0`, commit `195f13cafb26ea4dfdbb24639c8bf1452787e7b7`, árbol `5ec48f6784d5bcee704fb7affeea86b3cbf1d6bc`. Fuentes locales verificadas; se preservan S01–S03. El contrato `CENTURY-EDITOR-SELECTION-S01-G001-HIERARCHICAL-PARENT-SELECTION` permanece vigente para selección por puntero, modificadores, selección directa y escenas vinculadas.

## Disposiciones ratificadas

### I. Autoridad y fuentes

1. Ratifico la ejecución independiente e integral de S04 mediante un único Gate.
2. Ratifico la rama `1.0.0` como referencia de auditoría.
3. Se utilizarán las fuentes locales proporcionadas mediante `authoring.zip`, `scripts.zip` y `SceneTree.vue`.
4. Se comprobarán la integridad, el inventario y las huellas de las fuentes correspondientes antes de comenzar la implementación.
5. Se preservarán las modificaciones legítimas del usuario y las correcciones aprobadas de S01–S03.
6. Se respetarán EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.
7. Se conservará la autoridad de selección establecida en `CENTURY-EDITOR-SELECTION-S01-G001-HIERARCHICAL-PARENT-SELECTION`.

### II. Navegación ascendente

8. Se incorporará `Shift+Esc` como atajo de navegación jerárquica ascendente.
9. Cada pulsación seleccionará exclusivamente el padre inmediato del nodo activo.
10. Las pulsaciones consecutivas permitirán recorrer los ancestros hasta alcanzar la raíz del árbol correspondiente.
11. La raíz del árbol constituirá el límite superior de navegación.
12. Alcanzar dicho límite no deberá deseleccionar el nodo ni seleccionar la escena.
13. No se permitirá saltar automáticamente hacia otros árboles independientes.
14. Cada transición ascendente deberá registrar el nodo exacto desde el cual se realizó.

### III. Navegación descendente

15. Se incorporará `Shift+Alt+Esc` como atajo de navegación jerárquica descendente.
16. Cada pulsación seleccionará el hijo exacto registrado durante la navegación ascendente.
17. La navegación descendente deberá recorrer inversamente la ruta previamente registrada.
18. No se seleccionará arbitrariamente el primer hijo disponible.
19. No se utilizará el orden visual de los nodos como autoridad de navegación descendente.
20. Alcanzar el nodo de origen constituirá el límite inferior del recorrido.
21. Cuando no exista una ruta descendente válida, la operación conservará la selección actual.
22. Se permitirá alternar libremente entre ascenso y descenso sin perder la rama registrada.

### IV. Autoridad del recorrido

23. El recorrido se representará mediante identificadores únicos de nodos.
24. Su almacenamiento será temporal y exclusivamente editorial.
25. No se incorporará al formato del proyecto, escenas, Prefabs ni Runtime exportado.
26. No se generarán entradas de Undo/Redo por navegar entre nodos.
27. Una selección manual diferente invalidará el recorrido anterior.
28. Los cambios de proyecto o escena invalidarán el recorrido registrado.
29. La eliminación o modificación jerárquica de nodos deberá invalidar las rutas incompatibles.
30. Los identificadores registrados deberán validarse antes de utilizarse.
31. No se conservarán referencias obsoletas a objetos eliminados.
32. En selecciones múltiples, el nodo activo constituirá la referencia inicial y el primer desplazamiento válido convertirá la selección en individual.

### V. Integración editorial

33. Se reutilizará `selectObject()` como autoridad de selección.
34. Se reutilizarán las consultas jerárquicas existentes para determinar las relaciones padre-hijo.
35. El Inspector, los gizmos y el resaltado deberán actualizarse mediante los mecanismos productivos existentes.
36. La Jerarquía deberá revelar el nodo seleccionado reutilizando sus capacidades actuales.
37. No se incorporará un segundo sistema de selección.
38. Los atajos deberán integrarse en el registro y documentación de comandos existentes.
39. La navegación deberá funcionar tanto desde el viewport como desde la Jerarquía.
40. Escape sin modificadores conservará su comportamiento actual.
41. Se respetarán las prioridades de campos editables, menús, modales, Edit Mesh, Play Mode, Game View y navegación libre de cámara.
42. Se preservará la selección atómica de instancias vinculadas, sin permitir acceder a sus miembros internos mediante estos atajos.

### VI. Rendimiento y restricciones

43. La navegación deberá consultar únicamente las relaciones jerárquicas necesarias.
44. No se realizarán recorridos completos de la escena por cada pulsación.
45. No se introducirán procesamiento por frame, dependencias externas ni cachés innecesarias.
46. No se modificarán las transformaciones, propiedades, movilidad ni relaciones jerárquicas de los nodos.
47. No se modificarán las operaciones de copiar, pegar y duplicar aprobadas en S03.
48. La expansión y el colapso recursivos permanecerán reservados a S05.
49. El Runtime, renderizado y sistemas físicos permanecerán fuera del alcance.

### VII. QA y criterios de aceptación

50. Se incorporará el perfil `editor-s04` mediante `qa-suites.json` y el runner existente.
51. Se reutilizarán las pruebas de selección jerárquica, Escape, navegación de cámara e historial.
52. Se verificará el ascenso escalonado en árboles de diferentes profundidades.
53. Se verificará el descenso exacto cuando existan múltiples ramas hermanas.
54. Se verificará la alternancia consecutiva entre ascenso y descenso.
55. Se verificarán los límites superior e inferior del recorrido.
56. Se verificará el comportamiento sin selección y con selección múltiple.
57. Se verificará la invalidación del recorrido por selección externa, eliminación, reparentado, Undo/Redo incompatible y cambio de escena o proyecto.
58. Se verificarán las restricciones de instancias vinculadas y los conflictos con otros modos editoriales.
59. Se comprobará que navegar no modifique los datos autorales ni genere entradas de historial.
60. Se ejecutará QA funcional mediante Electron, utilizando los componentes productivos y eventos reales de teclado.
61. Se verificará la sincronización de Jerarquía, Inspector, selección activa y gizmos.
62. Se reutilizarán las evidencias vigentes y se evitarán compilaciones redundantes.
63. Los resultados deberán distinguir las verificaciones efectivamente ejecutadas de aquellas bloqueadas o pendientes.

### VIII. Entrega y cierre

64. Se actualizarán el contrato, la documentación técnica y el Ledger de seis hojas.
65. Se entregará un único CHANGE ZIP con los archivos completos modificados y nuevos, conservando sus rutas originales.
66. Se incluirán inventario, SOURCE_BASELINE correspondiente, SHA-256 y evidencias disponibles.
67. No se incluirán builds, cachés, dependencias instaladas ni archivos ajenos al alcance.
68. No se realizarán commits, pushes ni modificaciones remotas sobre GitHub.
69. La aprobación y el cierre quedarán sujetos a las verificaciones correspondientes.
70. S05–S14 permanecerán fuera del alcance autorizado.

## Ratificación final

Ratifico las 70 disposiciones declaradas para S04.

Ratifico la incorporación de Shift+Esc para navegar hacia los padres inmediatos hasta alcanzar la raíz del árbol, y Shift+Alt+Esc para regresar por la rama exacta previamente recorrida.

Ratifico la conservación del sistema de selección existente, incorporando únicamente la autoridad temporal necesaria para garantizar la navegación bidireccional.

Ratifico la implementación integral de S04 mediante un único Gate, sin adelantar las responsabilidades de S05–S14.

Listo. CE-EDITOR-S04-G001-BIDIRECTIONAL-HIERARCHICAL-NAVIGATION autoriza comenzar.
