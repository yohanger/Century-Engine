# CENTURY-RADIANCE-S06-G001-CORR-001-COMPLETE-ENVIRONMENT-AND-REFLECTION-INTEGRITY

Autorizado literalmente por el titular; S06 no se cierra con faltantes ni se autoriza S07. Autoridad CR-CA-017. Baseline 0.0.7-s06 SHA-256 490bf9818bcf62234e00258628d1ccd0719805e2d5909ab1b68af229e15e39f2; manifiesto 209/209 PASS. UE 4.1 SHA-256 e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df. Cambios locales no publicados NO VERIFICADO. Output 0.0.7-s06-corr.1. QA local anterior: dos capturas publicadas, 2474.6 ms, 4/4 worker, benchmark incompleto, estados invalidados al cambiar cielo. No causa raíz de interrupción acreditada.

| ID | Requisito | Estado verificable |
|---|---|---|
| R01 | CapturedScene y SpecifiedCubemap, distancia mínima, hemisferio | Fuente implementada; GPU no ejecutada |
| R02 | HDR/EXR | Ruta nativa y conversión CPU; formatos acotados; loaders gráficos no ejecutados |
| R03 | Movilidad | Core PASS; Static/Stationary invalidación explícita, Movable excluido de bake; integración gráfica pendiente |
| R04 | Cajas orientadas | CPU PASS; GLSL fuente |
| R05 | Influencia por fragmento | Fuente; selección acotada a dos candidatos AABB; píxeles pendientes |
| R06 | Persistencia y contexto | Archivo SHA-256/dependencias ópticas CPU PASS; raw CPU/PMREM import/rehidratación GPU pendiente; identidad de texturas externas no cubierta |
| R07 | GI en capturas | Adaptador Lightmap existente consume indirecta vigente en escena auxiliar; fuente, comparación gráfica pendiente |
| R08 | Specular Occlusion | Visibilidad cielo 6 direcciones CPU PASS en espacio abierto/cerrado; oclusión de capturas locales incompleta |
| R09 | PBR | Standard y Physical en fuente, preservación hooks; materiales compartidos/envMap externos y lóbulos especiales no acreditados |
| R10 | Fallback coherente | Sin visibilidad válida, cielo cero; CPU PASS; aproximación de visibilidad, GPU pendiente |
| R11 | Benchmark | Comparación por categorías CPU PASS; congelación cámara y guardas vigencia fuente; causa previa y OFF/ON local pendientes |
| R12 | Recursos | Presupuestos existentes, almacenamiento CPU y caché acotada; coste GPU/captura local y escala no acreditados |

Estado: intervención parcial, 104/104 Node PASS (97 anteriores +7), núcleo TypeScript 5.8.3 PASS, consumidor exacto bloqueado. No se declara aprobado ni cerrado. Mantener pendiente R08 local y limitaciones R06/R09; todos los criterios gráficos deben ejecutarse. No dependencias añadidas, no archivos eliminados, no operaciones Git, no intervención en UE/Century Engine/Generation I. SSR no implementado; permanece condicionado.

## Estado posterior — cierre de S06

S06 cerrado por titular el 28/11/2026, mediante la resolución y aprobación de CORR-006 revisión 4. Los estados anteriores corresponden a la evidencia histórica de este Gate; no implican nueva aprobación individual ni PASS universal. Ver `docs/qa/S06-CLOSURE-QA.md`.
