# Authority matrix

| Responsabilidad | Estado S05 | Autoridad objetivo | Consumidor futuro |
|---|---|---|---|
| Contexto WebGL 2 | Host de Playground | Host consumidor | Radiance backend |
| Recursos de diagnóstico GPU | Radiance | Radiance | QA / diagnóstico |
| Rasterización PBR | Three.js en Playground | Three.js | Radiance policy + host |
| Ciclo de vida y errores | Radiance | Radiance | Editor y Century Runtime |
| Worker y transferencias | Radiance, BLAS y Lightmass asíncronos | Radiance | Construcción futura |
| Escena, nodos, IDs, transforms | Snapshot óptico CPU; consumidor sigue siendo autoridad | Century Engine | Adaptador Radiance S09 |
| Física, scripts, eventos | No implementado | Century Engine | Century Runtime |
| Clima y estado atmosférico | No implementado | World | Radiance optical inputs |
| Directa y sombras | LightRegistry / ShadowManager CPU; adaptador Three.js en fuente | Radiance | Three.js backend |
| Bake | Lightmass CPU explícito; muestras HDR publicadas | Editor solicita, Radiance construye S03 | Recursos publicados |
| Lightmaps e indirecta | Atlas CPU y PBR indirecto; CORR-001 difusa Static en fuente; QA gráfico pendiente | Radiance S04 | Runtime query |
| Indirect Lighting Cache | Volumen SH CPU; adaptador GLSL fuente; QA gráfico pendiente | Radiance S05 | Runtime query por instancia Movable |
| Sky Light y reflejos | No implementado | Radiance S06 | Composición óptica |
| Post/composición óptica | No implementado | Radiance S07 | Vista/cámara del host |
| Índice espacial óptico | SceneRegistry, BLAS/TLAS y regiones CPU | Radiance | Futuro Lightmass / consultas |

No existe durante S00–S05 un segundo proveedor activo dentro de Century Engine porque no hay integración. El Playground S02 materializa la transferencia de directa y sombras al módulo; la integración con Century Engine sigue pendiente.



## CR-CA-021 — Realineación del host

La conservación del World meteorológico anterior queda sustituida por la retirada autorizada de sus responsabilidades ambientales. La integración S09 permanece suspendida hasta completar las fases secuenciales del host. Las autoridades de Radiance y las obligaciones trasladadas de S08 permanecen intactas. Contrato rector: `docs/architecture/CR-CA-021-SCENE-RESPONSIBILITY-REALIGNMENT-AND-LEGACY-ENVIRONMENT-REMOVAL.md` en la raíz de Century Engine.
