// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Propiedad y ciclo de vida de las cachés de recursos mutables de un contexto de escena.

// La identidad es global, pero el propietario y la liberación pertenecen al contexto.
const owners = new WeakMap()
let nextOwner = 0

export function modelResources(root, excluded = new Set(), ownNode = false) {
  const resources = new Set()
  const add = value => { if (value && !excluded.has(value) && typeof value.dispose === 'function') resources.add(value) }
  const seenUniforms = new WeakSet()
  const texture = (value, deep = false) => {
    if (!value || typeof value !== 'object') return
    if (value.isTexture || value.isWebGLRenderTarget) { add(value); return }
    if (seenUniforms.has(value)) return
    if (!Array.isArray(value) && (!deep || Object.getPrototypeOf(value) !== Object.prototype)) return
    seenUniforms.add(value)
    for (const item of Object.values(value)) texture(item, deep)
  }
  const visit = node => {
    add(node.geometry)
    texture(node.background)
    texture(node.environment)
    add(node.skeleton)
    if (node.isInstancedMesh) add(node)
    add(node.shadow?.map)
    add(node.shadow?.mapPass)
    for (const mat of [...(Array.isArray(node.material) ? node.material : [node.material]), node.customDepthMaterial, node.customDistanceMaterial]) {
      if (!mat) continue
      add(mat)
      add(mat.userData?.rt?.depthMat)
      add(mat.userData?.rt?.distMat)
      for (const value of Object.values(mat)) texture(value)
      for (const uniforms of [mat.uniforms, mat.userData?.rt?.uniforms]) {
        for (const uniform of Object.values(uniforms || {})) texture(uniform?.value, true)
      }
    }
  }
  if (ownNode) {
    const stack = [root]
    while (stack.length) {
      const node = stack.pop()
      if (node !== root && node._lfNodeOwner) continue
      visit(node)
      for (const child of node.children || []) stack.push(child)
    }
  } else root.traverse(visit)
  return resources
}

export class SceneResources {
  constructor(label = 'SceneResources') {
    this.ownerId = Symbol(`${label}:${++nextOwner}`)
    this.models = new Map()
    this.modelClips = new Map()
    this.modelBaseClips = new Map()
    this.captures = []
    this.maps = new Map()
    this.mapLoading = new Map()
    this.mapFailed = new Map()
    this.roadTextures = new Map()
    this.roadLoading = new Map()
    this.roadFailed = new Set()
    this.sprites = new Map()
    this.spriteLoading = new Map()
    this.spriteFailed = new Set()
    this.units = new Map()
    this.stairs = new Map()
    this.nature = new Map()
    this.geometries = new Set()
    this.textures = new Map()
    this.closed = false
    this._lifecycle = new AbortController()
    this.states = new Map()
    this.nodeResources = new Map()
    this.references = new Map()
    this.cached = new Set()
    this.disposed = new WeakSet()
    this.observers = new Map()
    this.scriptOwned = new Set()
    this.scriptRoots = new Set()
    this.scriptListeners = new Map()
  }

  get signal() { return this._lifecycle.signal }

  texture(key, create) {
    if (this.closed) throw new Error('Contexto de recursos cerrado')
    if (!this.textures.has(key)) {
      const value = create()
      if (value) { this.textures.set(key, value); this.retainCached(value) }
      return value
    }
    return this.textures.get(key)
  }

  trackGeometry(geometry) {
    if (this.closed) throw new Error('Contexto de recursos cerrado')
    this.geometries.add(geometry)
    this.retainCached(geometry)
    return geometry
  }

  state(key, create, release) {
    if (this.closed) throw new Error('Contexto de recursos cerrado')
    if (!this.states.has(key)) this.states.set(key, { value: create(), release })
    return this.states.get(key).value
  }

  assertOwner(resource, root = null) {
    const owner = owners.get(resource)
    if (!owner || owner === this.ownerId) return
    const node = root?._lfNodeOwner
    const type = resource.type || resource.constructor?.name || 'Resource'
    const identity = resource.uuid ?? resource.id ?? resource.name ?? 'sin identidad pública'
    const detail = { nodeId: node?.id ?? root?.userData?.id ?? null, nodeType: node?.type ?? null,
      nodeName: node?.name ?? root?.name ?? null, resourceType: type, resourceId: identity,
      owner: owner.description, requestedOwner: this.ownerId.description }
    const error = new Error(`Recurso mutable de otro contexto de escena: ${type} ${identity}; nodo ${detail.nodeType ?? '?'} ${detail.nodeId ?? '?'}; ${detail.owner} → ${detail.requestedOwner}`)
    error.resourceOwnership = detail
    throw error
  }

