# S08-G001 · Medición de entrada, sin cambios funcionales

Entrada SHA-256 a8de6f22bd5f8c11a45bf4b479acd6ebd1805663ae3ca4441da60d6beae9b491; manifiesto 464/464 PASS y fronteras PASS. Versión 0.0.8-s07.2 conservada. Cambios locales no publicados NO VERIFICADOS. Referencia privada UE4.1 revisada (ShadowSetup, ShadowRendering, SSR), sin copiar fuentes. Lock/avisos sin cambios. Entorno independiente Node 22.16.0 / TypeScript 5.8.3 alternativo y AMD EPYC 9V74; dependencias exactas de navegador no disponibles, no se declara QA gráfico nuevo. Compilación del núcleo y runner CPU PASS.

| Receptores | Móviles | Consultas referencia | Consultas locales | Consultas globales sombra tras inicialización | Tiempo referencia acumulado ms | Tiempo incremental acumulado ms |
|---:|---:|---:|---:|---:|---:|---:|
| 8 | 1 | 960 | 120 | 0 | 5.777 | 1.172 |
| 8 | 4 | 960 | 480 | 0 | 1.241 | 0.741 |
| 128 | 1 | 15360 | 120 | 0 | 6.328 | 0.193 |
| 128 | 4 | 15360 | 480 | 0 | 5.723 | 0.670 |
| 1024 | 1 | 122880 | 120 | 0 | 39.507 | 0.340 |
| 1024 | 4 | 122880 | 480 | 0 | 37.262 | 0.552 |
| 4096 | 1 | 491520 | 120 | 0 | 145.566 | 0.506 |
| 4096 | 4 | 491520 | 480 | 0 | 139.370 | 0.876 |

120 frames por configuración; runner existente verifica equivalencia con selección completa. Tiempos incluyen selección CPU según runner, no rasterización, GPU ni coste total de escena. Raw `docs/qa/evidence/S08-G001/baseline-cpu.txt`. No extrapolar a Intel ni atribuir ahorro a una modificación inexistente. Plan de sombras ya incremental; rasterización y consumo AO/SSR requieren perfilado adicional. Ninguna reducción de calidad ni SSR implementado.

## R01 obligatorio antes de optimizar

Aplicar cierre documental S07 y esta apertura (o baseline completo). Verificar manifiesto. `npm run dev`, PBR base, visual OFF, perfil Compatibility, directa/sombras ON, sun/point Stationary activos, spot OFF. Escena 8 primitivas / 96 triángulos, viewport 749x334 si reproducible. CapturedScene Sky, Capture Scene Sky y Aplicar Sky Light. Build Environment Visibility; Lightmaps Hybrid y Build Lightmaps; ILC SH L0–L1 ON y Build Indirect Lighting Cache; sphere room-sphere centro (-2,1.5,0) radio 4, box room-box mismo centro semiextensiones (4,2,4), rotación cero, prioridad 1 y blend 1 ambas. Build Reflection Captures, IBL ON. Confirmar atlas válido y 6 meshes ligados, ILC válido 600 probes/572 útiles de referencia, 2 capturas válidas residentes, sin errores. Ejecutar Medir gameplay (6 fases), conservar foco, exportar JSON tras COMPLETE y pending=0. Comparar contra `docs/qa/evidence/S06-G001-CORR-006/rev4-local-gameplay.json`: seis fases, 540 muestras, dropped/disjoint/pending=0, fullUpdates=0 durante movimiento, GPU/RAF p50/p95 y composición CPU. Si falla, resolver dentro del Gate antes de optimizar. No repetir runners S07 ya acreditados para obtener entrada. R01 NO VERIFICADO. R02/R08 parcial CPU; resto de aceptación pendiente. S09 bloqueado.
