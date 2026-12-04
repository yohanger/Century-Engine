# CR-CA-019-NATIVE-LIGHTING-AUTHORITY-AND-UNREAL-EDITORIAL-WORKFLOW

Estado: RATIFICADO por titular · 28/11/2026. Aplicación: S09. Autoridad: CR-PA-001, CR-CA-017, CR-CA-018 y presente Amendment.

## Ratificación literal

Ratifico CR-CA-019-NATIVE-LIGHTING-AUTHORITY-AND-UNREAL-EDITORIAL-WORKFLOW conforme a las siguientes disposiciones:

1. Ratifico Century Radiance como autoridad única de iluminación de Century Engine, sustituyendo las implementaciones anteriores que desempeñen responsabilidades equivalentes y evitando la duplicación de contribuciones lumínicas.
2. Ratifico Unreal Engine 4.1 como referencia técnica, arquitectónica y editorial obligatoria para esta integración, conforme a CR-CA-017.
3. Ratifico la incorporación del sistema Build en la barra de herramientas principal del Editor, incluyendo las operaciones de construcción de iluminación, selección de calidad, información de iluminación y construcción independiente de los recursos compatibles.
4. Ratifico la incorporación de los parámetros globales de iluminación en World Settings, reutilizando y extendiendo la infraestructura existente del motor, sin crear autoridades de configuración paralelas.
5. Ratifico la sustitución funcional de los nodos de iluminación existentes mediante Century Radiance, conservando su identidad, referencias, propiedades compatibles y comportamiento editorial.
6. Ratifico la incorporación de los nuevos nodos nativos correspondientes a Sky Light, Sphere Reflection Capture, Box Reflection Capture, Lightmass Importance Volume y Post Process Volume, condicionando sus propiedades y mecanismos a las capacidades reales del módulo.
7. Ratifico la incorporación de las modalidades Static, Stationary y Movable como propiedades arquitectónicas efectivas de los nodos compatibles, con consecuencias reales sobre la iluminación, las sombras, el horneado y la invalidación de recursos.
8. Ratifico que los nodos nuevos y existentes deberán consumir la misma autoridad de iluminación, sin proveedores gráficos duplicados ni rutas alternativas que produzcan contribuciones equivalentes.
9. Ratifico la incorporación de Inspectores, gizmos, visualizadores, serialización, persistencia y mecanismos de edición correspondientes a cada nodo, respetando la identidad visual y la infraestructura editorial de Century Engine.
10. Ratifico que Build deberá coordinar automáticamente las dependencias entre Lightmass, Lightmaps, Indirect Lighting Cache, Environment Visibility y Reflection Captures, sin exigir que el desarrollador gestione individualmente los subsistemas internos.
11. Ratifico la conservación de los recursos de iluminación construidos, su reutilización entre sesiones y su invalidación selectiva cuando se produzcan cambios relevantes en la escena, evitando reconstrucciones innecesarias durante el gameplay.
12. Ratifico la utilización de Century Radiance tanto en el Editor como en el Runtime, garantizando una autoridad compartida y evitando divergencias entre la representación editorial y el videojuego ejecutado.
13. Ratifico la conservación de Three.js como infraestructura gráfica subyacente, sin sustituir componentes ajenos al alcance de Century Radiance ni duplicar mecanismos existentes que puedan reutilizarse.
14. Ratifico la optimización como prioridad arquitectónica, especialmente para equipos con GPU integrada, conservando la calidad gráfica configurable y los mecanismos de rendimiento previamente acreditados.
15. Ratifico la retirada de las rutas de iluminación anteriores únicamente después de auditar sus dependencias, verificar su sustitución efectiva y acreditar la ausencia de regresiones, preservando los archivos históricos correspondientes.
16. Ratifico la auditoría integral del SOURCE_BASELINE de Century Engine y Century Radiance, incluyendo sus contratos, dependencias, sistemas de serialización, Editor, Runtime, nodos, materiales y rutas de renderizado, como condición previa a la implementación.
17. Ratifico la conservación del alcance obligatorio de S08, incluyendo las optimizaciones y verificaciones pendientes, sin considerar su aprobación preliminar como evidencia de implementación o QA completado.
18. Ratifico que S09 deberá ejecutarse mediante su Gate principal, una vez completados sus prerrequisitos, con pruebas funcionales, visuales, arquitectónicas, de rendimiento y de paridad Editor–Runtime.
19. Ratifico la conservación de los contratos, evidencias históricas, Ledger y Roadmap vigente, modificando exclusivamente las disposiciones incompatibles con este Amendment.
20. Autorizo la formalización documental de este Amendment y la preparación del Gate principal de integración, condicionando cualquier implementación a la auditoría del código fuente actualizado y a su autorización expresa.

## Efecto y límites

Formalización documental autorizada; no autoriza código de S09. No sustituye CR-CA-017 ni CR-CA-018 en disposiciones compatibles. S08 conserva Gate abierto, R01 GPU previo a optimización y R02–R09 pendientes según evidencia de entrada. S09 bloqueado hasta cierre S08, auditoría de ambos baselines y autorización literal. Three.js conserva rasterización/PBR base, Century conserva World, simulación, escena y serialización, Radiance posee política y transporte óptico y recursos propios; el host posee el contexto. No copiar código propietario UE. Sin cambios funcionales, nuevas dependencias, migraciones obligatorias ni retirada física.
