# CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S02-G001-CORR-001-WORLD-SETTINGS-AND-GAMEPLAY-RESPONSIBILITY-INTEGRITY

Autorizado expresamente por el titular el 29/11/2026. CR-CA-023 prevalece. S02 abierto, S03–S05 bloqueados. Entrada S02-G001 SHA-256 e8c9426f573270ec44e6497dc0eee395836f3f681defa876a511d6d3189a7ed8; cambios locales no publicados NO VERIFICADOS. Evidencia manual: panel World Settings contiene jugador y agua; GameManager oculta permisos. Referencia UE4.1 consultada, sin copiar código propietario.

| Req | Mecanismo y aceptación |
|---|---|
| C01 | World Settings únicamente selección override, estado efectivo, navegación al recurso; predeterminado en Ajustes del juego. Sin controles de agua o jugador. |
| C02 | GameManager expone reglas existentes sin casilla que oculte el formulario; recurso nuevo recibe reglas base explícitas; recurso anterior sin reglas conserva herencia hasta edición. Base editable en Ajustes del juego como fallback contractual. |
| C03 | Separar parámetros de presentación, reglas del jugador y configuración del agua. Runtime no toma corrientes de GameMode. Mantener nombres de campos y persistencia de escena; traslado puntual existente se conserva en frontera de lectura. |
| C04 | Inspector Water reutiliza controles existentes de interacción agua/terreno compartidos por mapa, con alcance explícito, y multiplicador de corriente de flotantes/cuerpos; no duplicar ajustes por nodo. |
| C05 | Mantener API game.level para reglas reales; canSwim/canDive son datos disponibles a scripts, sin acreditar locomoción nativa no existente. No crear canWalk ni nuevo controlador. Conservar referencia de perfil existente (S04/S05). |
| C06 | Pruebas de resolución, autoridad editorial y runtime, límites, creación y persistencia, regresiones comparables, build y QA local. Mantener Radiance intacto y dependencias sin cambios. |
| C07 | Ledger seis hojas, CHANGE y SOURCE_BASELINE sin outputs, evidencia, aprobación y cierre explícito. No trasladar requisitos sin autorización. |

No implementar S03, nueva física o Renderer. La interfaz no equivale a QA gráfico. Conservación del perfil y selección de cámara del recurso: referencias, no proveedores. No migraciones generales.
