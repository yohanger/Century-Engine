Ratifico `CE-POST-CA-002-VOLUME-TEMPORAL-MODULATION-AND-VISUAL-AUTHORING-AUTHORITY` conforme a las siguientes disposiciones:

### 1. Autoridad arquitectónica

1. Se conservará un único tipo de recurso Post Processing (`.post`).
2. El recurso Post Processing será responsable de definir los efectos visuales y sus respectivas propiedades.
3. PostProcessVolume será responsable de determinar la región de influencia, el peso máximo y el comportamiento temporal de dichos efectos.
4. Se preservará íntegramente `CE-POST-CA-001-INWARD-SPATIAL-BLEND-AUTHORITY`, sin sustituir ni modificar la autoridad espacial previamente ratificada.
5. La modulación temporal actuará sobre el peso efectivo del volumen, sin modificar directamente las propiedades del recurso Post Processing.
6. Los nodos que compartan un mismo recurso deberán mantener comportamientos independientes.
7. Se reutilizarán las capacidades existentes del motor bajo los principios EXTEND BEFORE DUPLICATE, SOLID y Single Source of Truth.

### 2. Autoridad visual del recurso Post Processing

8. Ratifico la primera propuesta visual interactiva presentada para el Inspector del recurso Post Processing como referencia obligatoria de implementación.
9. Se reproducirá su organización, distribución de controles, jerarquía visual y mecanismos de interacción, adaptándolos al sistema de diseño productivo de Century Engine.
10. El Inspector deberá incorporar un catálogo visual de efectos, indicadores de activación, propiedades contextuales y controles de restablecimiento.
11. Se reutilizarán los componentes visuales existentes en el apartado Render, evitando implementaciones duplicadas.
12. Se incorporarán las ruedas de color correspondientes a Lift, Gamma, Gain y Offset, incluyendo sus respectivos controles de luminosidad.
13. Las propiedades de temperatura, tinte y tono deberán disponer de controles con gradientes cromáticos representativos.
14. Los colores deberán editarse mediante los selectores visuales nativos del motor.
15. Las propiedades normalizadas, intensidades y demás valores acotados deberán utilizar sliders acompañados de campos numéricos cuando corresponda.
16. Se conservará la edición numérica manual como mecanismo complementario de precisión.
17. Se eliminará la dependencia exclusiva de formularios numéricos genéricos cuando exista un mecanismo visual semánticamente más apropiado.
18. Se garantizará la actualización de la vista previa mediante el viewport y el pipeline productivo del motor.
19. Se conservará la independencia de los overrides, la persistencia y los consumidores existentes de los perfiles.
20. Las propiedades expuestas mediante Shader Graph deberán representarse mediante controles correspondientes a su naturaleza y tipo de dato.

### 3. Autoridad visual de PostProcessVolume

21. Ratifico la segunda propuesta visual interactiva presentada para el Inspector de PostProcessVolume como referencia obligatoria de implementación.
22. Se conservará la organización visual propuesta, incluyendo el slider de peso, selector de comportamiento, gráfica de intensidad, parámetros contextuales y controles de personalización.
23. La gráfica deberá representar el comportamiento temporal realmente evaluado por el motor, sin utilizar curvas decorativas ni simulaciones independientes de la implementación productiva.
24. Los controles deberán adaptarse dinámicamente al comportamiento seleccionado.
25. Las propiedades normalizadas entre 0 y 1 deberán disponer de sliders y edición numérica de precisión.
26. Se incorporarán mecanismos de restablecimiento y previsualización temporal mediante el viewport productivo.
27. La interfaz deberá adaptarse al ancho disponible del Inspector, respetando la identidad visual de Century Engine.
28. Ambas propuestas visuales deberán implementarse con fidelidad funcional y compositiva, sin sustituirlas unilateralmente por formularios convencionales ni rediseños ajenos a lo ratificado.

### 4. Comportamientos nativos

29. Ratifico el siguiente catálogo inicial de comportamientos:

   - Constante.
   - Pulso.
   - Respiración.
   - Parpadeo.
   - Intermitente.
   - Perturbación.
   - Custom.

30. Constante será el comportamiento predeterminado y deberá preservar el funcionamiento existente del nodo.
31. Los comportamientos predefinidos deberán proporcionar configuraciones utilizables directamente.
32. Custom permitirá definir comportamientos personalizados mediante intensidad mínima, intensidad máxima, velocidad, variación, suavidad, fase y semilla, según corresponda al mecanismo evaluado.
33. Los parámetros deberán respetar sus dominios válidos y las relaciones existentes entre ellos.
34. La evaluación temporal deberá ser independiente de la frecuencia de fotogramas.
35. La modulación deberá integrarse con la evaluación espacial, el peso máximo y el suavizado temporal existente, respetando sus respectivas autoridades.

### 5. Custom y Random

