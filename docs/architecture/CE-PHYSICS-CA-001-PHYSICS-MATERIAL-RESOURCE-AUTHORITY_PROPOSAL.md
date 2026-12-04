# CE-PHYSICS-CA-001-PHYSICS-MATERIAL-RESOURCE-AUTHORITY
Estado: PROPUESTA, NO RATIFICADA. Sin implementación.

Autoridad previa: LF-NODE-PHYSICS-S02-G001_CONTRACT y LF-NODE-PHYSICS-RUNTIME-S03-G001_CONTRACT. CORR-004, disposiciones 45–53, exige formalizar la extensión antes de implementarla.

1. Physics Material será un recurso de contacto independiente del Material gráfico, con una colección propia de recursos y referencias por ID, siguiendo el catálogo, persistencia e historial existentes. Se propone la extensión `.physmaterial` y el campo `physicsMaterialId`; los nombres quedan sujetos a la ratificación de este Amendment y auditoría de colisiones.
2. Jolt conserva la autoridad de simulación. Friction y Restitution se resuelven desde la referencia compartida del cuerpo cuando exista; si no existe, se conservan sus propiedades locales actuales. No se duplican valores efectivos como autoridad persistente. Los límites serán los del contrato existente (0–1).
3. La edición del recurso compartido actualizará sus consumidores mediante las operaciones existentes de sincronización física; StaticBody3D y RigidBody3D son consumidores iniciales. Los demás requieren comprobación. No se modifican masa, gravedad, amortiguación ni materiales gráficos.
4. No se exponen fricción estática/dinámica separadas ni modos de combinación sin verificar la API real del binding y su semántica. No se introduce otra simulación.
5. Creación, referencias, selección, Drag & Drop, eliminación segura, Undo/Redo, persistencia, importación/exportación y LevelPackage utilizarán los mecanismos existentes. La eliminación de un recurso referenciado se rechazará mientras existan consumidores, salvo una política posterior expresamente ratificada.
6. QA: resolución y valores locales, propagación, asignación/desasignación, eliminación, reapertura, Undo/Redo, exportación y contacto real con Jolt en Editor/Runtime. No se acreditarán resultados de simulación mediante pruebas exclusivamente de metadatos.

No modifica CR-CA-030 ni Century Radiance. Requiere ratificación expresa antes de implementar la extensión; el Gate CORR-004 conserva sus obligaciones.
