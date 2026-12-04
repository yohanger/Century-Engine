# Browser QA status

Original S00 results are archived in `docs/history/S00-ORIGINAL-BROWSER-STATUS.md` (10/10 reported by Codex). CORR-001 adds two assertions: consumer state isolation and GLSL compilation. The 12-check browser suite is prepared; no independent execution PASS yet. Linux Chromium navigation was blocked by environment policy; Windows execution and physical GPU remain NOT VERIFIED.

See `docs/qa/S00-G001-CORR-001-QA.md` for exact evidence and local commands.

S01 adds six spatial assertions (18 expected on successful path); previous 12 checks retained. Strict standalone fixture typecheck PASS with alternate compiler, full browser execution NOT VERIFIED. See `docs/qa/S01-G001-QA.md`.

S02 adds 12 checks (30 expected with context-loss support); 18 prior checks preserved. Source syntax/transpile PASS; actual browser/typecheck/build not verified due missing pinned dependencies. See docs/qa/S02-G001-QA.md.

S03 añade 6 comprobaciones de Lightmass; 36 esperadas en ruta exitosa. No ejecutadas independientemente: build Vite y dependencias fijadas bloqueados.

S04 adds eight checks (44 expected total). Source syntax only validated; pinned full browser typecheck/build/execution NOT VERIFIED. Selective static diffuse replacement remains unimplemented.

CORR-001 adds 12 checks (56 expected total). Source syntax/transpile only; actual pinned browser execution and Static diffuse pixel comparisons NOT VERIFIED.

S05 adds 10 browser assertions (66 expected total). Real Worker/SH color, native direct, movement, stale, import and GL checks prepared. Exact browser suite and shaders NOT RUN.

S06 adds nine browser assertions (75 expected total). Native HDR/PMREM, diffuse gating, metal specular, scene captures, reflected pixel, camera stability, fallback, restoration and GL error checks prepared. NOT RUN; full browser typecheck/build blocked. See docs/qa/S06-G001-QA.md.

CORR-002 extends environment fixture by four assertions (84 expected with full previous path): HDR >1, face orientation, texture identity, shared material isolation/restoration. NOT RUN; pinned dependency install and Chromium context blocked. See docs/qa/S06-G001-CORR-002-QA.md.

CORR-003 adds two checks (86 expected with full previous path): CapturedScene with cached native shadow state and capture history preservation. NOT RUN; pinned install and full browser typecheck/build blocked. See docs/qa/S06-G001-CORR-003-QA.md.

CORR-004: 87 browser checks expected (86 preserved + incremental environment transform material/hook/version identity check). NOT RUN, exact Vite dependencies unavailable. See docs/qa/S06-G001-CORR-004-QA.md.

CORR-005: evidencia local ratificada en ambos backends (90/94 PASS, cuatro FAIL). CORR-006 añade un modo de traza optativo, 94 checks normales preservados y 98 checks esperados con traza en recorrido completo. El modo normal no incluye renderizaciones diagnósticas adicionales. QA WebGL CORR-006 NO EJECUTADO en este entorno. Ver `docs/qa/S06-G001-CORR-006-QA.md`.

CORR-006 revisión 4: rev3 97/97 normal y 101/101 traza ambos backends; añade tres comprobaciones ILC + Environment combinadas. 100/104 esperadas; QA de salida NO EJECUTADO (dependencias exactas bloqueadas). Ver docs/qa/S06-G001-CORR-006-REV4-QA.md.

CORR-006 rev4: QA LOCAL PASS 100/100 normal y 104/104 traza en Intel UHD605 y SwiftShader; 131/131 Node, fronteras/typecheck/build PASS. Benchmark 540/540 GPU, composición incremental recuperada. Aprobado y cerrado por titular; ver docs/qa/S06-CLOSURE-QA.md.

S07: 16 checks nuevos previstos (116 normal / 120 traza), uno adicional optativo para medición de seis fases visuales (117/121). NO EJECUTADO, dependencia exacta bloqueada. 135 Node PASS alternativo. AO no implementado. Ver docs/qa/S07-G001-QA.md.

S07 revisión 3: revisión 2 Intel 119/120 emitidas en dos ejecuciones, timeout de restauración. Fixture corregido, mismo plazo y comprobaciones, 123/127 esperadas; revisión 3 WebGL NO EJECUTADO. Ver docs/qa/S07-G001-REV3-QA.md.
