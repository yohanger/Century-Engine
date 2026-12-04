# Typed Node API — avance de implementación

01/12/2026. Gate `CENTURY-ENGINE-SCRIPTING-S01-G001-TYPED-NODE-API-AND-CONTEXTUAL-INTELLISENSE` autorizado literalmente. El usuario ratificó el ZIP local de 6.150 archivos `CENTURY_ENGINE_GAMEPLAY_S01_G001_CONSUMERS_PARTIAL_SOURCE_BASELINE.zip` como autoridad vigente. Se incorpora el delta documental de cierre excepcional de Materiales; se preservan las 68 disposiciones y R80–R101. Gate abierto, sin iniciar View Modes.

Primera unidad: interfaces discriminadas de tipos nativos, especialización de propietarios, resolución conservadora de referencias literales autoradas y proyecciones Code/VS Code. No se anuncian métodos adicionales sin respaldo del Runtime. La auditoría por subsistema, referencias de instancias dinámicas, jerarquías completas, QA Electron, build/export y mediciones permanecen abiertos hasta su acreditación.

## Resultado de la primera unidad

Autoridad de tipos: game-api.d.ts declara 41 handles discriminados y 41 propietarios. scripts/sync-extension.mjs deriva el catálogo sin otra lista manual de tipos. La especialización de CharacterBody3D reutiliza su capacidad física existente; se reconoce LightHandle.area; se conserva object3D y el mecanismo de identidad. No se modificó el Runtime ni se añadieron facultades no demostradas. Se incorporaron sobrecargas de referencias literales ID/nombre/ruta absoluta, raíz de Prefab y resultado de instanciación de escena, con caída conservadora en referencias desconocidas y colisiones autoradas. Code y el plugin existente consumen la proyección del proyecto. Sin garantía de cobertura para cambios dinámicos de escena o referencias de instancias, rutas relativas y análisis de flujo general. Las declaraciones de los 41 tipos no equivalen a auditoría completa de las facultades por subsistema.

## QA ejecutado

Perfil `scripting-typed-node`, runner existente, Node v22.16.0 Linux. TypeScript disponible 5.8.3; lockfile 5.9.3. Faltan las dependencias de CodeMirror, Three, Jolt, Vite, generador web y empaquetado VSIX. No se alteró el lockfile; se utilizó temporalmente TypeScript global sin incluir node_modules. `--list` correcto; declaraciones tsc exit 0; documentación Markdown regenerada; portal web no regenerado por falta de marked. VSIX histórico permanece sin modificar: el código fuente del plugin y sus declaraciones sí cambiaron; empaquetar e instalar una nueva versión es pendiente. No declarar actualizada la extensión instalada.

Evidencias: `test-results/consolidated-qa/2026-12-02T01-11-06-127Z-7ea6303f/`. Hora UTC 02/12, fecha de intervención local 01/12. Resultado global FAIL; sourceDifferences=[].

| Suite | Estado original | PASS | FAIL contados por runner |
|---|---|---:|---:|
| scripting-typed-analysis | ENVIRONMENT | 47 | 1 |
| scripting-typed-typescript | PASS | 9 | 0 |
| scripting-typed-runtime | FAIL | 23 | 3 |
| scripting-typed-historical | FAIL | 66 | 1 |
| host-build | ENVIRONMENT | 0 | 0 |
| scripting-typed-electron | BLOCKED | 0 | 0 |

145 PASS. Las tres aserciones preexistentes se reprodujeron con las fuentes de entrada y el mismo TypeScript (baseline-regressions.log: 27 PASS, 3 FAIL): NS-18, NS-21 y Referencia, documentación multilineal y sobrecargas de señales (lightningImpact). Los errores de importación conservan la clasificación ENVIRONMENT del runner; no se modificaron tests históricos ni se silenciaron fallos. No se repitió QA de Materiales.

## Estado y pendientes

Gate abierto, implementación parcial. Sin aprobación, cierre, build vigente ni acreditación de cero advertencias propias en la cadena completa. Restan auditoría integral de facultades públicas, jerarquías y contexto dinámico, resolución por escena/instancia, ejecución efectiva de allDefs y pruebas físicas, diagnóstico con parser Code, VSIX nuevo y ejecución en VS Code, documentación web, QA Electron y Runtime exportado, regresiones históricas y rendimiento comparable. R80–R101 y las 68 disposiciones no se reducen. La ratificación actual del ZIP local de 6150 archivos supera el bloqueo documental histórico de identidad integral; no se reescribe el registro anterior. Entrega incremental sin declarar completo el Gate; View Modes y segunda consolidación siguen en Queue.
