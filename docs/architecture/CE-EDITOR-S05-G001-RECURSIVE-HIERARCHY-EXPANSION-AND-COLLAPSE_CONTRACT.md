# CENTURY ENGINE — RATIFICACIÓN Y AUTORIZACIÓN DE S05

## I. Autoridad y fuentes

1. Ratifico la ejecución independiente e integral de S05 mediante un único Gate.
2. Ratifico la rama `1.0.0` como referencia de auditoría.
3. Se utilizarán las fuentes locales proporcionadas mediante `authoring(1).zip`, `scripts(1).zip` y `SceneTree(1).vue`.
4. Se comprobarán la integridad, el inventario y las huellas SHA-256 de las fuentes correspondientes.
5. Se preservarán las modificaciones legítimas del usuario y las funcionalidades aprobadas de S01–S04.
6. Se respetarán EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.
7. Se conservarán las autoridades existentes de Jerarquía, selección y persistencia del espacio de trabajo editorial.

## II. Expansión recursiva

8. Se incorporará la opción «Expandir árbol» al menú contextual existente de la Jerarquía.
9. La operación desplegará el nodo sobre el cual se ejecutó el comando y todas las ramas descendientes.
10. La expansión deberá alcanzar todos los niveles del subárbol, independientemente de su profundidad.
11. No será necesario desplegar manualmente cada nodo intermedio.
12. Los árboles ajenos al destino permanecerán intactos.
13. Los nodos sin descendientes no requerirán nuevas entradas de expansión.

## III. Colapso recursivo

14. Se incorporará la opción «Colapsar árbol» al menú contextual existente de la Jerarquía.
15. La operación plegará el nodo de destino y todas sus ramas descendientes.
16. El colapso deberá actualizar también el estado de los descendientes que no se encuentren visibles.
17. Al desplegar posteriormente la raíz mediante su control individual, las ramas internas deberán permanecer colapsadas.
18. No se restaurará automáticamente el estado de expansión anterior a la operación colectiva.
19. Los árboles independientes conservarán su estado actual.

## IV. Autoridad del destino

20. El nodo sobre el cual se abra el menú contextual constituirá el destino de la operación.
21. La existencia de una selección múltiple no deberá extender implícitamente la operación hacia otros árboles seleccionados.
22. Las opciones estarán deshabilitadas cuando el nodo de destino no posea descendientes.
23. Se permitirá expandir y colapsar la representación de nodos bloqueados, dado que estas operaciones no modifican sus datos autorales.
24. Se permitirá expandir y colapsar la representación jerárquica de instancias de escenas vinculadas.
25. No se modificará la autoridad de edición ni la selección atómica de dichas instancias.
26. Se validará que el destino continúe perteneciendo a la escena activa al ejecutar la operación.
27. Los destinos eliminados o pertenecientes a una escena anterior no deberán producir modificaciones residuales.

## V. Integración editorial

28. Se reutilizará el menú contextual existente, sin introducir un menú paralelo.
29. Se conservarán los controles individuales de expansión y colapso.
30. Las operaciones colectivas reutilizarán el estado `treeState.open`.
31. Se extenderá la autoridad existente de `setWorkspaceTreeOpen()` para admitir actualizaciones colectivas.
32. Se reutilizarán las consultas jerárquicas existentes para identificar los descendientes.
33. La actualización del estado de expansión deberá publicarse colectivamente.
34. Se conservará la virtualización de filas existente en `SceneTree.vue`.
35. Cuando exista una búsqueda activa, se limpiará el filtro al ejecutar correctamente una operación colectiva para que su resultado pueda visualizarse.
36. Las operaciones no modificarán la selección activa ni múltiple más allá del comportamiento existente al abrir el menú contextual.
37. Se preservará la navegación jerárquica bidireccional incorporada en S04.
38. Una selección posterior podrá revelar nuevamente sus ancestros mediante los mecanismos existentes.
39. El colapso no deberá revertirse automáticamente por observadores de selección cuando la selección no haya cambiado.
40. No se incorporarán nuevos atajos de teclado ni modificaciones visuales ajenas a las opciones solicitadas.

## VI. Persistencia e integridad

