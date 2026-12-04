# Estabilización integral — CORR-002
Fecha: 30/11/2026

## Procedencia y contrato
- SOURCE_BASELINE Consolidation y Ledger: hashes de entrada verificados. 5.514 archivos originales. Árbol de usuario no suministrado íntegramente: equivalencia NO VERIFICADA.
- Declaración integral de 200 cláusulas preservada en docs/architecture. CE-GAMEPLAY-CA-001 y CE-EDITOR-STARTUP-CA-001 formalizados antes de intervenir. Ledger previo conservado; Ledger final actualiza evidencias.
- Último QA local de Consolidation: 21/21 Three y 71/71 Radiance en Intel UHD605 D3D11, compilación local PASS. Evidencia histórica, no resultado de esta entrega.

## Cambios
- GameManager opcional: selección no asignada válida, reglas nativas privadas, identidad o API explícita para jugador; referencia inválida rechazada. Plantillas no crean GameManager. Consumidores de cámara/perfil admiten resource null. Validación compartida de Play, exportación, transiciones y guardado. No se retira soporte de recursos existentes.
- Disponibilidad: fases de texturas, Radiance y fotograma; se esperan promesas de materiales, road/sprites, terreno y restauración óptica. Se rechaza identidad obsoleta, cambio de generación, errores de recursos y error GL en envío de primer fotograma. No precarga Radiance cuando no hay consumidores ópticos. No auto-build.
- Play: espera de preparación de escena antes de activar callbacks de gameplay, evita simulación previa a la disponibilidad de ciclo de nodos, conserva errores originales y secundarios de restauración; la captura de ratón exige activación de usuario cuando la API está disponible.
- Observador: reutiliza la composición temporal de fondo del host, sin transferir objetos GPU entre contextos. Paridad óptica restante no completada: reflejos, atlas/ILC, AO y efectos dependientes de render targets del contexto principal.
- No se altera Three.js ni Century Radiance en esta entrega. No se añaden dependencias. La corrección de X4000 anterior se conserva.

## QA ejecutado
- node-target.log: 195 PASS, 0 FAIL, sin omisiones. Incluye suites GameMode, World Settings, PlayWorld, recursos, Radiance, Pointer, QA, materiales y FPS. Parte de las pruebas usa adaptadores/servicios simulados; no acredita GPU real.
- node-initial.log: 144 PASS, 14 FAIL; baseline-regression.log reproduce las mismas 14 incidencias en fuente original verificada byte a byte, incluyendo un fallo de entorno Vue, fixtures obsoletos de Inspector y cámara. Se corrigió el harness FPS para usar GameMode real y el de recursos para inyectar la función de muestreo real; no se debilitó la aserción. Las restantes incidencias históricas no se declaran resueltas.
- dist CPU Radiance reutilizado de la compilación previa del vendor, fuentes src verificadas idénticas; toolchain de esa compilación no acreditado como instalación limpia fijada por lockfile. No se empaqueta dist.
- syntax.log: 33/33 JS y bloques script de Vue/HTML; no equivale a compilación de componentes.
- install.log: npm ci --offline ENOTCACHED zip-stream@4.1.1. build.log: vite no disponible. electron.log: seis suites intentadas, ENVIRONMENT. No se acredita GPU Intel/SwiftShader, build Editor/Runtime, instalación limpia ni QA visual de esta entrega.

## Pendientes y límites
- Inicio/fin real de PlayWorld y causa original del AggregateError en proyecto del usuario; nuevos errores mantienen causa/errores internos. La excepción exacta setPointerCapture del bundle y late-lock siguen pendientes; no se tiene source map/archivo de control exacto instalado.
- Disponibilidad parcial: no se acredita cancelación de todas las operaciones pendientes, cambio de escena/proyecto, LUT/follaje, validación de compilación de shaders ni presentación efectiva del primer fotograma. El control actual comprueba envío síncrono y gl.getError, no igualdad de píxeles o confirmación de presentación GPU. Archivos ópticos rechazados impiden disponibilidad y conservan diagnóstico; diferenciar archivo construido obsoleto recuperable de corrupción requiere más validación, no se silencian errores.
- Caches de fallos de mapas/texturas compartidas por proyecto requieren validar cambio de escena; no se acredita que solo se bloqueen las referencias activas en todos los caminos. El cargador conserva su política previa de carga de modelos en Editor.
- No se acredita guardado/exportación real sin GameManager, ni ejecución empaquetada; pruebas Node ejercitan validaciones compartidas y decisiones.
- No se acredita paridad integral de observador ni costos GPU/CPU/RAM/VRAM medidos. Si se precisa modificar contrato del vendor, requerirá Amendment previo.
- Advertencia X4122 y CSP distribución sin resolver; ausencia X4000 solo en QA local histórico. QA asíncrono especializado histórico aún incompleto.
- Obligaciones anteriores y excluidas se conservan. No se inicia catálogo, rotación SkyMap, Physics Material, View Modes o segunda limpieza.

Estado: autorizado; implementación parcial; regresión dirigida Node PASS; compilación actual NO VERIFICADA; QA gráfico actual ENVIRONMENT; aprobación NO; cierre NO.
