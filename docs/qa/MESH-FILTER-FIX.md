# Mesh Filter — punto 1

El menú de creación ofrece una sola entrada **Mesh**. Sus once formas iniciales
se eligen en **Inspector → Mesh Filter**, incluidas rampa y escalera.
Cambiar la forma desde el selector sustituye automáticamente la geometría y restablece
posición y rotación locales, escala y parámetros a los valores de una malla nueva.
Se descartan las modificaciones geométricas de Edit Mesh y Vertex Paint.
La operación completa se deshace o rehace en un paso.

Se conservan identidad, nombre, padre, hijos, materiales y scripts. Una instancia
vinculada recibe geometría propia al cambiar su filtro; el recurso y los demás
consumidores conservan sus datos. El selector se bloquea en Edit Mesh, Play,
preparación de Play, escenas vinculadas y nodos con un ancestro bloqueado.

Los datos `primitive` anteriores siguen siendo legibles y editables; se convierten
a `mesh` al elegir un filtro. No se regeneran escenas anteriores durante la carga.
AnimationTree conserva su inspector y su selección de recurso independiente.
Los parámetros de escalera continúan regenerando su geometría editable.

## Correcciones de la revisión

Al regenerar una escalera vinculada se actualizan los parámetros y los buffers de
todos los consumidores del recurso, conservando sus transformaciones. El historial
registra una sola operación para el conjunto; Undo/Redo restaura también el recurso.

La regeneración valida la escala y la geometría antes de modificar el estado.
Los ejes cero, valores no finitos y recursos vinculados ausentes rechazan la operación
completa, sin cambios parciales ni entrada de historial. La escena conserva su
geometría serializable y puede regenerarse al corregir la escala.

## Validación

- `node --test scripts/test-mesh-filter.mjs scripts/test-mesh-filter-state.mjs scripts/test-node-catalog-classification.mjs scripts/test-mesh-parametric-topology.mjs`: 83 pruebas aprobadas. Las regresiones de ambos hallazgos fallan con la implementación anterior y pasan con la corrección.
- `node --test scripts/test-mesh-edit-integration-corr-g001.mjs`: 12 pruebas aprobadas, incluida pintura y Undo/Redo de Edit Mesh.
- `node --test scripts/test-mesh-filter-electron.mjs`: aprobado; 40 verificaciones con Editor, Inspector Vue, menú, EditSession y WebGL reales. Incluye ausencia del botón de restauración manual, regeneración automática desde el selector, instancias vinculadas, Undo/Redo y rechazo de escala cero sin contaminar el guardado.
- `npm run build`: editor y runtime compilados correctamente. Avisos de chunks circulares y tamaño de bundles.
- `git diff --check`: sin errores.

La suite propia queda registrada como `npm run test:suite -- mesh-filter`.

## Fallos históricos contrastados

`test-mesh-linked-instance-g001.mjs` contiene un fixture VM que no inyecta
`isNodeType`; LI-01 reproduce el mismo ReferenceError leyendo las fuentes de
`ab308f8`, antes de este cambio. La prueba nueva de Electron valida la operación
vinculada con el estado y el editor reales.

`test-stairs-inspector-access.mjs` también falla con las fuentes de `ab308f8`:
cuenta dos etiquetas Escalones donde espera una y su fixture de búsqueda no
inyecta `tab`. Sus cuatro fallos se reproducen sin este cambio. Estos fixtures
históricos se dejan fuera de la modificación funcional solicitada.

`npm test` (smoke) da 10 aprobadas y 13 fallidas tanto en el worktree modificado
como en el checkout original limpio (`81818da`, árbol idéntico a `ab308f8`).
Los trece fallos proceden del fixture de arranque de Electron: la huella de fuentes
intenta recorrer `apps/authoring` en su directorio temporal, que no existe.
