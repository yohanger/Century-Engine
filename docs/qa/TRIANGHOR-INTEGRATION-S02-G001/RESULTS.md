# Resultados de integración — S02-G001

Estado: implementación integrada; aprobación local y cierre pendientes. QA ejecutado: 161 PASS, 0 FAIL; 121 checks gráficos; 7/7 tareas PASS. Resultado contractual del perfil: BLOCKED. Fuente sin diferencias durante QA (`sourceDifferences: []`). Ejecución final: `2026-12-02T14-49-24-067Z-541dd614`. Primera ejecución `2026-12-02T14-46-59-488Z-96bc8496`: 14 fallos reproducidos en el baseline de entrada por fixture de View Modes obsoleto; evidencia anterior preservada. Se ajustó el contrato de acceso a pipeline y la comprobación de overlay, sin eliminar casos ni cambiar la implementación del diagnóstico. Resultado reconciliado 15/15. Primera prueba gráfica tuvo avisos Vue por ColorInput global ausente en el fixture; corregida mediante registro real. CSP histórico sigue activo, DBus no disponible en contenedor; no se filtran errores.

## Autoridad y uso

En Inspector de escena, Hornear Mapa · geometría / TriangHor, se procesan Terrain y las mallas rígidas compatibles; el trabajo es secuencial, usa Worker, se cancela explícitamente o al cerrarse el contexto de recursos y publica el conjunto solo tras validar revisiones. Restaurar quita los planes. Undo/Redo y reapertura verificados. Los registros de resultados se serializan con la autoría; el dibujo valida huellas de geometría local y datos derivados. Transformaciones externas no invalidan la simplificación. Geometría original disponible antes y después de dibujar; la caché visual se comparte entre instancias equivalentes y se libera por contexto. Las mallas con plan quedan fuera de LodManager y clustering; si un plan no puede usarse, se prefiere geometría fuente sin clustering para ese nodo. La prueba no acredita todas las combinaciones con LOD, clustering y streaming ni los casos de instancias Prefab enlazadas con overrides.

## Auditoría de dominio

| Fuente | Ruta / restricción |
|---|---|
| Terrain | Consumidor original, campos de alturas, Worker persistente y regresiones. |
| Model | Malla importada indexada rígida compatible; tres OBJ productivos probados. Deformación, morph, materiales incompatibles y placeholders se conservan. |
| Primitive | Candidato por geometría; box, plane, ramp y stairs métricos usan no indexado; quedan fuera. Las curvas pueden no reducir. |
| Mesh | Candidato por geometría; atributos métricos blockout, pintura o shaders no certificables quedan fuera. |
| Road | Candidato por geometría; grupos/atributos/shaders deben cumplir el contrato. |
| Text | Candidato por geometría; no indexado, shaders u otros atributos no admitidos conservan fuente. |
| Nature / instancing / skinning / morph / VFX / UI / agua / helpers / demás | Fuera del dominio comprobado; no se altera su geometría. |

No se introduce weld ni simplificación alternativa. Solo atributos estándar lineales sin interleaving ni normalización. Materiales con lightmap, displacement, transparencias, vertex shaders de autoría, PSX snapping/affine, geometría animada y layouts no verificables conservan fuente. Radiance y Jolt siguen con sus autoridades originales. El perfil contiene regresiones de Radiance real y FPS/Jolt real; la combinación específica de colisión trimesh del modelo horneado no se comprobó con un contacto Jolt dedicado. Los modos Lit, Unlit, Wireframe y Triangles fueron comprobados directamente; otros modos existentes no se acreditaron todos. Los registros se duplican en persistencia por nodo, aunque el cálculo repetido en el mismo horneado y los buffers visuales idénticos se reutilizan. No hay compactación de vértices ni promesa universal de reducción. La cota de calidad es local, no certificación de forma en mundo para escalas no uniformes.

## Rendimiento

6144 -> 618 triángulos geométricos (89.94%). Render multipasada 12299 -> 1247; draw calls 19 -> 19; geometrías GPU registradas 4 -> 5. Horneado escena 105.30 ms. CPU submit mediana 1.20 -> 0.90 ms (5 muestras; no es benchmark FPS). Heap Chromium 64556987 -> 66397569 bytes (muestras puntuales, no memoria total ni VRAM). Los tres modelos tienen 2048 triángulos cada uno; uno Static y dos Movable (el tercero conserva ID `th-stationary` pero la autoridad de movilidad de Model normaliza Stationary a Movable). La prueba no declara Stationary como opción de malla de Century. Se conserva BENCHMARKS.json con la referencia anterior a integración y comparación emparejada final. GPU física, VRAM, hardware objetivo y escalabilidad con escenas grandes permanecen NO VERIFICADOS.

## Obligaciones residuales y continuidad

QA de distribución autónoma AppImage no realizado, aunque build Runtime y carga/dibujo de paquete real pasan. Cobertura integral por cada nodo, combinaciones de streaming, Prefabs enlazados/overrides, contacto trimesh, materiales y geometrías incompatibles permanece parcial. Falta ratificación local; no se cierra G-14. La licencia original independiente no está recuperada; se preserva ausencia y atribuciones disponibles. npm ci local de fixture offline PASS; no se reinstaló el workspace completo. `package.json` conserva la dependencia file: ya correcta, `package-lock.json` y manifiesto vendorizado actualizados a 0.0.2. No se introduce dependencia nueva. Huella del módulo 19/19 cotejada con SOURCE_BASELINE independiente (no se modificó). Obligaciones previas CSP, X4122 y demás de Scripting/Catálogo no se consideran cumplidas. Viewport View Modes y segunda consolidación permanecen Queue.
