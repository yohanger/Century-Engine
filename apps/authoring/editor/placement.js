// Colocar nodos, arrastrar recursos a la vista
import * as THREE from 'three'
import { getDef, makeObject } from '../../../engine/runtime/nodes/index.js'
import { polyOf } from '../../../engine/runtime/nodes/mesh.js'
import { store, editorSettings, getObject, addObject, worldMatrix, addTargetParent, instantiatePrefab, instantiateScene } from '../store.js'
import { baseName } from '../project.js'

export const placementMethods = {
  // =================== colocar nodos ===================
  _placeTemplate() {
    const { type, kind, modelId, props, name } = store.place
    const t = makeObject(type, kind, { id: '__ghost__', modelId })
    if (props) t.props = { ...t.props, ...props }
    if (name) t.name = name
    if (type === 'model') {
      const m = store.project.models.find((x) => x.id === modelId)
      t.name = m ? m.name.replace(/\.[^.]+$/, '') : 'Modelo'
    }
    return t
  },

  _ensureGhost() {
    const sig = JSON.stringify(store.place)
    if (this.ghost && this._ghostSig === sig) return
    this._clearGhost()
    const t = this._placeTemplate()
    t.opacity = 0.55
    this._ghostObj = t
    this.ghost = getDef(t.type).build(t, this._ctx())
    getDef(t.type).update(this.ghost, t)
    this.ghost.traverse((c) => { c.raycast = () => {} })
    if (this.ghost.userData.light) this.ghost.userData.light.visible = false
    this.vp.overlay.add(this.ghost)
    this._ghostSig = sig
  },

  _clearGhost() {
    if (this.ghost) { this.vp.overlay.remove(this.ghost); this.ghost.userData.disposeNature?.(); this.ghost = null }
  },

  _placement(hit, t) {
    const s = editorSettings()
    let { x, y, z } = hit.point
    // En espacio libre, el pivote queda donde apunta el visor; el ajuste de apoyo no corresponde.
    if (hit.free) return [x, y, z]
    if (s.snap) { x = Math.round(x / s.gridSize) * s.gridSize; z = Math.round(z / s.gridSize) * s.gridSize }
    const h = t.scale[1]
    switch (t.type) {
      case 'primitive': y += t.kind === 'plane' ? 0.05 : h / 2; break
      case 'subtract': case 'meshSubtract': case 'trigger': case 'postvolume': case 'navigation': case 'event': y += h / 2; break
      case 'mesh': y -= polyOf(t).bounds().min[1] * t.scale[1]; break
      case 'light': y += t.kind === 'directional' ? 6 : 3; break
      case 'camera': y += 1.7; break
      case 'road': y = hit.point.y; break
    }
    if (!hit.onObject && this.terrains.length) y = Math.max(y, this.heightAt(x, z) + (y - hit.point.y))
    return [x, y, z]
  },

  _moveGhost() {
    this._ensureGhost()
    const hit = this._surfaceHit()
    if (!hit) { this.ghost.visible = false; return }
    this.ghost.visible = true
    this._ghostObj.position = this._placement(hit, this._ghostObj)
    getDef(this._ghostObj.type).update(this.ghost, this._ghostObj)
    if (this.ghost.userData.light) this.ghost.userData.light.visible = false
    store.cursor = { x: hit.point.x, y: hit.point.y, z: hit.point.z }
  },

  _placeHere(keep) {
    const hit = this._surfaceHit()
    if (!hit) return
    const t = this._placeTemplate()
    const world = this._placement(hit, t)
    // si hay un grupo seleccionado, el nodo nuevo nace dentro de él (como en Godot)
    const sel = getObject(store.selectedId)
    const parentId = sel && sel.type === 'group' ? sel.id : null
    if (parentId) {
      const p = new THREE.Vector3(...world).applyMatrix4(worldMatrix(parentId).invert())
      t.position = p.toArray().map((v) => +v.toFixed(4))
    } else t.position = world
    delete t.id
    addObject({ ...t, name: t.name || undefined }, { select: true, parentId })
    if (!keep) store.tool = 'select'
  },

  // =================== añadir desde menús (Shift+A) y arrastrar y soltar ===================
  /** Punto de la escena bajo el puntero (o el centro del viewport si el puntero está fuera). */
  pickPlacePoint() {
    const r = this.dom.getBoundingClientRect()
    const c = this.pointer.inside ? this.lastClient : null
    const inside = c && c.x >= r.left && c.x <= r.right && c.y >= r.top && c.y <= r.bottom
    if (inside) { if (!this._setRay({ clientX: c.x, clientY: c.y })) return null }
    else { this.pointer.x = r.width / 2; this.pointer.y = r.height / 2; if (!this._ray()) return null }
    return this._surfaceHit()
  },

  /** Dirección derecha de la vista, sin componente vertical ni dependencia de su posición. */
  lateralDirection() {
    const camera = this.vp.camera
    if (!camera) throw new Error('No hay cámara editorial para determinar el lado de colocación')
    camera.updateWorldMatrix(true, false)
    const m = camera.matrixWorld.elements
    let x = m[0], z = m[2]
    if (Math.hypot(x, z) < 1e-6) { x = m[10]; z = -m[8] }
    const length = Math.hypot(x, z)
    if (!Number.isFinite(length) || length < 1e-6) throw new Error('Dirección lateral de cámara inválida')
    return [x / length, 0, z / length]
  },

  /** Límites mundiales de la geometría materializada; excluye representación editorial. */
  operationBounds(roots) {
    const bounds = new THREE.Box3(), part = new THREE.Box3()
    for (const id of roots) {
      const root = this.nodes.get(id)
      if (!root) continue
      root.updateWorldMatrix(true, true)
      const stack = [root], excluded = new Set()
      while (stack.length) {
        const node = stack.pop(), data = node.userData || {}
        if (excluded.has(node) || data.helper || data.pickProxy || data.editorSelectionHighlight) continue
        for (const gizmo of data.editorGizmos || []) excluded.add(gizmo)
        if (data.editorOnlyVisual) excluded.add(data.editorOnlyVisual)
        if (node.isMesh && node.geometry) {
          const source = node.isInstancedMesh || node.isSkinnedMesh ? node : node.geometry
          if (!source.boundingBox || node.isSkinnedMesh || node.isInstancedMesh) source.computeBoundingBox?.()
          if (source.boundingBox && !source.boundingBox.isEmpty()) {
            part.copy(source.boundingBox).applyMatrix4(node.matrixWorld)
            if ([...part.min.toArray(), ...part.max.toArray()].every(Number.isFinite)) bounds.union(part)
          }
        }
        for (const child of node.children) stack.push(child)
      }
    }
    return bounds.isEmpty() ? null : { min: bounds.min.toArray(), max: bounds.max.toArray() }
  },

  /** Desplazamiento común: ancla las raíces a la referencia y separa los intervalos proyectados. */
  lateralPlacement(sourceCenter, sourceBounds, referenceCenter, referenceBounds) {
    const direction = this.lateralDirection()
    const delta = referenceCenter.map((v, i) => v - sourceCenter[i])
    const dot = point => point.reduce((sum, v, i) => sum + v * direction[i], 0)
    const valid = b => b && [b.min, b.max].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) && b.min.every((v, i) => v <= b.max[i])
    let distance = 2
    if (valid(sourceBounds) && valid(referenceBounds)) {
      const min = dot(sourceBounds.min.map((v, i) => direction[i] >= 0 ? v : sourceBounds.max[i]))
      const max = dot(referenceBounds.max.map((v, i) => direction[i] >= 0 ? v : referenceBounds.min[i]))
      distance = max - min - dot(delta) + 0.10
    }
    const result = delta.map((v, i) => v + direction[i] * distance)
    if (!result.every(Number.isFinite)) throw new Error('Colocación lateral inválida')
    return result
  },

  /** Crea en el origen local del padre o coloca explícitamente en el punto mundial señalado. */
  addAt(spot, spec, { parentId = null, label, localOrigin = false } = {}) {
    const atParentOrigin = localOrigin && parentId != null
    if (!atParentOrigin && !spot) return null
    const t = makeObject(spec.type, spec.kind, { id: '__new__', modelId: spec.modelId })
    if (spec.props) Object.assign(t.props, spec.props)
    if (spec.name) t.name = spec.name
    if (spec.type === 'model') {
      const m = store.project.models.find((x) => x.id === spec.modelId)
      t.name = m ? baseName(m.name) : 'Modelo'
    }
    if (atParentOrigin) {
      // Sin posición explícita, addObject inicializa el hijo en el espacio local.
      delete t.position
    } else {
      const world = this._placement(spot, t)
      if (parentId) {
        const p = new THREE.Vector3(...world).applyMatrix4(worldMatrix(parentId).invert())
        t.position = p.toArray().map((v) => +v.toFixed(4))
      } else t.position = world
    }
    delete t.id
    store.tool = 'select'
    const node = addObject({ ...t, name: t.name || undefined }, { select: true, parentId, label })
    if (node?.type === 'mesh' && spec.kind === 'vertex') this.enterEdit(node.id)
    return node
  },

  /** Suelta una imagen del panel Proyecto (o del sistema) sobre el viewport: crea un Sprite 3D con ella. */
  dropImage(assetId, clientX, clientY) {
    const a = store.project.assets.find((x) => x.id === assetId)
    if (!a) return null
    if (clientX != null && !this._setRay({ clientX, clientY })) return null
    const spot = clientX != null ? this._surfaceHit() : this.pickPlacePoint()
    if (!spot) return null
    return this.addAt(spot, { type: 'sprite3d', kind: 'sprite3d', props: { image: assetId }, name: baseName(a.name) }, { parentId: addTargetParent(), label: 'Añadir sprite' })
  },

  /** Suelta un prefab del panel Proyecto sobre el viewport. */
  dropPrefab(prefabId, clientX, clientY) {
    if (clientX != null && !this._setRay({ clientX, clientY })) return null
    const spot = clientX != null ? this._surfaceHit() : this.pickPlacePoint()
    if (!spot) return
    const s = editorSettings()
    let { x, y, z } = spot.point
    if (s.snap) { x = Math.round(x / s.gridSize) * s.gridSize; z = Math.round(z / s.gridSize) * s.gridSize }
    if (!spot.free && !spot.onObject && this.terrains.length) y = Math.max(y, this.heightAt(x, z))
    store.tool = 'select'
    return instantiatePrefab(prefabId, { parentId: addTargetParent(), position: [x, y, z] })
  },

  /** La escena se coloca con su origen en el punto señalado. */
  dropScene(id, clientX, clientY) {
    if (clientX != null && !this._setRay({ clientX, clientY })) return null
    const spot = clientX != null ? this._surfaceHit() : this.pickPlacePoint()
    return this.placeScene(id, spot)
  },

  placeScene(id, spot, parentId = addTargetParent()) {
    if (!spot) return
    const root = makeObject('sceneInstance', 'sceneInstance')
    return instantiateScene(id, { parentId, position: this._placement(spot, root) }).then(instance => {
      if (instance) store.tool = 'select'
      return instance
    })
  },

  /** Suelta un modelo del panel Proyecto sobre el viewport. */
  dropModel(modelId, clientX, clientY) {
    if (!this._setRay({ clientX, clientY })) return null
    const hit = this._surfaceHit()
    if (!hit) return
    this.addAt(hit, { type: 'model', kind: 'model', modelId }, { parentId: addTargetParent() })
  },
}
