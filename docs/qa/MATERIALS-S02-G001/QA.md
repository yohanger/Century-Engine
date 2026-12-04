# QA — entrega parcial, 30/11/2026

Entorno de intervención: Linux contenedor, Node 22.16.0 y npm 10.9.2. No equivale al equipo Windows 10 / Intel UHD 605 del usuario.

| Evidencia | Resultado |
|---|---|
| `node-new.log` | 5/5 PASS (lógica pura: grafo, referencia, transferencia, material ambiental, snapshot host) |
| `runner.log` | 5/5 PASS, mismas cinco pruebas mediante catálogo |
| `node-baseline.log` | 54 PASS, 4 FAIL de 58 entradas TAP; baseline original |
| `node-regression.log` | 54 PASS, 4 FAIL de 58 entradas TAP tras actualizar tres aserciones literales de idioma |
| `build.log` | BLOQUEADO: `vite: not found` |
| `npm-ci.log` | BLOQUEADO: ENOTCACHED zip-stream 4.1.1 |
| `environment.log` | Registro npm no resoluble mediante DNS |

Los cuatro resultados no satisfactorios en baseline y entrega son: un archivo de prueba no ejecutable con este Node por extensión .ts (ERR_UNKNOWN_FILE_EXTENSION de VisualComposition.ts), y tres aserciones estáticas históricas sobre `getMap }` y `checkShader(vp.renderer, sc.value.code)` (dos). No se acredita una regresión general PASS ni se silenciaron esos resultados. Los tres cambios de pruebas corresponden únicamente a etiquetas editoriales en inglés autorizadas.

QA real pendiente: instalar con `npm ci` en entorno soportado, compilar `npm run build`, ejecutar `npm run test:suite -- material-editor-refinement`, `npm run test:suite -- model-material-inspector-ux`, `npm run test:suite -- model-material-inspector-ux-electron`; comprobar manualmente arrastre en grafo y nodos, materiales compartidos, Undo/Redo, guardar y reabrir, HDRI con SkyMap y Sky Light, Play y Runtime independiente, rechazo de activos incompatibles, apertura/cierre de ventanas nativas, slots importados y medidas comparables. No se dispone de evidencia visual ni benchmark en esta entrega.

No aprobado. No cerrado. CR-CA-030 permanece vigente.
