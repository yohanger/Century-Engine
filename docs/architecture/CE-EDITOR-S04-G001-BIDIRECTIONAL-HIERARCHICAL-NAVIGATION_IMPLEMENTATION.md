# Navegación jerárquica — documentación técnica

## Autoridades

- `apps/authoring/editor/hierarchy-navigation.js`: recorrido temporal por instancia del Editor. Registra IDs y parentId; posición del cursor de ruta. Ascenso al padre inmediato, descenso al hijo registrado; ninguna mutación autoral. Reutiliza `getObject` y `selectObject`.
- `keys.js`: restricciones editoriales, entrega de Shift+Esc y Shift+Alt+Esc a la misma autoridad, consumo de la pulsación válida, exclusión de repetición automática y limpieza al disponer el editor. Se preserva la prioridad de Escape modal, campos, modos y herramientas. Una selección de recurso no navega un nodo residual.
- `commands.js`: dos comandos en el registro existente; `ShortcutsModal.vue` deriva los rótulos y teclas desde ese registro. No se crea un segundo dispatcher.
- `SceneTree.vue`: el Escape modificado no consume la navegación para limpiar el filtro. La ruta abre la raíz editorial y el observador existente revela ancestros y fila seleccionada. No modifica el plegado recursivo.

El primer desplazamiento válido transforma una multiselección en selección única. En los límites no se modifica la selección. La selección de terreno y los miembros vinculados mantienen sus autoridades. La raíz de una instancia vinculada puede recorrerse como unidad, nunca sus miembros internos. No se cambia el comportamiento de selección de nodos ocultos/bloqueados que permite la Jerarquía; no se autoriza su transformación.

## Invariantes y costes

Se comprueba la identidad del proyecto, su ID, la escena, el contexto de selección, la selección individual vigente y las relaciones padre-hijo de todos los IDs de la ruta. Un observador síncrono acotado a esa ruta invalida cambios incompatibles, incluidos ida y vuelta de una selección externa. Antes de una transición propia se retira el observador anterior y al terminar se instala uno nuevo. La selección mantiene su autoridad y el cambio no invoca `commit`.

Para una ruta de profundidad d, coste de validación O(d) y memoria O(d), aparte de los costes de la selección, `getObject` y actualización visual existentes. El índice de objetos puede reconstruirse según su política preexistente tras cambios estructurales. No hay procesamiento por frame ni recursos GPU nuevos. No se acreditan mejoras de rendimiento sin benchmark. Se ignora la repetición automática para que cada pulsación deliberada corresponda a un paso. No se modifica `objects.js`, `tree.js`, `history.js`, `project.js`, Runtime, física, render, colocación ni portapapeles.

## QA

Perfil `editor-s04`, pruebas y dependencias secuenciales. Nueva prueba unitaria usa la lógica productiva y el dispatcher y selección existentes en un entorno controlado; su observador simulado no acredita la reactividad real. Fixture Electron usa el protocolo CDP de teclado nativo existente, exige `isTrusted`, y monta Editor, SceneTree e Inspector reales. Comprueba ambas superficies de interacción, límites, retorno, multiselección, reparentado, eliminación, historial, campo editable y gizmos. Los cambios de proyecto/escena y escenarios de invalidación adicionales se comprueban en los casos unitarios. El comportamiento de un atajo capturado por el sistema operativo fuera de Chromium no queda acreditado por CDP.

La regresión de vuelo tenía rutas de prueba obsoletas (`../src/` y `core/editor/gizmo.js`). Se corrigen solo esas rutas hacia la fuente real, conservando todas las aserciones: 0/8 antes y 8/8 después. No se modifica el sistema de vuelo. Las pruebas de historial corregidas durante S03 se preservan intactas.

Resultado disponible: 32 navegación + 17 Escape + 8 vuelo + 8 historial + 46 colocación/portapapeles = 111 PASS, 0 FAIL en los grupos ejecutados correctamente. Regresión de puntero: ENVIRONMENT por falta de `three`. Electron: ENVIRONMENT por falta de Vite. Perfil completo: ENVIRONMENT antes de iniciar por ausencia de `public/`. Build no ejecutado. El runner y dependencias productivas no se falsean para conseguir PASS. La confirmación local integral sigue pendiente.

## Entrega

El SOURCE_BASELINE es un manifiesto de fuentes parciales y huellas; no se presenta como checkout completo. Se entregan solo archivos modificados/nuevos y documentación/evidencias. Se conserva el baseline original. La documentación técnica de S04 es aditiva para no sobrescribir la Biblia Técnica local no suministrada. La consolidación de esa Biblia queda pendiente si corresponde al mantenimiento documental canónico. No se operó Git ni se publicaron cambios remotos. S04 pendiente de aprobación y cierre; S05–S14 excluidos.
