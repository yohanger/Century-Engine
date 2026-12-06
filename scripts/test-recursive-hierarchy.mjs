// @author: ArielByx
// Fecha: 06/12/2026
// Descripcion del archivo: Verifica la actualización colectiva del árbol y el destino del menú contextual.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { EditorWorkspaceState, setWorkspaceTreeOpen, normalizeSceneWorkspace } from '../apps/authoring/state/editor-workspace.js'

const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const tree = read('apps/authoring/state/tree.js')
const commands = read('apps/authoring/commands.js')
const ui = read('apps/editor/ui/components/SceneTree.vue')
const querySource = tree.slice(tree.indexOf('let objIndex'), tree.indexOf('export function isDescendant')).replace(/^export /gm, '')
const menuSource = commands.slice(commands.indexOf('export function hierarchyExpansionMenu('), commands.indexOf('function moveToGroupMenu()')).replace(/^export /gm, '')
const uiSource = ui.slice(ui.indexOf('const childMap = computed'), ui.indexOf('const total = computed'))
const contextSource = ui.slice(ui.indexOf('function onContext(e, row)'), ui.indexOf('function openAdd(e)'))
const node = (id, parentId=null, extra={}) => ({ id, parentId, name:id, type:'node3d', open:true, ...extra })
const plain = value => JSON.parse(JSON.stringify(value))

