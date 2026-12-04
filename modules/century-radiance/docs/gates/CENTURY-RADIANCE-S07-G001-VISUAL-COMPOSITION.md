# CENTURY-RADIANCE-S07-G001-VISUAL-COMPOSITION

**AUTORIZADO · IMPLEMENTACIÓN PARCIAL · QA PENDIENTE.** Ratificación explícita del titular después del cierre S06. CR-CA-017 y Roadmap prevalecen. Entrada corr.6.3, cierre documental sin cambios funcionales. Referencia UE4.1 privada, SHA-256 operativo ratificado `ea52ca166d2dfa57a6be26fa106256520296463d177cfd3912f89f9d69c00bae`; hash contractual histórico preservado. Cambios locales no publicados NO VERIFICADOS.

## Auditoría y objetivo

En `examples/playground/main.ts` el renderer aplica ACESFilmicToneMapping y exposición 1.05; `renderer.render(scene,camera)` es punto único de presentación y timer GPU del benchmark. `HDRCapture.ts` y `ThreeEnvironmentAdapter.ts` desactivan/restauran tone mapping para capturas HDR; el adaptador Static Diffuse conserva aportes directos y evita atenuación doble por AO. No se localizó una ruta activa de composición postprocess por vista en este baseline. El registro de escena, cámara y serialización siguen perteneciendo al consumidor. Three.js r186.1 MIT es peer, TypeScript 5.9.3 Apache-2.0, Vite 6.4.6 MIT; sin dependencia nueva propuesta. No se acredita coste de nuevos pases hasta QA.

UE4.1: `Renderer/Private/PostProcess/PostProcessing.cpp` separa downsample/umbral Bloom, adaptación ocular, LUT y tonemapper final; `PostProcessVolume.h` define prioridad, BlendRadius, BlendWeight y Unbound. `Engine/Shaders/PostProcessAmbientOcclusion.usf` referencia conceptual para AO. Adaptar principios al forward PBR WebGL2, no copiar código/shaders, no introducir deferred renderer o GBuffer general. Exposición adaptativa y AO screen-space deben evaluarse contra coste y compatibilidad; si no cumplen, declarar limitación y pedir decisión del titular, no marcar como implementados ni imponer fallback visual distinto silenciosamente.

Objetivo: composición óptica controlable para juegos narrativos, coste acotado en Compatibility, preservando iluminación HDR y calidad PBR. Una ruta de presentación; composición por vista, controles mínimos reutilizando Playground; sin rediseño.

## Requisitos propuestos para ratificación

| ID | Mecanismo / criterio verificable |
|---|---|
| R01 | Descriptores tipados de ajustes por vista y resolución determinista; validación finita, defaults neutros o paridad explícita con presentación actual; sin importar Editor/Three en core. |
| R02 | AO: evaluar técnica compatible con forward y datos disponibles; efecto indirecto coherente, sin oscurecer energía directa ni duplicar oclusión horneada; fixtures de contacto, fondo y ausencia de doble energía, OFF exacto; coste medido y decisión explícita si no viable. |
| R03 | Exposición manual y evaluación de adaptación automática acotada, por vista; sin lectura GPU bloqueante; medir transiciones, estabilidad, reset, valores extremos y ausencia de contaminación HDR. |
| R04 | Tone Mapping único: extender ACES nativo y ruta de salida; conversión lineal a presentación una sola vez, sin dobles transferencias; probar HDR >1 y paridad de bypass. |
| R05 | Bloom HDR: evaluar umbral y filtros de resolución reducida con presupuestos explícitos; desactivación libera/omite trabajo, fixture de píxeles por encima/debajo de umbral, resize. |
| R06 | Color Grading: controles acotados y neutralidad, orden de operación documentado, evaluar LUT solo si justificado; sin alterar materiales fuente ni capturas. |
| R07 | Post Process Volumes: global/unbound y local, prioridad, distancia/BlendRadius, peso/overrides de vista; descriptores defensivos y mezcla determinista con pruebas de solapamiento, límites y transición; consumidor conserva identidad y transforms. |
| R08 | Adaptador de presentación con propiedad explícita de render targets, estado GL, resize, context loss/restore, reset/dispose; no tocar HDRCapture ni rutas acreditadas salvo necesidad demostrada dentro del Gate. Sin compilación/alloc por fotograma estable; bypass sin recursos/pases innecesarios. |
| R09 | QA regresión: conservar 131 Node, 100/104 WebGL previos, nuevos fixtures CPU y GPU, ambos backends; reproducir benchmark seis fases anterior con post OFF y medición controlada OFF/ON por efecto, P50/P95, cobertura, memoria estimada y recursos; no afirmar 60 FPS universal. |
| R10 | Documentar selección técnica, costes, licencias, límites, evidencia y alcance pendiente; CHANGE ZIP, SOURCE_BASELINE, Ledger seis hojas, SHA-256, aprobación explícita antes de cierre. |

