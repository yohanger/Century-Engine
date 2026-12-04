# CE-GAMEPLAY-CA-002 — Native Player Activation and Scene Independence

Ratifico la eliminación de la obligatoriedad de designar manualmente el personaje controlado desde el Inspector de Escena.

Reconozco que dicha dependencia corresponde a una arquitectura anterior de Century Engine y que actualmente constituye una restricción innecesaria para la utilización de personajes y Prefabs nativos.

Ratifico este Amendment como extensión de `CE-GAMEPLAY-CA-001-OPTIONAL-GAMEMANAGER-AND-NATIVE-GAMEPLAY-EXECUTION` y sustitución de las disposiciones incompatibles de los contratos históricos de identidad y aparición del jugador de S16.

## 1. Objetivo

1. Garantizar que el Prefab First Person pueda utilizarse directamente al incorporarlo a una escena y ejecutar Play.
2. Eliminar las dependencias editoriales obligatorias que impidan el funcionamiento autónomo de personajes destinados al control del jugador.
3. Consolidar la activación, identidad y control del jugador dentro del Gameplay Framework nativo.
4. Mantener GameManager como recurso completamente opcional.

## 2. Auditoría técnica

5. Auditar los mecanismos actuales de identidad, aparición, activación y control del jugador.
6. Auditar `identity.js`, `game-manager.js`, `fps-player.js`, `ScenePanel.vue` y sus respectivos consumidores.
7. Auditar las dependencias de `playerNodeId` y `playerSpawnMode` en Editor, Runtime, Prefabs, cámaras, scripting, exportación, persistencia y partidas guardadas.
8. Identificar las restricciones heredadas que impidan la ejecución autónoma del personaje.
9. Auditar los contratos de S16, Camera Orchestration, Database, InputMap y Gameplay Framework.
10. Determinar mediante evidencia la causa exacta del comportamiento reportado.
11. No atribuir automáticamente el defecto a GameManager sin comprobar el flujo efectivo de inicialización.

## 3. Identidad y activación del jugador

12. Eliminar la obligatoriedad de asignar un CharacterBody3D desde el Inspector de Escena.
13. Permitir que un personaje destinado al control del jugador declare dicha capacidad mediante los mecanismos nativos del motor.
14. Garantizar que el Prefab First Person incluya de forma predeterminada la configuración necesaria para su activación.
15. Resolver automáticamente la identidad inicial del jugador cuando exista un único personaje elegible y destinado explícitamente al control.
16. No convertir automáticamente cualquier CharacterBody3D en jugador.
17. Diferenciar personajes controlables, NPC y demás cuerpos físicos.
18. No resolver la identidad mediante nombres, orden de creación, selección editorial, posición en la jerarquía ni coincidencias arbitrarias.
19. Garantizar una única identidad efectiva de jugador conforme al contrato actual.
20. Resolver los casos con múltiples personajes elegibles mediante los mecanismos explícitos del Gameplay Framework, sin seleccionar arbitrariamente el primero.
21. Permitir escenas sin jugador.
22. Preservar la posibilidad de activar, desactivar y cambiar el personaje controlado mediante scripting y las capacidades nativas correspondientes.
23. No incorporar un controlador físico adicional ni duplicar el estado del personaje.

## 4. GameManager y GameMode

24. Mantener GameManager como recurso opcional de configuración de reglas de gameplay.
25. Garantizar que su ausencia no impida la locomoción, entrada, cámara, interacción ni ejecución de scripts del personaje.
26. Mantener GameMode como autoridad interna de ejecución del Gameplay Framework.
27. Reutilizar las reglas predeterminadas existentes cuando no exista un GameManager asignado.
28. Preservar las restricciones de gameplay establecidas explícitamente mediante GameManager cuando exista.
29. No crear automáticamente recursos GameManager.
30. No recuperar mecanismos de GameManager global, herencia implícita ni controladores FPS heredados.
31. No utilizar GameManager como mecanismo artificial para satisfacer dependencias de inicialización del personaje.

## 5. Prefab First Person

32. Mantener el Prefab First Person como un recurso ordinario, editable y reutilizable.
33. Preservar su composición mediante CharacterBody3D, CollisionShape3D, Camera3D y scripts de nodo.
34. Garantizar su funcionamiento al incorporarlo directamente a una escena.
35. Garantizar que pueda duplicarse, modificarse, guardarse y reutilizarse conforme al sistema de Prefabs existente.
36. Preservar las capacidades de locomoción, salto, carrera, cámara e interacción previamente contratadas.
37. Garantizar que los scripts del Prefab no dependan de una asignación editorial obligatoria por escena.
38. Mantener Jolt como autoridad exclusiva del estado físico.
39. Mantener Camera Orchestration como autoridad de cámara.
40. Mantener InputMap como autoridad de entrada.
41. Preservar Database como autoridad de los parámetros de jugador actualmente contratados.
42. Garantizar que `game.player` represente al personaje efectivamente controlado, sin duplicar su estado.
43. No crear una segunda plantilla First Person ni otro sistema de Prefabs.

