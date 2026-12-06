// @author: ArielByx
// Fecha: 05/12/2026
// Descripcion del archivo: Verifica la ruta reversible y la integración de los atajos editoriales.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createHierarchyNavigation } from '../apps/authoring/editor/hierarchy-navigation.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const keysSource = read('apps/authoring/editor/keys.js').replace(/^import[^\n]*\n/gm, '').replace('export const keysMethods', 'const keysMethods')
const objectsSource = read('apps/authoring/state/objects.js')
const selectionSource = objectsSource.slice(objectsSource.indexOf('export function selectObject('), objectsSource.indexOf('/** Selecciona la escena abierta')).replace('export function', 'function')

function fixture() {
  const nodes = [
    { id: 'root', type: 'node3d', parentId: null }, { id: 'a', type: 'node3d', parentId: 'root' },
    { id: 'a1', type: 'mesh', parentId: 'a' }, { id: 'b', type: 'node3d', parentId: 'root' },
    { id: 'b1', type: 'node3d', parentId: 'b' }, { id: 'leaf', type: 'mesh', parentId: 'b1' },
    { id: 'other', type: 'node', parentId: null }, { id: 'instance', type: 'sceneInstance', parentId: 'a' },
    { id: 'linked', type: 'mesh', parentId: 'instance', sceneInstanceOwner: 'instance' },
    { id: 'ground', type: 'terrain', parentId: null },
  ]
  const store = { project: { id: 'p', activeSceneId: 's', objects: nodes }, selectedId: 'leaf', selectedIds: ['leaf'],
    play: { on: false }, gameView: { on: false }, edit: {}, paint: {}, roadPaint: {}, prefs: { rightTab: 'object' },
    tool: 'select', treeState: { rootOpen: false }, canUndo: false, pendingRevision: 4, ui: { viewTab: 'scene' } }
  const listeners = new Map(), observers = new Set(), calls = []
  const win = { addEventListener(type, fn, capture) { if (type === 'keydown' && !capture) listeners.set(type, fn) }, removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type) } }
  const doc = { addEventListener() {}, removeEventListener() {} }
  const getObject = id => store.project?.objects.find(n => n.id === id)
  // Observador controlado para casos unitarios; Electron verifica la reactividad productiva.
  const watch = (get, callback, options) => {
    assert.equal(options.flush, 'sync')
    const observer = { get, callback, value: get() }; observers.add(observer)
    return () => observers.delete(observer)
  }
  const flush = () => { for (const o of [...observers]) { const value = o.get(); if (value !== o.value) { o.value = value; o.callback(value) } } }
  const selectObject = runInNewContext(selectionSource + '\n;selectObject', { store, getObject })
  const keys = runInNewContext(keysSource + '\n;keysMethods', { store, getObject, selectObject, watch, createHierarchyNavigation, win, doc, releasePropertyFocusOnEscape() {}, isLocalMeshShortcut: () => false })
  const editor = { ...keys, vp: { isFlying: false }, pointer: { inside: true }, _setSnapShiftHeld() {}, setSelection(id, ids) { calls.push([id, ...ids]) }, setActivePiece() {}, setGameView(on) { store.gameView.on = on }, player: { stop() { store.playPreparing = false } } }
  store.editor = editor; editor._bindKeys()
  const select = (id, opts) => { selectObject(id, opts); flush() }
  const press = (opts = {}) => {
    const event = { key: 'Escape', code: 'Escape', shiftKey: true, altKey: false, ctrlKey: false, metaKey: false, defaultPrevented: false, target: { tagName: 'DIV' },
      preventDefault() { this.defaultPrevented = true }, stopPropagation() { this.stopped = true }, ...opts }
    listeners.get('keydown')(event); flush(); return event
  }
  const up = () => press(), down = () => press({ altKey: true })
  return { store, editor, getObject, calls, observers, flush, select, press, up, down, active: () => store.selectedId, dispose: () => editor._keyCleanup() }
}
function scenario(name, body) { test(name, () => { const f = fixture(); try { body(f) } finally { f.dispose(); assert.equal(f.observers.size, 0) } }) }
scenario('Ascenso inmediato, sin saltar niveles', f => { f.up(); assert.equal(f.active(), 'b1'); f.up(); assert.equal(f.active(), 'b'); f.up(); assert.equal(f.active(), 'root') })
scenario('Raíz conserva selección y no entra en otro árbol', f => { f.up(); f.up(); f.up(); const calls = f.calls.length; assert.equal(f.up().defaultPrevented, true); assert.equal(f.active(), 'root'); assert.equal(f.calls.length, calls) })
scenario('Descenso exacto por la rama B, no por la primera rama A', f => { f.up(); f.up(); f.up(); for (const id of ['b', 'b1', 'leaf']) { f.down(); assert.equal(f.active(), id) } f.down(); assert.equal(f.active(), 'leaf') })
scenario('Alternancia conserva la ruta original', f => { f.up(); f.up(); f.down(); assert.equal(f.active(), 'b1'); f.up(); f.up(); f.down(); f.down(); f.down(); assert.equal(f.active(), 'leaf') })
scenario('Descenso sin ascenso anterior no elige hijos arbitrarios', f => { f.select('root'); f.down(); assert.equal(f.active(), 'root') })
scenario('Sin selección, ninguna operación selecciona nodos', f => { f.select(null); f.up(); f.down(); assert.equal(f.active(), null) })
scenario('Selección múltiple: nodo activo determina ascenso y queda una selección', f => { f.select('a1', { additive: true }); f.up(); assert.equal(f.active(), 'a'); assert.deepEqual([...f.store.selectedIds], ['a']) })
scenario('Multiselección en límite no se modifica', f => { f.select('root', { additive: true }); const ids = [...f.store.selectedIds]; f.up(); assert.deepEqual([...f.store.selectedIds], ids) })
scenario('Selección manual diferente invalida la ruta incluso al volver al mismo padre', f => { f.up(); f.select('a1'); f.select('b1'); f.down(); assert.equal(f.active(), 'b1'); assert.equal(f.observers.size, 0) })
scenario('Selección manual del mismo nodo conserva el recorrido', f => { f.up(); f.select('b1'); f.down(); assert.equal(f.active(), 'leaf') })
scenario('Cambio de escena invalida aunque se restaure el ID anterior', f => { f.up(); f.store.project.activeSceneId = 's2'; f.flush(); f.store.project.activeSceneId = 's'; f.flush(); f.down(); assert.equal(f.active(), 'b1') })
scenario('Sustituir proyecto con IDs iguales invalida el recorrido', f => { f.up(); f.store.project = { ...f.store.project }; f.flush(); f.down(); assert.equal(f.active(), 'b1') })
scenario('Cambio del ID de proyecto invalida la ruta aun si el objeto se conserva', f => { f.up(); f.store.project.id = 'p2'; f.flush(); f.down(); assert.equal(f.active(), 'b1') })
scenario('Eliminar un hijo registrado invalida la ruta', f => { f.up(); f.store.project.objects = f.store.project.objects.filter(n => n.id !== 'leaf'); f.flush(); f.down(); assert.equal(f.active(), 'b1') })
scenario('Reparentado de un nodo registrado invalida la ruta', f => { f.up(); f.up(); f.getObject('leaf').parentId = 'a'; f.flush(); f.down(); assert.equal(f.active(), 'b') })
scenario('Restauración incompatible de historial invalida la ruta', f => { f.up(); f.store.project.objects = f.store.project.objects.map(n => n.id === 'leaf' ? { ...n, parentId: 'a' } : { ...n }); f.flush(); f.down(); assert.equal(f.active(), 'b1') })
scenario('Restauración compatible de objetos mantiene la ruta por IDs', f => { f.up(); f.store.project.objects = f.store.project.objects.map(n => ({ ...n })); f.flush(); f.down(); assert.equal(f.active(), 'leaf') })
scenario('Cambiar hermano ajeno al recorrido no lo invalida', f => { f.up(); f.getObject('a1').parentId = 'other'; f.flush(); f.down(); assert.equal(f.active(), 'leaf') })
scenario('Selección de recurso invalida la ruta y no navega un nodo residual', f => { f.up(); f.store.projSel = { kind: 'script', id: 's' }; f.flush(); f.down(); assert.equal(f.active(), 'b1'); f.store.projSel = null; f.flush(); f.down(); assert.equal(f.active(), 'b1') })
scenario('Instancia de escena mantiene atomicidad', f => { f.select('linked'); assert.equal(f.active(), 'instance'); f.up(); assert.equal(f.active(), 'a'); f.down(); assert.equal(f.active(), 'instance'); f.down(); assert.equal(f.active(), 'instance') })
scenario('Terrain conserva su autoridad independiente', f => { f.select('ground'); f.up(); f.down(); assert.equal(f.active(), 'ground'); assert.equal(f.store.terrainSel, true) })
scenario('Escape simple conserva la deselección', f => { f.up(); f.press({ shiftKey: false }); assert.equal(f.active(), null); assert.equal(f.observers.size, 0) })
scenario('Escape simple conserva la cancelación de herramienta', f => { f.store.tool = 'place'; f.press({ shiftKey: false }); assert.equal(f.store.tool, 'select'); assert.equal(f.active(), 'leaf') })
scenario('Repetición automática no avanza varios niveles', f => { f.press({ repeat: true }); assert.equal(f.active(), 'leaf'); f.up(); f.press({ repeat: true }); assert.equal(f.active(), 'b1') })
scenario('Composición y campos editables no consumen la navegación', f => { for (const opts of [{ isComposing: true }, { target: { tagName: 'INPUT' } }, { target: { tagName: 'TEXTAREA' } }, { target: { tagName: 'DIV', isContentEditable: true } }]) { f.press(opts); assert.equal(f.active(), 'leaf') } })
scenario('Ctrl o Cmd añadidos no activan la navegación', f => { f.press({ ctrlKey: true }); f.press({ metaKey: true }); assert.equal(f.active(), 'leaf') })
scenario('Menús, modales, paleta y bloqueo respetan sus prioridades', f => { for (const key of ['menu', 'addModal', 'modal', 'palette', 'locked']) { f.store[key] = true; f.up(); assert.equal(f.active(), 'leaf'); f.store[key] = false } })
scenario('Edit Mesh, vuelo y reproducción no activan la navegación', f => { f.editor.edit = { onKey: () => false }; f.up(); assert.equal(f.active(), 'leaf'); f.editor.edit = null; f.editor.vp.isFlying = true; f.up(); assert.equal(f.active(), 'leaf'); f.editor.vp.isFlying = false; f.store.play.on = true; f.editor.editObserverControls = true; f.up(); assert.equal(f.active(), 'leaf') })
scenario('Navegar revela la raíz editorial y no altera datos ni historial', f => { const before = JSON.stringify(f.store.project); f.up(); f.down(); assert.equal(JSON.stringify(f.store.project), before); assert.equal(f.store.pendingRevision, 4); assert.equal(f.store.canUndo, false); assert.equal(f.store.treeState.rootOpen, true); assert.deepEqual(f.calls.at(-1), ['leaf', 'leaf']) })
scenario('Comando y atajo comparten la misma instancia de recorrido', f => { assert.equal(f.editor.navigateHierarchy('up'), true); f.flush(); f.down(); assert.equal(f.active(), 'leaf'); assert.match(read('apps/authoring/commands.js'), /edit\.hierarchyUp[^\n]*navigateHierarchy\?\.\('up'\)/); assert.match(read('apps/authoring/commands.js'), /edit\.hierarchyDown[^\n]*navigateHierarchy\?\.\('down'\)/) })
scenario('Liberar el editor retira el observador y el atajo', f => { f.up(); assert.equal(f.observers.size, 1); f.dispose(); assert.equal(f.observers.size, 0); assert.equal(f.editor._hierarchyNavigation, null) })
test('Jerarquía no intercepta Escape modificado por su filtro y documenta los comandos existentes', () => {
  assert.match(read('apps/editor/ui/components/SceneTree.vue'), /e\.key === 'Escape' && !e\.shiftKey && filter\.value/)
  assert.match(read('apps/editor/ui/components/ShortcutsModal.vue'), /\['edit\.hierarchyUp', 'edit\.hierarchyDown'\]\.map/)
})
