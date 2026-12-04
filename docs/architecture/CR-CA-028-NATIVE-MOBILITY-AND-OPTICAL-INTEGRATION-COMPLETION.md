# CR-CA-028-NATIVE-MOBILITY-AND-OPTICAL-INTEGRATION-COMPLETION

Ratificado por el titular el 29/11/2026. Autoriza la continuación del mismo Gate S05-G001; no modifica sus obligaciones ni acredita su cierre. Se registra la totalidad del alcance ratificado por disposición:

## I. Autoridad contractual y continuidad

1. Ratifico el SOURCE_BASELINE de 5,357 archivos recibido de Codex como punto de partida para la continuación de S05, sujeto a la auditoría de sus modificaciones y eliminaciones.
2. Ratifico la plena vigencia de CR-CA-027 y de todos los contratos anteriores compatibles con la arquitectura actual.
3. Ratifico Unreal Engine 4.1 como referencia técnica, arquitectónica y editorial primaria y obligatoria.
4. Ratifico la conservación de las implementaciones funcionales y evidencias obtenidas por Codex, evitando sustituir sistemas que ya funcionan correctamente.
5. Ratifico que la integración parcial realizada no constituye la culminación ni el cierre de S05.

## II. Autoridad nativa de movilidad

6. Ratifico Mobility como propiedad nativa de los nodos espaciales compatibles de Century Engine, siguiendo el modelo arquitectónico de Unreal Engine 4.1.
7. Ratifico las modalidades Static, Stationary y Movable, limitando su disponibilidad a los tipos de nodos que soporten efectivamente cada modalidad.
8. Ratifico Mobility como fuente única de verdad para determinar la clasificación espacial y lumínica de los nodos.
9. Ratifico la eliminación del uso de la propiedad `gi` como mecanismo de inferencia de movilidad, auditando previamente sus consumidores y conservando las responsabilidades independientes que resulten necesarias.
10. Ratifico la separación entre movilidad, recepción de iluminación indirecta, participación en el horneado, visibilidad y oclusión.
11. Ratifico que Century Radiance deberá consumir la movilidad efectiva proporcionada por Century Engine, sin inferirla a partir del nombre, tipo de geometría o método de iluminación indirecta.
12. Ratifico la resolución de la movilidad efectiva dentro de las jerarquías, evitando registrar como estática una geometría cuya transformación mundial dependa de un nodo móvil.
13. Ratifico la incorporación de Mobility en los Inspectores correspondientes, incluyendo serialización, persistencia, duplicación, prefabs, historial y contratos de scripting.
14. Ratifico que las modificaciones de movilidad deberán producir consecuencias reales sobre el registro espacial, BLAS, TLAS, Lightmass, Lightmaps, ILC, sombras e invalidación de recursos.
15. Ratifico que la geometría móvil no deberá provocar reconstrucciones globales de iluminación precalculada durante el gameplay.

## III. Integración ambiental y nodos nativos

16. Ratifico la incorporación integral de los siguientes nodos nativos: SkyMap, Sky Light, Sphere Reflection Capture, Box Reflection Capture y Lightmass Importance Volume.
17. Ratifico la reutilización y extensión del nodo Post Process Volume existente.
18. Ratifico SkyMap como nodo especializado en la representación visual del cielo mediante recursos HDR, panoramas compatibles y cubemaps, sin reincorporar el sistema meteorológico anterior.
19. Ratifico Sky Light como autoridad de la contribución lumínica ambiental, incluyendo irradiancia difusa, IBL y contribución especular conforme a las capacidades de Century Radiance.
20. Ratifico la separación de responsabilidades entre SkyMap y Sky Light, permitiendo compartir recursos ambientales sin duplicar texturas, capturas ni contribuciones energéticas.
21. Ratifico la integración de las modalidades Captured Scene y Specified Cubemap, incluyendo las capacidades de importación HDR y EXR previamente acreditadas.
22. Ratifico la incorporación de las propiedades particulares de Sky Light, incluyendo intensidad, movilidad, fuente ambiental y configuración del hemisferio inferior.
23. Ratifico Sphere Reflection Capture y Box Reflection Capture como nodos funcionales de Reflection Environment, incluyendo influencia, prioridad, interpolación, paralaje y visibilidad ambiental conforme a las capacidades existentes.
24. Ratifico Lightmass Importance Volume como mecanismo efectivo de delimitación y priorización de las regiones destinadas a la construcción lumínica.
25. Ratifico la incorporación de los Inspectores, gizmos, iconografía, categorías de creación, serialización y ciclo de vida correspondientes a todos los nodos incorporados.
26. Ratifico que ningún nodo o propiedad podrá considerarse implementado si carece de un consumidor funcional dentro de Century Radiance.

## IV. Autoridad óptica y composición visual

