# CENTURY-RADIANCE-S09-G001-NATIVE-LIGHTING-INTEGRATION-AND-EDITORIAL-WORKFLOW

PROPUESTO · DESBLOQUEADO · NO AUTORIZADO. CR-CA-017, CR-CA-019 y CR-CA-020. Entrada host 0.26.13, módulo 0.0.8-s07.2; auditoría `docs/qa/S09-ENTRY-AUDIT.md`. S08 cierre excepcional ratificado; S10 bloqueado.

## Objetivo y alcance

Integración efectiva, una autoridad por contribución, flujo editorial UE4.1, Editor/Runtime compartidos, optimización sobre escenarios comparables. No implementación parcial de UI. Host conserva identidad/escena/World/simulación/recursos/contexto; Radiance política y transporte óptico y recursos propios; Three rasterización/PBR. WebGL2 obligatorio, WebGPU deprecated preservado y excluido. Rect Area y efectos sin equivalente mantienen funcionalidad y proveedor exclusivo por contribución; no retirar hasta sustitución acreditada. SOLID, EXTEND BEFORE DUPLICATE. Sin copiar UE, sin migración obligatoria, sin Git, sin renombramiento S10.

## Requisitos propuestos

| ID | Mecanismo y aceptación |
|---|---|
| S09-R01 | Frontera pública tipada/versionada; instancia por contexto/escena con ciclo de vida; adaptación del SceneGraph/Viewport y Worker; misma versión Three; inventario de contribuciones y pruebas sin duplicidad. |
| S09-R02 | Build en Toolbar: Build All (solo operaciones reales disponibles), Build Lighting Only, Lighting Quality, Lighting Info, construcción independiente compatible; reutilizar estado/transacción de bake; coordinación de dependencias y cancelación, publicación atómica, preservar último recurso válido. |
| S09-R03 | World Settings: extender ScenePanel/configuración existente, parámetros efectivos de Lightmass, lightmaps/ILC, sombras, environment y composición; validación, persistencia; propiedades particulares en Inspector, sin autoridad paralela. |
| S09-R04 | Nodos light existentes omni/spot/directional: conservar IDs, referencias, scripts/eventos, animación, jerarquía, propiedades y gizmos; redirigir contribución a Radiance. Rect Area conservar capacidad actual sin doble aporte. Static/Stationary/Movable efectivos; no bake por cámara/móviles. |
| S09-R05 | Sky Light, Sphere/Box Reflection Capture y Lightmass Importance Volume según API; reutilizar Post Process Volume existente, preservar .post y formas; creación, edición, gizmos, serialización, selección, eliminación y efecto real. |
| S09-R06 | Consumir Lightmaps, ILC, Environment y composición en la ruta PBR/LookPipeline; una única mezcla por contribución, conservar efectos no equivalentes y materiales, clima, cámara y auxiliares editoriales; sin doble AO, exposición, bloom, tonemap, GI, especular. |
| S09-R07 | Persistencia por activos y fingerprints, reapertura/reutilización, invalidación selectiva, fallo/cancelación conserva válido; exportación incluye recursos construidos; Runtime no hornea implícitamente. |
| S09-R08 | Paridad funcional Editor/Play/Runtime exportado, escenas antiguas y nuevas, múltiples instancias/cambios de escena, context loss/restore/reset/dispose; retirar rutas redundantes solo tras evidencia y preservar historia. |
| S09-R09 | QA y entrega integral: conservar R01–R08 S08, criterios de abajo y S07 históricos; pruebas Node/Electron/real GPU, build editor/runtime, exportación y comparación de calidad/coste; delta exacto, baseline completo, Ledger seis hojas, SHA-256, aprobación y cierre. |

## Requisitos obligatorios trasladados (IDs originales)

CR-CA-020 conserva íntegramente la tabla R01–R08 del Gate S08, incorporada a continuación. Referencia de comparación S06 rev4 y S07. R01 antes de optimizar; integración puede instrumentar y preparar medición, sin cambiar calidad ni algoritmo de optimización antes de medir. Si las escenas host no son comparables, conservar el fixture original y añadir escenario host con configuración explícita. SSR del host se evalúa bajo R06, sin duplicar con Reflection Environment ni prometer viabilidad. R05 conserva validación de mezcla de volúmenes.

