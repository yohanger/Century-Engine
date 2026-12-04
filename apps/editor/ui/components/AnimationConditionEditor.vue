<!-- @author: ArielByx
Fecha: 03/12/2026
Descripcion del archivo: Transacciones editoriales de expresiones lógicas de transición. -->
<script setup>
import { computed, ref } from 'vue'
import { BLEND_CONDITION_LIMITS, blendExpressionHasDuplicates, defaultBlendCondition, formatBlendExpression, validateBlendExpression } from '../../../../engine/runtime/anim/blend-tree.js'
import AnimationConditionGroup from './AnimationConditionGroup.vue'
const props = defineProps({ expression: Object, parameters: Array, sceneNodes: Array, trace: Object, writable: Boolean, canCreateParameter: Boolean })
const emit = defineEmits(['change','create-parameter'])
const search=ref(''), clipboard=ref(null), error=ref('')
const clone = value => JSON.parse(JSON.stringify(value))
const get = (root,path) => path.reduce((node,index)=>node.conditions[index],root)
const locations = computed(()=>{
  const out=[]
  function visit(item,path) { if (!Array.isArray(item.conditions)) return; out.push({path,label:path.length?'Grupo '+path.map(i=>i+1).join('.'):'Raíz'});item.conditions.forEach((child,i)=>visit(child,[...path,i])) }
  visit(props.expression,[]);return out
})
function counts(root) {
  let leaves=0,groups=0,depth=0
  function visit(item,d) { if(Array.isArray(item.conditions)){depth=Math.max(depth,d);groups++;item.conditions.forEach(child=>visit(child,d+1))}else leaves++ }
  visit(root,0);return {leaves,groups,depth}
}
const budget=computed(()=>counts(props.expression))
const duplicate=computed(()=>blendExpressionHasDuplicates(props.expression))
const valid=computed(()=>validateBlendExpression(props.expression,props.parameters))
const expressionText=computed(()=>formatBlendExpression(props.expression,id=>props.parameters.find(p=>p.id===id)?.path||id))
function action(path,name,value) {
  if(!props.writable)return
  const root=clone(props.expression),item=get(root,path),parent=path.length?get(root,path.slice(0,-1)):null,index=path.at(-1)
  error.value=''
  if(name==='copy'){clipboard.value=clone(item);return}
  if(name==='patch')Object.assign(item,value)
  else if(name==='replace')parent.conditions[index]=value
  else if(name==='remove')parent.conditions.splice(index,1)
  else if(name==='reorder'){const to=index+value;if(to>=0&&to<parent.conditions.length)[parent.conditions[index],parent.conditions[to]]=[parent.conditions[to],parent.conditions[index]]}
  else if(name==='move'){const target=get(root,value);if(target!==item&&target!==parent){parent.conditions.splice(index,1);target.conditions.push(item)}}
  else if(name==='duplicate')parent.conditions.splice(index+1,0,clone(item))
  else if(name==='paste'&&clipboard.value)item.conditions.push(clone(clipboard.value))
  else if(name==='group')item.conditions.push({logic:'AND',conditions:[]})
  else if(name==='add'){
    const options=props.parameters.map(p=>defaultBlendCondition(p));const next=options.find(c=>!item.conditions.some(e=>e.condition===c.condition))||options[0]
    if(next)item.conditions.push(next)
  }
  const size=counts(root)
  if(size.leaves>BLEND_CONDITION_LIMITS.leaves||size.groups>BLEND_CONDITION_LIMITS.groups||size.depth>BLEND_CONDITION_LIMITS.depth){error.value='Límite estructural de la expresión alcanzado.';return}
  emit('change',root)
}
</script>
<template>
  <div class="typed-condition-editor" data-graph-wheel="native" @wheel.stop>
    <div class="condition-tools"><input v-model="search" type="search" placeholder="Buscar parámetro…" aria-label="Buscar parámetro de condición"><button type="button" :disabled="!writable||!canCreateParameter" title="Crear parámetro" @click="$emit('create-parameter')">+</button></div>
    <AnimationConditionGroup :group="expression" :path="[]" :parameters="parameters" :scene-nodes="sceneNodes" :trace="trace" :writable="writable" :search="search" :destinations="locations" :can-add="budget.leaves<BLEND_CONDITION_LIMITS.leaves" :can-group="budget.groups<BLEND_CONDITION_LIMITS.groups" :has-clipboard="!!clipboard" @action="action" />
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="duplicate" class="condition-warning">Condiciones duplicadas. Revisa el grupo antes de activar la transición.</p>
    <p v-else-if="expression.conditions.length&&!valid" class="condition-warning">Expresión incompleta o incompatible.</p>
    <div v-if="expression.conditions.length" class="condition-expression"><small>Expresión resultante</small><code>{{ expressionText }}</code></div>
  </div>
</template>
<style scoped>
.typed-condition-editor { display:grid; gap:6px; min-width:0; }.condition-tools {display:flex;gap:4px;align-items:center;}.condition-tools input {flex:1;min-width:0;}.condition-tools button { flex:0 0 auto; }.condition-warning,[role=alert] { font-size:11px;color:var(--amber,#d5ad62);margin:0; }.condition-expression {display:grid;gap:4px;padding:5px;background:var(--g-950);border:1px solid var(--hair);border-radius:4px;}.condition-expression small{color:var(--text-3);}.condition-expression code{font-size:11px;overflow-wrap:anywhere;white-space:normal;}
</style>
