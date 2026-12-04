# Desacoplamiento de la física de nodos

Autoridad: CE-GAMEPLAY-CA-003, mismo Gate G001. Baseline parcial SHA-256 78798d21bdfbfb6410a920269628a498137d14f2039da56a65a09cb4aba32274; los tres hashes de la entrega anterior se verificaron. Sin cambios locales del proyecto autoral disponibles. La separación completa de Player sigue pendiente.

## Mecanismo

NodeSpatialRuntime ya posee las instancias CharacterVirtual; no se agrega otro servicio. La configuración de gravedad, pendiente, escalón, multiplicador de caída y velocidad terminal pasa a ser un ajuste de cada instancia física. Los valores de autoría continúan vigentes si no existe ajuste runtime. Timeline conserva prioridad temporal sobre las propiedades que anima. La cápsula se modifica sobre CharacterVirtual existente mediante SetShape y su propietario libera la forma reemplazada. El ajuste se conserva al terminar una animación de forma. Los handles CharacterBody3D exponen estas capacidades sin referencia al jugador global. No se cambia el esquema persistente de nodos. Los consumidores Player todavía existentes aplican explícitamente sus valores a la instancia; el adaptador físico ya no consulta identidad, Database ni GameMode. Esta conexión es transitoria dentro del mismo Gate, no un alias de compatibilidad definitivo.

La consulta de sensores de eventos recibe una identidad explícita en lugar de consultar la identidad del jugador dentro de Jolt. No se elimina todavía la política de disparo de eventos heredada. Las pruebas de física con dobles acreditarán aislamiento, rechazos y resolución de precedencia; no acreditan Jolt WASM, contactos reales ni costes comparativos.

## Database y guardado

Los tres parámetros de guardado (saveSlots, saveUi, autosaveScene) son política de proyecto, no atributos físicos. Reutilizar SYSTEM_PARAMS y db.system como autoridad; retirar los campos de PLAYER_PARAMS y su normalizador. Durante la lectura de proyectos existentes, conservar los valores explícitos anteriores si no existe su equivalente en system; system prevalece si ambos existen. No persistir dos copias ni alterar archivos de usuario por fuera del guardado ordinario. Normalizar el árbol JSON de Database sin referencias anidadas compartidas con la entrada. El snapshot de mundo y el inventario dependientes de Player continúan abiertos, no se acredita su generalización completa.

## Evidencia del corte 01/12/2026

Runner consolidado seleccionado: entrada 30/30, física/reglas/Timeline 64/64, Database 4/4; 98/98 PASS, sin omisiones. Inventario 1755 archivos, SHA-256 d0e85916a341ad5bfb43cf15a048837912de27af24f4dff222811df549fc3258; sin diferencias durante ejecución. Las pruebas físicas ejecutan el adaptador productivo con dobles de frontera; no certifican Jolt real. Se añade prueba de dos CharacterBody3D reales y regresión de cápsula existente al runner, no ejecutables aquí (Three ausente). No se acredita build/Electron/exportación. Sintaxis de 18 archivos JS/mjs PASS; JSON del runner válido y declaraciones sincronizadas.

Se conservan las incidencias de regresión histórica: dos fixtures de binding/configuración Player obsoletas, DB contract sin dependencias, guardado integral sin verificación y fallos del corte previo. Se actualizaron las fronteras de las pruebas afectadas (sin exportación de createVirtualCharacterShape y sin userData en la fixture; hook de limpieza de entrada ausente en GameMode), se mantienen las comprobaciones originales aplicables.

No se ha retirado el directorio Player. Quedan puentes especializados de Player, eventos, snapshot mundial, interacción, cámara, inventario, ViewModel, Database de personaje, Prefab FPS y configuración de escena. No se acreditan los R28–43 ni el cierre integral. Los cambios de guardado no constituyen una migración obligatoria externa: la normalización conserva los datos en la autoridad Sistema. La copia JSON completa tiene coste O(n) al normalizar; sin benchmark comparativo no se acredita mejora de rendimiento.
