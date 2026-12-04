// «Jugar» dentro del editor: lo que el editor guarda, esconde y restaura al entrar y salir. El Runtime (events/play.js) no sabe de
// selección, herramientas ni cuadrícula: solo llama a estos ganchos si el host le da una sesión (`new PlayMode(ed, session)`).
import { store, saveNow, persistEditorWorkspace, preparePlayWorldPersistence, resumePlayWorldPersistence } from '../store.js'
import { PlayWorld, copyWorldData } from './play-world.js'
import { prepareEditorSceneInstances } from '../state/scene-instances.js'

export class EditorPlaySession {
  constructor(editor) { this.ed = editor; this.saved = null; this.world = null; this.restoredScene = false }
  /** Antes de jugar: cierra edición y pintura; guarda selección, cámara, herramienta y luces; deja la selección vacía (como Unity). */
  async begin() {
    this.restoredScene = false
    persistEditorWorkspace()
    const ed = this.ed
    ed.cancelEditorPointer?.('play-transition')
    ed.setGameView(false)
    ed.vp._stopContinuousNavigation?.(true)
    ed.stopCameraPilot?.()
    ed.exitEditMode?.({ silent: true })
    if (ed.paint) await ed.exitPaint() // lo pintado se guarda antes de jugar
    // Las escenas fuente se leen desde la base de datos al entrar en su radio de precarga.
    if (ed.streamingPreview?.pending.has(store.project?.id) && !(await saveNow({ thumb: false }))) {
      throw new Error('No se pudieron guardar las escenas vinculadas antes de iniciar Play')
    }
    try { await preparePlayWorldPersistence() } catch (error) { resumePlayWorldPersistence(); throw error }
    const view = ed.vp.saveEditorView() // IMPORTANTE: antes de salir de ortográfica
    const sel = { id: store.selectedId, ids: [...store.selectedIds], scene: store.sceneSel, terrain: store.terrainSel }
    const editorProject = store.project
    try {
      this.saved = { view, viewOptions: copyWorldData(store.view), tool: store.tool, sceneId: editorProject.activeSceneId, sel,
        pieces: copyWorldData(store.pieces), activePieceId: store.activePieceId, tree: copyWorldData(store.treeState),
        projectSelection: copyWorldData(store.projSel), folder: store.projFolder, gizmo: store.gizmo, space: store.space,
        canUndo: store.canUndo, canRedo: store.canRedo, editorSnap: copyWorldData(store.editorSnap),
        chunkSelection: copyWorldData(store.chunkSelection), roadPoint: copyWorldData(store.roadPoint) }
      const world = this.world = new PlayWorld(editorProject, ed.serializeTerrain())
      store.playPreparing = true
      world.playResources = await ed.preparePlayResources(world.project)
      Object.assign(world.project, await prepareEditorSceneInstances(world.project, world.project, world.project.activeSceneId))
      world.mountStarted = true
      await ed.loadScene({ terrain: copyWorldData(world.editorTerrain), settings: world.project.settings }, () => {
        store.project = world.project
        store.view = copyWorldData(this.saved.viewOptions)
        store.canUndo = store.canRedo = false
        store.selectedIds = []; store.selectedId = null; store.sceneSel = store.terrainSel = false
        ed.enterPlayScene(world.playResources, saved => { world.editorScene = saved })
      }, world.project.id, 'enter-play')
      ed.syncAll(); ed.syncEnvironment()
      store.playPreparing = false
    } catch (error) {
      const errors = [error]
      try { await this.restoreWorld() } catch (restoreError) { errors.push(restoreError) }
      try { this.end() } catch (endError) { errors.push(endError) }
      if (errors.length > 1) throw new AggregateError(errors, 'No se pudo iniciar Play ni restaurar el mundo editorial', { cause: error })
      throw error
    }
  }
  /** ¿Se ven las luces de los objetos? (opción «Luces» de la vista). */
  get lightsShown() { return true }
  /** Esconde lo del editor que no es del juego (superposición, cuadrícula, anillos, órbita) y enciende las luces. */
  showPlayView() {
    const ed = this.ed, vp = ed.vp
    vp.pipeline.look.setEditorOutline([], false)
    vp.overlay.visible = vp.grid.visible = vp.controls.enabled = false
    if (ed.ringOuter) ed.ringOuter.visible = ed.ringInner.visible = false
    ed.applyView()
  }
  /** Descarta la copia de ejecución y vuelve a montar la escena de autoría sin escribirla. */
  async restoreWorld() {
    const world = this.world, s = this.saved
    if (!world) return
    const errors = []
    const restoreData = () => {
      store.project = world.editorProject
      if (s) {
        store.view = s.viewOptions
        store.treeState = s.tree
        store.projSel = s.projectSelection; store.projFolder = s.folder
        store.gizmo = s.gizmo; store.space = s.space
        store.pieces = s.pieces; store.activePieceId = s.activePieceId
        store.canUndo = s.canUndo; store.canRedo = s.canRedo
        store.editorSnap = s.editorSnap; store.chunkSelection = s.chunkSelection; store.roadPoint = s.roadPoint
      }
    }
    try {
      if (!world.editorScene) {
        restoreData()
        world.playResources?.close()
        this.restoredScene = true
      } else {
        await this.ed.loadScene({ terrain: world.editorTerrain, settings: world.editorProject.settings }, () => {
          restoreData()
          const scene = world.editorScene
          try { this.ed.exitPlayScene(scene) }
          finally { if (this.ed.resources === scene.resources) { world.editorScene = null; this.restoredScene = true } }
        }, world.editorProject.id, 'exit-play')
        if (s?.activePieceId) this.ed.setActivePiece(s.activePieceId)
        this.ed.syncEnvironment()
        await this.ed.prepareSceneFrame()
      }
    } catch (error) { errors.push(error) } finally {
      restoreData()
      try {
        if (world.editorScene) {
          const scene = world.editorScene
          try { this.ed.exitPlayScene(scene) }
          finally { if (this.ed.resources === scene.resources) { world.editorScene = null; this.restoredScene = true } }
        } else world.playResources?.close()
      } catch (error) { errors.push(error) } finally { world.close(); this.world = null }
    }
    if (errors.length) throw new AggregateError(errors, 'No se pudo restaurar completamente el mundo editorial')
  }
  /** Al detener, con la cámara del visor ya devuelta al editor: restaura vista, herramienta, luces y selección. */
  end() {
    const ed = this.ed, vp = ed.vp, s = this.saved
    try {
      vp.overlay.visible = vp.controls.enabled = true
      if (s) {
        vp.restoreEditorView(s.view)
        store.tool = s.tool
      }
      ed.applyView()
      if (!this.restoredScene) ed.syncAll()
      this._restoreSelection(s?.sel || { id: store.selectedId, ids: [...store.selectedIds], scene: store.sceneSel, terrain: store.terrainSel })
      ed.streamingPreview?.refresh()
    } finally {
      this.saved = null
      this.restoredScene = false
      store.playPreparing = false
      resumePlayWorldPersistence()
    }
  }
  /** Vuelve a seleccionar lo que había antes de Jugar (solo los nodos que siguen existiendo en la escena). */
  _restoreSelection(sel) {
    const exists = new Set((store.project?.objects || []).map((o) => o.id))
    const ids = (sel?.ids || []).filter((id) => exists.has(id))
    if (ids.length) {
      store.selectedIds = ids; store.selectedId = exists.has(sel.id) ? sel.id : ids.at(-1)
      store.sceneSel = false
      store.terrainSel = ids.length === 1 && store.project.objects.some(o => o.id === store.selectedId && o.type === 'terrain')
      if (store.terrainSel) {
        store.activePieceId = store.selectedId
        this.ed.setActivePiece(store.selectedId)
        this.ed.setSelection(null, [])
        this.ed._syncTerrainGizmo()
      } else this.ed.setSelection(store.selectedId, store.selectedIds)
      return
    }
    // Compatibilidad con selecciones Terrain anteriores, que no rellenaban selectedId.
    const oldTerrainId = sel?.terrain && exists.has(store.activePieceId) ? store.activePieceId : null
    store.selectedIds = oldTerrainId ? [oldTerrainId] : []
    store.selectedId = oldTerrainId
    store.sceneSel = !!sel?.scene && !oldTerrainId
    store.terrainSel = !!oldTerrainId
    this.ed.setSelection(null, [])
    if (oldTerrainId) { this.ed.setActivePiece(oldTerrainId); this.ed._syncTerrainGizmo() }
  }
}
