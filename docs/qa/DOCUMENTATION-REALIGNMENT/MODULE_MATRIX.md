# Mapa de módulos y trazabilidad de fuentes

Este mapa agrupa las raíces presentes de CONT-003, no las rutas de ejecución certificadas. Los conteos corresponden a archivos del baseline y no a clases, pruebas ni capacidades. El inventario de símbolos e imports se genera desde las fuentes con el mecanismo existente. Los capítulos enlazan a los responsables y no sustituyen la inspección del archivo concreto.

| Ruta | Archivos | Capítulo | Responsabilidad |
|---|---:|---|---|
| `src/engine/runtime/anim` | 6 | 16 | Grafo de animación, clips, mezcla y estado |
| `src/engine/runtime/audio` | 7 | 12 | Voces, buses, efectos y automatización |
| `src/engine/runtime/bake` | 1 | 18 | Planificación y configuración de iluminación horneada |
| `src/engine/runtime/clusters` | 2 | 09 | Agrupación de geometría |
| `src/engine/runtime/critters` | 6 | 10 | Comportamiento de entidades Critters |
| `src/engine/runtime/database` | 5 | 12 | Registros y modelos de juego |
| `src/engine/runtime/events` | 48 | 12 | Sesión Play, eventos, comandos y scripting |
| `src/engine/runtime/fluids` | 26 | 08 | Fluidos históricos y adaptador voxel en pausa |
| `src/engine/runtime/fonts` | 4 | 13 | Recursos tipográficos |
| `src/engine/runtime/gameplay` | 2 | 10 | Estado de objetos y view model |
| `src/engine/runtime/geometry` | 34 | 06 / 08 | Generación geométrica, terrenos, agua, follaje |
| `src/engine/runtime/i18n` | 2 | 13 | Textos y localización |
| `src/engine/runtime/input` | 3 | 10 | Acciones y entrada |
| `src/engine/runtime/interaction` | 1 | 10 | Interacción espacial y objetos |
| `src/engine/runtime/lod` | 2 | 09 | Niveles de detalle |
| `src/engine/runtime/mesh` | 9 | 06 | Topología, buffers y pintura |
| `src/engine/runtime/nav` | 3 | 10 | Navegación |
| `src/engine/runtime/nodes` | 39 | 03 | Registro y representación de nodos |
| `src/engine/runtime/package` | 3 | 14 | Paquetes, lectura y host de juego |
| `src/engine/runtime/physics` | 14 | 10 | Jolt, cuerpos, sensores y formas |
| `src/engine/runtime/radiance` | 10 | 18 | Adaptadores ópticos de Century |
| `src/engine/runtime/render` | 50 | 07 / 18 | WebGL2, materiales, efectos y rendimiento |
| `src/engine/runtime/scene` | 18 | 03 / 08 | Escena, recursos, entorno, instancias y terreno |
| `src/engine/runtime/streaming` | 3 | 14 | Carga de recursos por streaming |
| `src/engine/runtime/templates` | 1 | 10 | Plantillas y contexto de gameplay |
| `src/engine/runtime/timeline` | 2 | 12 | Reproducción temporal |
| `src/engine/runtime/ui` | 14 | 13 | Compilación y ejecución de UI |
| `src/engine/runtime/vfx` | 4 | 08 | Efectos visuales |
| `src/engine/runtime/viewport` | 7 | 06 / 07 | Vista, navegación y diagnóstico |
| `src/core/anim` | 6 | 16 / 17 | Preview, autoría y geometría de grafos |
| `src/core/capture` | 10 | 12 | Captura para FilmMaker |
| `src/core/docs` | 1 | 15 | Integración de documentación |
| `src/core/editor` | 51 | 04 / 05 / 11 | Sesión, interacción, herramientas y Code |
| `src/core/events` | 4 | 11 / 12 | API, comandos, tipos y autoría de eventos |
| `src/core/fonts` | 1 | 13 | Autoría de fuentes |
| `src/core/godot` | 4 | 14 | Exportación histórica, no distribución nativa |
| `src/core/i18n` | 1 | 13 | Localización editorial |
| `src/core/input` | 1 | 10 | Autoría de entrada |
| `src/core/mesh` | 23 | 06 | Edición y operaciones de mallas |
| `src/core/nav` | 1 | 10 | Herramientas de navegación |
| `src/core/paint` | 2 | 06 / 08 | Pintura y herramientas |
| `src/core/shadergraph` | 2 | 07 | Autoría de Shader Graph |
| `src/core/state` | 39 | 05 | Mutaciones editoriales, persistencia e historial |
| `src/core/templates` | 3 | 10 | Plantillas de autoría |
| `src/core/timeline` | 9 | 12 | Modelo y autoría temporal |
| `src/core/ui` | 2 | 13 | Herramientas UI |
| `src/core/vscode` | 3 | 11 | Proyección de contexto y recursos para VS Code |
| `src/components` | 145 | 04 / 05 / 17 | Componentes Vue, inspectores y editores |
| `src/runtime-app` | 3 | 14 | Aplicación exportada |
| `src/filmmaker` | 30 | 12 | Autoría de cinemáticas |
| `src/engine/render` | 1 | 07 | Fachada de render del motor |
| `electron` | 24 | 02 / 14 | Host, distribución, IPC y ventanas |
| `capture-app` | 38 | 12 | Aplicación de captura presente |
| `vscode-extension` | 11 | 11 | Integración de edición externa |
| `filmmaker-mobile` | 0 | 12 | Ausente en el baseline parcial |
| `vendor/century-radiance` | 699 | 18 | Biblioteca óptica independiente |
| `vendor/century-fluids` | 270 | 08 | Biblioteca independiente, integración en pausa |
| `vendor/trianghor` | 19 | 09 | Simplificación geométrica |

## Dependencias y licencias

El manifiesto y lockfile raíz son autoridad de versiones. Las bibliotecas locales declaran sus versiones en sus propios manifiestos. Los avisos de terceros de Radiance y los archivos de licencia/procedencia de TriangHor y Century Fluids deben conservarse; no se infiere autorización de redistribución por presencia de código. Las dependencias vendorizadas preexistentes (incluidos binarios y distribuciones de las bibliotecas) se preservan, sin instalar ni reconstruir paquetes. La auditoría de todas las licencias transitivas requiere paquetes exactos y evidencia adicional.

## Obligaciones y cobertura

La revisión estática de rutas no acredita la ejecución. El informe de inconsistencias de este Gate conserva los contratos conflictivos, rutas retiradas, discrepancias de declaración, obligaciones visuales y limitaciones del baseline. Las referencias de nodos, señales y API se generan desde los registros y declaraciones; los anexos de símbolos no certifican miembros dinámicos ni diagnósticos semánticos de TypeScript.
