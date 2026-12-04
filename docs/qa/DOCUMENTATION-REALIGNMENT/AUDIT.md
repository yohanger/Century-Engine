# Auditoría de consistencia documental — 03/12/2026

**Gate:** CENTURY-DOCUMENTATION-API-S01-G001-CONT-INTEGRAL-DOCUMENTATION-AND-ENGINEERING-BIBLE-REALIGNMENT. **Estado:** candidato parcial, abierto. Ratificación: `RATIFICATION.txt` (236 disposiciones).

## Fuente y autoridad

Entrada CONT-003, 8.481 archivos, CRC y manifiesto PASS, SHA-256 `6e2b40c791eda0fcda6b17e0134b2be17e07566bd1005110b886e40984e63837`. No se acredita equivalencia integral con instalación local ni se dispone de `filmmaker-mobile/`. La aprobación de CONT-003 no equivale a PASS integral. Preservar contratos, QA y obligaciones residuales. No se modifican fuentes de ejecución.

## Inconsistencias observadas y tratamiento

| Hallazgo | Autoridad consultada | Tratamiento |
|---|---|---|
| AnimationTree descrito como nodo sin Transform | Registro de nodos, `animation-tree.js`, CA-007 | Herencia Mesh, tipos y recursos corregidos |
| Manual anterior presupone condiciones planas AND | `blend-tree.js`, CA-009, `AnimationConditionEditor.vue` | Expresiones anidadas, modalidades vectoriales, límites y triggers |
| Configuración de locomoción en Events obsoleta | CA-007, `graphic-motion.js`, `play-anim.js` | Contrato interno y fuentes del BlendTree |
| Atajos, cables y grupos incompletos | `graph-canvas.js`, `graph-authoring.js`, CA-008 | Guía de autoría y estados de QA actualizados |
| Post Processing incompleto | `postvolume-behavior.js`, `postvolumes.js`, CA-001/002 de Post | Perfiles, pesos y comportamiento; R33 pendiente |
| Referencias de render WebGPU/entorno no acreditadas | `src/engine/runtime/render/renderer.js` y adaptadores | WebGL2 y perfiles reales; no certificar calidad gráfica |
| Agua/atmósfera histórica presentada sin distinguir estado | CA-CF-002-AM-002, `src/engine/runtime/fluids/century-water.js` y consumidores | Biblioteca voxel disponible; integración en pausa; separar superficie legacy/deprecated de capacidad activa |
| Inventario anterior no incluye Radiance | `vendor/century-radiance/` | Incorporar raíz a generador, marcar ausencias y distinguir dist vendorizado |
| Portal no acredita vigencia del código | generadores existentes y lockfile | Huella SHA-256 de fuentes y versiones de herramientas; comprobación de igualdad de salida |

## Cobertura y restricciones

Consultar `MODULE_MATRIX.md`, capítulos 00–19 y anexos generados. Inventario AST es extracción estática, no resolución semántica completa. No se ha acreditado una auditoría exhaustiva de licencias transitivas, todos los ejemplos, todos los consumidores dinámicos ni todos los conflictos posibles. La estructura de seis áreas se refleja en el índice conservando los capítulos anteriores; no se renumeraron ni suprimieron. La copia histórica preserva las fuentes originales de la Biblia y manual; el PDF integral previo se mantiene. Versiones de generación disponibles: marked 4.0.19, TypeScript 5.8.3; lockfile exige 12.0.2 y 5.9.3. El portal está marcado provisional y el check estricto rechaza la discrepancia. npm EAI_AGAIN; no se cambia el lockfile ni se distribuyen dependencias temporales. Exportación integral PDF: TIMEOUT; PDF provisional 29 páginas de capítulos, no de anexos. El PDF histórico permanece como tal. Los anexos completos generados están en Markdown y portal.

QA de contenido 25 PASS; prueba de API productiva no inicia por @vue/reactivity ausente; Electron no inicia por Vite ausente. No se acredita QA de runtime o visual del portal ni compilación. `summary.json` y logs separan estas limitaciones. Los casos pendientes de AnimationTree, Post Processing, rendimiento, seguridad CSP, documentación visual y licencias quedan abiertos. No se modifican sus autoridades originales.
