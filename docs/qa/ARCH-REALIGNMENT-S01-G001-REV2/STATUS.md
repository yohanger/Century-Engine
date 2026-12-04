# S01-G001 — Revisión 2 · 28/11/2026

Gate abierto, intervención parcial conforme a CR-CA-021. Entrada: CENTURY_ENGINE_ARCH_REALIGNMENT_S01_G001_REV1_SOURCE_BASELINE.zip (SHA-256 verificado). Cambios locales no publicados NO VERIFICADOS. Sin dependencias nuevas ni cambios de versión. Radiance suspendido, directorio íntegro byte a byte. S02–S05 no autorizados.

## Retirada
Se retiran WeatherAudio, síntesis de trueno, perfiles de impacto acústico, regiones y controles, API acústica, comando weatherThunder y PrecipFX (lluvia/nieve/bruma y salpicaduras meteorológicas). Se desconectan los consumidores de editor, runtime, capturas y materiales. La consulta de suelo/agua que utiliza lightning conserva su comportamiento en bolt.ground. Se conservan impactos y ondas hidráulicas, audio general, luz manual, bake temporal, parámetros esenciales y demás sistemas compartidos. La eliminación de cielo, astronomía, director climático, nubes, rayos, tornado, niebla y persistencia meteorológica restante sigue siendo obligatoria en este Gate. El director aún calcula precipitación para otros consumidores; world conserva datos internos de thunder hasta retirar lightning. No se implementa un sustituto.

## QA
- Runner architecture-realignment-environment-removal: 10/10 PASS (incluye cinco pruebas de REV1).
- Comparación de regresiones seleccionadas: entrada 129 PASS / 20 FAIL / 9 skip; salida 113 PASS / 19 FAIL / 9 skip. Los 19 fallos restantes se reproducen en entrada; se retiran pruebas de funcionalidades suprimidas, no se computan como correcciones. Se preservan aserciones ajenas en pruebas mixtas (agua, VFX, GTAO, Timeline, Nature); fixture VFX pasa de siete a cinco perfiles reales, mínimo nueve comprobaciones en vez de diez por retirada de precipitación. QA histórico permanece en REV1.
- Sintaxis: 35 comprobaciones, cero errores. Escaneo estático: cero nuevos candidatos a imports no resueltos; 104 candidatos preexistentes restantes, incluidos fragmentos de fixture. No equivale a resolución completa. Catálogo 113 grupos, cero rutas ausentes.
- Referencia API/comandos generada; gen-docs --check PASS. Portal public/docs/content.js no regenerado: marked@12.0.2 no disponible, DNS EAI_AGAIN; ejecutar npm run docs:build con dependencias exactas.
- Compilación Editor/Runtime y Electron NO VERIFICADOS: dependencias exactas ausentes. Manifiesto Radiance 523/523 PASS. No se acredita rendimiento ni QA local.

## Compatibilidad y entrega
Los proyectos/scripts que invoquen explícitamente APIs/comandos retirados necesitan revisión; no se reescriben automáticamente ni se mantienen stubs. DELETIONS.txt contiene rutas realmente eliminadas respecto a REV1. CHANGE requiere eliminar esas rutas y superponer archivos; preferible extraer SOURCE_BASELINE en carpeta nueva. Ledger de realineación activo en docs/ledger/CENTURY_ENGINE_ARCH_REALIGNMENT_LEDGER.xlsx; snapshot anterior dentro de Radiance permanece congelado. Requisitos R01,R04–R08 parciales, R02 acreditado por pruebas Node, R03 pendiente. Gate sin cierre ni aprobación de implementación.
