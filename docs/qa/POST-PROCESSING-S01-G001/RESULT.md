# Resultado — Post Processing S01-G001

**Estado: CANDIDATO / QA BLOCKED. No aprobado ni cerrado.**

## Alcance realizado en código
Se han incorporado dos superficies de autoría en el Inspector existente: catálogo de los 15 efectos del perfil con controles contextuales, override, sliders y edición precisa, cuatro ruedas de color con luminosidad, gradientes, selectores y restablecimiento; y PostProcessVolume con selector de comportamiento, gráfica de 0–6 s calculada mediante el evaluador productivo, parámetros de Custom, Random autoral, controles de precisión y preview editorial. Se reutilizan ParamForm, NumberField, ColorInput y ColorWheel; el control VisualRange se comparte con Render. No se acredita todavía la fidelidad visual de ambas propuestas mediante Electron.

La modulación se multiplica por el peso espacial ya suavizado. El valor por defecto es steady (1); los perfiles no se alteran. El catálogo, rangos, presets y función temporal se centralizan en postvolume-behavior.js. El registro de propiedades nativo y los tipos de scripting incorporan los campos; las rutas Editor y Play llaman al mismo resolvedor. La fase se expresa en ciclos del dominio temporal, la semilla se normaliza a entero y la velocidad escala el tiempo. El reloj de Play utiliza el delta de cámara/juego y el tiempo de FilmMaker cuando existe; en Editor se utiliza el tiempo de previsualización. Estos detalles de implementación no constituyen aprobación de su comportamiento funcional. Los preset numéricos son valores iniciales de autoría, ajustables; la fidelidad a la referencia, Random, Undo/Redo, duplicación, Events, Timeline, Scripting y juego exportado requieren QA real.

## Evidencia actual
Comando: `npm run test:suite -- postprocess-volume` (Node v22.16.0, Linux). `evidence/run/summary.json` y logs originales por caso/archivo/suite.
- PASS: postprocess-behavior-unit, 13 casos; resource-inspector-g001, 18 casos; psx-outline-integrity, 7 casos. Total 38 casos PASS, 0 aserciones FAIL ejecutadas.
- FAIL del runner: postprocess-authoring-regression, dos archivos (g002/g003) no llegaron a ejecutar casos por ERR_UNKNOWN_FILE_EXTENSION de WorkPolicy.ts. Reproducido sobre baseline intacto (`evidence/baseline-regression.log`); causa de entorno preexistente, no se altera el runner para reclasificar.
- ENVIRONMENT: postprocess-volume-node (tres archivos no cargaron Three.js; siete casos PSX PASS); host-build (Vite ausente).
- BLOCKED: postprocess-volume-electron, radiance-volume-edit-electron, por prerrequisitos.
- 16 archivos JS/MJS o bloques script setup verificados sintácticamente. No equivale a compilar templates Vue ni tipos TS.
- npm ci offline ENOTCACHED y DNS sin acceso al registro. No se ha instalado una versión alternativa ni debilitado pruebas.

## Obligaciones pendientes y decisiones
R33: no se ha resuelto la reconstrucción estructural existente de LookPipeline cuando un efecto cruza cero o cambia el shader; la modulación puede hacer más frecuente ese cruce. Se conserva el compositor por la exclusión ratificada original. Requiere reconciliar autoridad antes de modificarlo, y acreditar coste por benchmark. No se acredita rendimiento CPU/GPU/RAM/VRAM. No se acreditan disponibilidad real de efectos por GPU, paridad de métodos, QA funcional de los nuevos controles/Undo/Redo, ni el runtime exportado. Las etiquetas de disponibilidad son orientativas basadas en configuración. No hay nueva captura real ni fixture UI específico de las dos nuevas interfaces; los fixtures existentes permanecen. La edición de parámetros de Shader Graph conserva los tipos antes soportados; las texturas no ganan un nuevo flujo de autoría.

El baseline entregado incluye fuentes y evidencias históricas pero es identificado como parcial por el usuario. Los 778 archivos del src anterior coinciden; no se asume equivalencia con otros archivos locales no entregados. El Ledger de seis hojas es complementario al histórico no materializable; no reemplaza ni certifica un historial anterior. No se ha operado Git. Los resultados históricos permanecen intactos y no se usan para declarar PASS del candidato.

No se solicita aprobación ni cierre del Gate. La aplicación del CHANGE exige verificar la huella de partida y no sobrescribir cambios locales posteriores.
