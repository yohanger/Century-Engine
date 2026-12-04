# CENTURY-RADIANCE-S09-G001-NATIVE-LIGHTING-INTEGRATION-AND-EDITORIAL-WORKFLOW

BORRADOR DOCUMENTAL · BLOQUEADO · NO AUTORIZADO. Derivado de CR-CA-019-NATIVE-LIGHTING-AUTHORITY-AND-UNREAL-EDITORIAL-WORKFLOW, disposiciones 1–20. No es un Gate ejecutable ni una auditoría del motor. Los IDs y mecanismos de abajo son propuesta para revisión tras auditoría, no requisitos adicionales ratificados.

## Objetivo

Integración nativa por contribución óptica, flujo editorial Build/World Settings inspirado en UE4.1, nodos existentes y nuevos bajo una sola autoridad, consumo compartido Editor/Runtime.

## Prerrequisitos y auditoría

- S08 cerrado con evidencias y decisiones explícitas; R01 regresión GPU obligatoria no verificada. No adelantar integración.
- Obtener SOURCE_BASELINE completo y actualizado del motor, contrastar cambios locales y versión vendor Radiance final S08. Auditar contratos, lockfiles/licencias, costes, flujos de escena, propiedad de recursos, API, serialización, editor, runtime/exportación y dependencias. Identificar clases/tipos/IDs reales; no presuponer nombres o archivos del host. Referencia privada UE4.1 read-only conforme CR-CA-017; no copiar fuentes ni activos propietarios.
- Inventariar productores/consumidores de energía por contribución y recursos persistentes. Identificar conflictos y rutas de retirada segura, conservar historia y compatibilidad de recursos; sin proveedor duplicado activo. Ratificar cualquier conflicto mediante Amendment.

## Mecanismos y aceptación propuestos (a confirmar tras auditoría)

| ID | Alcance | Evidencia esperada |
|---|---|---|
| P01 | Frontera pública tipada, autoridad óptica única, Three.js/World/host conservan responsabilidades | Inventario y pruebas de integración, una sola contribución por autoridad, sin importaciones editoriales en Radiance |
| P02 | Build, Build Lighting Only, calidad, Lighting Info y construcción independiente compatible; coordinación de dependencias | Progreso/cancelación, publicación válida, reutilización y manejo de fallo; operaciones reales no botones vacíos |
| P03 | World Settings, extensión de configuración global existente | Valores soportados, validación, persistencia y paridad |
| P04 | Sustituir nodos existentes y conservar IDs, referencias, propiedades compatibles y edición | Escenas existentes cargan y funcionan sin doble luz ni migración destructiva |
| P05 | Sky Light, Sphere/Box Reflection Capture, Lightmass Importance Volume y Post Process Volume | Creación, Inspector, gizmos/visualizadores aplicables, edición, serialización y consumo efectivo |
| P06 | Movilidad Static/Stationary/Movable | Energía, sombras, invalidación y cobertura acordes a contratos; cámara y móviles no rehornean |
| P07 | Persistencia, publicación y reutilización selectiva de construcciones | Guardar, reabrir, invalidar por dependencias; Runtime consume resultados sin horneado implícito |
| P08 | Autoridad compartida Editor/Runtime y retirada acreditada | Paridad de escena/exportación, ciclo de vida, inventario de rutas antiguas y ausencia de doble contribución |
| P09 | Rendimiento iGPU, QA y entrega | Runners existentes y nuevos justificados por auditoría; pruebas visuales, funcionales, arquitectónicas, recursos y comparación GPU/CPU; delta, baseline, ledger seis hojas y SHA-256 |

## Decisión pendiente

No se fijan valores, nombres de archivos del host, formatos finales, interfaces o presupuestos no auditados. No se obliga a implementar funciones no soportadas. La autorización de este borrador queda prohibida hasta completar prerrequisitos y formular el Gate definitivo. S10 mantiene su alcance de paridad final y release; no se adelanta renombramiento físico.