  observe(resource) {
    this.assertOwner(resource)
    owners.set(resource, this.ownerId)
    if (this.observers.has(resource) || !resource.addEventListener) return
    const listener = () => { this.disposed.add(resource) }
    resource.addEventListener('dispose', listener)
    this.observers.set(resource, listener)
  }

  retainCached(resource) {
    if (!resource) return
    this.observe(resource)
    this.cached.add(resource)
  }

  /** Los recursos creados fuera del árbol necesitan una autoridad explícita de vida útil. */
  ownScriptResource(resource) {
    if (this.closed) throw new Error('Contexto de recursos cerrado')
    if (!resource || typeof resource.dispose !== 'function') throw new TypeError('Se requiere un recurso con dispose()')
    this.observe(resource)
    // La retención explícita puede sobrevivir al desmontaje del nodo que lo usaba.
    this.scriptOwned.add(resource)
    return resource
  }

  _captureScriptTree(root) {
    for (const resource of modelResources(root)) {
      this.assertOwner(resource)
      if (!this.cached.has(resource) && !this.references.has(resource)) this.ownScriptResource(resource)
    }
  }

  exposeScriptTree(root) {
    if (this.closed) throw new Error('Contexto de recursos cerrado')
    if (!root?.traverse) throw new TypeError('Se requiere un árbol Object3D')
    if (this.scriptRoots.has(root)) return root
    this._captureScriptTree(root)
    this.scriptRoots.add(root)
    this._watchScriptTree(root)
    return root
  }

  _watchScriptTree(root) {
    root.traverse(node => {
      if (this.scriptListeners.has(node) || !node.addEventListener) return
      const added = ({ child }) => {
        if (this.closed || !child) return
        this._captureScriptTree(child)
        this._watchScriptTree(child)
      }
      const removed = ({ child }) => {
        if (this.closed || !child) return
        this._captureScriptTree(child)
        // Capturar antes de olvidar el subárbol; sus recursos separados conservan propietario.
      }
      node.addEventListener('childadded', added)
      node.addEventListener('childremoved', removed)
      this.scriptListeners.set(node, { added, removed })
    })
  }

  captureScriptResources() {
    if (this.closed) return
    // Solo se recorren árboles que se entregaron a scripting, no todos los nodos de cada nivel.
    const mounted = new Set()
    for (const root of this.scriptRoots) {
      let covered = false
      for (let p = root.parent; p; p = p.parent) if (this.scriptRoots.has(p)) { covered = true; break }
      if (!covered) {
        this._captureScriptTree(root)
        root.traverse(node => mounted.add(node))
      }
      if (!root.parent && !root.isScene) this.scriptRoots.delete(root)
    }
    for (const [node, { added, removed }] of this.scriptListeners) {
      if (mounted.has(node)) continue
      node.removeEventListener('childadded', added)
      node.removeEventListener('childremoved', removed)
      this.scriptListeners.delete(node)
    }
  }

  releaseScriptResource(resource, roots = []) {
    if (this.closed) throw new Error('Contexto de recursos cerrado')
    this.assertOwner(resource)
    if (!this.scriptOwned.has(resource)) throw new Error('El recurso no pertenece a scripting')
    if (this.cached.has(resource) || this.references.has(resource) || [...roots, ...this.scriptRoots].some(root => root && modelResources(root).has(resource)))
      throw new Error('El recurso sigue en uso por el contexto')
    this.scriptOwned.delete(resource)
    this.releaseResource(resource)
    return true
  }

  closeScriptResources() {
    if (this.closed) return
    const errors = []
    try { this.captureScriptResources() } catch (error) { errors.push(error) }
    for (const [node, { added, removed }] of this.scriptListeners) {
      node.removeEventListener('childadded', added)
      node.removeEventListener('childremoved', removed)
    }
    this.scriptListeners.clear()
    this.scriptRoots.clear()
    for (const resource of this.scriptOwned) {
      if (this.cached.has(resource) || this.references.has(resource)) continue
      try { this.releaseResource(resource) } catch (error) { errors.push(error) }
    }
    this.scriptOwned.clear()
    if (errors.length) throw new AggregateError(errors, 'No se pudieron liberar los recursos de scripting')
  }

