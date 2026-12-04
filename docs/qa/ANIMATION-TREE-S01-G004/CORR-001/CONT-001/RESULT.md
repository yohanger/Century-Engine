# CONT-001 — Resultado del candidato

**CANDIDATO / ENVIRONMENT; Gate abierto.** Autorización de las 13 disposiciones recibida. CA-007 y CA-008 sin cambios. Se mantienen todas las obligaciones residuales.

## Correcciones
- `scripts/fixtures/editor/animation-graph-authoring.html`: ahora crea Editor real, lo registra con setEditor, carga terreno real deshabilitado y sincroniza escena/entorno antes de resetHistory y createBlendTree. Conserva las 10 comprobaciones de interacción nativa y el runner. Limpieza de aplicación, autosave, player, Editor y referencia de store; también se solicita al descargar la página. No se cambia history.js ni se simula terreno.
- `scripts/test-typed-node-api-runtime.mjs`: las comprobaciones de todas las capacidades declaradas consultan el resolvedor productivo createTypeEngine/memberEntries (incluye extends), sin eliminar las aserciones originales. Nuevo caso de herencia verifica unicidad y tipos de color, roughness, metallic, opacity, material y setMaterial para Mesh y AnimationTree; caso negativo de Camera. Ampliación de la prueba de consumidores visuales para operar sobre handles y mallas productivas de ambos tipos, comprobar materiales reales, aislamiento y rechazo de opacidad inválida. Esta ampliación funcional todavía no ha ejecutado por falta de Three.js.
- No se ha modificado código de producción, configuración, catálogo QA, runner, declaraciones ni dependencias.

## Evidencia local de entrada
ZIP original `evidence/local-original.zip` preservado íntegro; consola `evidence/local-console.txt`. Perfil 2026-12-03T18-04-07-267Z-cf5291df: 500 PASS, 2 FAIL, 168 checks de fixture PASS, 12/14 suites PASS. SHA-256 de inventario QA de entrada coincide con la ejecución local: 1856 archivos, 0e8eabf867dd9963a9edc3e32532095decd956e6f5458f9b865142f76e1156ce. No equivale a verificación de todos los archivos de la instalación local. Los resultados históricos se conservan separados del candidato.

## QA de la continuación
- Sintaxis de ambos módulos JS: PASS. Nuevo caso de tipos: PASS (ejecución aislada y dentro del perfil; no se duplica su recuento).
- Perfil dirigido: `npm run test:suite -- animation-tree --only scripting-typed-runtime --only animation-tree-electron`. Linux Node 22.16.0. `evidence/directed/summary.json`: ENVIRONMENT; 141 casos PASS, 5 contabilizados como fail por el runner pero clasificados ENVIRONMENT por ausencia de dependencias. Un archivo adicional de Jolt no llega a ejecutar casos. Scripting: 141 PASS, 3 errores de entorno; Electron: 0 PASS, 2 errores de entorno. `sourceDifferences: []`. Fuente QA resultante: 1856 archivos, a5cbdcc784d3237ae13a79a41afd9134302a7c8ff8f471567c2e52c8dfdbd36e.
- Instalación offline: ENOTCACHED. No se acredita la ejecución de la fixture ni la corrección funcional del caso de materiales. No se detectó defecto productivo de CA-008 mediante estas ejecuciones; no se supone su ausencia.
- Huella de build del Editor antes/después idéntica: 865 archivos, 6c3c1afe58ef3c3f5a9f321133a63904010528af5e226d835e95e6002c98d930. Las únicas diferencias entre fuentes QA son los dos archivos de prueba. Reutilizar evidencias locales de compilación (991/451 módulos) y Radiance, sin reejecutarlas ahora. No se aporta un nuevo build.

## Aceptación pendiente
Ejecutar sobre la instalación reconciliada y dependencias reales:

```sh
npm run test:suite -- animation-tree --only scripting-typed-runtime --only animation-tree-electron
```

Se requieren las dos suites PASS, incluida la fixture nativa (10 verificaciones) y los consumidores visuales reales de Mesh/AnimationTree. Si aparece un fallo adicional, diagnosticar antes de intervenir. No se acredita la fidelidad visual de CA-008 ni los benchmarks; sigue pendiente la selección mixta, docking independiente, cobertura integral de gestos y las restantes obligaciones de CA-007/008. CSP de desarrollo se conserva como obligación de seguridad separada. No se aprueba ni cierra CORR-001 ni CONT-001. No se requieren nuevas dependencias ni refactor productivo para los dos defectos identificados.
