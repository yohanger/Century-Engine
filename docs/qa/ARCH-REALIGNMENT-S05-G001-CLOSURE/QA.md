# Cierre excepcional S05 / Radiance S09

Autoridad: `docs/architecture/CR-CA-030-S05-S09-EXCEPTIONAL-CLOSURE.md`. Entrada exacta: `CENTURY_ENGINE_ARCH_REALIGNMENT_S05_G001_NATIVE_COMPATIBILITY_SOURCE_BASELINE.zip`, SHA-256 `4d3047755df80361eb65bad1f16b5f67a53fddf56feb2b4dbea0ac2105c91052`, 5566 archivos regulares, CRC PASS. Manifiesto vendor de entrada: 527 entradas, tamaños y SHA-256 verificados sobre ZIP. No se acredita equivalencia del árbol local completo con el ZIP; los logs muestran la ruta NATIVE_COMPATIBILITY y 527 entradas, y la documentación interna identifica SHADOW_AUTHORITY.

## Evidencia local aprobada

- `local-swiftshader-host.txt`: 54/54 comprobaciones Electron (1 prueba runner PASS, sin fallos), 144/144 pruebas Node del vendor, typecheck núcleo y browser sin error, manifiesto 527/527, 137/137 comprobaciones WebGL2 SwiftShader y builds Editor (1m35s) y Runtime (26.30s) satisfactorios. Inicio Electron registrado; no inferir funcionamiento de todas las funciones.
- `local-intel-uhd605.txt`: 137/137 comprobaciones WebGL2 PASS sobre ANGLE Intel UHD Graphics 605 Direct3D11, sin fallos. Paridad de sombras propias/prestadas en cuatro poses de intersección: máxima diferencia 8-bit 0,0,0,0; mapa y píxeles estables tras retornar; sombras direccionales afectan píxeles reales. AO conserva contribución directa y horneada y materiales de helpers; se acreditan recuperación y liberación en escenarios de prueba. 472 comprobaciones agregadas (144+54+137+137), no 472 tests únicos.
- Titular confirma corrección visual de sombras/intersecciones: «Si, se excelente». Aprobación y cierre excepcionales ratificados. No se extrapola a escenas no evaluadas.

## Pendientes preservados (no trasladados)

Todos los IDs originales de S09-R01–R09, S08-R01–R08 y S07-R09 y criterios de CR-CA-027/028/029 conservan trazabilidad. Se mantienen las limitaciones de `docs/qa/ARCH-REALIGNMENT-S05-G001-SHADOW-AUTHORITY/QA.md`, salvo las verificaciones focales acreditadas arriba. En particular:

| Área | Estado al cierre |
|---|---|
| S09-R01/R04 | Fronteras y emisores: acreditación focal; auditoría exhaustiva de autoridades y consumidores no completada. |
| S09-R02/R03 | Build independiente, coordinación/transacción/cancelación y World Settings integral: pendientes de culminación y acreditación. |
| S09-R05/R06 | Reflection Environment/Specular Occlusion y Post Process Volume: pruebas de módulo satisfactorias; integración integral, mezcla espacial, autoridad residual del host y exposición editorial no acreditadas en su totalidad. Catálogo pendiente de auditoría y autorización específica. |
| S09-R07 | Persistencia, reapertura, invalidación y exportación integral de activos: no acreditadas en su totalidad. |
| S09-R08 | Editor/Play/Runtime evaluados en fixture focal; paridad integral, múltiples escenas y exportación no acreditadas. |
| S09-R09/S07-R09/S08-R01–R08 | Regresión histórica GPU, comparación de 540 muestras gameplay y 720 visuales, perfiles de coste, escalado y estabilidad prolongada: pendientes. SSR y sombras avanzadas/CSM: evaluaciones no concluidas; no se declara viabilidad, exclusión o implementación. |
| Regresiones históricas | Timeline 22 PASS/7 FAIL de revisión anterior; suites antiguas de AO/GTAO con fallos preservados, no reejecutadas ni corregidas por este cierre. |
| Advertencias | Build del playground conserva chunk superior a 500 kB (762.42 kB en Intel); avisos esbuild/npm y Chromium Task Manager conservados. npm audit raíz histórico 21 vulnerabilidades (7 moderadas, 13 altas, 1 crítica), sin evaluación de explotabilidad ni cambios de lock. Vendor 0 vulnerabilidades reportadas en instalación local. |

No se ejecutan pruebas funcionales nuevas en esta intervención exclusivamente documental. No se acredita resolución de pendientes ni rendimiento objetivo. No se modifican fuentes, pruebas, scripts, configuración, dependencias ni funcionalidades. Se preservan los informes previos sin reescritura retrospectiva. Se actualizan ambos Ledgers de seis hojas y el manifiesto documental del vendor. El inventario de artefactos generados excluidos del SOURCE_BASELINE se registra en `generated-exclusions.txt`; el ZIP original permanece intacto y se conservan las fuentes. La reconstrucción exige excluir únicamente esas rutas, además de aplicar el CHANGE documental. Esta exclusión de empaquetado no constituye una limpieza de código; no se acredita compilación del ZIP resultante. Los dist de vendors podrán requerir regeneración conforme a sus scripts existentes cuando se necesiten.

## Estado vigente

S05 y Radiance S09: APROBADOS Y CERRADOS EXCEPCIONALMENTE. Ampliaciones Radiance suspendidas. Segunda limpieza: DESBLOQUEADA PARA AUDITORÍA Y PROPUESTA, no autorizada para implementación. S10 no autorizado.
