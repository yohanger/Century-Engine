# Referencia de la API JavaScript

Consulta las clases, métodos y propiedades disponibles en los scripts del juego.

## Objetos de contexto

| Objeto | Dónde está disponible |
|---|---|
| `game` | Scripts globales, scripts de nodo y otros contextos soportados |
| `node` | Scripts de ejecución Nodo |
| `event` | Contextos de ejecución del nodo Evento, cuando corresponda |
| `args` | Llamadas que reciben argumentos |

## Estructura de la referencia

Cada interfaz documenta propiedades, tipos, métodos, argumentos, firmas y descripciones disponibles en la declaración real. La referencia está organizada por interfaz; por ejemplo: **Game**, **NodeHandle**, **NodeScriptHandle**, **Player** y **PhysicsApi**.

## Disponibilidad

Cualquier script de nodo puede consultar InputMap, Database y las capacidades del nodo. `game.interaction.open({ actor, view })` añade un origen explícito para eventos espaciales. Añade `slots` y pasa una Camera3D como `view` para sostener objetos mediante `interaction.viewModel`. Usa `game.physics` y los métodos de CharacterBody3D para las operaciones físicas. `game.water` figura como declaración obsoleta, pero no está disponible desde el objeto público actual; evita su uso.

## Ejemplo

```js
const puerta = game.node('Puerta')
if (puerta) {
  puerta.visible = true
}
```
