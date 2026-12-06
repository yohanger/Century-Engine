# Evidencias S05

Gate CE-EDITOR-S05-G001-RECURSIVE-HIERARCHY-EXPANSION-AND-COLLAPSE. Baseline `6a3a6d63d3f1ae91e5a349805f16604b9538c053`. 1,616 archivos auditados, cuatro inventarios SHA-256 de Git blobs normalizados coincidentes. `SOURCE_BASELINE_PARTIAL.zip` contiene originales de archivos reemplazados, exclusivamente para reversión; no descomprimirlo sobre el proyecto al aplicar CHANGE.

131 PASS, 0 FAIL de lógica, cinco grupos ejecutados secuencialmente mediante `node scripts/qa-suite.mjs <grupo>` (el checkout parcial carece de package.json). Electron: ENVIRONMENT por Vite ausente (node:test registra 1 FAIL de infraestructura; ningún caso de fixture ejecutado). Perfil completo: ENVIRONMENT por public/ ausente. Build BLOCKED.

Ejecutar localmente `npm run test:suite -- editor-s05`. No se acredita QA funcional ni build. Los logs baseline preservan fallos previos. El cambio de expectativas retiradas de Workspace se fundamenta en CR-CA-021 y CR-CA-022; no se modifica el código de visualización.

Las pruebas de profundidad y amplitud son lógicas; no se acredita rendimiento visual extremo. Los scripts de QA extraen funciones productivas con dobles controlados cuando requieren Vue. La fixture Electron utiliza componentes productivos y reopen en procesos separados.
