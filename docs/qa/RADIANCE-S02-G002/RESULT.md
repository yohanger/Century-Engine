# S02-G002 — resultado

Estado BLOCKED. No se solicita cierre integral ni apertura de otra continuación.

Baseline 7965 archivos, SHA-256 657f106fb7ec75001adaa4e564f62aa886afa43d249258cc6255ec73fac55bd5; CRC y manifiesto 8/8, hashes locales 7965/7965.

## Cambios
- Materiales por triángulo: rangos contiguos, grupos originales, descriptores compartidos y composición temporal de slots en atlas, indirecta y entorno. Normal Map tangente y objeto, normales geométricas separadas de sombreado; transferencia de atributos al Worker.
- Shader Graph: subconjunto de salidas compiladas constantes, parámetros y textura UV0 con evaluación compatible; clamp de roughness. No se declara evaluación de GLSL arbitrario.
- Receptores Movable deformados: límites reales de pose, cache de dependencias, sin reconstruir BLAS ni falsear raycast de pose.
- ILC: revisiones de receptores; solo se consultan cambios compatibles. Batching estático recupera fuentes necesarias sin desmontar todas las instancias ajenas.
- Rect Area Light: corrige giro adicional de 180 grados; LTC original emite hacia -Z. La orientación corregida puede cambiar el resultado de escenas autoradas compensando el defecto anterior. Sin sustitución de proveedor, no sombras ni bake de área acreditados.
- TransformControls: desacoplamiento antes de eliminar nodos, descargar escena y destruir editor; resultado de prueba en QA final.

## Evidencia
Perfil final 17/17 tareas, 373 casos Node, 283 checks gráficos PASS. Conservar resultados y fallos intermedios. Ver QA_SUMMARY.json y BENCHMARKS.json.

## Limitaciones
- No se acredita la representación óptica exacta de salidas procedurales arbitrarias de Shader Graph, transparencia por mezcla ni transporte especular completo.
- Receptores deformados Movable tienen límites de pose; no son oclusores/emisores de rayos deformados. InstancedMesh y BatchedMesh no disponen de binding óptico por instancia.
- Rect Area Light conserva proveedor LTC nativo según autoridad existente; sin transporte de área Lightmass ni sombras de área acreditadas.
- ILC usa revisiones incrementales; reconciliación de todo el adaptador ambiental y beneficio de batching sobre hardware físico no acreditados.
- No se dispone de distribución independiente posterior verificada, The Room actual ni GPU física del usuario. Forward+ y ejecutable Runtime autónomo no acreditados integralmente.
- Persisten obligaciones de todos los requisitos previos y de G002. No se transfiere alcance a un Gate posterior.
