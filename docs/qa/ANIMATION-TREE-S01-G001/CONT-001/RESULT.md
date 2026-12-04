# AnimationTree CONT-001 — resultado

Gate G-16 abierto. QA final: 8/8 tareas PASS, 378 pruebas contabilizadas por suite, 79/79 comprobaciones gráficas; cobertura contractual BLOCKED. Perfil final sin diferencias de fuentes. No se declara aprobación ni cierre.

Se partió de 7250 archivos verificados y se conserva el inventario oficial 7170 de View Modes como origen de CHANGE acumulativo. La copia local Codex y los cambios ajenos permanecen respaldados. No se modifica el formato Prefab ni se introduce otro controlador. Configuración por página `graphic.animationMotion`; catálogo compartido de fuentes, resolución del destinatario por ID, datos medidos en tweens de ruta y movimiento genérico antes de animación. La cancelación invalida continuaciones obsoletas. Teletransportar cancela interpolación anterior, limpia muestra y no activa locomoción. Autoridad determinista: vinculación activa rechaza otra escritura salvo sustitución explícita; se suspende hasta reactivación; valores de ejecución no alteran autoría. OneShot utiliza pulsos de inicio/fin de salto, no una animación impuesta. No se declara soporte para root motion.

QA previo 61/61. Primera suite locomoción 12/12; ampliada 14/15 por fixture StateMachine con salida conectada dos veces (grafo inválido conforme a contrato), se corrigió el fixture usando dos nodos Animation distintos con mismo clip, sin alterar semántica ni aserción; 15/15 final. Primer Electron 79/79 con advertencias Vue por montaje aislado que no registraba ColorInput; se registró el mismo componente global de aplicación. Perfil final 79/79 sin dichas advertencias. Se conservan las evidencias de ambos intentos. CSP y avisos dbus heredados; Node22 requiere --experimental-strip-types para las pruebas de tipos. Build Editor/Runtime correcto.

Prueba Electron utiliza Editor, formulario real Events, Undo/Redo, GLB esquelético, dos Events con un Prefab, rutas y paso de simulación productivo (manual determinista 1/60), obstáculo StaticBody3D Jolt, script ejecutado por intérprete, teletransporte, persistencia, paquete openGame. Pruebas Node usan Three y métodos productivos de ruta, animación y timers, raycast controlado para un caso, NavGrid real con rejilla de fixture y A*. No se afirma QA gráfico exhaustivo.

## Obligaciones residuales
- R01–R33: obligaciones anteriores conservadas, incluida paridad Godot, preview exhaustivo, interacción Timeline/FilmMaker y UX anidada.
- Locomoción mide tweens productivos identificados; no física externa, root motion ni modificaciones arbitrarias de transformación. Landed representa fin de trayectoria, no contacto Jolt.
- Navegación NavWorld/NavGrid real con mapa de fixture; no horneado gráfico completo de navegación. BlendSpace2D, StateMachine y salto automático sobre huesos reales en Node; no todos los casos en Electron.
- Duplicación específica, múltiples vinculaciones automáticas en todos los árboles, streaming, cambios de escena, IntelliSense interactivo y regresiones específicas Timeline/FilmMaker no exhaustivas.
- AppImage autónomo, GPU física, VRAM, FPS, recuento de asignaciones y hardware objetivo no verificados. CSP y X4122 heredados.

Consolidación general permanece en Queue.
