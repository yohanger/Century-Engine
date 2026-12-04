# S07 cierre excepcional · 0.0.8-s07.2

Entrada SHA-256 eb3d9c4e9d1598c7dd70b2e51cbc8b897cbcf6eec1a6f5bb47247481e574d492, manifiesto 449/449 PASS. Local mismo manifiesto PASS. Revisión 2: npm ci 0 vulnerabilidades, typecheck/build/136 Node PASS. Revisión 3: 136 Node alternativo PASS, no repetición local exacta de Node; Vite local PASS. Runners revisión 3 Intel normal 123/123, SwiftShader normal 123/123, SwiftShader traza 127/127, Intel traza 127/127, Intel benchmark 124/124, total 624/624 comprobaciones emitidas (incluye repetidas entre ejecuciones). Recuperación real, AO, MSAA 4x, exposición, Bloom, grading, coexistencia ILC/environment, reset/dispose y GL PASS. Evidencias crudas en `docs/qa/evidence/S07-CLOSURE/`. Los fallos históricos rev2 se conservan.

## Benchmark visual

Intel UHD 605 ANGLE D3D11, fixture PBR fijo 749x334; 90 muestras GPU por fase, 720/720, cero pending/dropped/disjoint. Tiempo total del render, no coste aislado por shader. P95 RAF no equivale a garantía de FPS universal. Memoria de adjuntos estimada, no VRAM medida.

| Fase | GPU P50 ms | GPU P95 ms | RAF P95 ms | Bytes estimados |
|---|---:|---:|---:|---:|
| off | 1.077 | 1.341 | 16.90 | 0 |
| exposure | 1.075 | 1.159 | 16.90 | 0 |
| auto-exposure | 3.348 | 4.010 | 16.90 | 15009976 |
| grading | 2.873 | 3.516 | 16.80 | 15009960 |
| bloom | 3.239 | 4.462 | 16.90 | 15262632 |
| ao | 3.726 | 4.491 | 17.00 | 501000 |
| combined | 6.077 | 6.859 | 16.90 | 15763648 |
| combined-msaa-off | 4.616 | 5.052 | 16.90 | 3755680 |

## Evidencia manual y excepción

Diagnóstico final: 59.964 FPS (30 muestras), un volumen, saturación 0, MSAA 4x, lastError y lastInputError null, 15,009,960 bytes estimados, GPU time y memoria real no medidos; Lightmaps/ILC/Environment OFF, gameplayBenchmark null. Identidad GPU en Brave enmascarada. Titular aprobó funcionalidad; transición manual entre dos volúmenes no verificada independientemente, pruebas CPU de mezcla PASS. Regresión gameplay R09 NO VERIFICADA, trasladada obligatoriamente a S08 por CR-CA-018. S07 aprobado y cerrado por titular con excepción expresa; S08 desbloqueado, pendiente autorización literal. Cambios locales fuera del manifiesto NO VERIFICADOS. No se modifica código, versión, dependencias ni se repite QA para el cierre documental.
