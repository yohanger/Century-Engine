# Reanudación de Gameplay S01-G001

Fecha 01/12/2026. Autoridad contractual CE-GAMEPLAY-CA-003, R01–R194. La autorización corresponde al Gate vigente. El estado registrado en el corte de consumidores se conserva como evidencia histórica.

## R184

La actualización del Ledger de consumidores ocurrió después de cambiar el código, según CONSUMER_RECONCILIATION.md. El incumplimiento histórico permanece registrado. La presente reconciliación y la actualización del Ledger de seis hojas preceden al código de esta continuación. El Ledger recibido tiene SHA-256 `6f453c9745ff0258076e20fbc0de89d07a2fc08c43b9ccb41bc3829f8f4037fa`.

## Base y trazabilidad

La ruta facilitada contiene el árbol extraído de consumidores. Los ZIP originales de consumidores y de CORR-008 reconciliado todavía no se han verificado localmente. El SHA-256 declarado para un ZIP identifica sus bytes empaquetados y no se atribuye al directorio extraído. Se ejecuta el perfil existente sobre una copia de la fuente con el lockfile original. Toda evidencia de esa ejecución corresponde al estado de partida.

## Orden de intervención

1. Auditar GameMode, recursos, APIs, consumidores de cámara y eventos, ViewModel, Database, persistencia y formatos. Contrastar sus responsabilidades con Actor, Pawn, PlayerController y GameMode de Unreal 4.1 como referencia.
2. Reconciliar usos de identidad en los contextos que originan cada operación. Mantener las reglas opcionales en GameMode, las acciones en InputMap, las referencias en SceneGraph, los cuerpos en Jolt y los datos compartidos en Database.
3. Asociar las capacidades de objetos sostenidos y detección a contextos explícitos. Preservar el Prefab de autoría y sus capacidades mediante las APIs generales.
4. Validar y restaurar el mundo completo mediante su ciclo de vida, con identidades y rollback. Verificar proyectos, partidas y LevelPackage en el Runtime exportado.
5. Completar las comprobaciones funcionales antes de retirar los mecanismos y archivos que aún tienen consumidores. Ampliar el perfil de QA y conservar las brechas hasta acreditarlas. Medir el baseline y el resultado con los mismos escenarios y registrar las fases de entrega y aprobación.

## Retirada del controlador especializado

El baseline de esta intervención es la continuación verificada en Windows. R184 se registra antes de las ediciones. La huella de las entradas del runner de partida es 4bfd61f364064422ef3946b72e7e4fff8b57887e316e328b88c5f539b9ae7478. Se mantiene el Gate y el historial de pruebas.

Play y GameMode dejan de seleccionar una entidad controlada. La traslación, la orientación y el origen de observación se resuelven por referencias de nodos. Los scripts FPS aplican sus parámetros al CharacterBody3D de su instancia. Las reglas de nivel siguen disponibles mediante GameMode. La interacción recibe sus participantes explícitamente y el estado de los objetos sostenidos se asocia con el rig que los posee. La lectura de datos de autoría debe preservar la información histórica y la restauración debe validar las referencias antes de comprometer el estado de la partida.
