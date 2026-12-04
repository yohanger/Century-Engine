# CENTURY-RADIANCE-S08-G001-PERFORMANCE-AND-STABILITY

AUTORIZADO · ABIERTO · MEDICIÓN DE ENTRADA R01 PENDIENTE. CR-PA-001, CR-CA-017 y CR-CA-018 prevalecen. Entrada 0.0.8-s07.2 con cierre documental S07. Cambios locales no publicados NO VERIFICADOS.

## Auditoría de partida

`ShadowManager.ts` posee presupuestos Compatibility 512/2 luces/7 vistas/9×512² texels; Point reserva ocho tiles y seis vistas. Cambios espaciales/journal invalidan membresía y tokens; cámara no es entrada del plan actual. `ThreeLightingAdapter.ts` conserva sombras nativas, autoUpdate false, acredita envío mediante mapa/flags; el sync recorre entradas y crea mapas de asignación. No afirmar causa de costes sin medición. `ThreeAmbientOcclusion.ts` recorre escena visible y aplica prepass con variantes; `ThreeVisualAdapter.ts` usa HDR/MSAA, recursos y límite de píxeles; posible coste creciente con escena, no acreditado como cuello. `examples/playground/main.ts` y `GpuFrameTimer` ya miden gameplay y fuerzan bypass visual durante benchmark. Reutilizar rutas y comparar mediciones reales, no sumar benchmarks de escenas distintas. S06 rev4 GPU P50 puerta 6.169 ms, multi-on 6.238 ms, sombras OFF 2.295 ms; S07 visual fixture combinado P50 6.077 ms y P95 6.859 ms, no aditivos. Coste de sombras avanzadas/SSR NO VERIFICADO.

Referencia UE4.1 operativa SHA-256 ea52ca166d2dfa57a6be26fa106256520296463d177cfd3912f89f9d69c00bae: `ShadowSetup.cpp` distingue resolución proyectada/fade y per-object/whole-scene; `ShadowRendering.cpp` planificación/render; `PostProcess/ScreenSpaceReflections.cpp` niveles de calidad y límites de roughness. Adoptar principios de selección y presupuesto, no copiar código ni introducir deferred/GBuffer general. SSR requiere autoridad única de reflexión, datos de profundidad/color adecuados, fallback de capturas, evaluación en Forward PBR; no implementación obligatoria si no viable, decisión documentada y ratificada. Three.js 0.186.1 MIT, TypeScript 5.9.3 Apache-2.0, Vite 6.4.6 MIT; lock y notices existentes, ninguna dependencia nueva propuesta.

## Objetivo y requisitos

Estabilidad y rendimiento para juegos narrativos en iGPU, sin reducir calidad silenciosamente ni rehacer la iluminación. Mantener objetivos medibles y acotados; 60 FPS es objetivo contextual (16.67 ms por frame), no garantía de producción.

| ID | Mecanismo y aceptación |
|---|---|
| R01 | Ejecutar regresión S07 R09 pendiente con visual OFF, misma escena, luces, captures, Lightmaps e ILC válidos que S06 rev4; seis fases/540 GPU válidas, sin pending/dropped/disjoint, full updates cero durante movimiento; comparar p50/p95 RAF y GPU, composición CPU y cambios incrementales. Ejecutar antes de optimizar; si falla, diagnosticar y resolver dentro de S08. |
| R02 | Perfil reproducible CPU/GPU/memoria estimada por fase y efecto, escena y resolución constantes; registrar warmup, stalls, cobertura, backend y recursos; distinguir tiempo total de pass aislado. Reusar timer y diagnósticos. |
| R03 | Extender ShadowManager y ThreeLightingAdapter; evaluar invalidación, membresía, actualización y reserva de mapas Point/Spot/Directional; medir ahorro en movimiento sin sombras stale, sin eliminar casters ni alterar calidad sin autorización. |
| R04 | Evaluar sombras avanzadas (selección/resolución por influencia y estabilidad, filtrado cuando justificado) sobre ruta nativa existente; medir transiciones y calidad con fixtures; conservar presupuesto y fallback explícitos. No CSM/PCSS obligatorios sin viabilidad demostrada. |
| R05 | Optimizar composición visual solo donde evidencia demuestre coste; preservar MSAA/AO/auto/Bloom/grading y energía, sin duplicar prepasses; validar mezcla de volúmenes en transición manual si posible. |
| R06 | Evaluar SSR limitado en Forward PBR: cobertura, roughness, oclusión, pérdida de información fuera de pantalla, fallback Reflection Environment; solo implementar si viable en Compatibility y sin doble especular ni degradación silenciosa. Documentar decisión y solicitar ratificación si no viable. |
| R07 | Presupuestos explícitos por perfil, asignación/reutilización y liberación, context loss/restore/reset/dispose, estabilidad prolongada con recursos acotados y sin errores GL. |
| R08 | Conservar 136 Node y 123/127 WebGL existentes, añadir fixtures específicos para cambios; QA normal/traza Intel y SwiftShader, benchmark visual 720 muestras, gameplay 540, escenarios escalados reproducibles (número de primitivas, luces y resolución declarados). Comparar calidad y coste; no inventar umbral absoluto en escenas no medidas. |
| R09 | Documentar resultados, límites, regresiones y decisiones, entrega CHANGE ZIP, SOURCE_BASELINE, Ledger seis hojas y SHA-256. Aprobación explícita y cierre antes de S09. |

## Medios, restricciones y acción

Usar herramientas existentes: verify:manifest, verify:imports, typecheck, npm test, qa:webgl (normal/traza ambos backends), RADIANCE_QA_VISUAL_BENCH=1, bench:gameplay-incremental (CPU) y Playground Medir gameplay (6 fases) (GPU). Nuevos runners solo cuando justificados en alcance. Preservar Hybrid, bake explícito, journal incremental, autoridad Three y contexto prestado, captures HDR independientes, API pública y dependencias. No integración Century (S09), release/renombramiento (S10), migraciones, Git, refactor ajeno ni cambio de roadmap. Sin cambios de calidad predeterminada silenciosos. Sin umbrales de mejora inventados antes de baseline comparable; si una técnica no aporta beneficio, registrar evidencia y pedir decisión, no declarar PASS por implementación. S08 solo puede iniciar tras ratificación literal `Listo. CENTURY-RADIANCE-S08-G001-PERFORMANCE-AND-STABILITY autoriza comenzar`.

## Apertura ratificada

Autorización literal en `docs/history/S08-G001-RATIFICATION.md`. Entrada 464/464 PASS. Se ejecutó benchmark CPU sin alterar fuente; ocho configuraciones PASS, compilación núcleo alternativa TS 5.8.3. R01 exige regresión GPU local antes de optimizar; no se altera producción ni calidad hasta obtener esa evidencia. R02/R08 avance parcial de medición CPU; R03–R07 sin implementación nueva; R09 abierto. Ver `docs/qa/S08-G001-BASELINE-QA.md`.

## Cierre excepcional ratificado — CR-CA-020

CERRADO EXCEPCIONALMENTE por titular. No completado técnicamente. R01 no verificado; R02 y R08 parciales CPU 8/8; R03–R07 pendientes. R01–R08 trasladados íntegros a CENTURY-RADIANCE-S09-G001-NATIVE-LIGHTING-INTEGRATION-AND-EDITORIAL-WORKFLOW. R09 formalización documental de cierre; resultados técnicos faltantes siguen obligatorios en S09. La secuencia previa incompatible queda sustituida exclusivamente por CR-CA-020.
