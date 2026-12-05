# Corrección #13 — gizmo y retirada de nodos

Base: `origin/1.0.0` en `5c4d1db`, con el punto 1 ya integrado.

## Gizmo

`Node` es un contenedor lógico sin Transform. Antes recibía controles de mover
y rotar; al comenzar el gesto se intentaban copiar `position`, `rotation` y
`scale` como arrays y el editor lanzaba `TypeError: ... is not iterable`.

El editor solo admite objetivos espaciales registrados con los tres vectores
finitos. La misma comprobación se aplica a la selección, al destino del gizmo
y a los snapshots del gesto/Snap. No se inventan campos ni se convierte Node.

En selecciones mixtas se filtran los objetivos antes de calcular las raíces:
seleccionar un Node lógico junto con un hijo Mesh no descarta ese hijo.
Las demás operaciones de jerarquía conservan el comportamiento anterior de
`selectionRoots()`; el filtro es un argumento opcional usado por el gizmo.

## Radiance

Al eliminar nodos o restaurar historial, la lista de autoría se reemplaza antes
de liberar los Object3D anteriores. Resolver la movilidad de esos objetos contra
el árbol nuevo buscaba padres que ya habían salido del proyecto e interrumpía
la liberación, dejando el render sin reconciliar.

La retirada usa la clasificación de los receptores del estado anterior. Conserva
la clasificación Movable conocida y marca de forma conservadora las geometrías
sin registro previo. Los cambios de nodos vivos siguen usando el resolver normal:
un padre realmente inexistente o un ciclo continúan siendo errores de validación.

## Conservación del proyecto

La corrección no migra escenas ni modifica archivos de proyecto del usuario.
No elimina contenido para ocultar los errores. La prueba del editor conserva IDs,
padre-hijo, geometría/Transform, progreso y recursos de scripts al mover, eliminar,
deshacer, rehacer y restaurar una escena serializada. También reproduce `syncAll`
con autoría ya reemplazada y Object3D pendientes de retirar.

## Validación

- 64 pruebas aprobadas: regresiones #13, ejes/pivote del gizmo e integración real
  de Radiance con sus registros y worker de Node.
- Las regresiones se ejecutaron también contra `5c4d1db`: reproducen cinco fallos
  de gizmo (incluidos `position/rotation is not iterable`) y los tres fallos de
  retirada con `Padre de movilidad inexistente`. Con la corrección pasan.
- Electron/WebGL2 con Editor real: 29 verificaciones aprobadas, incluido un gesto
  de TransformControls, eliminación de árboles con Radiance preparado, Undo/Redo
  y serialización/restauración conservando contenido.
- Batería ampliada: 119/122 aprobadas. Los tres fallos se reproducen leyendo las
  fuentes de la base: dos expresiones regulares históricas de jerarquía esperan
  rutas `core/store.js` anteriores; un fixture de collider espera LF y falla con
  el checkout CRLF de Windows. No son fallos funcionales introducidos por #13.
- `git diff --check`: sin errores.
- `npm run build`: editor y runtime compilados correctamente. Se mantienen los
  avisos previos de chunks circulares y tamaño de paquetes.

Perfil reproducible: `npm run test:suite -- editor-blocking-13`.
