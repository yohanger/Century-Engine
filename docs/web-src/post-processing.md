# Post Processing y volúmenes

Crea un recurso de Post Processing (`.post`) en Project. Selecciónalo en el Inspector para configurar efectos y overrides: sliders y valores numéricos, selectores de color, ruedas Lift/Gamma/Gain/Offset, temperatura, tinte y tono. El override activa la contribución del grupo, no sustituye la configuración global de Render. Utiliza Preview para revisar el efecto.

## PostProcessVolume

Añade PostProcessVolume y asigna el perfil. Ajusta forma, prioridad y peso; la cámara activa determina la influencia. En modo espacial, el volumen exterior marca el límite y la distancia en metros define la mezcla hacia el interior. Dentro de la región interior se alcanza el peso configurado. En instantáneo, la pertenencia al volumen determina el objetivo; la duración temporal (blendTime) es independiente. Los volúmenes de mayor prioridad se aplican después.

## Comportamiento temporal

Constante mantiene el peso; Pulso, Respiración, Parpadeo, Intermitente, Perturbación y Custom lo modulan. Ajusta intensidad mínima y máxima, velocidad, y cuando corresponda variación, suavidad, fase y semilla. Custom ofrece Random para generar valores editables; no es una aleatorización continua de ejecución. La gráfica corresponde a la función temporal. El peso efectivo combina influencia espacial suavizada y multiplicador temporal.

Compatibility no debe activar AO, Bloom ni DOF debido al perfil; Mobile y Forward+ utilizan capacidades de su configuración. No cambies método solo para aplicar un perfil. Consulta [Gráficos y materiales](#/graficos).

**Estado:** mecanismos incorporados en código y QA dirigido favorable; la contribución visual real, paridad de perfiles, Undo/Redo y rendimiento requieren validación. La frecuencia de reconstrucción del compositor continúa siendo una obligación de ingeniería.
