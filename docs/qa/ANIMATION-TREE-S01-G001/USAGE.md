# AnimationTree

1. Añadir un nodo AnimationTree como hijo del modelo con clips importados, o configurar Fuente de animaciones mediante una ruta relativa válida a un modelo.
2. Inspector → Nuevo Blend Tree → añadir Animation y BlendSpace1D. Seleccionar clips y conectar sus salidas a los puntos de mezcla; conectar BlendSpace1D a Output. Configurar puntos y parámetro, y guardar. Para 2D configurar puntos y triángulos explícitos. Los parámetros se almacenan por ID interno estable, la API acepta también la ruta visible.
3. El árbol puede vivir en cualquier Prefab. No es obligatorio; los gráficos de Events sin árbol siguen funcionando. En el formulario de comandos, seleccionar evento y árbol, parámetro/nodo interno/estado según el comando. Si existe un árbol único, selector automático. Bind Animation Parameter vincula una variable de Events por ID; no modifica el Prefab. La instancia caduca al cambiar la página.

```js
const tree = game.node("Enemy").getAnimationTree();
if (tree?.is_valid()) {
  tree.setParameter("Locomotion/blend_position", 0.75);
}
```

```js
const tree = game.node("AnimationTree");
tree.setParameter("Locomotion/blend_position", 0.5);
```

Consultar docs/referencia/api.md y comandos.md, generados desde las autoridades productivas. Los nombres de ejemplo deben coincidir con la escena. Las referencias a árboles múltiples admiten selector ID o nombre inequívoco. No se declara paridad completa con Godot.