  releaseResource(resource) {
    this.assertOwner(resource)
    const observer = this.observers.get(resource)
    try {
      if (!this.disposed.has(resource)) resource.dispose()
    } finally {
      this.disposed.add(resource)
      if (observer) resource.removeEventListener('dispose', observer)
      this.observers.delete(resource)
    }
  }

  // La caché del contexto mantiene los recursos compartidos; las instancias retienen solo los que utilizan.
  captureNode(root) {
    if (this.closed) throw new Error('Contexto de recursos cerrado')
    const before = this.nodeResources.get(root) || new Set()
    const after = modelResources(root, new Set(), true)
    for (const resource of after) this.assertOwner(resource, root)
    this.nodeResources.set(root, after)
    for (const resource of after) if (!before.has(resource)) {
      this.observe(resource)
      this.references.set(resource, (this.references.get(resource) || 0) + 1)
    }
    for (const resource of before) if (!after.has(resource)) this.dropReference(resource)
  }

  /** Un nodo rechazado no puede adoptar ni liberar recursos de otro mundo. */
  discardUnpublishedNode(root) {
    const resources = modelResources(root, new Set(), true)
    const errors = []
    try { this.releaseNode(root) } catch (error) { errors.push(error) }
    for (const resource of resources) {
      const owner = owners.get(resource)
      if ((owner && owner !== this.ownerId) || this.cached.has(resource) || this.references.has(resource) || this.scriptOwned.has(resource) || this.disposed.has(resource)) continue
      try { this.observe(resource); this.releaseResource(resource) } catch (error) { errors.push(error) }
    }
    if (errors.length) throw new AggregateError(errors, 'No se pudieron liberar los recursos del nodo no publicado')
  }

  dropReference(resource) {
    const count = (this.references.get(resource) || 1) - 1
    if (count > 0) this.references.set(resource, count)
    else {
      this.references.delete(resource)
      if (!this.cached.has(resource) && !this.scriptOwned.has(resource)) this.releaseResource(resource)
    }
  }

  releaseNode(root) {
    const resources = this.nodeResources.get(root)
    if (!resources) return
    this.nodeResources.delete(root)
    const errors = []
    for (const resource of resources) {
      try { this.dropReference(resource) } catch (error) { errors.push(error) }
    }
    if (errors.length) throw new AggregateError(errors, 'No se pudieron liberar todos los recursos del nodo')
  }

  forgetCached(resource) {
    this.cached.delete(resource)
    if (!this.references.has(resource) && !this.scriptOwned.has(resource)) this.releaseResource(resource)
  }

  close() {
    if (this.closed) return false
    this._lifecycle.abort(new DOMException('Preparación de escena cancelada: contexto cerrado', 'AbortError'))
    const errors = []
    try { this.closeScriptResources() } catch (error) { errors.push(error) }
    this.closed = true
    const owned = new Set([...this.cached, ...this.references.keys(), ...this.maps.values(), ...this.roadTextures.values(), ...this.sprites.values(), ...this.textures.values(), ...this.geometries])
    for (const model of this.models.values()) for (const resource of modelResources(model)) owned.add(resource)
    // Invalidar las solicitudes antes de liberar las instancias; una respuesta tardía no puede publicar en otro mundo.
    const states = [...this.states.values()]
    for (const value of [this.models, this.modelClips, this.modelBaseClips, this.maps, this.mapLoading, this.mapFailed, this.roadTextures, this.roadLoading, this.roadFailed, this.sprites, this.spriteLoading, this.spriteFailed, this.units, this.stairs, this.nature, this.geometries, this.textures, this.states, this.nodeResources, this.references, this.cached]) value.clear()
    this.captures = []
    for (const resource of owned) {
      try { this.releaseResource(resource) } catch (error) { errors.push(error) }
    }
    for (const { value, release } of states) {
      try { release?.(value) } catch (error) { errors.push(error) }
    }
    this.observers.clear()
    if (errors.length) throw new AggregateError(errors, 'No se pudieron liberar todos los recursos de escena')
    return true
  }
}
