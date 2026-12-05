// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Comprueba identidad, fabricación y proyección editorial del catálogo nativo.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { allDefs, makeObject } from '../engine/runtime/nodes/index.js'
import { shiftANodeCatalog, groupCatalogItems } from '../apps/authoring/add-menu-catalog.js'
import { addMenuTree, searchAddNodes } from '../apps/editor/ui/components/add-menu-model.js'
const before=JSON.parse(readFileSync(new URL('../docs/qa/NODE-CATALOG-S01-G001/catalog-before.json',import.meta.url),'utf8'))
const changes={skyMap:'Ambiente',sphereReflectionCapture:'Reflexiones',boxReflectionCapture:'Reflexiones',mesh:'Herramientas de modelado'}
const defs=allDefs()
test('El registro conserva los 41 tipos anteriores e incorpora AnimationTree',()=>assert.deepEqual(defs.map(d=>d.type).sort(),[...before.map(d=>d.type),'animationtree'].sort()))
for(const prev of before)test(`${prev.type}: identidad, categoría y fábrica de datos`,()=>{
 const def=defs.find(d=>d.type===prev.type)
 assert.equal(def.category,changes[prev.type]??prev.category)
 assert.equal(def.label,prev.type==='mesh'?'Mesh':prev.label);assert.equal(def.icon,prev.icon)
 assert.equal(def.creatable!==false,prev.type==='primitive'?false:prev.creatable)
 assert.deepEqual(Object.keys(def.kinds??{}),prev.type==='mesh'?[]:prev.kinds)
 assert.equal(def.subcategory,prev.type==='lightmassImportanceVolume'?'Bake':undefined)
 for(const kind of prev.kinds.length?prev.kinds:[prev.type]){
  const obj=makeObject(prev.type,kind)
  assert.equal(obj.type,prev.type);assert.equal(obj.kind,({subtract:'box',meshSubtract:'mesh'}[prev.type]??kind))
  assert.ok(!Object.hasOwn(obj,'category')&&!Object.hasOwn(obj,'subcategory'))
  assert.equal(JSON.parse(JSON.stringify(obj)).type,prev.type)
 }
})
test('Proyección compartida de categorías, variantes y submenú Bake',()=>{
 const items=shiftANodeCatalog(defs).map(i=>({...i,run:()=>i}))
 const tree=addMenuTree([...groupCatalogItems(items)].map(([label,children])=>({label,children})))
 for(const [type,category] of Object.entries({animationtree:'Animación',skyMap:'Ambiente',sphereReflectionCapture:'Reflexiones',boxReflectionCapture:'Reflexiones',skyLight:'Iluminación',lightmassImportanceVolume:'Iluminación › Bake'})){
  const item=items.find(i=>i.type===type); assert.ok(item,type)
  assert.ok(searchAddNodes(tree,item.label).some(r=>r.type===type&&r.group===category),type)
 }
 assert.equal(items.filter(i=>i.type==='mesh'&&i.label==='Mesh').length,1)
 assert.ok(!items.some(i=>i.type==='primitive'))
 assert.ok(!items.some(i=>['atmovolume','sceneInstance','model','spawn'].includes(i.type)))
})
