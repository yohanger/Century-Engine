# Materiales S02 G001 CORR-002 — Unity-like material inspector and shader selection

Fecha: 30/11/2026. Estado: ratificado y autorizado; implementación parcial; no aprobado ni cerrado.

SOURCE_BASELINE de entrada: CENTURY_ENGINE_MATERIALS_S02_G001_PARTIAL_SOURCE_BASELINE.zip. SHA-256: 2efb47651f31fce23ab7bfe6feeab4176e8fb889cb7730a42158ddb4e393469c. La equivalencia con el entorno local no está acreditada.

Autorización literal recibida: `Listo. CENTURY-ENGINE-MATERIALS-S02-G001-CORR-002-UNITY-LIKE-MATERIAL-INSPECTOR-AND-SHADER-SELECTION autoriza comenzar`.

## Alcance ratificado

1. Unity como referencia técnica, funcional y editorial específica de materiales y shaders; Unreal Engine 4.1 sigue siendo la referencia arquitectónica primaria.
2. Usar las referencias Standard y Skybox de Unity para organización, densidad, distribución y comportamiento, adaptadas al tema de Century.
3. Un único recurso Material y una única opción de creación desde Project.
4. Shader determina el comportamiento gráfico, propiedades disponibles y presentación.
5. Selección y sustitución de shader en cualquier material: Standard, Skybox, Unlit y personalizados cuando exista soporte efectivo.
6. Skybox es un shader del material convencional, compatible con SkyMap; no una categoría independiente.
7. Auditar y consolidar Blockout, Realista, Húmedo y Neón; retirar redundancias demostradas sin crear presets ni implementaciones paralelas.
8. Shader Graph es autoría de shaders; propiedades declaradas por shader, valores particulares en cada material.
9. Cabecera compacta, selector Shader, propiedades contextuales, slots alineados y preview inferior. Retirar tarjetas y encabezados redundantes.
10. Nomenclatura técnica inglesa.
11. Conservar y completar Drag & Drop entre Project, Shader Graph e Inspector.
12. Persistencia, referencias, Undo/Redo, materiales compartidos, slots importados y paridad Editor/Runtime.
13. Investigar y corregir fallo Electron de override local sin debilitar aserciones.
14. Radiance mantiene autoridad lumínica y óptica; Renderer conserva ejecución gráfica. CR-CA-030 permanece vigente; S05 y S09 cerrados excepcionalmente.
15. SOLID, SSoT, EXTEND BEFORE DUPLICATE. Sin dependencias nuevas, abstracciones injustificadas, mecanismos paralelos ni compatibilidad innecesaria.
16. Pruebas automatizadas, build, Electron, WebGL2 y evidencia visual comparable.
17. Conservar obligaciones de G001, contratos, evidencias e historial. Desviaciones e impedimentos sujetos a ratificación.

Fuera de alcance: Viewport View Modes, segunda limpieza general, nuevas ampliaciones de Radiance. No se autoriza cierre automático.

## Referencias

- Unity 5.3 Manual, Standard Shader: https://docs.unity3d.com/530/Documentation/Manual/StandardShaderMaterialParameters.html
- Unity 5.3 Manual, Skyboxes: https://docs.unity3d.com/530/Documentation/Manual/HOWTO-UseSkybox.html
- Captura Standard suministrada por el usuario. Las ilustraciones exactas devueltas por el buscador visual en la respuesta anterior no se conservaron como archivos de entrada; se consultaron las referencias oficiales Standard y Skybox 6 Sided. No se acredita equivalencia visual sin ejecución.

## Decisiones sujetas a revisión

Standard nativo es el valor inicial para nuevos materiales. Los cuatro GLSL históricos tienen comportamiento distinto (grid métrico, triplanar con microdetalle, humedad y emisión animada): se conservan agrupados como Specialized y con nombres ingleses, no como nuevos presets. No se acreditó una equivalencia que autorice su eliminación.

La selección Skybox se identifica por `builtin:skybox`; la normalización recupera exclusivamente los materiales de la entrega parcial anterior sin shader y con environment. Se conservan los valores de superficie y ambiente al cambiar de contexto. Si el cambio contradice una asignación de escena/prefab, se rechaza hasta desvincular; para otras escenas se verifica por el mecanismo existente. No se introducen categorías de recurso.

La miniatura se mantiene ligera; la vista 3D del Inspector se solicita explícitamente y reutiliza ShaderPreview. La miniatura HDR se decodifica mediante el importador ambiental del host, sin alterar Radiance. No se exponen controles ambientales no consumidos por el contrato actual ni Unlit sin soporte demostrado. Permanecen pendientes las verificaciones de esas capacidades.

Se habilita la opción de foco del runner existente y se verifican foco de documento y campo antes del evento de edición. La causa del FAIL histórico no está demostrada: no se declara resuelto hasta ejecución local.

Consultar Ledger CORR002 y docs/qa/MATERIALS-S02-G001-CORR-002/QA.md.
