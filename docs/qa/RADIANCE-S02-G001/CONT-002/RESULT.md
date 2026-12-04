# CONT-002 — resultado de intervención

Estado: BLOCKED por cobertura contractual. CORR-001 cerrado con observaciones por ratificación. No se solicita cierre de CONT-001, CONT-002 ni S02-G001.

## Lens Flare
La región original de oclusión de 16 × 16 píxeles exige contención completa en el viewport. El addon omitía todo el destello de forma abrupta. El parche comprobado por firma atenúa exclusivamente el uniforme de color renderizado mediante smoothstep de distancia al límite legal de muestreo. El ancho depende del tamaño de elementos, acotado por viewport. Sin nuevos readbacks ni estado temporal. La fuente Light/Flicker y el muestreo original no se modifican. La clave del compositor usa presencia del efecto configurado, no su visibilidad transitoria: MSAA permanece desactivado mientras ese efecto existe. Se actualiza identidad de preparación Vite por caché previo; no cambia API de usuario.

## Materiales
Descriptores ópticos de la biblioteca, UV y colores por vértice, mapas de albedo/emisión/metalness/roughness/alpha. Muestreo determinista base-mip, canales y transformación UV; conversión sRGB, wrap y filtrado. Worker real recibe buffers transferidos, usa emisión y reflectancia en el impacto; Alpha Test filtra intersecciones. Roughness se conserva en el descriptor/muestreo, no convierte el transporte difuso en transporte especular. Se preserva BLAS cuando solo cambian atributos. La identidad estática incluye hashes de los nuevos datos; los resultados incompatibles deben reconstruirse. No se modifica formato de autoría.

Limitaciones explícitas: normales de sombreado, alpha blending, slots múltiples, Shader Graph procedural, texturas no legibles en CPU, mipmaps y geometrías deformadas no se completaron. El snapshot óptico agrega memoria y trabajo; no acredita mejora general de rendimiento. El presupuesto de snapshot es de Radiance; siguen existiendo límites de inspección del consumidor. No introducir aproximaciones físicas ficticias de Rect Area Light ni receptores falsos.

## QA
Ver evidence/QA_SUMMARY.json, secuencias WebGL y benchmarks. El primer fixture modal pasó; el segundo se interrumpió por límite de ejecución y pérdida de conexión X. No equivale a aprobación local de Windows. Persisten obligaciones de adaptación incremental, composición y cobertura gráfica integral. No se modifica The Room ni se incorpora nueva dependencia. El empaquetado preserva distribución vendorizada dist porque el consumidor y las pruebas dependen de ella; excluye builds del host, node_modules y cachés.