function fixture(nodes=[node('root'),node('a','root'),node('aa','a'),node('leaf','aa'),node('b','root'),node('bl','b'),node('other'),node('otherChild','other')]) {
  let open = {root:false,a:true,aa:false,b:true,other:false}, publishes=0, callbacks=0
  const treeState={get open(){return open},set open(value){open=value;publishes++},rootOpen:true,scroll:13}
  const store={project:{id:'p',activeSceneId:'s',objects:nodes,scenes:[]},treeState,selectedId:'root',selectedIds:['root','other'],pendingRevision:3,canUndo:false,unsavedChanges:false,play:{on:false},locked:false}
  const filter={value:''}, selection=[]
  // El primer computed es childMap; cachearlo reproduce la lectura reactiva dentro de una evaluación.
  let firstComputed=true, cachedObjects, cachedLength, cachedMap
  const computed=fn=>{if(!firstComputed)return {get value(){return fn()}};firstComputed=false;return {get value(){const nodes=store.project.objects;if(nodes!==cachedObjects||nodes.length!==cachedLength){cachedObjects=nodes;cachedLength=nodes.length;cachedMap=fn()}return cachedMap}}}
  const ctx={store,filter,toRaw:v=>v,computed,treeNodeOpen:o=>Object.hasOwn(store.treeState.open,o.id)?store.treeState.open[o.id]:!!o.open,
    setTreeNodeOpen:(n,v)=>setWorkspaceTreeOpen(store,n,v),selectObject:id=>{store.selectedId=id;store.selectedIds=[id];selection.push(id)}, selectPiece:id=>selection.push(id),terrainMenu:()=>[],nodeMenu:()=>[],canParentInstance:()=>true,openLinkedSource:()=>{},openInstancePicker:()=>{}}
  const api=runInNewContext(querySource+'\n'+menuSource+'\n'+uiSource+'\n'+contextSource+'\n;({getObject,descendantsOf,hierarchyExpansionMenu,onContext,rows,descCount})',ctx)
  const items=id=>api.hierarchyExpansionMenu(id,()=>{callbacks++;filter.value=''})
  const action=(id,expand)=>items(id)[expand?0:1].run()
  const rows=()=>Array.from(api.rows.value,r=>r.o.id)
  return {store,filter,items,action,rows,api,selection,get publishes(){return publishes},get callbacks(){return callbacks}}
}
function scenario(name, body){test(name,()=>body(fixture()))}
scenario('Expande todas las ramas, incluidas las ocultas; no escribe hojas ni otros árboles',f=>{assert.equal(f.action('root',true),true);assert.deepEqual(plain(f.store.treeState.open),{root:true,a:true,aa:true,b:true,other:false});assert.deepEqual(f.rows(),['root','a','aa','leaf','b','bl','other']);assert.equal(f.publishes,1)})
scenario('Colapsa todas las ramas con estados internos mixtos',f=>{f.action('root',false);assert.deepEqual(plain(f.store.treeState.open),{root:false,a:false,aa:false,b:false,other:false});assert.deepEqual(f.rows(),['root','other']);assert.equal(f.publishes,1)})
scenario('Reabrir únicamente la raíz mantiene plegadas sus ramas internas',f=>{f.action('root',false);setWorkspaceTreeOpen(f.store,f.api.getObject('root'),true);assert.deepEqual(f.rows(),['root','a','b','other'])})
scenario('Idempotencia no reemplaza el mapa ni vuelve a publicar',f=>{f.action('root',false);const old=f.store.treeState.open;assert.equal(f.action('root',false),true);assert.equal(f.publishes,1);assert.equal(f.store.treeState.open,old)})
scenario('Destino de menú no se deriva de selección múltiple',f=>{f.action('a',true);assert.deepEqual(f.store.selectedIds,['root','other']);assert.equal(f.store.selectedId,'root');assert.equal(f.store.treeState.open.root,false);assert.equal(f.store.treeState.open.aa,true);assert.equal(f.store.treeState.open.other,false)})
scenario('Hoja y destino inexistente deshabilitados y no publican',f=>{for(const id of ['leaf','missing']){const items=f.items(id);assert.ok(items.every(i=>i.disabled));assert.equal(items[0].run(),false)}assert.equal(f.publishes,0);assert.equal(f.callbacks,0)})
scenario('Nodo bloqueado conserva el acceso visual',f=>{f.api.getObject('root').locked=true;assert.equal(f.action('root',true),true);assert.equal(f.api.getObject('root').locked,true)})
scenario('Menú obsoleto por cambio de escena no modifica mapa',f=>{const old=f.items('root')[0];f.store.project.activeSceneId='s2';assert.equal(old.run(),false);assert.equal(f.publishes,0)})
scenario('Menú obsoleto tras ida y vuelta de escena se invalida por Workspace',f=>{const old=f.items('root')[0];f.store.treeState={open:{}};assert.equal(old.run(),false);assert.deepEqual(f.store.treeState.open,{})})
scenario('Menú obsoleto por cambio de proyecto no modifica mapa',f=>{const old=f.items('root')[0];f.store.project={...f.store.project};assert.equal(old.run(),false);assert.equal(f.publishes,0)})
scenario('Destino borrado o reemplazado no se modifica',f=>{const old=f.items('root')[0];f.store.project.objects=f.store.project.objects.filter(o=>o.id!=='root');assert.equal(old.run(),false);f.store.project.objects.push(node('root'));assert.equal(old.run(),false);assert.equal(f.publishes,0)})
scenario('Los descendientes se consultan nuevamente al ejecutar',f=>{const old=f.items('root')[0];f.store.project.objects.push(node('new','a'),node('newLeaf','new'));assert.equal(old.run(),true);assert.equal(f.store.treeState.open.new,true);assert.equal(Object.hasOwn(f.store.treeState.open,'newLeaf'),false)})
scenario('Destino que pierde todos sus hijos no limpia filtro ni publica',f=>{const old=f.items('a')[0];f.store.project.objects=f.store.project.objects.filter(o=>o.id!=='aa'&&o.id!=='leaf');f.filter.value='a';assert.equal(old.run(),false);assert.equal(f.filter.value,'a');assert.equal(f.publishes,0)})
scenario('Filtro se limpia después de operación válida, también idempotente',f=>{f.filter.value='leaf';assert.deepEqual(f.rows(),['root','a','aa','leaf']);f.action('root',false);assert.equal(f.filter.value,'');assert.deepEqual(f.rows(),['root','other']);f.filter.value='leaf';f.action('root',false);assert.equal(f.filter.value,'');assert.equal(f.publishes,1)})
scenario('Menú normal conserva multiselección previa y usa el nodo clicado',f=>{f.api.onContext({clientX:0,clientY:0},{o:f.api.getObject('root')});assert.equal(f.store.menu.items.find(i=>i.label==='Expandir árbol').run(),true);assert.deepEqual(f.store.selectedIds,['root','other']);assert.deepEqual(f.selection,[])})
scenario('Menú vinculado conserva selección atómica y permite plegado visual interno',f=>{const root=f.api.getObject('root');root.type='sceneInstance';for(const id of ['a','aa','leaf','b','bl']){const n=f.api.getObject(id);n.sceneInstanceOwner='root';n.sceneSourceSceneId='source'}f.store.project.scenes=[{id:'source'}];f.api.onContext({clientX:0,clientY:0},{o:f.api.getObject('a')});assert.deepEqual(f.store.selectedIds,['root']);const before=JSON.stringify(f.store.project.objects);assert.equal(f.store.menu.items.find(i=>i.label==='Colapsar árbol').run(),true);assert.equal(f.store.treeState.open.a,false);assert.equal(f.store.treeState.open.aa,false);assert.equal(JSON.stringify(f.store.project.objects),before)})
scenario('Menú de terreno mantiene opciones deshabilitadas al reconstruirse',f=>{f.store.project.objects.push(node('terrain',null,{type:'terrain'}));f.api.onContext({clientX:0,clientY:0},{o:f.api.getObject('terrain')});assert.ok(f.store.menu.rebuild().filter(i=>i.label?.endsWith('árbol')).every(i=>i.disabled))})
scenario('Operaciones no mutan proyecto, selección, historial, scroll ni raíz editorial',f=>{const before=JSON.stringify(f.store.project);f.action('root',false);f.action('root',true);assert.equal(JSON.stringify(f.store.project),before);assert.deepEqual(f.store.selectedIds,['root','other']);assert.equal(f.store.pendingRevision,3);assert.equal(f.store.canUndo,false);assert.equal(f.store.unsavedChanges,false);assert.equal(f.store.treeState.scroll,13);assert.equal(f.store.treeState.rootOpen,true)})
scenario('Workspace serializa pliegues por escena, incluida una nueva instancia del almacenamiento',f=>{const map=new Map(), storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};f.action('root',false);const a=normalizeSceneWorkspace({tree:f.store.treeState});f.action('root',true);const b=normalizeSceneWorkspace({tree:f.store.treeState});new EditorWorkspaceState(storage).write('p',{scenes:{a,b}});const saved=new EditorWorkspaceState(storage).read('p');assert.equal(saved.scenes.a.tree.open.aa,false);assert.equal(saved.scenes.b.tree.open.aa,true);assert.equal(saved.scenes.a.tree.open.other,false);assert.equal(saved.scenes.a.tree.scroll,13)})
scenario('Orden de descendientes DFS se conserva',f=>{assert.deepEqual(Array.from(f.api.descendantsOf('root'),o=>o.id),['a','aa','leaf','b','bl'])})
test('Árbol de 15,000 niveles: recorrido, filtro, conteo y expansión sin recursión de pila',()=>{const n=15000,nodes=Array.from({length:n},(_,i)=>node('n'+i,i?'n'+(i-1):null));const f=fixture(nodes);f.filter.value='n14999';assert.equal(f.rows().length,n);assert.equal(f.api.descCount('n0'),n-1);assert.equal(f.action('n0',false),true);assert.equal(f.rows().length,1);assert.equal(f.action('n0',true),true);assert.equal(f.rows().length,n);assert.equal(Object.hasOwn(f.store.treeState.open,'n14999'),false);assert.equal(f.publishes,2)})
test('Árbol ancho de 20,000 ramas: una publicación por operación y sin entradas de hojas',()=>{const nodes=[node('root')];for(let i=0;i<20000;i++)nodes.push(node('p'+i,'root'),node('l'+i,'p'+i));const f=fixture(nodes);f.action('root',false);assert.equal(Object.keys(f.store.treeState.open).filter(k=>k.startsWith('p')).length,20000);assert.equal(f.publishes,1);assert.equal(f.rows().length,1);f.action('root',true);assert.equal(f.rows().length,40001);assert.equal(f.publishes,2)})
test('Setter individual existente y nulo; claves especiales no alteran prototipo',()=>{const state={treeState:{open:{}}};assert.equal(setWorkspaceTreeOpen(state,null,true),false);assert.equal(setWorkspaceTreeOpen(state,{id:'__proto__'},false),true);assert.equal(Object.getPrototypeOf(state.treeState.open),Object.prototype);assert.equal(Object.hasOwn(state.treeState.open,'__proto__'),true);assert.equal(state.treeState.open['__proto__'],false)})
