# S04-G001 — Viewport and Renderer Modularization

CR-CA-025 ratificado. S04 autorizado; S05 bloqueado. Entrada: S03-G001 SOURCE_BASELINE, SHA-256 y CRC comprobados. Cambios locales no suministrados NO VERIFICADOS.

## Referencia y diagnóstico
UE4.1 fuente adjunta SHA-256 e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df. PlayLevel.cpp:1757,2588,2635 (contexto PIE, duplicación y tipo); EditorViewportClient.cpp:166,2454 y GameViewportClient.cpp:61,599 (flags independientes); RendererInterface.h:364 (módulo Renderer). No incorporar código propietario. Century: editor-host comparte store.project; play-session no aísla datos; switchScene guarda y reinicia historial; Viewport construye WebGLRenderer/LookPipeline, SceneGraph mezcla flags editoriales con gráficos de juego; WebGPU residual en worker, import, configuración y lanzadores.

## Requisitos y aceptación
- R01: contexto mutable Play independiente; autoría no modificada; identidad y datos originales restaurados. Casos de start/stop, cambio de escena, error, cancelación, repetición.
- R02: historial y persistencia editorial protegidos (IndexedDB, disco, sincronización scripts, escrituras asíncronas). Partidas independientes conservadas. Comprobar bytes y revisiones antes/después.
- R03: recursos mutables aislados, recursos inmutables compartidos, lifecycle y presupuestos de CPU/RAM/GPU. Medición comparable antes/después y pruebas de liberación; no acreditar sin medición.
- R04: Viewport y Renderer módulos, ejecución única, contratos y consumidores; herramientas de vista en Viewport.
- R05: flags de visualización editorial y configuración independiente, Play/Runtime ignoran flags editoriales, efectos disponibles y perfil preservados. QA gráfico por efecto, cambio de vista y restauración.
- R06: retiro WebGPU activo, dependencias y herramientas exclusivas; historia en S03; WebGL2 conservado.
- R07: Radiance intacto, efectos equivalentes temporalmente exclusivos; ninguna integración ni proveedores nuevos. S01–S03 preservados.
- R08: runners focales y regresiones comparables, build Editor/Runtime y QA Electron local, persistencia y exportación real, evidencia, CHANGE+BASELINE+Ledger, aprobación y cierre. S04 abierto hasta acreditar obligaciones o decisión expresa documentada.

Exclusiones: integrar Radiance, cambiar física o gameplay no relacionado, duplicar renderer, implementar Keep Simulation Changes, modificar dependencias sin necesidad. Los datos de autoría no son el estado temporal. Bloqueos se mantienen en S04.

## Revisión 2 — 29/11/2026
Se establece propiedad de cachés de escena, montaje gráfico temporal sobre el Renderer existente y reserva de operaciones IndexedDB en curso. Evidencia: `docs/qa/ARCH-REALIGNMENT-S04-G001-REV2/QA.md`. Los requisitos y sus criterios de aceptación no se modifican; S04 continúa abierto y S05 bloqueado. No se autoriza transferencia de pendientes.

## Revisión 3 — 29/11/2026
Ratificada la continuación de R01–R08 sin reducción de alcance. Se centraliza el registro de recursos de nodos, se separan estados gráficos de agua, humedad, tiempo y viento, se mejora preparación y teardown y se retiran los alias de Renderer en Viewport. Evidencias y límites: `docs/qa/ARCH-REALIGNMENT-S04-G001-REV3/QA.md`. No se acredita cumplimiento integral de R01–R05/R08: quedan casos de propiedad de recursos de script, acoplamientos de ejecución, compilación, paridad y QA real. R06 en fuente; R07 integridad acreditada. No se autoriza cierre ni traslado a S05.

## Revisión 4 — 29/11/2026
REV3 aprobado como intervención, sin cierre. Ratificada REV4 para culminar CR-CA-025 y R01–R08 sin reducción de alcance. Renderer recibe un contrato de vista explícito; se refuerza la propiedad de recursos expuestos a scripts, registro y liberación explícitos, y el cierre del Runtime espera Stop. Evidencias y límites en `docs/qa/ARCH-REALIGNMENT-S04-G001-REV4/QA.md`. La API nativa de scripting no es un sandbox: los recursos externos al árbol requieren registro explícito; no se acredita el aislamiento de recursos arbitrarios no registrados ni la paridad y rendimiento reales. QA bloqueado por dependencias exactas ausentes. S04 abierto, REV4 pendiente de aprobación, S05 bloqueado. No se traslada ningún requisito.

## Revisión 5 — 29/11/2026
REV4 recibida; ratificada REV5 como consolidación integral y separación de LOD/Mesh Clusters, preservando R01–R08. `runtime/lod`, `runtime/clusters`, `runtime/geometry` y `scene/geometry-detail.js` delimitan selección, clústeres, operaciones compartidas y coordinación. Renderer consume servicios de geometría sin instanciar proveedores. Se corrige CaptureDepthPass, el ciclo de vida de recursos derivados, la retención explícita de scripting y la restauración ante errores de teardown. Sin nuevo pipeline, dependencias o geometría virtualizada; TriangHor y Radiance intactos. Evidencia y costes: `docs/qa/ARCH-REALIGNMENT-S04-G001-REV5/QA.md`. Implementación de consolidación entregada; QA real, rendimiento y cierre no acreditados. S04 abierto en validación, S05 bloqueado. No se autoriza transferencia de requisitos.

## Cierre excepcional — 29/11/2026
CR-CA-026 ratificado. REV5 aprobado; cierre documental autorizado con QA parcial, sin declarar resueltos los fallos ni acreditadas las verificaciones pendientes. Evidencia: `docs/qa/ARCH-REALIGNMENT-S04-G001-CLOSURE/QA.md`. S05 desbloqueado para preparación, no autorizado para implementación. No se trasladan automáticamente incidencias.

## Reanudación de S09 mediante S05 — 29/11/2026
CR-CA-027 ratificado; S05 autorizado, S09 reanudado exclusivamente a través de S05. Véase `CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S05-G001-CENTURY-RADIANCE-NATIVE-INTEGRATION.md`. El cierre excepcional S04 permanece intacto.
