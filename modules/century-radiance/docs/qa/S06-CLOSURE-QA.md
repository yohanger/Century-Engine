# S06 — cierre documental y QA final

Versión inalterada `0.0.7-s06-corr.6.3`. Baseline entrada revisión 4 SHA-256 `e5d2540905d7dea494771a7bcd21dee80e646976f768b85c53a6855c4f3167a4`, 385/385 entradas verificadas. QA local del titular y ratificación explícita 28/11/2026; no nueva compilación ni ejecución GPU independiente. Cambios locales no publicados NO VERIFICADOS. Los documentos anteriores registran su momento histórico; este cierre prevalece para estado actual, sin convertir resultados antiguos pendientes en PASS universal.

| Evidencia | Resultado |
|---|---|
| Manifiesto local rev4 | 385/385 |
| Fronteras, typecheck y build exactos | PASS |
| Node | 131/131 |
| Intel UHD605 ANGLE D3D11 | 100/100 normal; 104/104 traza |
| SwiftShader ANGLE Vulkan | 100/100 normal; 104/104 traza |
| Static Diffuse | error GL inesperado 0 en ambas trazas; recursos host y atlas preservados |
| Reflection Environment | 16/16 uniforms coherentes en build/import/rehidratación/restauración; RGB 252,0,3 antes/después; fallback 250,0,0 |
| ILC + Environment | tres fixtures combinados PASS ambos backends; material ajeno rechazado |
| Gameplay | COMPLETE, 540/540 GPU, 0 pending/dropped/disjoint |

Evidencias originales: `docs/qa/evidence/S06-G001-CORR-006/rev4-local-qa-normal-and-swiftshader-trace.txt`, `rev4-local-intel-trace.txt`, `rev4-local-gameplay.json` en el mismo directorio. R01–R07 de CORR-006 acreditados en alcance de fixtures y benchmark; R08 consolidado con ratificación. La aprobación cubre CORR-006 y el cierre del Sprint S06; las correcciones antecedentes quedan como historial de S06 cerrado, no se les inventan aprobaciones individuales. Se conservan pendientes históricos de otros Sprints.

| Fase | GPU p50/p95 ms | RAF p95 ms | Full / incrementales |
|---|---|---|---|
| rest | 3.935/4.334 | 17.0 | 0/0 |
| camera | 3.681/4.074 | 17.1 | 0/0 |
| door | 6.169/6.781 | 17.0 | 0/90 |
| multi-on | 6.238/6.974 | 17.1 | 0/180 |
| multi-shadows-off | 2.295/2.710 | 17.0 | 0/180 |
| multi-environment-off | 5.593/6.606 | 17.0 | 0/180 |

Comparaciones P50 GPU: sombras 3.943256 ms; Environment 0.644475 ms, diferencias de render total, no tiempos de pasadas exclusivos. Un reinicio de warmup de 1299.4 ms registrado, sin eventos perdidos. Revisión 4: 0 full durante fases medidas, 14 full en sesión completa, 878 frames incrementales y 1536 primitivas; un build de capturas y dos residentes vigentes, sin reconstrucción automática. FPS instantáneo del diagnóstico 60.01 (31 muestras), no promedio universal. Viewport 749x334, 96 triángulos, Compatibility, Brave oculta identidad física GPU; el JSON no contiene versión de paquete ni fuente de cielo explícita, por tanto se asocia a la revisión 4 por contexto de entrega del titular, no por metadato interno. No se acredita igualdad total de condiciones ópticas entre revisiones (historial de captura de cielo diferente); deltas son observaciones, no prueba causal aislada. No se acredita rendimiento a escala de juego, memoria GPU total, paridad UE, todos los materiales externos/lóbulos o cobertura espacial universal. Advertencia Vite chunk >500 kB conservada, no fallo de build. SSR y sombras avanzadas siguen en S08, sin implementación. No se abre otra revisión correctiva.

Cierre: CORR-006 APROBADO Y CERRADO; S06 CERRADO POR TITULAR. S07 desbloqueado para preparación, implementación NO AUTORIZADA. Se preservan versión, código, shaders, tests ejecutables, dependencias y referencias. No Git.
