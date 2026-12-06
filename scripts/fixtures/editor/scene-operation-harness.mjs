// @author: ArielByx
// Fecha: 05/12/2026
// Descripcion del archivo: Fixture aislada de operaciones de escena y registro de historial con dependencias editoriales controladas.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { make, fromPrimitive, fromCarved, MESH_KINDS } from '../../../engine/runtime/mesh/generators.js'
import { PolyMesh } from '../../../engine/runtime/mesh/polymesh.js'
import { validateNodeTree, nodeAncestors } from '../../../engine/runtime/nodes/hierarchy.js'
import { isNodeType } from '../../../engine/runtime/nodes/registry.js'
import { isTriMeshSource, remapTriMeshSourceIds } from '../../../engine/runtime/physics/trimesh-source.js'
import { remapMeshSubtractSourceIds, shouldAlignMeshSubtractToParent } from '../../../engine/runtime/mesh/mesh-subtract-source.js'
import { finiteTuple, strictJson } from '../../../engine/runtime/numeric-integrity.js'
import { meshDataOf, linkMesh, unlinkMesh, writeMesh, meshConsumers } from '../../../engine/runtime/mesh/shared-mesh.js'
import { validateSignalConnections, remapSignalConnections } from '../../../engine/project/schema/prefab.js'
import { authoredSceneTree } from '../../../engine/runtime/scene/instance-tree.js'

const read = p => readFileSync(new URL('../../../' + p, import.meta.url), 'utf8')
const load = (p, expression, context) => runInNewContext(read(p).replace(/^import[^\n]*\n/gm, '').replace(/\bexport\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/g, '') + '\n;(' + expression + ')', context, {filename:p})
const clone = value => JSON.parse(JSON.stringify(value))
const noop = () => {}
let next = 0
export const mesh = (id, extra = {}) => ({ id, name:id, kind:'cube', type:'mesh', parentId:null, position:[0,0,0], rotation:[0,0,0], scale:[1,1,1], color:'#ffffff',materialId:'mat_1',props:{mesh:make('cube').toJSON()},...extra })

// Esta fixture solo representa traslaciones: las bases rotadas, escaladas y los límites
// de geometría se verifican por separado en el Editor real, no mediante matrices simuladas.
function translationMatrix(xyz = [0,0,0], singular = false) {
  const m = { elements:[1,0,0,0,0,1,0,0,0,0,1,0,...xyz,1], determinant:()=>singular?0:1,
    toArray(){return [...this.elements]}, clone(){return translationMatrix(this.elements.slice(12,15),singular)},
    invert(){for(let i=12;i<15;i++)this.elements[i] = -this.elements[i];return this},
    fromArray(v){this.elements=[...v];return this} }
  return m
}

export function fixture(objects=[mesh('a')], selected=['a']) {
  const logs=[]
  const store={project:{id:'proj1',objects:clone(objects),meshes:[],signalConnections:[],environment:{},terrain:{enabled:false,layers:[],foliage:[]},materials:[],profiles:[],gameManagers:[]},selectedIds:[...selected],selectedId:selected.at(-1)??null,play:{on:false},locked:false,treeState:{open:{}},disk:{state:'saved'},saveState:'saved',pendingRevision:0}
  const getObject=id=>store.project.objects.find(o=>o.id===id)||null
  const childrenOf=id=>store.project.objects.filter(o=>o.parentId===id)
  const descendantsOf=id=>childrenOf(id).flatMap(c=>[c,...descendantsOf(c.id)])
  const selectionRoots=()=>{const ids=new Set(store.selectedIds);return store.selectedIds.filter(id=>!nodeAncestors(getObject,id).slice(1).some(n=>ids.has(n.id)))}
  const worldMatrix=id=>{
    const chain=nodeAncestors(getObject,id), xyz=[0,0,0]
    for(const node of chain)for(let i=0;i<3;i++)xyz[i]+=node.position?.[i]??0
    return translationMatrix(xyz,chain.some(n=>['node3d','sceneInstance'].includes(n.type)&&n.scale?.includes(0)))
  }
  const placement=load('apps/authoring/editor/placement.js','placementMethods',{})
  const editor={...placement,edit:null,vp:{camera:{matrixWorld:{elements:[0,0,-1,0,0,1,0,0,1,0,0,0,0,0,0,1]},updateWorldMatrix:noop}},operationBounds:()=>null,
    syncObject(id){logs.push(['sync',id])},removeObject(id){logs.push(['remove',id])},syncAll(){logs.push(['syncAll'])},setSelection(id,ids){logs.push(['selection',id,[...ids]])},nodes:new Map()}
  store.editor=editor
  const methods=load('apps/authoring/editor/meshedit.js','mesheditMethods',{store,getObject,fromPrimitive,fromCarved,MESH_KINDS,toast:noop,polyOf:()=>null,THREE:{},writeMesh,meshConsumers})
  editor._convertToMesh=obj=>methods._convertToMesh.call(editor,obj)
  const select=(...ids)=>{store.selectedIds=ids;store.selectedId=ids.at(-1)??null}
  const ops=load('apps/authoring/state/objects.js','{linkedDuplicateSelected,makeMeshIndependent,duplicateSelected,copySelected,pasteSelected,canPasteSelected,removeObject,removeSelected,canRemoveObjects,updateObject}', {
    store,getObject,childrenOf,descendantsOf,selectionRoots,worldMatrix,validateNodeTree,isNodeType,getDef:type=>({base:type==='node'?'Node':'Node3D'}),isTriMeshSource,remapTriMeshSourceIds,remapMeshSubtractSourceIds,shouldAlignMeshSubtractToParent,
    validateSignalConnections,remapSignalConnections,finiteTuple,uid:(prefix='n')=>prefix+(++next),linkMesh,unlinkMesh,meshDataOf,writeMesh,meshConsumers,
    commit:label=>logs.push(['commit',label]),toast:message=>logs.push(['toast',message]),setLocalFromWorld:()=>{throw Error('La fixture de traslaciones no admite cambio de base')},
    setTreeNodeOpen:(o,open)=>{if(o)store.treeState.open={...store.treeState.open,[o.id]:open}},hooks:{},Map,Set,Array,Object,Number,JSON
  })
  return {store,logs,getObject,select,worldMatrix,...ops,editor}
}

export function polyFixture(o,resources) {
  const source=read('engine/runtime/nodes/mesh.js')
  const body=source.slice(source.indexOf('const cache = new Map()'),source.indexOf('export function geometryOf'))
  return runInNewContext(body.replace(/^export /gm,'')+'\n;({polyOf,clearPolyCache})',{PolyMesh,meshDataOf,PBR_ENV:{meshes:resources},Map}).polyOf(o)
}

export function histFixture(project){
  const editor={snapshotTerrain:()=>({layers:[],foliage:[]}),restoreTerrain:noop,syncAll:noop,syncEnvironment:noop,setSelection:noop,applyView:noop,restoreEdit:noop,afterUndo:noop}
  const store={project,editor,selectedIds:[],selectedId:null,disk:{state:'saved'},saveState:'saved',pendingRevision:0}
  const hist=load('apps/authoring/state/history.js','{resetHistory,commit,undo,redo}',{store,toRaw:v=>v,authoredSceneTree,strictJson,activePlayWorld:()=>null,debounce:()=>noop,nextNativeRevision:()=>`revision-${++next}`,textureImportKey:()=>'',validateNodeTree,Map,Set,Object,JSON})
  return {store,hist}
}
