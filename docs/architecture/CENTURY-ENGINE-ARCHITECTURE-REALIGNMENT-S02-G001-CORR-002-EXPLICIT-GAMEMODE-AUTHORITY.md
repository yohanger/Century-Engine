# CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S02-G001-CORR-002-EXPLICIT-GAMEMODE-AUTHORITY

Autorizado expresamente el 29/11/2026. CR-CA-024 prevalece. Entrada CORR001 verificada por SHA-256; cambios locales no publicados NO VERIFICADOS. Referencia UE4.1 consultada, sin copiar código.

| Requisito | Mecanismo y aceptación |
|---|---|
| C01 | World Settings muestra GameMode, Sin asignar o referencia ausente; ninguna herencia ni reglas ajenas. |
| C02 | Recurso GameManager posee tipo nativo/none y reglas normalizadas propias. No leer reglas de proyecto durante ejecución o creación. |
| C03 | Retirar configuración global, setters, historial y observadores; guardar y leer paquete con asignación directa. No autoasignar mapas existentes. Las plantillas que suministran gameplay crean recurso explícito. |
| C04 | Play inicial y transición a mapa inválido bloqueados antes de efectos de ciclo de vida; guardado/carga y exportación de mapas de gameplay coherentes. No bloquear edición ni fuentes de instancia/streaming por sí mismas. |
| C05 | Preservar agua, presentación, selección cámara/perfil, referencias, identidad, física y recursos. Lectura de datos existentes: materializar valores heredados una sola vez en recursos existentes, nunca asignar por herencia un mapa. |
| C06 | Pruebas focales, runner de paneles, comparación de regresiones, build y QA local; Ledger seis hojas, CHANGE y baseline, sin outputs. |

Exclusiones: S03 funcional, Renderer, Radiance, nueva locomoción y compatibilidad activa. Sin cierre automático.
