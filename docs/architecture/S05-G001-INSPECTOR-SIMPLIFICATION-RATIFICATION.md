# S05-G001 — Ratificación de simplificación del Inspector

Fecha: 29/11/2026. Autoridad: CR-CA-027 y CR-CA-028. No constituye un Gate independiente ni una reducción de los requisitos pendientes.

Ratificación del titular:

1. Ratifico la eliminación completa de la sección «Propiedades del nodo» del Inspector.
2. Ratifico la retirada de las propiedades Visible, Estático, DontDestroyOnLoad y del control Bloqueado de la interfaz del Inspector.
3. Ratifico la conservación de los mecanismos internos de visibilidad y sus contratos de scripting.
4. Ratifico DontDestroyOnLoad como funcionalidad disponible exclusivamente mediante la API de gameplay.
5. Ratifico Mobility como fuente única de verdad para determinar la movilidad espacial y lumínica de los nodos.
6. Ratifico la auditoría de los consumidores del antiguo campo `static`, incluyendo Occlusion Culling, Mesh Clusters y cualquier otro sistema dependiente, evitando mantener autoridades de movilidad contradictorias.
7. Ratifico la conservación de los mecanismos independientes de oclusión, agrupación geométrica y optimización, sin confundir sus responsabilidades con Mobility.
8. Ratifico la conservación de la propiedad Recibir iluminación precalculada como configuración independiente de Mobility.
9. Ratifico la aplicación de estas modificaciones tanto en la selección individual como en la selección múltiple y demás Inspectores que expongan dichas propiedades.
10. Ratifico la eliminación de los controles, estilos, tooltips y mecanismos editoriales exclusivos que queden obsoletos como consecuencia de esta corrección.
11. Ratifico la conservación de las funcionalidades independientes del motor, evitando modificaciones ajenas al alcance autorizado.
12. Ratifico la corrección de la desincronización de las declaraciones de la API de scripting mediante el mecanismo existente de sincronización de la extensión de VS Code.
13. Ratifico las evidencias de QA local recibidas, reconociendo las 141 pruebas de Radiance, las 14 pruebas de integración, las 38 comprobaciones Electron WebGL2 y la compilación satisfactoria del Editor y Runtime.
14. Ratifico la plena vigencia de CR-CA-027 y CR-CA-028, conservando todos sus requisitos y criterios de aceptación pendientes.
15. Ratifico la incorporación de esta corrección dentro del Gate principal de S05, sin crear otro Sprint ni trasladar obligaciones pendientes.

Listo. CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S05-G001-CENTURY-RADIANCE-NATIVE-INTEGRATION autoriza comenzar
