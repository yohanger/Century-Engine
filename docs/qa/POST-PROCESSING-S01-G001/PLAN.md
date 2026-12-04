# Post Processing S01-G001

Gate: `CENTURY-POST-PROCESSING-S01-G001-VISUAL-PROFILE-EDITOR-AND-VOLUME-BEHAVIOR`.
Autoridad: CE-POST-CA-001 y CE-POST-CA-002 ratificado. Estado de madurez: preestable.

## Fuente
`CENTURY_ENGINE_GAMEPLAY_S01_G001_CONSUMERS_PARTIAL_SOURCE_BASELINE(4).zip`, SHA-256 `546b070a2401c33f1880cd37e762d7c4cf4294b7981e41954d2c4671cc73344c`, 8264 archivos, 2207 directorios, CRC válido. Los 778 archivos de src.zip son idénticos byte a byte. No se acredita equivalencia con el árbol local no entregado. Se conserva el contenido de entrada y sus evidencias. El ledger de CORR001 encontrado en biblioteca no se pudo materializar; el registro de esta intervención es complementario, sin reemplazar ledgers históricos.

## Mecanismo
- Perfil: catálogo completo PROFILE_EFFECTS, controles acotados con slider y NumberField, ColorInput y ColorWheel existentes; edición precisa, restablecimiento individual y override. Preview original y comparación antes/después. Sin cambio de formato ni algoritmo gráfico.
- Nodo: catálogo y dominios únicos para inspector, registro de propiedades y evaluación escalar. Tiempo del mundo en segundos; modo constante neutro. El peso espacial (incluido peso máximo) se suaviza mediante el mecanismo existente y se multiplica por la modulación; la curva muestra peso máximo por modulación sin influencia espacial. Random solo genera una configuración autoral válida en una transacción. Previsualización editorial no modifica datos de juego.
- Autoridades de Runtime/Play/Editor: el evaluador existente conserva precedencia, cámara y perfil. Los parámetros se registran en el canal nativo de animación y script. No se añade compositor, shader, dependencia ni sistema paralelo.
- El contrato previo excluye modificaciones al compositor; LookPipeline.live reconstruye ante cambios de estructura (pases, shader distinto o cruce por cero). No se altera esa política sin resolver el conflicto de R33; se documentará como riesgo pendiente, no se acreditará ausencia de reconstrucción.

## QA
Usar perfil postprocess-volume y grupo de comportamiento, suite Node dirigida, regresiones y Electron existentes. QA visual de ambas interfaces, persistencia/Undo, Timeline/Scripting/Events, build y runtime exportado quedan condicionados a disponibilidad de dependencias. npm offline ENOTCACHED; DNS del registro no resuelve. No usar resultados históricos como QA de código nuevo. No debilitar pruebas.
