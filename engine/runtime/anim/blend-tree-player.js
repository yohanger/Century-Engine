// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Evaluación de poses y acciones mediante el mezclador de Three.js.
import { AnimationClip, AnimationMixer, AnimationUtils, LoopOnce, LoopRepeat, Quaternion } from 'three'
import { blendParameter, blendParameters, graphParameterValue, isBlendParameterValue, blendTransitionExpression, compileBlendExpression, evaluateBlendTree, normalizeBlendTree, STATE_ANY, STATE_EXIT } from './blend-tree.js'
import { describeClips } from './modelclips.js'

const initialIndex = node => Math.max(0, node.states.findIndex(state => state.id === node.initialState))
const initialState = node => ({ current: initialIndex(node), previous: -1, mix: 1, duration: 0, elapsed: 0, playhead: 0, route: [] })
function crossedExitTime(previous, next, threshold, loop) {
  if (next <= previous) return false
  if (previous <= threshold && next >= threshold) return true
  return loop && threshold < 1 && Math.floor(next - threshold) > Math.floor(previous - threshold)
}

export class BlendTreePlayer {
  constructor(root, clips, resource, parameters, mixer = new AnimationMixer(root)) {
    const normalized = normalizeBlendTree(resource)
    this.graph = new Map(normalized.nodes.map(node => [node.id, node]))
    this.values = { ...parameters }
    this.root = root
    this.mixer = mixer
    this.sources = new Map()
    this.actionModes = new Map()
    this.states = new Map()
    this.parameters = blendParameters(this.graph, normalized.parameters)
    this.parameterById = new Map(this.parameters.map(p => [p.id, p]))
    for (const p of this.parameters) this.values[p.id] = graphParameterValue(p, this.values)
    this.conditionEvaluators = new Map()
    this.conditionWitnesses = []
    this.readConditionValue = id => this.values[id]
    for (const node of this.graph.values()) for (const transition of node.transitions || []) this.conditionEvaluators.set(transition, compileBlendExpression(blendTransitionExpression(transition), this.parameterById))
    this.disposed = false
    this.actions = new Map()
    this.shots = new Map()
    const names = new Map(describeClips(clips).map((descriptor, index) => [descriptor.name.toLowerCase(), clips[index]]))
    // El recurso puede editarse incompleto; una evaluación activa requiere hojas conectadas válidas.
    const reachable = new Set()
    const visit = id => {
      if (!id || reachable.has(id)) return
      reachable.add(id)
      const node = this.graph.get(id)
      if (node.kind === 'animation') {
        if (!names.has(node.clip.trim().toLowerCase())) throw new Error(`AnimationTree: clip no disponible «${node.clip || node.name}»`)
      } else if (!node.inputs.length || node.inputs.some(input => !input)) throw new Error(`AnimationTree: entradas incompletas en «${node.name}»`)
      for (const input of node.inputs) visit(input)
    }
    visit('output')
    for (const node of this.graph.values()) {
      if (['transition', 'stateMachine'].includes(node.kind)) this.states.set(node.id, initialState(node))
      if (node.kind !== 'animation' || !reachable.has(node.id)) continue
      const source = names.get(node.clip.trim().toLowerCase())
      if (!source) continue
      this.sources.set(node.id, source)
      // Cada hoja mantiene su propio cabezal. Las pistas de Three se pueden compartir.
      const clip = new AnimationClip(source.name, source.duration, source.tracks, source.blendMode)
      const action = this.mixer.clipAction(clip)
      action.setLoop(node.loop ? LoopRepeat : LoopOnce, node.loop ? Infinity : 1)
      action.clampWhenFinished = true
      action.setEffectiveWeight(0).play()
      this.actions.set(node.id, action)
      this.actionModes.set(node.id, 'normal')
    }
  }

