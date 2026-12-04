# CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S01-G001-LEGACY-ENVIRONMENT-REMOVAL

AUTORIZADO · ABIERTO. CR-CA-021. Entrada: CENTURY_ENGINE_S09_G001_REV3_SOURCE_BASELINE.zip, SHA-256 1c691a48b41107d6ca24fe3e7f0e2388f6b016a737f2deb67c0a2e61fa8eac53; 4994 archivos, Radiance 523/523. Cambios locales no publicados NO VERIFICADOS.

Objetivo: retirar todos los sistemas ambientales anteriores, preservando el motor esencial. No sustituir meteorología ni avanzar la integración de Radiance. No modificar formatos, scripts de usuario ni proyectos arbitrarios de forma silenciosa. La conservación de fuentes históricas corresponde a baselines anteriores, no a proveedores activos.

| Requisito | Criterio |
|---|---|
| R01 | Inventario de productores, consumidores, APIs, recursos, dependencias y licencias; demostrar ausencia de consumidores rotos. |
| R02 | Separar datos esenciales del jugador/nivel de meteorología sin cambiar comportamiento. |
| R03 | Retirar cielo procedural, astronomía, ciclo y control automático de luces. |
| R04 | Retirar meteorología, nubes, precipitación, rayos/truenos, tornado y niebla atmosférica/volumétrica. |
| R05 | Retirar interfaces, APIs, comandos, persistencia específica, recursos y dependencias exclusivas; distinguir funcionalidades compartidas. |
| R06 | Conservar luz manual, bake temporal, materiales, agua independiente, terreno, física, navegación, gameplay, postprocesamiento no atmosférico y exportación. |
| R07 | Compilar Editor/Runtime; QA Node, pruebas de creación/apertura y Play/Runtime, y verificar recursos/serialización y ausencia de referencias rotas. Preservar evidencia de pruebas retiradas sin contabilizarlas como PASS. |
| R08 | Ledger seis hojas, evidencia, delta reproducible, baseline sin builds/cachés, SHA-256, aprobación y cierre explícitos. |

Fases siguientes no autorizadas: S02 Scene, S03 GameMode, S04 Renderer, S05 integración definitiva Radiance. S09 Radiance suspendido sin cerrar; obligaciones S08 preservadas; S10 bloqueado. R02 es separación mínima dentro de S01, no implementación de GameMode ni cambio de esquema persistido.

Referencia técnica UE4.1 ratificada, solo consulta. Sin dependencias nuevas ni Git. No acreditar rendimiento sin mediciones comparables.

## REV4 — CR-CA-022

La conservación de bake temporal y proveedores anteriores de R06 queda sustituida por retirada integral conforme a CR-CA-022; la infraestructura de luz nativa, datos y materiales permanece. Ver evidencia `docs/qa/ARCH-REALIGNMENT-S01-G001-REV4/QA.md`. QA gráfico y build pendientes, Gate abierto.

## Cierre documental autorizado — 28/11/2026

Aprobación expresa del titular: viewport oscuro aceptado tras retirada de proveedores. Evidencias previas de build Editor/Runtime PASS y focal 11/11; fuente local aportada con API VS Code sincronizada. CERRADO DOCUMENTALMENTE por ratificación, no se declara QA gráfico integral, exportación, persistencia ni rendimiento acreditados. Se preservan observaciones de REV4 y pruebas históricas. Radiance permanece suspendido.
