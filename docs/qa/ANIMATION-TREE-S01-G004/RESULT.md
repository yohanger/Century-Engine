# Resultado de AnimationTree S01-G004

Estado: CANDIDATO, Gate abierto. Fuente parcial suministrada (5). No se han acreditado todos los requisitos de CA-007.

## Implementación y alcance
- Colección ordenada `blendTreeIds`; `blendTreeId` sigue siendo la referencia principal, no el estado activo. Selección explícita en Inspector. Si se elimina el principal, queda sin asignar. Activación de un recurso diferente reinicia valores de ejecución; los valores de instancia previamente guardados se usan al iniciar el principal. Se mantiene lectura de la referencia singular que ya existe en proyectos del baseline; no se ejecuta ninguna migración.
- Eventos publican muestras de movimiento; las fuentes se configuran desde parámetros y entradas de nodos del BlendTree. Los datos antiguos de las páginas se preservan sin autoridad de evaluación. No se ha reescrito contenido local del usuario.
- La evaluación de transiciones usa la conjunción de condiciones y el orden existente de transiciones como desempate. El Trigger se consume al aceptar la transición. No equivale a OneShot.
- API, comandos, selector contextual, categorías Movimiento/Animación, documentación de referencia y declaración VS Code actualizados. Los comandos asociados a un recurso específico rechazan su ejecución si el recurso no está activo. El catálogo tiene 84 códigos y 84 implementaciones. No se cambia automáticamente el recurso desde Set Parameter.
- Inspector de AnimationTree reutiliza capacidades de Mesh, conserva Mesh Filter y admite múltiples referencias, selección principal y preview; paridad visual y funcional NO VERIFICADA. El control activo de Preview selecciona la sesión de edición y no guarda el recurso activo en el proyecto.
- Empaquetado y protección de referencias incluyen la colección. No se ha demostrado la distribución autónoma.

## Evidencia ejecutada
`npm run test:suite -- animation-tree --only animation-tree-authority`: PASS 6 casos; no es cierre integral. `npm run test:suite -- animation-tree`: FAIL, 13 suites: 1 PASS, 7 ENVIRONMENT, 2 FAIL, 3 BLOCKED. 219 casos PASS; cuatro casos en el contador fail del runner corresponden a causas ENVIRONMENT (Three.js/Vite). Builds: Vite ausente y TS2688 en Radiance (tipos de Node ausentes). No se ha acreditado ausencia de regresiones de código mediante las suites bloqueadas. Las referencias Markdown fueron regeneradas con gen-docs.mjs y comprobadas con --check; portal web bloqueado por falta de marked. Ver evidencia original en profile/ y directed/.

## Obligaciones pendientes
- Poses reales, locomoción, cambios de recurso, consumo de triggers, comando/handle, selección de múltiples árboles anidados, validación integral de parámetros, persistencia, Undo/Redo, aislamiento y limpieza de referencias.
- Verificación visual Electron del Inspector, grafo, comandos, API contextual e IntelliSense; validación integral de todas las categorías, expresiones dinámicas y equivalencia con propuestas ratificadas.
- Build Editor/Runtime, export y paquete de juego real; regresiones productivas de AnimationTree, Events, Prefabs, Mesh, Timeline, Scripting y Radiance.
- Benchmarks comparativos CPU/GPU/RAM/VRAM y asignaciones. Se ha adaptado el benchmark de locomoción al contrato del grafo, pero no se ha ejecutado. No se afirma mejora de rendimiento.
- Preservar obligaciones históricas. No aprobación ni cierre. Los resultados documentados no sustituyen pruebas funcionales.
