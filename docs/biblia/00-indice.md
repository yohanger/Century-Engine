# Biblia Técnica de Century Engine

Referencia de ingeniería del repositorio **0.26.13**. Edición documental: **3 de diciembre de 2026**. Fuente de entrada: `CENTURY_ANIMATION_TREE_S01_G004_CORR001_CONT003_CANDIDATE_SOURCE_BASELINE_PARTIAL.zip` (8.481 archivos; SHA-256 `6e2b40c791eda0fcda6b17e0134b2be17e07566bd1005110b886e40984e63837`). Inventario y CRC verificados. La equivalencia con instalación local completa no acreditada. La edición del 24/11/2026 se preserva en `docs/biblia/historico/2026-11-24/`.

Esta referencia se dirige a quienes desarrollan o mantienen el motor; para crear videojuegos utiliza el [manual del editor](#/editor) y la [API JavaScript](#/api-intro). No sustituye los contratos vigentes ni los resultados QA. El PDF histórico del 15 de noviembre se conserva en `docs/biblia/historico/LevelForge-2026-11-15.pdf` (139 páginas).

## Cómo utilizarla

1. Identifica el propietario de la operación en los capítulos de arquitectura.
2. Consulta el índice de fuentes para localizar símbolos, imports, líneas y componentes; contrasta el contrato y sus enmiendas.
3. Sigue el flujo hasta el consumidor, la persistencia y el ciclo de vida de recursos.
4. Selecciona pruebas del catálogo y registra por separado el resultado real.

**Evidencia:** observado = fuente presente; contractual = decisión documentada; derivado = extracción estática; no verificado = comportamiento no probado en esta edición. La presencia de código no implica que esté activo, estable, aprobado o cerrado. Los inventarios se regeneran con el portal; el hash de fuentes es distinto del hash del ZIP. El inventario AST no certifica resolución dinámica ni semántica de tipos.

## Áreas de consulta

| Área | Capítulos |
|---|---|
| Fundamentos | 01 Arquitectura, 02 Hosts |
| Núcleo | 03 Escenas, 05 Estado, 10 Física y gameplay |
| Sistemas productivos | 06 Modelado, 07 Render, 08 Mundo, 09 Optimización, 12 Audio |
| Lógica y animación | 11 Scripting, 12 Events/Timeline, 16 AnimationTree |
| Herramientas editoriales | 04 Editor, 13 UI, 17 Autoría de grafos |
| Ingeniería y mantenimiento | 14 Distribución, 15 QA, 18 Radiance/Post, 19 Mapa de módulos y anexos generados |

## Estado de esta edición

CONT-003 de AnimationTree fue aprobado expresamente por el usuario; permanece abierto en cuanto a QA funcional y visual, compilación, benchmarks, docking y selección mixta. QA dirigido de entrada: 210 casos PASS, 2/9 suites PASS y 7 ENVIRONMENT. El QA local anterior de CONT-002 (168 PASS, 1 FAIL) no acredita las nuevas expresiones ni el build del candidato posterior. No se renuevan resultados por editar documentación. Post Processing mantiene sus obligaciones pendientes de integración visual, rendimiento y reconstrucción de compositor (R33). Consultar los informes originales de cada Gate, no solo esta síntesis.

**Publicación de esta edición:** el PDF provisional de capítulos comprende 20 secciones numeradas (incluido el índice 00). Los anexos de fuentes y símbolos están disponibles en Markdown y portal; el PDF integral del 24/11/2026 no se ha sustituido. La exportación integral actual superó el límite de ejecución y debe renovarse con las herramientas exactas del lockfile.
