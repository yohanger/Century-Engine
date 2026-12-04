# Continuación integral del Gate de Scripting

01/12/2026. Autorización literal vigente y solicitud expresa de completar la intervención y consolidar el QA anterior y nuevo. Entrada: `CENTURY_SCRIPTING_S01_G001_TYPED_API_PARTIAL_SOURCE_BASELINE.zip`, SHA-256 `79dcd5fd6d10ceb4fbd07fa7c84dfb5ecf74d7eaf5f4223dee379ad3412db357`, 6185 archivos cotejados individualmente sin diferencias. No se reabre Materiales ni Gameplay ni se cambia R80–R101 o las 68 disposiciones ratificadas.

## Plan de implementación

- Proyectar contexto de jerarquías, asociaciones y recursos desde los datos autorados; no inferir identidad de runtime por ID de recurso remapeado. Mantener caída genérica ante incertidumbre.
- Extender análisis existente y plugin de VS Code, no crear otro sistema. Mantener las mismas declaraciones derivadas y no anunciar facultades que no tengan propietario productivo.
- Auditar capacidades efectivas y consumidores por tipo; preservar APIs existentes, distinguiendo los miembros condicionados.
- Ampliar el perfil `scripting-typed-node` con pruebas nuevas y regresiones afectadas; conservar sus archivos originales, dependencias explícitas, estados y evidencia. Verificar entorno y registrar límites de ejecución.

Estado inicial: en ejecución; no cierre ni aprobación. View Modes y segunda consolidación permanecen Queue.

## Implementación y verificación al término de la continuación

Se comparten las proyecciones de contexto para Code y VS Code, con rutas relativas, nombres, IDs estables de autoría, padre, raíces de Prefab y escenas instanciadas directas. Los IDs remapeados no se anuncian como IDs de recurso. Una referencia ambigua conserva la firma común. Se añaden constantes literales, intersección de miembros comunes de uniones y control conservador del ámbito de declaraciones. No se sustituye el analizador. Se delegan `Area3D.overlaps`, `Camera3D.acquire` y los controles de Camera Shake en sus autoridades productivas, validando el handle antes de actuar. El inventario `PUBLIC_CAPABILITIES_AUDIT.csv` distingue capacidades respaldadas, servicios generales y puntos todavía pendientes. La auditoría es estática; no equivale a 41 verificaciones de Runtime.

### QA acumulado

`npm run test:suite -- scripting-typed-node --list` y `npm run test:suite -- scripting-typed-node`. Se preservaron los archivos anteriores del perfil y se añadieron contexto, ciclo de vida, señales, Camera Shake, editables y Prefabs. Ejecución final: `test-results/consolidated-qa/2026-12-02T01-33-20-612Z-942e0c44/summary.json`. El primer intento también se conserva (`2026-12-02T01-32-11-970Z-eccf8c0e`). Los estados son los del runner, sin convertir fallos a PASS. Se ajustaron dos fixtures: el cursor se sitúa en el punto de edición, no tras cerrar el ámbito; la comprobación textual ahora exige la misma proyección en ambos consumidores. Se conservan las aserciones funcionales y se añade prueba negativa de ámbito cerrado. No se cambió el runner.

| Suite | Estado | PASS | Failures contadas por runner |
|---|---|---:|---:|
| scripting-typed-analysis | ENVIRONMENT | 53 | 1 |
| scripting-typed-typescript | PASS | 9 | 0 |
| scripting-typed-runtime | FAIL | 94 | 48 |
| scripting-typed-historical | FAIL | 95 | 3 |
| host-build | ENVIRONMENT | 0 | 0 |
| scripting-typed-electron | BLOCKED | 0 | 0 |

251 PASS; 49 casos FAIL reproducidos sobre el baseline parcial (17 Area, 16 señales propias, 11 audio, 2 Prefabs, NS-18, NS-21, lightningImpact). Las tres últimas aserciones ya constaban en el QA parcial anterior. Las restantes constan en `continuation-evidence/baseline-test-*.log`. Tres casos identificados ENVIRONMENT y un archivo sin reporte de caso por importación fallida (Jolt/Three), incluidos en los conteos del runner; no equivalen a cuatro fallos de producto. Las pruebas anteriores de señales emplean fixtures con representaciones simplificadas, no constituyen certificación de física o audio real. No se corrigen las obligaciones históricas mediante una supresión de aserciones. Fuente de QA: 1766 archivos; SHA-256 c41427a5f26c1406a2b365f17cdff7b8d4140f79d6670452f3ae87ff7a23ffef; sourceDifferences: []. TypeScript 5.8.3, no la versión de lock 5.9.3. Falta CodeMirror, Three, Jolt, Vite, marked, JSZip/vsce; VSIX previo preservado. Documentación Markdown regenerada; portal no regenerado. Las pruebas nuevas de Runtime real están registradas, pero no se ejecutaron por dependencias ausentes.

### Costes y límites

Microbenchmark comparativo `continuation-evidence/projection-benchmark.json` sobre 101, 501 y 1001 nodos sintéticos, siete muestras tras calentamiento. A 1001 nodos: mediana 7.934 ms y 92.163 bytes antes; 36.710 ms y 2.237.951 bytes después. Se amplía cobertura pero aumenta tiempo/tamaño; no se acredita optimización. No es medición de RAM/CPU/GPU del juego ni de latencia real de Code/VS Code. Pendiente optimizar tamaño de declaraciones, ampliar contexto de instancias anidadas, flujos de asignaciones y parámetros no resueltos, revisar capacidades restantes por contrato y ejecutar QA productivo de Code, VS Code instalado, Runtime y exportación. No se declara cero advertencias ni finalización integral. Cierre y aprobación no proceden; View Modes y segunda consolidación permanecen Queue.
