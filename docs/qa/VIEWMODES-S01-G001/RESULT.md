# Resultado de Viewport View Modes S01-G001

TriangHor G-14 cerrado excepcionalmente por ratificación. Obligaciones residuales conservadas. G-15 abierto.

## Diagnóstico y cambios
- El pase de nueve modos no devolvía confirmación y el pipeline volvía a Lit. `ViewDiagnostics.draw` devuelve true al completar el pase; fallback solo para no disponible.
- Unlit recupera `diffuseColor` después del compilador productivo de Surface, conserva texturas y UV en materiales nativos. Salidas opacas se identifican como parciales. Lighting Only neutraliza albedo en el shader PBR; Indirect usa contribuciones indirectas y pasa por la sesión Radiance existente (atlas indirecto).
- Wireframe/Triangles y Clusters consideran rangos, grupos, instancias rígidas y selección geométrica efectiva; cachés de topología y proxies, restauración en finally. HUD identifica aproximaciones y ausencia de datos. Sin cambiar algoritmos de TriangHor/Radiance/Jolt.
- Depth: profundidad invertida de pantalla, no lineal en perspectiva. Normals: espacio de vista. Overdraw: suma de contribuciones geométricas sin prueba/escritura de profundidad. Light Complexity: candidatos CPU. Shader Complexity: lecturas estáticas GLSL disponibles; no instrucciones ni coste GPU.

## Evidencias
- Baseline 7/17 checks PASS y 10 FAIL; final 72/72 checks de fidelidad y diagnóstico, 67 casos de paridad. 28 checks TriangHor, 74 Radiance, 22 FPS.
- Perfil integral: 9/11 tareas PASS, 2 FAIL. Radiance tenía 74/74 checks y condición de cierre exactamente 71 (reconciliada a 74 sin retirar checks). Materiales tenía fixture histórico de cierre nativo desactualizado (reproducido en baseline) y Node 22 sin TS. Repeticiones dirigidas: Radiance 74/74 y materiales 137/137 con NODE_OPTIONS=--experimental-strip-types. Total 494 casos contabilizados por suite, incluye archivos repetidos; 196 checks gráficos. Build Editor/Runtime PASS sobre mismas fuentes productivas. Todas las huellas antes/después por ejecución final coinciden.
- Entre perfil integral y repeticiones se editaron únicamente el conteo y mínimo del fixture Radiance, y la aserción de cierre diferenciado de Code; ninguna fuente productiva. El perfil integral original permanece FAIL; resultado reconciliado de tareas PASS, no cierre integral.
- Evidencias históricas de las pruebas no satisfactorias y del entorno Linux se conservan; no se ocultan avisos. CSP heredada, Node 22 ExperimentalWarning y software renderer. X4122 D3D11 no verificado.
- `captures/`: 13 PNG reales de framebuffer 320x240 de fixture plano procedural. No son imágenes de un proyecto del usuario; no acreditan toda la variedad de materiales.
- BENCHMARKS.json: muestras por modo, tiempo JS más readPixels, comparación de pase directo; no GPU física ni VRAM.

## Límites
No se acredita cobertura exhaustiva de shaders personalizados, transparencias, deformación, mapas y atributos, Terrain en todas sus variantes, LOD/culling en todas sus combinaciones ni todas las fuentes indirectas. Shader Graph y albedo nativo/procedural/texture comprobados; atlas y sondas residentes y retorno exacto a Lit, no aislamiento exhaustivo de todas las contribuciones indirectas. No se acredita AppImage autónomo, FPS en hardware objetivo o consumo físico de GPU/VRAM. QA manual y obligaciones previas pendientes. No se presenta el cierre definitivo ni se anticipa la segunda consolidación.
