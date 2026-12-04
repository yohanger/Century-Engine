# S03-G001 — GAMEMODE AND GAMEPLAY FRAMEWORK

Autorizado expresamente el 29/11/2026. CR-CA-023 y CR-CA-024 prevalecen. S02, CORR-001 y CORR-002 aprobados y cierre documental autorizado; conservar QA no acreditado. Fuente de entrada CORR-002 con SHA-256 verificado. Cambios locales no publicados no verificados. Referencia UE4.1: GameMode.h (InitGame, RestartPlayer, SpawnDefaultPawnFor y PlayerControllerClass), GameMode.cpp y PlayerController.cpp (Possess/UnPossess); adaptación sin código propietario.

| ID | Requisito y aceptación |
|---|---|
| R01 | Instancia GameMode de ejecución derivada del recurso .gamemanager explícito; sin herencia, sin escritura autoral y sin instancia anterior tras Stop. |
| R02 | Una autoridad para decidir identidad, aparición API y reglas del jugador; validar referencia existente y conservar modo sin jugador. |
| R03 | Reutilizar PlayerController para posesión y liberación del CharacterBody3D válido; conservar Jolt como autoridad de movimiento físico, scripts existentes y ViewModel. Retirar selección ficticia NoPlayer y llamadas vacías sin consumidores. |
| R04 | GameMode aplica reglas y las expone a los scripts existentes; verificar correr, saltar, agacharse, escala de velocidad y gravedad. Nado/buceo solo reglas de scripts (no locomoción nueva). |
| R05 | Conservar cámara y perfil inicial, transición, Spawn Player, guardado/restauración y formato de recurso. Cambios durante juego no alteran autoría. |
| R06 | Pruebas focales y regresiones, compilación Editor/Runtime, QA local de inicio, transición, guardado y cámara. Ledger seis hojas y CHANGE/SOURCE_BASELINE verificables. |

Exclusiones: nuevo framework de red, locomoción acuática, tipos de Player nuevos, Renderer y Radiance. Preservar las referencias editoriales y los recursos. No cerrar ni trasladar requisitos sin aprobación. No se acredita rendimiento sin medición.

## Cierre documental — 29/11/2026
Usuario aprobó S03 y autorizó expresamente su cierre con CR-CA-025. Las pruebas Node y regresiones acreditadas permanecen; compilación independiente, QA gráfico/físico local y verificaciones pendientes conservan su condición NO VERIFICADO. No se declara su resolución ni se trasladan obligaciones unilateralmente.
