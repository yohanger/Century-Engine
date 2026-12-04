# CR-CA-021 — Scene Responsibility Realignment and Legacy Environment Removal

Ratificado por el titular el 28/11/2026. Autoridad posterior a CR-CA-019/020 exclusivamente en disposiciones incompatibles.

1. Suspender la integración de Century Radiance hasta completar limpieza y reorganización arquitectónica del motor.
2. Retirar íntegramente cielo procedural, astronomía, ciclo celestial, meteorología, nubes, precipitación, tormentas, tornados y niebla atmosférica y volumétrica.
3. Eliminar implementaciones, interfaces, parámetros, comandos, APIs, shaders y dependencias exclusivas previa auditoría de consumidores.
4. Scene como recurso de datos; SceneGraph como instanciación y ciclo de vida.
5. Conservar responsabilidades esenciales del jugador, física, materiales, terreno, agua y demás sistemas independientes.
6. Conservar temporalmente proveedores de iluminación necesarios para mantener operativo el motor.
7. Eliminar efectivamente implementaciones obsoletas sin funciones vacías, sistemas duplicados ni mecanismos artificiales.
8. Fases secuenciales: limpieza ambiental, simplificación Scene, GameMode, separación Renderer, integración definitiva Radiance.
9. Gate, implementación, QA, evidencia, aprobación y cierre por fase.
10. Conservar contratos, archivos históricos, evidencias y requisitos pendientes Radiance.
11. Unreal Engine 4.1 referencia arquitectónica obligatoria adaptada al motor.
12. Primera intervención limitada a limpieza ambiental y separación mínima necesaria para conservar funciones esenciales.

No crear reemplazos ni abstracciones anticipadas. La meteorología futura se diseñará solo cuando exista necesidad real. No eliminar activos arbitrarios del usuario. No se autoriza S02–S05 de realineación ni S10 de Radiance.

## Ratificación literal

> Ratifico CR-CA-021-SCENE-RESPONSIBILITY-REALIGNMENT-AND-LEGACY-ENVIRONMENT-REMOVAL conforme a las doce disposiciones declaradas.
>
> Ratifico la eliminación integral de los sistemas ambientales anteriores y sus dependencias exclusivas, sin implementar sustitutos ni conservar mecanismos obsoletos.
>
> Ratifico que cualquier futuro sistema meteorológico será diseñado cuando exista una necesidad real.
>
> Ratifico la conservación de las funcionalidades esenciales de Century Engine y la suspensión temporal de la integración de Century Radiance.
>
> Listo. CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S01-G001-LEGACY-ENVIRONMENT-REMOVAL autoriza comenzar
