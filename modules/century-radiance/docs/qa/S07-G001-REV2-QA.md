# S07-G001 — revisión 2

Versión 0.0.8-s07.1; mismo Gate ratificado, abierto. Entrada 0.0.8-s07, 416/416 manifiesto verificado, SHA-256 6582aa1dd7522fba3b3482d102e22316677f702805aac839459e8e4330a55df4. Cambios locales no publicados NO VERIFICADOS. El titular exige completar AO, MSAA y composición antes de avanzar. Sin nueva dependencia, sin modificar iluminación de S06. Evidencia de entrada en `evidence/S07-G001-REV2/`: diagnóstico local con 5 pases, 5 targets, 3,254,680 bytes estimados, 55.94 FPS de ventana corta (28 muestras); 3 errores genéricos de parámetros, último estado válido. Lightmaps/ILC/Environment OFF; no acredita coexistencia ni coste aislado. La imagen muestra aliasing; no se atribuye la apariencia lavada a causa única (exposición 2, auto .5, Bloom 1 y contraste .8).

## Salida

- R01/R07: ajustes AO y límites específicos, prueba CPU de mezcla y validación. La selección MSAA pertenece al target de vista, no a la mezcla continua de volúmenes.
- R02: AO de contacto screen-space implementado con profundidad media resolución, 12 muestras acotadas, modulación exclusiva indirectDiffuse, sin modificar directa, emisión o especular. Protección conservadora de Lightmap, AO de material e ILC cubierto; geometría opaca compatible. Sin AO añadido a material horneado, sin doble oclusión deliberada. Receptores no compatibles se contabilizan; no se oculta limitación. QA gráfico y coste NO VERIFICADOS.
- R03: adaptación GPU acotada conservada; aproximación 16x16, no histograma; transición y coste requieren QA. No se declara experimental como aprobación.
- R04–R06: ruta única ACES, HDR Bloom y grading existentes, sin debilitar fixtures.
- R08: MSAA HDR hasta 4 o 2 muestras según intersección RGBA16F/DEPTH_COMPONENT24, OFF explícito, sin MSAA cuando dispositivo no soporta la configuración (diagnóstico explícito). AO solo usa ruta nativa si no hay efectos ópticos. Materiales de presentación se retiran al finalizar el draw, recursos propios liberados antes de restauración. Rechazo de vista parcial preservado. QA pendiente.
- R09: 136 Node PASS alternativo (131 anteriores intactos), typecheck núcleo PASS alternativo, fronteras PASS; exacto browser/Vite bloqueado por dependencias ausentes; Chromium independiente tampoco inicializa EGL, no hay prueba GLSL/Three real. No inventar PASS. 123/127 WebGL previstos (7 checks nuevos) y 124 normal con visual benchmark; ocho fases de 90 muestras (720 GPU), cobertura completa y timer sin pendientes/dropped/disjoint. Los 540/540 del gameplay S06 no son evidencia de S07.
- R10: entrega de revisión, aprobación y cierre pendientes.

## QA local

Extraer baseline, ejecutar en CMD. Priorizar Intel normal y no repetir otros backends si aparece un FAIL que impide avanzar.

```
npm ci
npm run verify:manifest
set RADIANCE_QA_GPU=1
set RADIANCE_QA_TRACE=
set RADIANCE_QA_VISUAL_BENCH=
npm run qa
```

Esperados 136 Node y 123 WebGL normales. Después de PASS: SwiftShader normal (GPU vacío), SwiftShader traza (TRACE=1), Intel traza (GPU=1), 127 checks traza. Intel benchmark visual con TRACE vacío, GPU=1, VISUAL_BENCH=1; 124 checks y ocho fases de 90 muestras cada una. Restablecer VISUAL_BENCH vacío al finalizar. Mantener pantalla en primer plano. `RADIANCE_QA_TIMEOUT_MS=180000` si el benchmark excede el timeout sin resultado; no alterar límites ni aceptar medición parcial. Gameplay anterior OFF: seis fases, 540 muestras y cero full updates en movimiento medido. Manual: probar AO con luz indirecta no horneada, comparar AO OFF/ON con exposición manual neutra y Bloom OFF; comprobar que luz directa sola no cambia y que híbrido no vuelve a hornear ni oscurece receptores protegidos. Probar MSAA OFF/4, Bloom/auto/grading, registro y mezcla de volúmenes, resize, diagnóstico con modo MSAA efectivo. Conservar los logs completos. No hay autorización para S08 hasta cierre S07.
