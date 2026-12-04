import { onBeforeUnmount, ref, shallowReactive, shallowRef, watch } from 'vue'
import { blendTreeEvaluationKey } from './graph-authoring.js'
import { graphParameterValue } from '../../../engine/runtime/anim/blend-tree.js'
import { BlendTreePlayer } from '../../../engine/runtime/anim/blend-tree-player.js'
import { cloneModel } from '../../../engine/runtime/anim/modelclips.js'
import { store } from '../state/state.js'

export function useBlendTreePreview({ getModelId, getInstance, getResource, getValues, canPreview }) {
  const preview = ref(false), paused = ref(false), message = ref('')
  const weights = shallowRef(new Map()), model = shallowRef(null)
  const activeStates = shallowReactive(new Map()), activeTransitions = shallowReactive(new Map())
  let player, source, clips, frame = 0, last = 0
  function release() {
    cancelAnimationFrame(frame)
    frame = 0
    player?.dispose()
    player = null
    weights.value = new Map()
    activeStates.clear()
    activeTransitions.clear()
  }
  function clearModel() {
    model.value?.traverse(object => { if (object.isSkinnedMesh) object.skeleton.dispose() })
    model.value = source = clips = null
  }
  function stop() {
    release()
    preview.value = false
    paused.value = false
    clearModel()
    message.value = ''
  }
  function advance(dt) {
    if (!player) return
    try {
      weights.value = player.tick(dt)
      for (const [id, state] of player.states) {
        const active = player.state(id)
        if (activeStates.get(id) !== active) activeStates.set(id, active)
        const states = player.graph.get(id).states
        const from = state.activeTransition?.from ?? states[state.previous]?.id
        const to = state.activeTransition?.to ?? states[state.current]?.id
        if (!from || !to) activeTransitions.delete(id)
        else if (activeTransitions.get(id)?.from !== from || activeTransitions.get(id)?.to !== to) activeTransitions.set(id, { from, to })
      }
    } catch (error) {
      release()
      message.value = error.message
    }
  }
  function tick(time) {
    frame = 0
    if (!player || !canPreview() || paused.value) return
    advance(Math.max(0, Math.min(.1, (time - last) / 1000)))
    last = time
    if (player) frame = requestAnimationFrame(tick)
  }
  function restart() {
    release()
    if (!preview.value || !canPreview()) return
    const editor = store.editor, id = getModelId()
    const instance = getInstance()
    const target = (instance?.modelId === id ? editor?.nodes.get(instance.id)?.userData?.modelRoot : null) || editor?.models?.get(id)
    const nextClips = editor?.modelClips?.get(id)
    if (!target || !nextClips?.length) {
      clearModel()
      message.value = id ? 'El modelo no tiene clips disponibles.' : 'Selecciona un modelo con clips.'
      return
    }
    try {
      if (source !== target || clips !== nextClips) {
        clearModel()
        source = target
        clips = nextClips
        model.value = cloneModel(target)
      }
      player = new BlendTreePlayer(model.value, clips, getResource(), getValues())
      message.value = ''
      advance(0)
      last = performance.now()
      if (player && !paused.value) frame = requestAnimationFrame(tick)
    } catch (error) { message.value = error.message }
  }
  function togglePreview() {
    if (preview.value) return stop()
    if (!canPreview()) return
    preview.value = true
    restart()
  }
  function togglePaused() {
    paused.value = !paused.value
    if (paused.value) { cancelAnimationFrame(frame); frame = 0 }
    else if (player && !frame) { last = performance.now(); frame = requestAnimationFrame(tick) }
  }
  watch([() => blendTreeEvaluationKey(getResource()), getModelId, () => store.assetRev], restart)
  watch([canPreview, () => store.project?.activeSceneId], stop, { flush: 'sync' })
  watch(getValues, values => {
    for (const parameter of player?.listParameters() || []) {
      if (parameter.type !== 'trigger') player.setValue(parameter.id, graphParameterValue(parameter, values || {}))
    }
    if (paused.value) advance(0)
  }, { deep: true })
  onBeforeUnmount(stop)
  return { preview, paused, message, weights, model, togglePreview, togglePaused, restart,
    fire: id => player?.fire(id),
    setValue: (id, value) => { player?.setValue(id, value); if (paused.value) advance(0) },
    traceConditions: (machine,index) => { void weights.value; return preview.value && player ? player.traceConditions(machine,index) : null },
    transition: id => activeTransitions.get(id) || null,
    state: id => activeStates.get(id) || player?.state(id),
    playState: (id, state) => {
      if (player?.playState(state, id)) advance(0)
    },
    step: () => advance(1 / 30),
  }
}
