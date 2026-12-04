# Scripting, API y herramientas de lenguaje

La API pública de autoría tiene una única declaración canónica: `src/core/events/game-api.d.ts`. El intérprete `src/engine/runtime/events/interpreter.js` construye el objeto público; `scene/node-scripts.js` y `script-editables.js` gestionan ciclo de vida y metadatos. `src/core/events/apiDocs.js` y `apiParse.js` proyectan declaraciones.

<pre>game-api.d.ts → API / JSDoc ──┬─ Code (types-dts, types, jsintel)
                              ├─ extensión VS Code / servicio TS
                              └─ gen-docs → referencia pública</pre>

Code utiliza `src/core/editor/analysis.js`, `jsintel.js`, `types-jsdoc.js`, `names.js` y `ScriptEditor.vue`. VS Code usa `src/core/state/vscode.js`, `src/core/vscode/`, `electron/vscode-bridge.cjs`, `vscode-extension/` y `scripts/prepare-vscode-extension.mjs`. La extensión conserva sus propias copias distribuidas, generadas desde la autoridad declarada. La inferencia contextual por propietario no convierte todas las capacidades internas del nodo en API pública. Las directivas `@editable` y `@header` pertenecen a autoría, no a JavaScript nativo.

La extensión y las declaraciones se identifican por sus propios manifiestos; el VSIX distribuido requiere verificación de versión y preparación antes de distribuir. JSDoc e IntelliSense integral de todos los nodos mantienen obligaciones residuales. `game.water` continúa declarado deprecated, no expuesto en el literal del intérprete; no publicar como operativo. No declarar completa la cobertura del intérprete. Consultar [API JavaScript](#/api-intro), [propiedades editables](#/propiedades-editables) y los contratos de arquitectura.

**Impacto:** cualquier nueva API requiere contrastar implementación, declaración, ejemplos, ambos editores y documentación. Pruebas `documentation-api`, `documentation-api-electron` y servicio de lenguaje real. No confundir compatibilidad de firmas con ejecución.


## Ajustes gráficos PSX
`GraphicsSettings` de `src/core/events/game-api.d.ts` declara las cuatro propiedades públicas PSX; `GraphicsApi.set` acepta un parche parcial sin eliminar el índice abierto de otros ajustes. `play-graphics.js` excluye `psxContinuous` de parches y lecturas públicas y preserva su valor editorial al cambiar presets. Code y la extensión consumen las declaraciones sincronizadas existentes. Servicio TypeScript y tipos internos probados de forma aislada; instalación VSIX pendiente.

## Herencia, contexto de animación y pruebas

`game-api.d.ts` declara `MeshControls`; `MeshHandle` y `AnimationTreeHandle` reutilizan sus capacidades. `AnimationTreeControls` representa operaciones de parámetros, estados, triggers y selección de recursos. `types.js` resuelve miembros heredados y no exige duplicar declaraciones. `play-nodes.js` resuelve el handle y `play-anim.js` registra y ejecuta la instancia. Los scripts de nodo siguen siendo JavaScript; TypeScript se usa para análisis y declaraciones, no como lenguaje de gameplay.

QA local de CONT-002: 145/145 PASS de scripting-typed-runtime, incluida la comprobación de materiales y herencia. CONT-003 afecta consumidores de movimiento y evaluación; 141 casos dirigidos PASS en entorno incompleto, no equivalen a repetir la ejecución local. Consultar los logs originales.