  resolve(id) {
    if (this.graph.has(id)) return this.graph.get(id)
    const key = String(id).replace(/^parameters\//, '')
    const spec = this.parameters.find(p => p.path === key || `${p.id}/${p.name}` === key)
    return spec ? this.graph.get(spec.id) : [...this.graph.values()].find(node => node.name === key)
  }

  setValue(id, value) {
    if (this.disposed) return false
    const spec = this._parameter(id)
    if (!spec || !isBlendParameterValue(spec.type, value)) return false
    this.values[spec.id] = graphParameterValue(spec, { [spec.id]: value })
    return true
  }

  _parameter(id) {
    const direct = this.parameterById.get(id)
    if (direct) return direct
    const name = String(id).replace(/^parameters\//, '')
    return this.parameters.find(p => p.path === name || `${p.id}/${p.name}` === name)
      ?? this.parameterById.get(this.resolve(id)?.id)
  }

  getValue(id) {
    if (this.disposed) return undefined
    const spec = this._parameter(id)
    return spec ? graphParameterValue(spec, this.values) : undefined
  }

  traceConditions(machine, index) {
    const transition = this.graph.get(machine)?.transitions?.[index]
    const evaluate = this.conditionEvaluators.get(transition)
    if (!evaluate) return null
    const trace = {}
    evaluate(this.readConditionValue, [], trace)
    return trace
  }

  listParameters() {
    return this.parameters.map(p => ({ ...p, value: this.getValue(p.id) }))
  }

  abort(id) {
    const node = this.resolve(id)
    return !!node && this.shots.delete(node.id)
  }

  _stateMachine(ref) {
    if (ref) return this.resolve(ref)
    const root = this.graph.get(this.graph.get('output')?.inputs[0])
    return this.states.has(root?.id) ? root : this.states.size === 1 ? this.graph.get(this.states.keys().next().value) : null
  }

  state(id) {
    const node = this._stateMachine(id)
    const state = this.states.get(node?.id)
    return state ? (state.exited ? 'Exit' : node.states[state.current].name) : undefined
  }

  _branchActions(id, visit) {
    const node = this.graph.get(id)
    if (!node) return
    const action = this.actions.get(id)
    if (action) visit(action, node)
    for (const input of node.inputs) if (input) this._branchActions(input, visit)
  }

  _switchState(node, state, index, fade, restart = false, offset = 0) {
    if (index === state.current && !restart) return
    if (index === state.current) fade = 0
    state.previous = fade > 0 ? state.current : -1
    state.current = index; state.duration = fade; state.elapsed = 0; state.mix = fade > 0 ? 0 : 1
    state.pending = null
    state.exited = false
    state.playhead = offset
    const branch = node.inputs[index]
    const resetNested = id => {
      const child = this.graph.get(id)
      if (!child) return
      if (this.states.has(id)) this.states.set(id, initialState(child))
      for (const input of child.inputs) resetNested(input)
    }
    resetNested(branch)
    this._branchActions(branch, action => {
      action.reset().play()
      action.time = offset * action.getClip().duration
      action.setEffectiveWeight(0)
    })
  }

  _stateTiming(node, state) {
    let duration = 0
    let loop = false
    this._branchActions(node.inputs[state.current], (action, source) => {
      const length = action.getClip().duration
      if (length >= duration) { duration = length; loop = source.loop }
    })
    return { duration, loop }
  }

  _takeTransition(node, state, transition) {
    if (transition.to === STATE_EXIT) {
      state.exited = true
      state.activeTransition = transition
      state.pending = null
      state.route = []
      return
    }
    const index = node.states.findIndex(item => item.id === transition.to)
    const fade = transition.fade * (transition.durationMode === 'normalized' ? this._stateTiming(node, state).duration : 1)
    this._switchState(node, state, index, fade, false, transition.offset || 0)
    state.activeTransition = transition
  }

  _travelRoute(node, from, to) {
    const origin=node.states[from].id, destination=node.states[to].id
    const parent=new Map([[origin,null]]), queue=[origin]
    for(let i=0;i<queue.length;i++) {
      const current=queue[i]
      if(current===destination) break
      for(const edge of node.transitions) {
        if(edge.from!==current||parent.has(edge.to)||!node.inputs[node.states.findIndex(s=>s.id===edge.to)]) continue
        parent.set(edge.to,edge);queue.push(edge.to)
      }
    }
    if(!parent.has(destination)) return null
    const route=[]
    for(let at=destination;at!==origin;) { const edge=parent.get(at);route.push(edge);at=edge.from }
    return route.reverse()
  }

  _advanceTravel(node,state) {
    if(state.pending||state.previous>=0||!state.route.length) return
    const transition=state.route.shift()
    if(transition.mode==='atEnd' && transition.exitTime == null) state.pending=transition
    else this._takeTransition(node, state, transition)
  }

  travel(id, destination) {
    const node = this.resolve(id), state = this.states.get(node?.id)
    if (this.disposed || !state) return false
    const index = node.states.findIndex(s => s.id === destination || s.name === destination)
    if (index < 0 || !node.inputs[index]) return false
    if (state.exited) this._switchState(node, state, initialIndex(node), 0, true)
    if (index === state.current) { state.pending=null;state.route=[];return true }
    const transition = node.transitions.find(t => t.from === node.states[state.current].id && t.to === node.states[index].id)
    const route=node.kind==='stateMachine'?this._travelRoute(node,state.current,index):[transition||{to:node.states[index].id,fade:node.fade,mode:'immediate'}]
    if(!route) return false
    state.pending=null;state.route=route
    this._advanceTravel(node,state)
    return true
  }

  playState(destination, machine, fade = 0) {
    const node = this._stateMachine(machine)
    const state = this.states.get(node?.id)
    if (this.disposed || !state || !Number.isFinite(fade) || fade < 0 || fade > 60) return false
    const index = node.states.findIndex(item => item.id === destination || item.name === destination)
    if (index < 0 || !node.inputs[index]) return false
    state.route = []
    state.skipAutomatic = true
    this._switchState(node, state, index, fade, true)
    return true
  }

  _updateStates(delta) {
    for (const [id, state] of this.states) {
      const node = this.graph.get(id)
      if (state.exited) continue
      const priorIndex = state.current
      const timing = node.transitions.some(t => t.exitTime != null) ? this._stateTiming(node, state) : null
      const nextPlayhead = state.playhead + (timing?.duration > 0 ? delta / timing.duration : 0)
      if (state.previous < 0) state.activeTransition = null
      if (state.skipAutomatic) state.skipAutomatic = false
      else if (state.pending) {
        let count = 0, ended = true
        this._branchActions(node.inputs[state.current], action => {
          count++; ended &&= action.paused || (action.timeScale >= 0 ? action.time + delta * action.timeScale >= action.getClip().duration : action.time + delta * action.timeScale <= 0)
        })
        if ((count && ended) || this.states.get(node.inputs[state.current])?.exited) this._takeTransition(node, state, state.pending)
      } else if (state.route.length && state.previous < 0) {
        this._advanceTravel(node,state)
      } else if (node.kind === 'stateMachine' && state.previous < 0) {
        const canTake = t => {
          if (t.to === node.states[state.current].id) return false
          if (t.exitTime != null && !crossedExitTime(state.playhead, nextPlayhead, t.exitTime, timing?.loop)) return false
          if (t.automatic && !blendTransitionExpression(t).conditions.length) {
            this.conditionWitnesses.length = 0
            return true
          }
          return this.conditionEvaluators.get(t)(this.readConditionValue, this.conditionWitnesses)
        }
        const transition = node.transitions.find(t => t.from === STATE_ANY && canTake(t)) ??
          node.transitions.find(t => t.from === node.states[state.current].id && canTake(t))
        if (transition) {
          // Solo los testigos positivos de la transición aceptada consumen disparadores.
          for (const id of this.conditionWitnesses) this.values[id] = false
          state.route = [transition]
          this._advanceTravel(node, state)
        }
      }
      if (!state.exited && state.playhead <= nextPlayhead && state.current === priorIndex) state.playhead = nextPlayhead
      if (state.previous >= 0) {
        state.elapsed += delta
        state.mix = Math.min(1, state.elapsed / state.duration)
        if (state.mix >= 1) state.previous = -1
      }
    }
  }

  _actionFor(id, mode) {
    const prior = this.actions.get(id)
    if (!prior || this.actionModes.get(id) === mode) return prior
    const source = this.sources.get(id), node = this.graph.get(id), time = prior.time
    const clip = mode === 'normal' ? new AnimationClip(source.name, source.duration, source.tracks, source.blendMode) : AnimationUtils.makeClipAdditive(source.clone(), 0, source)
    if (mode !== 'normal') {
      clip.tracks = clip.tracks.filter(t => ['number','vector','color','quaternion'].includes(t.ValueTypeName))
      if (mode === 'subtract') for (const track of clip.tracks) {
        if (track.ValueTypeName === 'quaternion') {
          if (track.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline) throw new Error('Sustracción de cuaterniones cubic spline no soportada')
          const q = new Quaternion()
          for (let i=0;i<track.values.length;i+=4) q.fromArray(track.values,i).invert().toArray(track.values,i)
        } else for (let i=0;i<track.values.length;i++) track.values[i] *= -1
      }
    }
    prior.stop(); this.mixer.uncacheClip(prior.getClip())
    const action = this.mixer.clipAction(clip)
    action.setLoop(node.loop ? LoopRepeat : LoopOnce, node.loop ? Infinity : 1)
    action.clampWhenFinished = true
    action.time = time; action.setEffectiveWeight(0).play()
    this.actions.set(id, action); this.actionModes.set(id, mode)
    return action
  }

  fire(id) {
    const node = this.resolve(id)
    if (this.disposed || node?.kind !== 'oneShot' || !node.inputs[0] || !node.inputs[1]) return false
    let duration = 0
    const restart = (key, speed) => {
      if (!key) return
      const branch = this.graph.get(key)
      const action = this.actions.get(key)
      if (branch.kind === 'timeScale') speed *= blendParameter(branch, this.values)
      if (action && speed !== 0) {
        action.reset()
        action.setLoop(LoopOnce, 1)
        action.time = speed < 0 ? action.getClip().duration : 0
        action.setEffectiveWeight(0).play()
        duration = Math.max(duration, action.getClip().duration / Math.abs(speed))
      }
      for (const input of branch.inputs) restart(input, speed)
    }
    restart(node.inputs[1], 1)
    if (duration <= 0) return false
    this.shots.set(node.id, { time: 0, duration })
    return true
  }

  tick(dt) {
    if (this.disposed) return new Map()
    const delta = Number.isFinite(dt) ? Math.max(0, dt) : 0
    const shots = new Map()
    for (const [id, shot] of this.shots) {
      const { fadeIn, fadeOut } = this.graph.get(id)
      const fadeInWeight = fadeIn ? shot.time / Math.min(shot.duration / 2, fadeIn) : 1
      const fadeOutWeight = fadeOut ? (shot.duration - shot.time) / Math.min(shot.duration / 2, fadeOut) : 1
      shots.set(id, Math.min(1, fadeInWeight, fadeOutWeight))
      shot.time += delta
      if (shot.time >= shot.duration) this.shots.delete(id)
    }
    this._updateStates(delta)
    const active = evaluateBlendTree(this.graph, this.values, shots, this.states, ref => this.getValue(ref))
    for (const node of this.graph.values()) if (node.kind === 'timeSeek') {
      const seek = this.getValue(node.id)
      if (seek >= 0) { this._branchActions(node.inputs[0], action => { action.reset().play(); action.time = Math.min(seek, action.getClip().duration) }); this.values[node.id] = -1 }
    }
    for (const [id, existing] of this.actions) {
      const current = active.get(id)
      const action = current ? this._actionFor(id, current.additive ? current.weight < 0 ? 'subtract' : 'add' : 'normal') : existing
      const speed = current?.speed ?? 0
      if (speed < 0 && action.time === 0) action.time = action.getClip().duration
      action.setEffectiveTimeScale(speed)
      action.setEffectiveWeight(Math.abs(current?.weight ?? 0))
    }
    this.mixer.update(delta)
    return active
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    for (const action of this.actions.values()) { action.stop(); this.mixer.uncacheClip(action.getClip()) }
    this.actions.clear()
    this.shots.clear()
    this.sources.clear(); this.actionModes.clear(); this.states.clear(); this.conditionEvaluators.clear(); this.conditionWitnesses.length = 0
  }
}
