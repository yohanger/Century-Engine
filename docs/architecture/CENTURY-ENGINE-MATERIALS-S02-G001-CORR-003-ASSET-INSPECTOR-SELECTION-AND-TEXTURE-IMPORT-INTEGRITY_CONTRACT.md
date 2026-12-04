# Materiales S02 G001 CORR-003 — Asset Inspector, Selection and Texture Import Integrity

Fecha: 30/11/2026. Ratificado y autorizado; implementación parcial; no aprobado ni cerrado.

Baseline de entrada: CENTURY_ENGINE_MATERIALS_S02_G001_CORR002_PARTIAL_SOURCE_BASELINE.zip. SHA-256: 2491b6964214af5d09c831712fd360d175d6ba2219b16f8bcd8019a12fb9a061. La equivalencia con el entorno local no está acreditada.

Autorización literal: `Listo. CENTURY-ENGINE-MATERIALS-S02-G001-CORR-003-ASSET-INSPECTOR-SELECTION-AND-TEXTURE-IMPORT-INTEGRITY autoriza comenzar`.

## Disposiciones ratificadas

1. Corregir la pérdida de selección durante arrastre, navegación y Undo/Redo.
2. Separar navegación, selección, arrastre e inspección.
3. Inspector Lock siguiendo Unity; no obligatorio para arrastrar.
4. Preservar selección de nodos.
5. Unity como referencia específica de recursos; Unreal Engine 4.1 permanece referencia arquitectónica primaria.
6. Representación contextual de todos los recursos reconocidos, propiedades, información y vistas previas correspondientes.
7. Reutilizar inspectores especializados; no crear otra autoridad ni tarjetas redundantes.
8. Inspector de texturas con configuración, propiedades soportadas, información y preview inferior.
9. Apply/Revert para propiedades que requieren aplicar configuración de importación.
10. Importación de cubemaps desde cruces y panoramas equirectangulares, reutilizando representación ambiental.
11. Flujo Texture → Material → SkyMap, selección y arrastre sin perder contexto.
12. Material único; Skybox es shader.
13. Imagen de Inspector de shaders suministrada por el usuario como referencia obligatoria.
14. Estructura compacta, secciones plegables, alineación, información técnica, constantes, referencias y código resaltado.
15. Secciones contextuales: Basic, Conditions, Variables, Constants, Properties, Source Code, Compilation, Material References.
16. Shader Graph como autoría visual GLSL mediante el compilador existente.
17. Inspeccionar shaders generados, propiedades, valores, referencias y GLSL.
18. Grafo fuente de verdad de shaders generados; GLSL derivado no editable independientemente.
19. GLSL manual editable mediante herramientas existentes, sin exigir grafo.
20. Open Shader, Open Shader Graph, View Generated Code, Create Material mediante mecanismos existentes.
21. Mismo contrato de referencia de shaders manuales y generados.
22. No incorporar raymarching ni propiedades/configuraciones sin soporte efectivo.
23. Nomenclatura técnica inglesa en inspectores de recursos, shaders y grafo.
24. Shader define propiedades; Material almacena valores; Renderer ejecuta.
25. Radiance autoridad lumínica y óptica; contrato ambiental vigente; CR-CA-030, S05/S09 no se reabren.
26. SOLID, SSoT, EXTEND BEFORE DUPLICATE, sin nuevas dependencias, compiladores, gestores o abstracciones injustificadas.
27. Liberar recursos y vistas previas; evitar contextos WebGL permanentes y conversión por frame.
28. Persistencia, integridad, Undo/Redo, arrastre entre ventanas Electron y paridad Editor/Runtime.
29. Investigar timeout histórico; preservar aserciones y acreditar causa.
30. Pruebas integrales de selección, navegación, arrastre e historial.
31. Validar importación, material Skybox y consumo efectivo en SkyMap.
32. Validar correspondencia grafo, GLSL, propiedades y valores de materiales.
33. Evidencia de fidelidad visual a las referencias de Unity y captura proporcionada.
34. Pruebas, compilación, Electron, WebGL2 y QA funcional, sin pruebas artificiales ni aserciones debilitadas.
35. Preservar obligaciones pendientes G001/CORR-002, contratos, evidencias e historial; Ledger de seis hojas, CHANGE ZIP, SOURCE_BASELINE y SHA-256.

Shader Graph no constituye un lenguaje ni sistema de materiales adicional. Referencias visuales obligatorias, no simples fuentes de inspiración. Viewport View Modes y segunda limpieza excluidos.

## Trazabilidad

R01–R04: selección, navegación, historial y lock. R05–R08: textura, importación y flujo ambiental. R09–R11: shader, recursos y ciclo de vida. R12: selección de nodos. R13: runner. R14: QA integral. Consultar `docs/qa/MATERIALS-S02-G001-CORR-003/QA.md` y Ledger CORR003. Las 35 disposiciones permanecen vigentes; ninguna obligación se declara cerrada ni se traslada sin autorización.