27. Ratifico Century Radiance como autoridad única de iluminación, transporte lumínico y composición óptica correspondiente de Century Engine.
28. Ratifico Renderer como autoridad de ejecución gráfica, conservando Three.js y WebGL2 como infraestructura subyacente.
29. Ratifico la culminación de la integración efectiva de Direct Lighting, Shadow Manager, Lightmass, Lightmaps, Indirect Lighting Cache, Sky Light, Irradiance, Image-Based Lighting, Reflection Environment, Specular Occlusion, Ambient Occlusion, Auto Exposure, Tone Mapping, Bloom, Color Grading y Post Process Volumes.
30. Ratifico la reutilización y exposición de los adaptadores ambientales y visuales existentes de Century Radiance mediante sus contratos públicos correspondientes.
31. Ratifico la sustitución efectiva de las implementaciones ópticas equivalentes de LookPipeline, evitando procesar una misma contribución mediante dos proveedores.
32. Ratifico la conservación de los efectos gráficos independientes que no dispongan de un equivalente funcional en Century Radiance.
33. Ratifico la evaluación de sombras avanzadas y Screen Space Reflections conforme a los requisitos previamente contratados, condicionada a su viabilidad técnica y coste computacional.

## V. Build y World Settings

34. Ratifico la culminación del sistema Build en la barra principal del Editor, incluyendo Build All, Build Lighting Only, Lighting Quality, Lighting Info, Build Reflection Captures y construcción independiente de los recursos compatibles.
35. Ratifico Build como coordinador de las dependencias de construcción, progreso, cancelación, publicación atómica y conservación del último resultado válido.
36. Ratifico World Settings como autoridad de los parámetros globales de iluminación, incluyendo Lightmass, Lightmaps, ILC, sombras, presupuestos y perfiles de calidad compatibles.
37. Ratifico que las propiedades particulares de luces, capturas y volúmenes deberán permanecer en sus respectivos Inspectores.
38. Ratifico la persistencia, reutilización, invalidación selectiva y exportación de los recursos lumínicos construidos.

## VI. Arquitectura y rendimiento

39. Ratifico la evolución de RadianceSceneSession como frontera nativa entre Century Engine y Century Radiance, sin crear otro mecanismo de integración.
40. Ratifico la conservación del aislamiento entre EditorWorld y PlayWorld, así como la independencia de los Show Flags editoriales respecto de la configuración persistida del videojuego.
41. Ratifico la paridad funcional y gráfica entre Edit Mode, Play Mode y Runtime cuando utilicen configuraciones equivalentes.
42. Ratifico la conservación de SceneGraph, World Settings, GameMode, Renderer, Viewport, LOD, Mesh Clusters, TriangHor, física, agua, terreno, audio, animación y scripting como autoridades independientes.
43. Ratifico la conservación de las 540 muestras GPU obtenidas por Codex como evidencia de referencia, sujeta a la validación de su integridad y comparabilidad.
44. Ratifico la investigación y resolución de la regresión de rendimiento GPU identificada respecto a S06, mediante mediciones comparables y sin reducir injustificadamente la calidad visual.
45. Ratifico la optimización como prioridad arquitectónica, especialmente en Intel UHD Graphics 605, evaluando complejidad algorítmica, CPU, GPU, RAM, VRAM, asignaciones y ciclo de vida de recursos.
46. Ratifico la auditoría de la eliminación de `vendor/freemocap-main.zip`, prohibiendo eliminaciones ajenas al alcance sin justificación y autorización expresa.
47. Ratifico los principios SOLID, Single Source of Truth y EXTEND BEFORE DUPLICATE, prohibiendo proveedores paralelos, duplicaciones, mecanismos provisionales, dependencias anticipadas y refactorizaciones innecesarias.

## VII. Culminación, QA y cierre

48. Ratifico la conservación íntegra de los requisitos obligatorios de Century Radiance S07–S09 y de S05, sin excluir, reducir ni trasladar unilateralmente su alcance.
49. Ratifico la ejecución integral de las pruebas unitarias, arquitectónicas, funcionales, gráficas, de integración, regresión, persistencia, exportación, rendimiento y paridad, conservando los runners y criterios de aceptación previamente contratados.
50. Ratifico que las pruebas deberán acreditar el comportamiento efectivo de las capacidades integradas, no solamente la existencia de clases, propiedades, nodos o interfaces.
51. Ratifico la prohibición de introducir nuevos playgrounds o implementaciones experimentales separadas de Century Engine.
52. Ratifico la culminación de S05 mediante el Gate principal existente, evitando nuevas entregas intermedias voluntarias dedicadas exclusivamente a preparar la integración.
53. Ratifico la actualización de los contratos, documentación, Roadmap, Ledger de seis hojas y evidencias, incluyendo la entrega de CHANGE ZIP, SOURCE_BASELINE y SHA-256.
54. Ratifico que las limitaciones del entorno de ejecución deberán declararse expresamente, sin acreditar resultados inexistentes ni justificar cierres excepcionales no autorizados.
55. Ratifico que S05 y las obligaciones correspondientes de Century Radiance S09 permanecerán abiertas hasta completar, acreditar y aprobar integralmente su alcance.
56. Ratifico que la segunda limpieza general de Century Engine permanecerá bloqueada hasta el cierre satisfactorio de S05.

Listo. CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S05-G001-CENTURY-RADIANCE-NATIVE-INTEGRATION autoriza comenzar
