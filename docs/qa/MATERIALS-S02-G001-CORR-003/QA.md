# CORR-003 — QA y estado de implementación

Fecha 30/11/2026. Baseline CORR-002 verificado por SHA-256. No se verificó equivalencia con la carpeta local del usuario. No se modificó Radiance ni se reabrió S05/S09.

## Diagnóstico y cambios

- ProjectPanel seleccionaba el activo en dragStart y limpiaba la selección en goto. Se separa gesto/navegación de selección explícita; InspectorDock resuelve la identidad vigente del recurso y permite bloquearla por instancia del dock. El historial reconcilia la identidad tras restauración. No se acredita todavía la regresión de selección de nodos ni el arrastre nativo entre ventanas.
- AssetInspector conserva inspectores especializados y proporciona representación contextual al resto. Texturas muestran imagen real y dimensiones; audio utiliza su elemento nativo, fuentes FontFace y metadatos según el recurso. La cobertura de previews especializados (por ejemplo, modelos 3D) es parcial. No se exponen filtros, mipmaps, aniso, compresión u otros ajustes cuya autoridad y consumidor de importación no fueron acreditados uniformemente.
- Apply/Revert permite elegir 2D, cruz horizontal/vertical o panorama 2:1. La imagen LDR permanece como el mismo activo; environmentMapping se almacena en metadata. Se valida al aplicar, convierte sRGB a RGB lineal y limita las caras a 64 px según el contrato actual de Radiance. El host reutiliza validateCube, equirectangularCube y sampleCube mediante API pública; no introduce un proveedor óptico. El mapa no se recalcula por frame. La fidelidad de orientación, rendimiento y calidad de fondo necesitan QA gráfico.
- ShaderResourceInspector presenta metadatos reales, parámetros, constantes, condiciones/stages, GLSL resaltado mediante CodeMirror, validación superficial mediante el Renderer existente, referencias y acción Create Material. El código generado se deriva del grafo y se protege setShaderCode. La validación de post y las vistas previas gráficas no se duplican: permanecen en el editor existente. Cobertura de preview y edición/compilación de todos los recursos pendiente.
- Runner histórico: el registro local CORR-002 alcanzó 14 comprobaciones, pero el timeout exterior de 60s es inferior a los presupuestos de fases y limpieza. Se alinea el timeout exterior con qaBudgets y se propaga t.signal sin alterar las aserciones ni los presupuestos internos. Causa exacta de la cancelación Windows y cierre efectivo de procesos aún no acreditados.

## Evidencia ejecutada

- 34/34 Node PASS: 5 nuevas de entorno, 6 de materiales, 12 de slots, 11 de relieve (node.log).
- 22/22 Node PASS: transporte/runner QA existente (qa-transport.log). Total 56/56; no incluye Electron ni GPU.
- 19/19 comprobaciones sintácticas finales: JS/MJS, bloques script Vue/fixture y facade TS con soporte nativo experimental; no compilación de templates ni typecheck integral (syntax.log).
- npm ci bloqueado por zip-stream@4.1.1 no cacheado; sin resolución del registro en el entorno (npm.log/network.log).
- npm run build no disponible por Vite ausente (build.log).
- Dos runners Electron intentados: ENVIRONMENT por ausencia de Vite; ninguna comprobación de sus fixtures ejecutada (electron.log).
- Fixture asset-inspector-integrity contiene 20 comprobaciones previstas; no se acredita PASS. Histórico CORR-002: corr002-local.log, no se traslada como QA CORR-003.

## QA local pendiente

```cmd
npm ci
npm run build
npm run test:suite -- asset-inspector-integrity
npm run test:suite -- material-editor-refinement
npm run test:suite -- model-material-inspector-ux
node --test scripts/test-material-surface-detail-s01-g001.mjs scripts/test-qa-http-transport.mjs
npx --no-install electron --version
npm run test:suite -- model-material-inspector-ux-electron
npm run test:suite -- material-editor-unified-electron
npm run test:suite -- asset-inspector-integrity-electron
npm run electron
```

Verificar arrastre real desde Project a material, carpeta Atrás, undo/redo, lock/unlock, selección de nodos y eliminación de activos, previews, Apply/Revert con cruces y panoramas reales, HDR/EXR heredados, asignación SkyMap y Play, GLSL manual y generado, ventanas desacopladas, persistencia al reabrir y exportar Runtime. Comparar visualmente con las referencias de Unity y captura del shader aportada. No se acreditan mejoras de CPU, GPU, RAM o VRAM sin benchmarks. Estado: implementación parcial, compilación no verificada, QA local pendiente, no aprobado, no cerrado. No se declara resuelta obligación histórica alguna.
