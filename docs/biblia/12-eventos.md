# Eventos, Timeline, animación y audio

`events/commandDefs.js`, `cmd-*.js`, `exec-commands.js` e `interpreter.js` definen y ejecutan comandos. `events/model.js` representa páginas y disparadores; los módulos `play-events.js` y `play-signals.js` integran gameplay. `src/engine/runtime/database/`, `src/core/state/database.js` y `src/core/state/localization.js` administran sus dominios; `DatabaseModal.vue` y `LocalizationWindow.vue` son UI de autoría.

## Timeline

<pre>Autoría / recursos → modelo de Timeline → TimelineRunner
                                       → propiedades / métodos / audio / cámara</pre>

`src/core/timeline/model.js`, `src/core/state/timelines.js`, `TimelinePanel.vue` y `TemporalResourceInspector.vue` poseen la autoría; `runtime/timeline/player.js` y `eval.js` ejecutan evaluación. Las propiedades animables provienen del registro de nodos. Century Capture utiliza `apps/authoring/capture/` y `apps/capture/`.

## Audio

`src/engine/runtime/audio/engine.js`, `config.js`, `automation.js`, `effects.js`, `scene.js` y `host.js` contienen motor, rutas, automatización y recursos. `src/core/state/audio.js` y `AudioMixer.vue` proporcionan autoría. Timeline consume el host de audio; no crear otra instancia para previsualizar sin revisar su ciclo de vida.

**Impacto:** probar reproducción, seek, keyframes, restauración, Signals, comandos, audio, cámara y recursos compartidos.

## Contrato de AnimationTree para gráficos de Events

`events/graphic-motion.js` detecta el recurso Prefab y los nodos AnimationTree; el movimiento efectivo se proyecta en fuentes automáticas. `events/play-anim.js` administra el handle, registro por instancia y consumo de datos. `events/cmd-world.js` invoca la misma API de animación; no expone configuración editorial de locomoción en Gráficos. El vínculo explícito reside en BlendTree. CA-007 sustituye la autoridad editorial anterior; CA-009 incorpora fuentes Vector3 y lógica agrupada. Ver capítulo 16. Los comandos se documentan desde `commandDefs.js`, no desde catálogos manuales.
