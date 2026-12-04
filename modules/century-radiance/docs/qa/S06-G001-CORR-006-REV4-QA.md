# CORR-006 — revisión 4

Entrada 0.0.7-s06-corr.6.2, salida 0.0.7-s06-corr.6.3. SOURCE_BASELINE rev3 SHA-256 5ad3cc1ce0385244f63ca36f46d56f08abac5dc1e92648d29954a05071ca8644, 363/363 entradas verificadas. Cambios locales ajenos al inventario NO VERIFICADOS. Referencia CR-CA-017: UE4.1 Renderer/Private/IndirectLightingCache.cpp, UpdateCachePrimitive/UpdateCacheAllocation/UpdateBlocks: actualización selectiva por primitiva y bloque, sin incorporar código propietario. No nuevas dependencias ni cambios en lock salvo versión.

## Evidencia de entrada

Se preservan los dos logs completos y JSON de gameplay en evidence/S06-G001-CORR-006/rev3-local-*. Rev3 exacto: 131 Node, typecheck/build/fronteras PASS, 97 normal +101 traza en cada backend, cuatro fallos originales resueltos, cero errores GL inesperados en trazas. Benchmark COMPLETE, 90 muestras por fase, 540/540 GPU; pending/dropped/disjoint 0; un reinicio de warmup de 2866.5 ms registrado y un máximo RAF de 66.7 ms en multi-environment-off. Viewport 749x334, 96 triángulos, Compatibility; Brave oculta identidad física GPU. Capturas 2/2 vigentes, ambas centradas en [-2,1.5,0]. No se infiere paridad con juego completo ni una garantía de 60 FPS.

| Fase | GPU p50/p95 ms | RAF p95 ms | Full / primitivas incrementales |
|---|---|---|---|
| rest | 3.163/3.552 | 17.0 | 0/0 |
| camera | 5.299/7.162 | 17.1 | 0/0 |
| door | 15.462/18.166 | 33.3 | 90/0 |
| multi-on | 14.191/18.220 | 33.3 | 90/0 |
| multi-shadows-off | 3.854/4.841 | 17.0 | 90/0 |
| multi-environment-off | 11.094/14.738 | 16.8 | 0/180 |

Comparaciones GPU p50 independientes: sombras 10.336549 ms, entorno 3.096491 ms. Composición CPU multi-on p50 1.1 ms vs OFF 0.1 ms. No son tiempos exclusivos por pass. No se intervienen sombras ni se reduce calidad.

## Corrección

ThreeIndirectAdapter.updateTransforms exige identidad exacta del material ILC. ThreeEnvironmentAdapter asigna un overlay propio con callback base ILC; el material activo no es el host ILC. main.ts cortocircuita la actualización ambiental si ILC devuelve false y realiza reconciliación completa. El mecanismo de rechazo se demuestra estáticamente, pero no se ha reproducido de forma independiente la ejecución del nuevo fixture ni se afirma exclusividad de causa. Se añade consulta hostMaterial en Environment: solo devuelve host si existe binding activo de esa malla y el material actualmente asignado es exactamente su overlay; en otros casos devuelve material actual. ILC mantiene su condición de identidad, usando resolver explícito opcional (por defecto material actual). Playground pasa resolver mediante previews. No se desprende overlay para cada transformación, no se recrean materiales ni uniforms, no se cambia reconciliación estructural ni shader. Consulta O(1) Map por receptor modificado. Sin bypass genérico de identidad. Los cambios estructurales y materiales ajenos siguen requiriendo reconciliación. No se modifican controles, HDR, Lightmap lifecycle, fixtures anteriores ni transporte.

Tres nuevos checks en fixture ILC real con Worker y Environment: movimiento fuera/dentro de cobertura con mismo host/overlay/hook/version, píxeles SH y dos incrementales en ambos adaptadores sin nuevos builds; rechazo de material ajeno; restauración host y GL íntegro. Se ejecutan después de los checks anteriores. 100 normales y 104 traza previstos. Validación local requerida. Pruebas Node existentes intactas.

## QA independiente

npm ci offline ENOTCACHED Vite; primer intento Node/fronteras falló por falta de módulo TypeScript, se conserva evidencia; con TS 5.8.3 global y tipos disponibles, fronteras PASS, 131/131 Node PASS, núcleo typecheck PASS; consumidor TS2688 vite/client, Vite no encontrado, WebGL y benchmark GPU NO EJECUTADOS. Sintaxis 6/6 TS PASS. No se afirma typecheck del consumidor ni nuevo QA gráfico. No hay instalación de dependencias alternativas en entregables. R01–R05 PASS rev3, revalidación rev4 pendiente. R06 corrección fuente, R07 evidencia rev3 completa, nueva medición pendiente, R08 parcial; aprobación/cierre pendientes; S06 abierto S07 bloqueado.

## QA local de salida

Extraer en copia respaldada; npm ci, npm run verify:manifest, npm run qa con RADIANCE_QA_TRACE vacío y RADIANCE_QA_GPU=1; repetir qa:webgl con GPU vacío; activar TRACE=1 y repetir con GPU=1 y GPU vacío; borrar TRACE al terminar. Confirmar 100/100 normal y 104/104 traza, renderer real y ausencia de errores. Ejecutar Medir gameplay (6 fases) con configuración previa, mismo viewport y capturas, 90/90 muestras por fase, pending/dropped/disjoint 0. Comparar fullUpdates e incrementalPrimitives de door y multi-on: objetivo recuperar actualización local en movimiento estable, sin full por fotograma, conservando calidad y no recaptura; si persisten full, identificar rama y no cerrar. Retener resultados incluso con fallos. Cierre requiere aprobación explícita y consolidación final, no se autoriza S07 por esta entrega.
