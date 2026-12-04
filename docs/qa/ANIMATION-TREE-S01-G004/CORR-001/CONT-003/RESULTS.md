# CONT-003 — Resultado candidato, Gate abierto

Entrada autorizada: CONT-002, 8442 archivos; SHA-256 6998edbdeb4f34d616634181fa4e526ef7658bb1804afbbcf7db436a659c8eaa. CRC, inventario y manifiesto previos PASS. El log local no incluye summary.json ni huella, por lo que no se certifica equivalencia integral con la instalación local. Preservar cambios locales y comprobar antes de superponer CHANGE.

## QA ejecutado

Perfil animation-tree, selección de nueve suites, ejecución secuencial por el runner existente. Resultado ENVIRONMENT. 210 casos PASS; 2 suites PASS; 7 ENVIRONMENT. Cinco fallos contabilizados por el runner son de entorno, no aserciones funcionales acreditadas. Sin diferencias de fuente durante QA. Huella de 1858 archivos: 1f4fc01edc58287142c1a966b471564a94ea416281236830842116578b0e6fe9. Duración 10.449 s. Resultados originales en evidence/directed/summary.json y logs asociados. 21 comprobaciones de sintaxis PASS (no equivalen a compilación Vue). npm ci offline ENOTCACHED; faltan dependencias. No hay build nuevo ni Electron ejecutado.

| Suite | PASS | Estado |
|---|---:|---|
| animation-graph-authoring | 38 | PASS |
| animation-tree-authority | 6 | PASS |
| animation-tree-core | 25 | ENVIRONMENT |
| event-graphic-locomotion | 0 | ENVIRONMENT |
| animation-tree-electron | 0 | ENVIRONMENT |
| scripting-typed-analysis | 0 | ENVIRONMENT |
| scripting-typed-runtime | 141 | ENVIRONMENT |
| scripting-typed-typescript | 0 | ENVIRONMENT |
| host-build | 0 | ENVIRONMENT |

## Diagnóstico y decisiones

Scroll: los consumidores interceptaban wheel con preventDefault indiscriminado; se separa la propiedad del evento y se preserva scroll nativo incluso en límites. Fixture: se capturaban datos reactivos de Vue para el transporte IPC; se materializan instantáneas JSON antes de transferir resultados, sin eliminar aserciones. El error de clonación anterior y la reconexión real requieren reproducción nativa; no se acredita su resolución efectiva. Se conservan las pruebas existentes y se añade cobertura wheel y condiciones.

AND por defecto; grupos anidados, NOT por negación de nodo, XOR paridad impar, NAND/NOR/XNOR negación de los operadores base. Límite de 16 hojas ya existente, 16 grupos y profundidad 8 por seguridad estructural y coste acotado; igualdad vectorial exacta por componentes; OR acredita la primera rama positiva verdadera, AND todas, XOR las positivas necesarias conforme al resultado; las ramas negadas no consumen triggers. Consumo solo al seleccionar efectivamente una transición. Grupos inválidos no activan una transición ni siquiera bajo NOT. Conservar semántica de condiciones planas válidas sin migrador. Duplicados en expresiones nuevas se validan; reparar referencias ausentes antes de activar. Fuentes mundiales Vector3 derivadas de la muestra efectiva de movimiento; se conservan las anteriores horizontales X/Z. No se introducen dependencias.

## Pendientes

Build de Editor/Runtime, QA nativo, reconexión y diagnóstico definitivo, scroll real y controles tipados, poses y paridad Preview/Play/Runtime para condiciones nuevas, fidelidad visual, reapertura y Undo/Redo nativos integrales, cobertura completa de grupos/comentarios/selección mixta/docking/segmentos, benchmarks y CSP independiente. La cobertura nativa añadida no acredita toda la interacción ratificada. No se certifican las 211 disposiciones como superadas. Evidencias anteriores (168 PASS, 1 FAIL, 92 checks y build 991/451) preservadas como históricas, no se suman a la ejecución actual. Documentación web generada no renovada si faltan dependencias. No se ha aprobado ni cerrado el Gate.

## QA local

`npm run test:suite -- animation-tree --only animation-graph-authoring --only animation-tree-authority --only animation-tree-core --only event-graphic-locomotion --only scripting-typed-analysis --only scripting-typed-runtime --only scripting-typed-typescript --only animation-tree-electron --only host-build`

Radiance no requiere repetición independiente por este alcance.
