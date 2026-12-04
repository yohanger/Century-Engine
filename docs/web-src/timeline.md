# Timeline

Crea secuencias con pistas y claves en el panel Timeline. Selecciona un recurso Timeline para ajustar su duración y sus pistas de cámara, audio y propiedades animables. Puedes previsualizar la secuencia desde el mismo panel.

Desde un script Global o un comando Script de evento, puedes iniciar una Timeline guardada:

```js
const resultado = await game.timeline.play('Introducción')
console.log(resultado)
```

El nombre debe existir en el proyecto. `pause`, `resume`, `stop`, `skip`, `seek`, `speed`, `isPlaying`, `info` y `list` se describen en [TimelineApi](#/api-timelineapi). Desde un script Nodo usa una función `async` interna si necesitas esperar. La autoridad de la cámara depende de la secuencia y sus políticas de salida; Puedes configurar la salida de cámara en el Inspector del Timeline.
