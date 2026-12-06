# S03 — Destino jerárquico y colocación lateral

Referencia de auditoría: `1.0.0` / `d3e4c6b09cba3fc7b5c8795649559549279e4c2e`. Amendment `CE-EDITOR-CA-001-NODE-RELATIVE-LATERAL-PLACEMENT`.

## Autoridades productivas

- `apps/authoring/editor/placement.js`: orientación lateral y límites espaciales de geometría materializada; intervalo proyectado de AABB mundial. Es conservador en árboles rotados; no equivale a ajuste exacto entre superficies. No usa el origen de cámara, ni procesa por frame. Excluye proxies de selección y guías editoriales identificadas por las marcas existentes.
- `apps/authoring/state/objects.js`: destino activo, captura previa del árbol, instantánea de portapapeles y materialización común. Reutiliza worldMatrix, setLocalFromWorld, validateNodeTree, remapTriMeshSourceIds, remapMeshSubtractSourceIds, remapSignalConnections, selección e historial existentes. Ctrl+D y Alt+D crean hijos del nodo activo compatible. Ctrl+V sin selección ancla a la captura y crea raíces. Si existe selección, el destino activo aporta el origen y los límites. Rechaza destinos incompatibles sin cambiar silenciosamente de padre. Alt+D convierte primitivas por la ruta existente y conserva exclusivamente el recurso geométrico. Se preservan las transformaciones relativas de descendientes y se rechaza shear o escala incompatible. Los errores de publicación intentan restaurar estado y recursos; no se acredita atomicidad frente a todos los errores del historial sin Electron.
- `apps/authoring/commands.js` y `apps/authoring/editor/keys.js`: misma autoridad para menú/atajo; Pegar reemplaza la denominación anterior. S02 no se altera. No se modifica Runtime ni se introducen dependencias.

## Coste y límites

Captura por operación: índice de hijos y conjunto de nombres sobre la escena, recorrido de subárboles y límites de representación; O(N + K + G) para recorridos principales (N objetos de escena, K objetos copiados, G elementos geométricos recorridos), más recorridos de cadenas de padres, validación y sincronización existentes. Memoria temporal proporcional a escena/copia; copia independiente de geometría según política vigente. No se reclama mejora de FPS, RAM, CPU, GPU o VRAM. No hay benchmarks comparables. Los límites son AABB conservadores y no detectan obstáculos. No se verifica exhaustivamente la representación de todos los tipos de nodo o referencias propias de cada consumidor. No se modificaron licencias ni versiones declaradas; la auditoría integral de dependencias del checkout completo queda pendiente.

## Verificación

46/46 casos de colocación y portapapeles, en fixture de lógica (matrices de traslación y datos numéricos; no sustituyen Three.js real). Regresión dirigida: 120/129 PASS, 9 FAIL. Siete fallos históricos de historial por `activePlayWorld` ausente en el harness y dos casos FINAL-19/20 de importación por `TIMELINE_REF_FIELDS` no disponible en el harness. La suite Signals histórica no llegaba a ejecutar sus casos en baseline, por lo que esos dos casos no se califican individualmente como preexistentes demostrados. El perfil `editor-s03 --list` funciona; ejecución integral ENVIRONMENT por `public/` ausente. No hay dependencias instaladas; DNS de npm no disponible. Electron, build, integración de la geometría real, matrices escaladas/rotadas y aceptación local NO VERIFICADOS. La fixture Electron actualizada es candidata, no evidencia ejecutada. S09 conserva la responsabilidad general del fallo de duplicación.

## Documentación y alcance

Contrato, Amendment, este suplemento técnico y Ledger de seis hojas acompañan la entrega. La Biblia Técnica canónica y PDFs históricos no estaban en las fuentes locales; su reconciliación integral queda pendiente. El Ledger de esta entrega se generó después de la implementación y la ejecución dirigida, no antes. No se publica en GitHub. No se declara aprobación ni cierre.
