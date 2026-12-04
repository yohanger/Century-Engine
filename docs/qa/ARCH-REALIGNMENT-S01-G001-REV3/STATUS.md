# S01-G001 — Revisión 3 · 28/11/2026

Gate abierto, parcial. Entrada: REV2 SOURCE_BASELINE, SHA-256 94b35bff39243e58274045f94602f5d86ce14ee2003bc743db96a93c3baa7e14, 4999 archivos. Cambios locales no publicados NO VERIFICADOS. Sin nuevas dependencias ni versión. Radiance congelado byte a byte.

## Alcance efectuado
Retirada de simulación y visual de tornado, destrucción y combustión meteorológica, fuerzas sobre jugador/cuerpos, desprendimiento de vegetación, suspensión de agua asociada, parámetros, señales, bindings VFX y consumidores. Cinco módulos de producción eliminados; 27 archivos de producción modificados. Se retiran 37 archivos dedicados de pruebas/fixtures/benchmarks; evidencia histórica disponible en REV2. Pruebas mixtas conservan las aserciones de física, agua, VFX, terreno, nubes y viento que siguen vigentes. Se conserva el solver y las transacciones independientes de agua, la combustión meteorológica no es un proveedor de gameplay general. Los datos VFX antiguos descartan únicamente el campo retirado tornadoFlow al validar, sin mutar el original. Los snapshots de agua versión 7 o con suspensión activa se rechazan explícitamente (no perder volumen silenciosamente); los scripts/partidas con funciones retiradas no se migran automáticamente. No se introducen stubs.

## QA
- Runner focal 12/12 PASS. Regresiones seleccionadas entrada 169 PASS / 11 FAIL, salida 163 PASS / 8 FAIL. Los ocho nombres fallidos se reproducen en entrada; no se acredita resolución. Dos bloqueos por Three ausente; otros fallos históricos. Las pruebas retiradas no computan como PASS.
- Sintaxis 44 comprobaciones PASS. Escaneo estático: cero nuevos candidatos a imports no resueltos; 100 candidatos previos restantes. Catálogo 111 grupos sin rutas ausentes. No equivale a resolución de todos los símbolos ni compilación.
- Manifiesto Radiance 523/523 PASS. Referencias de comandos/API regeneradas y extensión sincronizada. Portal web aún obsoleto: dependencia marked ausente. Build intentado: vite: not found. QA GPU, shaders, Editor/Runtime y Electron NO VERIFICADOS. Sin rendimiento acreditado.

## Pendiente obligatorio
R03 completo; R04–R05: cielo procedural, astronomía, ciclo, director meteorológico, nubes, rayos y tormentas, niebla, persistencia ambiental, sus consumidores y portal web. R01, R06–R08 parciales. No cerrar ni avanzar S02. No se requiere autorización nueva dentro del alcance vigente. Preferir SOURCE_BASELINE en carpeta nueva; CHANGE debe aplicarse junto a DELETIONS.txt. Sin pérdida de fuentes históricas (conservar REV2).
