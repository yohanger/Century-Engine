# Audio y animación

Century Engine incorpora fuentes de audio, Audio Mixer, animaciones de objetos y Timeline. Son sistemas distintos, aunque pueden coordinarse desde eventos y scripts.

## Audio

Las fuentes son nodos especializados y pueden utilizar grupos del mezclador. El runtime incorpora audio posicional y oclusión, que puedes comprobar en una escena de juego. Consulta `game.audio` en la [API](#/api-audioapi).

## Animación

En la raíz de Assets, elige **Crear → Clip de animación**. Haz doble clic en el recurso para editarlo en **Animación**. Para importar una captura, usa **Juego → Importar captura de movimiento (.lfcap)**. Las acciones de evento incluyen reproducir o detener animación; en script se pueden utilizar métodos de `game.animation` y del handle de nodo.

## Timeline

En **Timeline**, pulsa **Nuevo Timeline**, escribe un nombre y confirma. El recurso aparece en Assets y se abre en el editor de pistas. También puedes crearlo desde **Assets → Crear → Timeline**. La biblioteca permite buscar y cambiar de secuencia. El Timeline coordina secuencias y sus operaciones de reproducción y parada tienen API propia. Consulta la interfaz `TimelineApi`.

## Efectos de cámara

`CameraShakeBase` es un nodo de gameplay con recetas de movimiento visual. No cambia por sí solo la física del jugador. Puede activarse desde `game.cameraShake`.