## Medios y restricciones

Reutilizar infraestructura WebGL2, Three.js y GpuFrameTimer. Mantener controles de Playground estrictamente necesarios, separar renderización de captura HDR de presentación. Sin integración Century Engine, SSR, sombras avanzadas, migraciones, eliminación de historia, Git ni refactor ajeno. Sin nueva dependencia sin autorización. Los efectos no deben alterar registro espacial, publicaciones de Lightmass/Lightmaps/ILC, capturas ni provocar bake por cámara. Mantener baseline de revisión 4 funcional. La ruta exacta de AO/adaptación/Bloom y límites se seleccionarán por pruebas y coste dentro del alcance ratificado, sin garantizar viabilidad previa.

Runners: `npm ci`, `npm run verify:manifest`, `npm run qa`, `npm run qa:webgl` en normal/traza con ambos backends, benchmark gameplay y comparación controlada de composición propuesta. Los nombres de nuevos runners se fijarán durante implementación autorizada. Criterio: regresión PASS, verificaciones nuevas pertinentes, evidencia GPU válida, límites explícitos, ningún efecto no viable marcado PASS. No se autoriza S08 ni se declara paridad UE.

Acción siguiente: ratificar alcance R01–R10 y autorización literal `Listo. CENTURY-RADIANCE-S07-G001-VISUAL-COMPOSITION autoriza comenzar`. Hasta entonces, no código.

## Ratificación y estado de ejecución

El titular ratificó alcance R01–R10 y declaró literalmente `Listo. CENTURY-RADIANCE-S07-G001-VISUAL-COMPOSITION autoriza comenzar`. El Gate permanece abierto. Ver `docs/architecture/VisualComposition.md` y `docs/qa/S07-G001-QA.md`. Los criterios originales no se modifican; la instrucción de acción anterior queda satisfecha.

## Continuación del mismo Gate — revisión 2

El titular solicita que no queden funcionalidades a medias. R02 y R08 se extienden en fuente con AO selectivo y MSAA HDR (sin nueva autoridad). No se cambia el alcance contractual original ni se abre Gate paralelo. La adaptación sigue sometida a evaluación gráfica y coste. Los criterios de R09 se amplían a comprobaciones de AO contacto/directa/baked/lifecycle/ILC y resolución MSAA, y ocho fases de benchmark visual. Los resultados de salida y limitaciones constan en `docs/qa/S07-G001-REV2-QA.md`. S07 permanece autorizado y abierto, no aprobado; S08 bloqueado. Ninguna evidencia de rendimiento del nuevo código se presupone.

## Continuación del mismo Gate — revisión 3

Dos ejecuciones Intel de revisión 2 emiten 119 PASS y un timeout de restauración visual (tres comprobaciones posteriores no emitidas). El manifiesto local fue restaurado y acreditado 437/437. Se ajusta exclusivamente la secuencia del fixture de restauración para salir del despacho del evento de pérdida antes de solicitar recuperación; plazo de diez segundos y criterios previos conservados. Se registran eventos, códigos GL y recursos, se exige liberación de variantes AO y restauración efectiva. Hipótesis de carrera respaldada por la semántica de Chromium; confirmación en ejecución pendiente. Sin cambios de producción ni dependencias. Ver `docs/qa/S07-G001-REV3-QA.md`.

## Cierre excepcional ratificado — 28/11/2026

APROBADO Y CERRADO por titular conforme a CR-CA-018. QA rev3: 123/127 ambos backends, 124 con benchmark visual, 720/720 GPU. R09 gameplay NO VERIFICADO se traslada obligatoriamente a S08. R07 aprobado por titular y mezcla CPU PASS; transición manual detallada no verificada independientemente. Ver docs/qa/S07-CLOSURE-QA.md. El estado histórico anterior se conserva.