| R01 | Ejecutar regresión S07 R09 pendiente con visual OFF, misma escena, luces, captures, Lightmaps e ILC válidos que S06 rev4; seis fases/540 GPU válidas, sin pending/dropped/disjoint, full updates cero durante movimiento; comparar p50/p95 RAF y GPU, composición CPU y cambios incrementales. Ejecutar antes de optimizar; si falla, diagnosticar y resolver dentro de S08. |
| R02 | Perfil reproducible CPU/GPU/memoria estimada por fase y efecto, escena y resolución constantes; registrar warmup, stalls, cobertura, backend y recursos; distinguir tiempo total de pass aislado. Reusar timer y diagnósticos. |
| R03 | Extender ShadowManager y ThreeLightingAdapter; evaluar invalidación, membresía, actualización y reserva de mapas Point/Spot/Directional; medir ahorro en movimiento sin sombras stale, sin eliminar casters ni alterar calidad sin autorización. |
| R04 | Evaluar sombras avanzadas (selección/resolución por influencia y estabilidad, filtrado cuando justificado) sobre ruta nativa existente; medir transiciones y calidad con fixtures; conservar presupuesto y fallback explícitos. No CSM/PCSS obligatorios sin viabilidad demostrada. |
| R05 | Optimizar composición visual solo donde evidencia demuestre coste; preservar MSAA/AO/auto/Bloom/grading y energía, sin duplicar prepasses; validar mezcla de volúmenes en transición manual si posible. |
| R06 | Evaluar SSR limitado en Forward PBR: cobertura, roughness, oclusión, pérdida de información fuera de pantalla, fallback Reflection Environment; solo implementar si viable en Compatibility y sin doble especular ni degradación silenciosa. Documentar decisión y solicitar ratificación si no viable. |
| R07 | Presupuestos explícitos por perfil, asignación/reutilización y liberación, context loss/restore/reset/dispose, estabilidad prolongada con recursos acotados y sin errores GL. |
| R08 | Conservar 136 Node y 123/127 WebGL existentes, añadir fixtures específicos para cambios; QA normal/traza Intel y SwiftShader, benchmark visual 720 muestras, gameplay 540, escenarios escalados reproducibles (número de primitivas, luces y resolución declarados). Comparar calidad y coste; no inventar umbral absoluto en escenas no medidas. |

## Medios y criterios de aceptación

Auditar antes del primer cambio funcional la matriz detallada de productores/consumidores (incluidas luces auxiliares, materiales, animación, clima, exportación y hooks), dependencias, licencias y coste. Reutilizar runner host `npm run test:suite -- smoke`, `render-diagnostics`, `scene-inspector-professional-ux`, `scene-inspector-professional-ux-electron`, `model-material-inspector-ux`, `model-material-inspector-ux-electron`, `history-scene-graph-synchronization` según alcance, `npm run build` (editor/runtime). Añadir fixtures integrados en catálogo existente para nodos/Build/persistencia/autoridad/paridad/benchmarks. Vendor verify:manifest, verify:imports, typecheck, npm test, qa:webgl normal/traza Intel y SwiftShader, RADIANCE_QA_VISUAL_BENCH=1, bench:gameplay-incremental, gameplay 6 fases. Mantener al menos 136 Node, 123/127 WebGL y 720 muestras visual, 540 gameplay válidas; ampliar según cambios sin rebajar criterios. Criterios comparativos S08 intactos. No aceptar un botón sin acción, un nodo sin consumo, mediciones incompletas, doble energía o pérdida funcional; conflicto nuevo requiere Amendment. Implementado, compilado, test PASS, QA local PASS, aprobado y cerrado son estados distintos. S10 no se adelanta.

## Acción

Requiere ratificación literal: `Listo. CENTURY-RADIANCE-S09-G001-NATIVE-LIGHTING-INTEGRATION-AND-EDITORIAL-WORKFLOW autoriza comenzar`. No iniciar código antes de recibirla.

## Estado de ejecución vigente

Autorizado por titular; ratificación literal en `docs/history/S09-G001-RATIFICATION.md`. El estado propuesto anterior queda como histórico. Revisión inicial parcial: frontera de inspección, sin transferencia óptica. Requisitos y criterios de aceptación íntegros, no cierre ni aprobación técnica. Véase `docs/qa/S09-G001-REV1-QA.md`.

## Revisión 2

Compatibilidad preexistente del helper rectangular corregida bajo S09-R04/R09; véase `docs/qa/S09-G001-REV2-QA.md`. QA local gráfico pendiente; Electron no diagnosticado definitivamente. Gate abierto y requisitos íntegros.

## Revisión 3

Control de paridad gráfica del fixture, sin cambios de producción ni alteración de criterios. Véase `docs/qa/S09-G001-REV3-QA.md`. QA local pendiente; Gate abierto.


## Suspensión por CR-CA-021

Ratificación 28/11/2026: S09 abierto, suspendido; no se transfiere autoridad ni se continúa su implementación hasta realinear Century Engine. QA de paridad REV3 y requisitos pendientes íntegros, incluyendo S08 R01–R08. S10 bloqueado. La nueva serie de Gates del host no acredita cierre de S09.


## Cierre excepcional vigente — CR-CA-030-S05-S09-EXCEPTIONAL-CLOSURE

El titular aprueba la implementación actual y el QA focal. **APROBADO · CERRADO EXCEPCIONALMENTE**. Los estados abiertos anteriores son históricos. Requisitos pendientes conservados, sin transferencia automática ni acreditación artificial; nuevas ampliaciones suspendidas. Autoridad: `docs/architecture/CR-CA-030-S05-S09-EXCEPTIONAL-CLOSURE.md` (ruta raíz del host); evidencia `docs/qa/ARCH-REALIGNMENT-S05-G001-CLOSURE/QA.md`. Segunda limpieza habilitada para auditoría/propuesta, no código. S10 no autorizado.
