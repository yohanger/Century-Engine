# Locomoción automática en Gráficos de Events

1. Crear un Prefab convencional con un Model animado y un AnimationTree cuya fuente de clips apunte al Model. Conectar los clips al grafo y su salida. No se añade ninguna propiedad al recurso Prefab.
2. En la página del Editor de eventos, seleccionar Imagen/Gráficos → Prefab y elegir ese recurso. Activar «Locomoción automática» en AnimationTree, añadir una vinculación, seleccionar árbol y parámetro real. Guardar mediante Aceptar.
3. Para BlendSpace1D, elegir Velocidad (m/s); colocar los puntos del grafo en las velocidades deseadas, o configurar Escala y límites de la vinculación. Para BlendSpace2D, elegir Dirección local o Velocidad local (derecha, delante); configurar puntos y triángulos del grafo. El autor elige todos los clips. Para OneShot, elegir tipo OneShot y pulso Inicio de salto o Fin de salto de ruta.
4. Ejecutar el movimiento de Events normalmente. El desplazamiento medido gobierna los parámetros; sin movimiento, el valor vuelve a cero. Los comandos de ataque, interacción y otras acciones siguen disponibles.

## Propiedad de parámetros

```js
const tree = game.node('Enemy').getAnimationTree();
if (tree?.is_valid()) {
  const motion = tree.getMotion();
  const bindings = tree.listMotionBindings();
  // Sustituir explícitamente el vínculo en esta instancia, no en el Prefab.
  tree.setParameter('Locomotion/blend_position', 0.5, true);
  // Devolver la autoridad a la locomoción.
  tree.setMotionBindingActive('Locomotion/blend_position', true);
}
```

`setParameter` y `bindParameter` rechazan una escritura que invada un vínculo activo, salvo sustitución explícita. `setMotionBindingActive`, `setMotionBinding`, `unbindParameter` y `listMotionBindings` operan sobre la instancia activa; al cambiar de página se reconstruye según la configuración de autoría. No hay persistencia de cambios de scripting en el recurso. El último argumento `overrideBinding` de Set/Bind Animation Parameter en Events permite sustitución explícita.

Los vectores son horizontales, globales [X,Z] o locales [derecha, delante]. El avance vertical se publica separadamente. Los pulsos de salto se refieren a la trayectoria de ruta, no a contacto físico de Jolt. No se miden transformaciones arbitrarias externas a los tweens de movimiento, giro y salto reconocidos. No hay root motion. No se declara soporte completo para locomoción física ajena a Events.

Ver API y comandos generados en `docs/referencia/api.md` y `docs/referencia/comandos.md`.
