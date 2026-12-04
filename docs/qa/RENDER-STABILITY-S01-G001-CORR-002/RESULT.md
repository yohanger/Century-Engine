# Resultado — Render Stability CORR-002

Estado: implementación parcial; no aprobado, no cerrado. Se conservan las obligaciones de S01, CORR-001 y Materiales CORR-004.

## QA

- Política CE-QA-CA-001 formalizada antes de intervención. Ledger provisional registrado antes del cambio.
- Runner compartido: límites funcionales por defecto nulos; límites explícitos de usuario/CI mediante LF_QA_SERVER_MS, LF_QA_STARTUP_MS, LF_QA_PREPARE_MS, LF_QA_EXECUTE_MS, LF_QA_VALIDATE_MS. LF_QA_CLEANUP_MS conserva presupuesto de terminación de procesos (10000 ms por defecto), no es aceptación funcional. SIGINT y señal de test cancelan; proceso terminado, resultado incompleto y timeout explícito se diferencian. Publicación de resultado mediante MutationObserver; progreso por etapa. Se preserva la ejecución de aserciones y verificación de identidad del servidor. Se rechazan marcadores vacíos o comprobaciones sin resultado explícito.
- 151 especificaciones históricas del runner compartido: eliminado límite exterior predeterminado; cuatro fixtures prioritarias intervenidas. No se acredita migración íntegra de esperas particulares ni runners especializados (incluido native docking). Se mantienen demoras propias de gestos nativos; no son criterio de aceptación funcional. Las consultas de estado que no disponen de evento se mantienen acotadas, sin vencimiento predeterminado en las rutas intervenidas.
- Node: infraestructura/regresiones seleccionadas 76/76; Asset Inspector 12/12; Material Editor 6/6; Model Material Inspector 12/12. Radiance 25/25 después de preparar el build usando TypeScript 5.8.3 y tipos Node 25.1.0 disponibles localmente (no son la instalación exacta del lockfile; primera compilación TS2688). Total 131 comprobaciones PASS, condicionado a las diferencias de entorno indicadas. Sintaxis 167 archivos PASS. No se acredita build del Editor/Runtime ni QA gráfico en este entorno: Vite ausente. No se ejecutaron las demás suites históricas.

## GPU

- Los logs locales de entrada prueban GL 1282 y borrados de buffers/VAO de generación anterior. Auditoría pública r186 consistente con callbacks de geometría que sobreviven al reemplazo de cachés. No se ha comprobado la dependencia exacta three 0.186.1; no se establece causa raíz definitiva ni corrección GPU.
- Fixture three-context-ownership-electron aísla la dependencia: dibuja dos geometrías, retira una, pierde y restaura realmente el contexto, dibuja y libera ambas, registra errores y operaciones obsoletas sin suprimirlas. Se registra el renderer efectivo. Su resultado real está pendiente (Vite ausente). Se amplió la instrumentación de Radiance para distinguir errores por etapa antes de asignar sombras. No se alteró la implementación de Renderer, SceneGraph, Shadow Manager, Three.js ni Radiance.
- Próxima evidencia necesaria: resultados del fixture aislado con ambos perfiles y fuentes exactas instaladas de Three.js, particularmente WebGLGeometries, WebGLRenderer, WebGLAttributes y WebGLBindingStates. Si se requiere corregir internamente Three.js, presentar Amendment específico antes de modificarlo. No suprimir GL ni eliminar listeners indiscriminadamente. No se acreditan optimizaciones ni estabilidad gráfica.

## Alcance y límites

No dependencias nuevas, no cambios de vendor, no modificación de node_modules como mecanismo de producto, no intervención de funcionalidades excluidas. El enlace local a tipos de Node y trianghor fue solo preparación de QA fuera de la entrega. No equivalencia acreditada con cambios locales posteriores al baseline. El cierre requiere resolver R02–R06, ejecutar QA real, completar auditoría de sincronización restante y preservar cobertura histórica.
