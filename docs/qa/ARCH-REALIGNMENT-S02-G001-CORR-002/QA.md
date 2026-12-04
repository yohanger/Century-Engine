# QA — CORR-002 · 29/11/2026

Entrada: CORR001 SOURCE_BASELINE, SHA-256 69554413cf3faecc9f1ed48f7c1d671b2c37be8b40a420dff99f8022fec3c10c verificado. Cambios locales no publicados: NO VERIFICADOS. CR-CA-024 sustituye la autoridad global de CR-CA-023; el resto permanece vigente. Referencia UE4.1 World.cpp consultada; no se copia código y se excluye su fallback global por ratificación expresa.

## Implementación en fuente
- World Settings selecciona exclusivamente la referencia de la escena. Sin opción de herencia. GameManager contiene tipo y reglas propios. Sin GameMode predeterminado, reglas base, setters ni historial de configuración global equivalente.
- Inicio Play, cambio de escena y restauración de partida exigen asignación válida antes de efectos de ciclo de vida. La exportación valida escenas de gameplay; las fuentes de streaming e instancias no requieren una asignación por sí mismas. El escritor valida al menos la entrada inicial. La edición no se bloquea por falta de GameMode.
- La lectura materializa una sola vez los datos heredados de recursos existentes, conserva IDs y no asigna mapas por herencia. Mapas anteriormente dependientes de configuración global quedan sin asignar; reglas particulares de mapas sin recurso no se convierten en recursos nuevos y se conservan únicamente en el baseline histórico. Se requiere asignación explícita del usuario. Plantilla Empty sin GameManager; First Person crea y asigna uno nativo; plantilla clásica crea y asigna uno sin jugador. Recursos nuevos sin jugador hasta selección. No se implementa locomoción adicional.
- Se mantienen agua, Scene, Renderer, perfiles, cámara y Radiance dentro del alcance de CR-CA-023. No se autoriza S03/S04/S05.

## Evidencia
- FOCAL 26/26 PASS; S01-REGRESSION 11/11 PASS. Pruebas focales cubren resolución, bloqueo inicial, transición, guardado/carga lógica y consumidor del paquete. No acreditan GUI ni build.
- REGRESSION: 100 PASS / 14 FAIL en entrada y salida; mismos nombres fallidos. PACKAGE-REGRESSION: 19 PASS / 3 FAIL / 2 SKIP en ambas, mismos nombres fallidos. Se adaptan fixtures positivos a la nueva asignación explícita, sin retirar criterios independientes. El catálogo total no está acreditado.
- STATIC-AUDIT: 52 comprobaciones sintácticas PASS, 93 candidatos a import relativo no resuelto preexistentes, cero nuevos; no equivale a resolver importaciones dinámicas o compilar. Lockfile y vendor idénticos. Manifest 523/523 PASS. API extensión idéntica, referencia al día.
- INSTALL: npm ci offline bloqueado por zip-stream@4.1.1 ENOTCACHED. BUILD: Vite ausente. ELECTRON: runner bloqueado antes de fixture. DOCS-WEB: marked ausente. Build, interfaz real, gameplay, guardado físico, exportación real y rendimiento NO VERIFICADOS. No se han instalado dependencias nuevas ni ocultado fallos.

## QA local
npm ci; npm run test:suite -- architecture-realignment-world-settings; npm run test:suite -- architecture-realignment-world-settings-electron; npm run build; npm run electron:dev. Verificar Empty editable sin GameMode, Play rechazado sin asignación; crear recurso nativo o sin jugador, asignarlo explícitamente, compartirlo en dos escenas, probar cambio a escena no asignada, guardar y reabrir, exportar juego y comprobar paridad. Revisar ausencia de configuración de jugador global y controles de agua en World Settings.

Estado: Gate implementado en fuente y en validación. S02 abierto; S03 bloqueado. No hay aprobación ni cierre.