36. Se incorporará Random dentro del apartado Custom, conforme a la propuesta visual ratificada.
37. Random será una herramienta de autoría destinada a generar configuraciones válidas de comportamiento.
38. La generación deberá rellenar únicamente los parámetros pertinentes al comportamiento personalizado.
39. Los valores generados deberán permanecer visibles, editables y persistentes.
40. El usuario podrá ajustar manualmente cualquier parámetro después de ejecutar Random.
41. Random no deberá regenerar continuamente los parámetros durante la ejecución del juego.
42. Los comportamientos aleatorios durante la ejecución deberán ser reproducibles mediante su semilla y su dominio temporal.
43. Cada ejecución de Random deberá constituir una única operación de Undo/Redo.
44. La gráfica y la vista previa deberán actualizarse inmediatamente después de generar o modificar una configuración.

### 6. Integración y persistencia

45. Se garantizará la persistencia de las propiedades introducidas mediante el sistema de serialización productivo.
46. Se garantizará su funcionamiento al guardar, cargar, duplicar y editar nodos y escenas.
47. Se integrarán las propiedades correspondientes con Timeline, Scripting y Events mediante las autoridades existentes, sin desarrollar sistemas paralelos.
48. Se garantizará la paridad funcional entre Editor, Play y Runtime exportado.
49. Se preservará el funcionamiento de Compatibility, Mobile y Forward+, respetando las capacidades reales de cada método de renderizado.
50. No se permitirá cambiar automáticamente el método de renderizado ni activar efectos ajenos a la configuración del usuario.

### 7. Rendimiento

51. La modulación temporal deberá evaluarse mediante operaciones escalares de coste reducido.
52. No se introducirán nuevos render passes, shaders, texturas, cámaras ni compositores exclusivamente para implementar estos comportamientos.
53. Las variaciones de intensidad no deberán provocar reconstrucciones innecesarias del compositor, recompilaciones de shaders ni reasignaciones recurrentes de recursos GPU.
54. La gráfica del Inspector deberá evitar evaluaciones y actualizaciones innecesarias cuando no se encuentre visible.
55. Se evaluarán los costes de CPU, GPU, RAM, VRAM y asignaciones asociados a la intervención.
56. Cualquier afirmación de rendimiento deberá sustentarse mediante evidencias comparables.

### 8. Alcance y restricciones

57. Ratifico la conservación íntegra de los requisitos R01–R35 del Gate actualizado.
58. Se utilizará el `src.zip` proporcionado como fuente parcial de referencia, previa verificación de su inventario, SHA-256 y correspondencia con las fuentes productivas.
59. Se preservarán las modificaciones locales y las capacidades previamente implementadas.
60. No se introducirán migraciones injustificadas, dependencias externas, playgrounds, compositores paralelos ni refactorizaciones ajenas al alcance.
61. Se actualizarán los contratos, documentación, Ledger y evidencias correspondientes.
62. Cualquier conflicto contractual deberá resolverse mediante un Amendment previo.
63. Si la fuente parcial resulta insuficiente para acreditar una integración, se declarará el bloqueo correspondiente, sin asumir equivalencia con el SOURCE_BASELINE completo.

### 9. QA y criterios de aceptación

64. Se verificará funcional y visualmente la totalidad de los controles incorporados al Inspector del recurso Post Processing.
65. Se verificará la correspondencia entre ambas propuestas visuales ratificadas y sus implementaciones productivas.
66. Se verificará individualmente cada comportamiento de PostProcessVolume.
67. Se verificará que Random genere configuraciones válidas, persistentes y editables.
68. Se verificará que la gráfica represente el mismo mecanismo temporal utilizado por el motor.
69. Se verificará la composición correcta entre influencia espacial, peso máximo y modulación temporal.
70. Se verificará la independencia entre nodos que compartan un mismo perfil.
71. Se verificará Undo/Redo, persistencia, duplicación, Timeline, Scripting y Events según el alcance declarado.
72. Se ejecutará QA de regresión sobre Render, los consumidores de ParamForm y los sistemas existentes de Post Processing.
73. Se reutilizará la infraestructura de QA productiva mediante suites correspondientes a las responsabilidades intervenidas.
74. Se acreditará la paridad entre Editor, Play y Runtime exportado, incluyendo los métodos de renderizado compatibles.
75. No se considerará aprobada la intervención únicamente por superar pruebas automatizadas. Ambas interfaces deberán someterse a QA visual mediante Electron y aprobación expresa del usuario.

Ratifico ambas propuestas visuales interactivas como referencias obligatorias de implementación, incluyendo su organización, controles, comportamiento, jerarquía visual y experiencia de edición.

Ratifico el alcance integral, los requisitos, las restricciones arquitectónicas, las autoridades de datos, los criterios de aceptación y el QA del Gate actualizado.

Listo. CENTURY-POST-PROCESSING-S01-G001-VISUAL-PROFILE-EDITOR-AND-VOLUME-BEHAVIOR autoriza comenzar