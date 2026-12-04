# QA — CR-CA-029 · S05-G001

Fecha de autorización: 29/11/2026. CR-CA-027/028 vigentes. Fuente de entrada OPTICAL_COMPOSITION, 5.306 archivos, SHA-256 `803cbf8fa424a03005e4f10886528fdb7a314bcc515303ff2e1a11ee8b879a04`. Auditoría en `audit.md`. El resultado local de entrada (119/119, builds PASS con advertencias, arranque reportado) se conserva íntegro en `local-optical-composition.txt`; no certifica esta revisión.

## Implementación

- `ShadowManager` aplica presupuestos de perfil, resolución solicitada, prioridad, límites de dispositivo y planificación de capturas estáticas. `ThreeLightingAdapter.renderBorrowed` ejecuta el plan sobre emisores existentes, habilita el backend únicamente durante el dibujo, acredita envíos solo cuando el backend informa el mapa producido, libera mapas denegados y restaura flags. El renderer no planifica ni activa sombras por defecto. Observación de casters rasterizados separada de transporte; cambios de bounds invalidan mapas afectados, deformación no representable se invalida conservadoramente. Observer mantiene mapas de su propio contexto bajo el mismo plan. Capturas HDR auxiliares consumen `capturePlan`, actualizan en la primera cara y restauran estado. No se crea un proveedor de sombras equivalente.
- Se retira GTAO activo del compositor, se conecta el AO existente de Radiance al RenderPass con prepass de profundidad y variantes PBR, protección de luz precalculada y exclusión de VFX. Se preservan hooks y materiales/estado al salir. No se rasteriza otro buffer HDR completo. LookPipeline conserva los efectos independientes. La composición de entrada ya usa Radiance para exposición/Bloom/grade/tone mapping.
- World Settings incorpora perfil de sombras; Inspector incorpora prioridad, se conserva resolución de luz solicitada limitada por perfil. La prioridad y resolución no cambian el fingerprint de transporte. Capturas incluyen presupuesto/plan en su dependencia: archivos de captura con fingerprint anterior pueden requerir Build explícito (no se autoriza reconstrucción automática). No se altera esquema persistido por migración forzada.
- API visual estrecha y asignación explícita de chunk Radiance; no se altera el umbral de warning. Compilación real pendiente, por tanto no se acredita eliminación de advertencias.

## Evidencias ejecutadas en entorno de trabajo

| Comando | Resultado |
|---|---|
| vendor npm test (TS global 5.8.3) | 144/144 PASS, incluye 3 nuevas pruebas de planificación, invalidación y fingerprint |
| node --test scripts/test-radiance-integration.mjs | 15/15 PASS |
| test:suite scene-fixture-diagnostics | 39/39 PASS |
| test:suite occlusion-bake-bounds-integrity | 49/49 PASS |
| vendor verify:imports / verify:manifest | PASS / 526 entradas |
| vendor typecheck | BLOQUEADO en browser: vite/client ausente; núcleo tsc PASS |
| npm ci --offline | FAIL zip-stream@4.1.1; vendor FAIL vite@6.4.6; DNS sin acceso |
| npm run build | BLOQUEADO: vite no encontrado |
| radiance-integration-electron | ENVIRONMENT: Vite ausente; 48 comprobaciones no ejecutadas |

Regresión histórica de 9 suites relacionadas con GTAO/SSR/outline/perf: entrada 48 PASS, 47 FAIL, 3 SKIP de 98; revisión 49 PASS, 51 FAIL, 3 SKIP de 103. El antiguo test de extracción de métodos GTAO ya retirados deja de fallar durante el parseo y ejecuta aserciones adicionales obsoletas, y DG-11 exige los parámetros exclusivos del algoritmo sustituido. No se declara cero nuevos fallos. Deben adaptarse con cobertura equivalente antes del cierre, incluyendo fixture GPU VFX. Logs íntegros `legacy-ao-before.log`/`legacy-ao-current.log`. No se debilitaron esas pruebas.

## QA requerido en Windows/Linux

Conservar cambios locales, comparar hashes con entrada; no asumir equivalencia. Ejecutar vendor `npm ci`, `npm run verify:manifest`, `npm run verify:imports`, `npm run typecheck`, `npm test`, y `npm run qa:webgl` histórico (normal/trazado Intel y SwiftShader conforme a contrato). En raíz `npm ci`, `set LF_QA_REPORT_DIR=%CD%\qa-reports` (CMD), `npm run test:suite -- scene-fixture-diagnostics`, `npm run test:suite -- toolbar-build-popup-electron`, `npm run test:suite -- node-inspector-professional-ux-electron`, `npm run test:suite -- radiance-integration-electron` (48 comprobaciones, 41 previas + 7 nuevas; presupuesto ejecución 90 s para nueva escena). `npm run build`, `npm run electron`. Revisar mapas reales y píxeles, edición/Play/export, materiales personalizados, skinned/instanced/morph, captures, resolución/perfiles, cambios de movilidad y liberación de recursos. No declarar PASS antes del resultado.

## Limitaciones y obligaciones abiertas

No se acreditó browser TypeScript, compilación Vite, compatibilidad de shaders, mapas, recursos, píxeles AO, observer, paridad integral, ni rendimiento. Conservación funcional de materiales deformados y custom requiere QA específico; se emplea invalidación conservadora por dibujo para geometrías deformadas, sin prueba de coste. Recorrido de casters O(n) y prepass de profundidad adicional; no se declara optimización. SSR requiere evaluar depth/roughness, misses fuera de pantalla, composición sin doble IBL y presupuesto de GPU; sombras avanzadas requieren medir filtros, muestras y coste frente a PCF. No se acredita viabilidad ni se excluye requisito. La regresión de 540 muestras S08-R01 sigue sin resolver; repetir escenarios históricos con 540/720 muestras, mismas opciones, hardware y resolución, GPU/CPU/RAM/VRAM y estados. Persistencia/exportación ambiental, Post Process Volume completo, Build independiente, paridad, advertencias propias (incluyendo X4000/X4122 y captura del ratón) y criterios de S07–S09 permanecen abiertos. Catálogo de nodos conserva su compromiso y requiere autorización específica. No se inicia segunda limpieza. S05/S09 abiertos; no se transfiere ni cierra ningún requisito. No hay aprobación de esta revisión.