## 6. Inspector y experiencia editorial

44. Retirar del Inspector de Escena la obligación de configurar manualmente Personaje controlado.
45. Retirar los mensajes y validaciones editoriales que presenten dicha asignación como requisito indispensable.
46. Mantener únicamente las configuraciones explícitas de gameplay que continúen siendo necesarias.
47. Conservar la modalidad de aparición diferida mediante API sin imponerla al flujo ordinario de creación de personajes.
48. Garantizar que incorporar un Prefab FPS no requiera configurar adicionalmente World Settings.
49. No trasladar la misma obligación a otro Inspector, recurso o ventana.
50. No introducir configuraciones redundantes para resolver una dependencia que debe gestionar internamente el motor.

## 7. Ciclo de vida y persistencia

51. Garantizar la resolución correcta de identidad al iniciar Play.
52. Preservar la separación entre EditorWorld y PlayWorld.
53. Garantizar la liberación efectiva del personaje controlado al finalizar Play.
54. Garantizar la resolución correspondiente al cambiar de escena.
55. Gestionar correctamente la creación, destrucción, desactivación y actualización de personajes.
56. Preservar `game.spawnPlayer()` y su modalidad de aparición diferida.
57. Reconciliar las dependencias de `playerNodeId` conforme a la nueva autoridad.
58. Retirar los mecanismos heredados incompatibles después de auditar y actualizar todos sus consumidores.
59. Preservar los recursos y proyectos existentes sin imponer migraciones históricas injustificadas.
60. Garantizar persistencia, exportación, LevelPackage y restauración de partidas conforme a sus contratos vigentes.

## 8. QA obligatorio

61. Utilizar el Prefab First Person real proporcionado por Century Engine, no una implementación auxiliar.
62. Crear una escena de prueba sin GameManager y sin asignación manual de personaje.
63. Incorporar el Prefab mediante los mecanismos productivos de Project y Prefabs.
64. Ejecutar Play y acreditar el control efectivo del personaje.
65. Verificar desplazamiento, carrera, salto, cámara, captura del ratón e interacción.
66. Verificar las capacidades adicionales previamente contratadas, incluyendo agacharse cuando corresponda.
67. Acreditar el desplazamiento y contacto físico mediante Jolt real.
68. Verificar la aplicación efectiva de los parámetros de Database.
69. Verificar el comportamiento con GameManager opcional.
70. Verificar escenas sin jugador y escenas con NPC.
71. Verificar múltiples personajes elegibles sin activaciones arbitrarias.
72. Verificar aparición diferida mediante API.
73. Verificar cambios de escena, destrucción, reinicio de Play y liberación de recursos.
74. Exportar un proyecto funcional sin GameManager y acreditar el control efectivo del personaje en Runtime independiente.
75. Verificar que no existan cuerpos físicos, controladores, cámaras ni listeners duplicados.
76. Ejecutar las regresiones afectadas de Gameplay Framework, Prefabs, Camera Orchestration, InputMap, scripting y persistencia.
77. Evaluar costes de CPU, RAM, asignaciones y complejidad de resolución de identidad.
78. No sustituir las pruebas funcionales por comprobaciones exclusivamente estructurales.
79. No reducir aserciones ni modificar artificialmente el Prefab para obtener PASS.
80. Conservar la presentación individual de resultados del runner consolidado.

## 9. Alcance, restricciones y entregables

81. Mantener Unreal Engine 4.1 como referencia arquitectónica primaria.
82. Reutilizar el Gameplay Framework existente conforme a EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.
83. No introducir otro Gameplay Framework, controlador de jugador ni sistema de simulación.
84. No modificar Century Radiance ni mecanismos gráficos ajenos al alcance.
85. No reabrir requisitos previamente cerrados que no resulten afectados.
86. Actualizar el Ledger operativo existente sin duplicar obligaciones.
87. Actualizar los contratos y documentación antes de implementar.
88. Entregar CHANGE ZIP, SOURCE_BASELINE, Ledger de seis hojas y SHA-256.
89. Preservar las disposiciones vigentes de autoría, higiene, arquitectura y QA.
90. Diferenciar implementación, compilación, Test PASS, QA local PASS, aprobación y cierre.

## 10. Criterios de aceptación

Se considerará satisfecha la intervención cuando el Prefab First Person pueda incorporarse a una escena y utilizarse directamente sin GameManager y sin asignación manual del personaje controlado, tanto en Play Mode como en Runtime exportado.

La activación deberá responder a la identidad y capacidades reales del personaje, sin elecciones arbitrarias, duplicaciones ni dependencias editoriales innecesarias.

Ratifico que esta corrección deberá ejecutarse después de completar CORR-008 y antes de continuar con Materiales, Physics Material y Shader Graph.

Ratifico el alcance, mecanismos, requisitos, restricciones, entregables y criterios de aceptación declarados.

Listo. CENTURY-ENGINE-GAMEPLAY-S01-G001-NATIVE-PLAYER-ACTIVATION-AND-SCENE-INDEPENDENCE autoriza comenzar