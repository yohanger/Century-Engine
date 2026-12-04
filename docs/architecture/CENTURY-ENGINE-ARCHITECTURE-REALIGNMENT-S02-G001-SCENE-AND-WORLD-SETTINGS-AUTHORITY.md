# CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S02-G001-SCENE-AND-WORLD-SETTINGS-AUTHORITY

AUTORIZADO · ABIERTO. CR-CA-023. Entrada Century Engine.zip SHA-256 c02249778c151b0725ed6ed493084a17af6c9ca5aea856f91d5ff4237d045f8f; CRC válido. REV4 original no disponible para comparación; se usa la fuente aportada por el titular con extensión sincronizada. UE4.1 SHA-256 e0edd4c287d9e9f52f1de85b72a49fa8bbb479e79fbcd0844210678b7e1631df, consulta de Level.cpp, World.cpp, WorldSettings.h, GameMode.h; no copiar código propietario.

| Req | Alcance y criterio |
|---|---|
| R01 | Auditar referencia, formato, consumidores, dependencias; S01 cierre documental con observaciones. |
| R02 | World Settings persistido por mapa, default de proyecto y override resueltos centralmente con estado de referencia inválida visible. |
| R03 | Reutilizar GameManager y PlayMode, sin segundo gestor; reglas de jugador desde recurso/configuración especializada; conservar presentación de nivel y agua. |
| R04 | Panel nativo acoplable World Settings, Inspector Scene sin controles de reglas ni iluminación, conservar referencias de contenido, transiciones y streaming; agua sigue autoridad del agua. |
| R05 | Persistencia, duplicación de escena, undo/redo, eliminación de recursos, paquetes de juego y .levelpackage; preservar datos existentes sin migración general. |
| R06 | Verificar paridad de selección y reglas en Editor/Runtime, pruebas Node, build, QA funcional local. No afirmar rendimiento sin benchmark. |
| R07 | Ledger seis hojas, CHANGE y SOURCE_BASELINE sin builds/cachés, evidencia, aprobación/cierre explícitos. |

Exclusiones: no implementar nuevo gameplay framework, gravedad física global, nuevo renderer, integración Radiance o proveedor ambiental. No renombrar masivamente formato .gamemanager: evolución funcional S03. World es rol de coordinación de PlayMode/host existente, no una clase nueva. S03–S05 bloqueados hasta cierre. Dependencias existentes, sin incorporar otras. Compatibilidad: traslado puntual de datos de autoría actuales solo cuando necesario para preservar reglas existentes; sin rutas activas duplicadas ni migración histórica de versiones ajenas. QA de exportación/persistencia real requerido.

## CR-CA-024 — autoridad explícita

La configuración predeterminada y herencia de GameMode de CR-CA-023 quedan sustituidas por asignación explícita en World Settings conforme a CR-CA-024 y CORR-002. El resto de obligaciones se conserva. QA y aprobación pendientes.
