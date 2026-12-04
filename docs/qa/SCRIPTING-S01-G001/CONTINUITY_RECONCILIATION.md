# Continuidad documental — Century Engine / Typed Node API S01-G001

Fecha: 01/12/2026. Madurez: preestable.

## Autoridad y cierre de Materiales

Se formaliza el cierre excepcional de `CENTURY-ENGINE-MATERIALS-S02-G001-CORR-004-RESOURCE-AUTHORITY-AND-UNITY-LIKE-INSPECTOR-CONSOLIDATION` en aplicación de `CE-MATERIALS-CA-001-EXCEPTIONAL-CLOSURE-AND-ROADMAP-CONTINUITY` y disposiciones 1–10 de `CLOSURE_AND_OPENING_RATIFICATION.md`. No constituye nuevo Amendment, nueva aprobación ni cierre integral. R01–R18, 88+148+78 disposiciones y Amendments conservados. El estado de formalización pendiente en los documentos originales corresponde al corte histórico anterior; este documento registra el corte vigente.

- Aprobación funcional y editorial ratificada por el usuario.
- Build Editor/Runtime PASS; 13/14 suites PASS; Material 30/30, Asset 56/56, Model 16/16, Shader Graph 16/16, Jolt WASM 14/14, carretera 25/25.
- VFX: 155 PASS y una incidencia ENVIRONMENT. El summary conserva un test fallido dentro de esa suite, sin acreditar un defecto funcional. No se reclasifica el resultado.
- `summary.json` original recuperado de `test-results/consolidated-qa/2026-12-01T23-25-16-296Z-96f7ad8d/summary.json`; copia byte a byte en `docs/qa/MATERIALS-S02-G001-CORR-004/windows-final-consolidation-summary.json` (SHA-256 `d84dc1345bb8cea2fdc5bb8374bc48872ec626833664edff02850428583df2c3`). Perfil `materials-corr004`, Windows, Node v26.13.1; `sourceDifferences=[]`.
- La matriz de 332 requisitos conserva todas las columnas y estados históricos; solo se agrega una columna de formalización general. No se acredita ningún requisito nuevo por este cierre.

## Obligaciones conservadas bajo Materiales CORR-004

1. Última ejecución íntegra de VFX Electron.
2. Drag & Drop entre ventanas nativas y paridad acoplada/nativa.
3. Paridad integral Editor, Play y Runtime exportado.
4. Diagnóstico X4122, cero advertencias propias y separación de la advertencia CSP histórica.
5. Mediciones comparativas de CPU, GPU, RAM, VRAM, recursos y ciclo de vida.
6. Cobertura contractual restante, formatos y compresión condicionados al soporte efectivo.

Sin reapertura automática, traslado ni nueva ejecución de QA. Conservar las evidencias históricas según su versión.

## Reconciliación de fuentes

SOURCE_BASELINE declarado: `CENTURY_SCRIPTING_S01_G001_BASELINE_AUDIT_SOURCE_BASELINE.zip` (5.971 archivos). ZIP recibido: `CENTURY_ENGINE_GAMEPLAY_S01_G001_CONSUMERS_PARTIAL_SOURCE_BASELINE.zip` (6150 archivos), SHA-256 `44d1ed052eb6a44641ba1264ebebf098d1ea7f239477c83a4b06d0bf455387a2`. El Ledger adjunto coincide byte a byte con el Ledger incluido en el ZIP recibido: `fa122527669ee1182cfd3f3d24647124bfc3be94e20f6437eb8180a44c363b65`. No se ha encontrado el ZIP declarado mediante la búsqueda por nombre.

Las 1.761 fuentes QA coinciden individualmente con `BASELINE_REFERENCE_INVENTORY.json`; huella `ef7037ea7538723bff941132f6b3e3d28e89e6f108380ba01666d4858bf720ad`. Las 35 adicionales también coinciden: `6fe55abcdc893ff6b87249420ffb644eb01eb0ce8cbc111fab90f5b14fe06baf`. Ambas huellas coinciden con la verificación local suministrada por el usuario. El summary original confirma la huella QA y ausencia de diferencias. El bloqueo previo por correspondencia local queda resuelto para estos inventarios.

El paquete completo tiene una diferencia de cantidad de +179 archivos respecto a lo declarado. No se ha establecido el conjunto exacto de diferencias, ni que las entradas adicionales sean exclusivamente evidencias. Sin inventario integral oficial o ZIP exacto no se declara equivalencia de todo el paquete; no se modifica producción ni se construye un SOURCE_BASELINE sustituto. El inventario integral adjunto registra el paquete efectivamente recibido, no el oficial declarado.

## Scripting

Gate `CENTURY-ENGINE-SCRIPTING-S01-G001-TYPED-NODE-API-AND-CONTEXTUAL-INTELLISENSE`: autorización literal vigente. Autoridad `CE-SCRIPTING-CA-001`; requisitos R80–R101 y disposiciones 11–68 conservados. Estado: AUTORIZADO / IMPLEMENTACIÓN BLOQUEADA POR IDENTIDAD INTEGRAL DEL PAQUETE, no por el antiguo cotejo local. La auditoría preliminar de 41 tipos y 71 pruebas PASS se conserva como evidencia histórica, no se repite. No se inicia View Modes ni la segunda consolidación general.

Próximo paso: recibir el ZIP oficial o su inventario integral verificable para reconciliar el adjunto; luego completar la auditoría de capacidades públicas y ejecutar el Gate ya autorizado. No se solicita otra autorización. No se ha implementado ni ejecutado QA nuevo de Scripting.

## Resultados de la ejecución recuperada

| Suite | Estado | PASS (casos del runner) | FAIL (casos del runner) | Duración ms |
|---|---|---:|---:|---:|
| host-build | PASS | 0 | 0 | 117678 |
| material-editor-refinement | PASS | 15 | 0 | 876 |
| asset-inspector-integrity | PASS | 37 | 0 | 859 |
| model-material-inspector-ux | PASS | 12 | 0 | 499 |
| material-historical-regression | PASS | 137 | 0 | 2388 |
| physics-material-node | PASS | 8 | 0 | 549 |
| physics-material-packages | PASS | 3 | 0 | 2092 |
| generic-gameplay-world-jolt | PASS | 14 | 0 | 914 |
| material-editor-unified-electron | PASS | 1 | 0 | 42152 |
| asset-inspector-integrity-electron | PASS | 1 | 0 | 40476 |
| model-material-inspector-ux-electron | PASS | 1 | 0 | 34296 |
| shader-graph-gestures-electron | PASS | 1 | 0 | 34634 |
| vfx-inspector-regression | ENVIRONMENT | 155 | 1 | 29274 |
| road-material-regression | PASS | 25 | 0 | 1433 |

Los contadores de los fixtures Electron son independientes de los contadores de casos del runner. No se suman ni se extrapolan.