41. El estado de expansión y colapso permanecerá bajo la autoridad del Workspace editorial.
42. Cada escena conservará su propio estado jerárquico.
43. Los cambios deberán recuperarse mediante el mecanismo existente de persistencia del espacio de trabajo.
44. No se modificarán los datos autorales de los nodos, sus propiedades ni sus relaciones padre-hijo.
45. No se generarán entradas de Undo/Redo por expandir o colapsar árboles.
46. No se marcará el proyecto como modificado únicamente por ejecutar estas operaciones.
47. No se introducirán nuevos formatos de persistencia ni migraciones.
48. El Runtime exportado permanecerá intacto.

## VII. Rendimiento

49. La identificación de descendientes deberá realizarse evitando búsquedas redundantes por cada nodo.
50. No se reconstruirá el mapa completo de expansión individualmente por cada descendiente.
51. Se realizará una única actualización colectiva del mapa correspondiente por operación efectiva.
52. Las operaciones repetidas sobre árboles que ya se encuentren en el estado solicitado deberán ser idempotentes.
53. No se introducirán observadores individuales por nodo, procesamiento permanente por frame ni cachés persistentes adicionales.
54. Se conservará el comportamiento de virtualización y desplazamiento de la Jerarquía.
55. No se acreditarán mejoras de rendimiento sin evidencias comparables.

## VIII. QA y criterios de aceptación

56. Se incorporará el perfil `editor-s05` mediante `qa-suites.json` y el runner existente.
57. Se reutilizarán las suites de Workspace, Jerarquía y navegación bidireccional que correspondan al alcance.
58. Se verificará la expansión integral de árboles simples y profundos.
59. Se verificará el colapso integral de árboles con estados internos diferentes.
60. Se comprobará que desplegar individualmente una raíz colapsada no despliegue sus ramas internas.
61. Se verificará la independencia entre árboles.
62. Se comprobará el comportamiento con selecciones múltiples y destinos sin descendientes.
63. Se verificarán nodos bloqueados e instancias de escenas vinculadas.
64. Se comprobará el comportamiento durante búsquedas activas.
65. Se verificará la persistencia del estado jerárquico al cambiar de escena y reabrir el proyecto.
66. Se comprobará la ausencia de modificaciones autorales, entradas de historial y cambios injustificados en el estado de guardado.
67. Se verificará la idempotencia de las operaciones colectivas.
68. Se evaluará el comportamiento con árboles de gran cantidad de nodos y diferentes profundidades.
69. Se ejecutará QA funcional mediante Electron utilizando la Jerarquía y el menú contextual productivos.
70. Se verificarán las regresiones correspondientes a S04 y a los controles individuales de expansión.
71. Se reutilizarán las evidencias vigentes, evitando compilaciones redundantes.
72. Los resultados distinguirán PASS, FAIL, BLOCKED, ENVIRONMENT, SKIP, CANCELLED y TIMEOUT.

## IX. Entrega y cierre

73. Se actualizarán el contrato, la documentación técnica y el Ledger de seis hojas correspondientes.
74. Se entregará un único CHANGE ZIP con los archivos completos modificados y nuevos, conservando sus rutas originales.
75. Se incluirán inventario, SOURCE_BASELINE correspondiente, SHA-256 y evidencias disponibles.
76. No se incluirán builds, cachés, dependencias instaladas ni archivos ajenos al Sprint.
77. No se introducirán nuevas dependencias.
78. No se realizarán commits, pushes ni modificaciones remotas sobre GitHub.
79. La aprobación y el cierre quedarán sujetos a las verificaciones correspondientes.
80. S06–S14 permanecerán fuera del alcance autorizado.

## Ratificación final

Ratifico las 80 disposiciones declaradas para S05.

Ratifico la incorporación de las opciones «Expandir árbol» y «Colapsar árbol» al menú contextual existente de la Jerarquía.

Ratifico la extensión de la autoridad actual de expansión mediante operaciones colectivas, conservando la persistencia editorial y evitando sistemas paralelos.

Ratifico que las operaciones afectarán exclusivamente al subárbol de destino, sin modificar los datos autorales ni el historial del proyecto.

Ratifico la conservación de la navegación bidireccional incorporada en S04.

Ratifico la implementación integral de S05 mediante un único Gate, sin adelantar las responsabilidades de S06–S14.

Listo. CE-EDITOR-S05-G001-RECURSIVE-HIERARCHY-EXPANSION-AND-COLLAPSE autoriza comenzar.
