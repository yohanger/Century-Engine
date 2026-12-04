<!-- @author: ArielByx
Fecha: 03/12/2026
Descripcion del archivo: Autoría recursiva de grupos y condiciones tipadas de AnimationTree. -->
<script setup>
import { computed, ref } from 'vue'
import { BLEND_LOGIC, BLEND_PARAMETER_TYPES, BLEND_PROJECTIONS, blendConditionOperators, blendConditionProjections, blendParameterDefault, defaultBlendCondition, isBlendVector } from '../../../../engine/runtime/anim/blend-tree.js'
import AnimationValueField from './AnimationValueField.vue'
const props = defineProps({ group: Object, path: Array, parameters: Array, sceneNodes: Array, trace: Object, writable: Boolean, search: String, destinations: Array, canAdd: Boolean, canGroup: Boolean, hasClipboard: Boolean })
const emit = defineEmits(['action'])
const collapsed = ref(false)
const root = computed(() => !props.path.length)
const pathKey = path => 'root' + (path.length ? '.' + path.join('.') : '')
const spec = condition => props.parameters.find(p => p.id === condition.condition)
const type = condition => spec(condition)?.type || 'number'
const choices = condition => props.parameters.filter(p => p.id === condition.condition || `${p.path} ${p.type} ${BLEND_PARAMETER_TYPES[p.type]}`.toLowerCase().includes(props.search.toLowerCase()))
const groupItem = item => Array.isArray(item.conditions)
const operator = c => c.operator || '>'
const projection = c => c.projection || 'vector'
const valueType = c => isBlendVector(type(c)) && projection(c) !== 'vector' ? 'number' : type(c)
const action = (path, name, value) => emit('action', path, name, value)
const childPath = i => [...props.path, i]
const status = path => props.trace?.[pathKey(path)]
function replaceParameter(path, condition, id) {
  const next = props.parameters.find(p => p.id === id)
  if (next) action(path, 'replace', { ...defaultBlendCondition(next), ...(condition.negated ? { negated:true } : {}) })
}
function replaceProjection(path, condition, value) {
  action(path, 'replace', { ...defaultBlendCondition(spec(condition), value), ...(condition.negated ? { negated:true } : {}) })
}
function destinationsFor(path) {
  const key = path.join('.')
  const parent = path.slice(0,-1).join('.')
  return props.destinations.filter(d => d.path.join('.') !== parent && d.path.join('.') !== key && !d.path.join('.').startsWith(key + '.'))
}
</script>
<template>
  <section class="condition-group" :class="{'condition-root':root}">
    <header class="condition-heading">
      <button v-if="!root" type="button" :aria-label="collapsed?'Expandir grupo':'Plegar grupo'" @click="collapsed=!collapsed">{{ collapsed?'▸':'▾' }}</button>
      <strong>{{ root?'Condiciones':'Grupo' }}</strong>
      <span v-if="status(path)!==undefined" class="condition-result" :class="{pass:status(path)}">{{ status(path)?'True':'False' }}</span>
      <select :value="group.logic" :disabled="!writable" aria-label="Operador lógico" @change="action(path,'patch',{logic:$event.target.value})">
        <option v-for="logic in BLEND_LOGIC" :key="logic" :value="logic">{{ logic }}</option>
      </select>
      <button v-if="!root" type="button" title="Eliminar grupo" aria-label="Eliminar grupo" :disabled="!writable" @click="action(path,'remove')">×</button>
    </header>
    <label class="condition-negation"><input type="checkbox" :checked="!!group.negated" :disabled="!writable" @change="action(path,'patch',{negated:$event.target.checked})"> NOT · Negar {{ root?'expresión':'grupo' }}</label>
    <div v-if="!collapsed" class="condition-children">
      <p v-if="!group.conditions.length" class="condition-hint">{{ root?'Transición manual · sin condiciones':'Grupo vacío · no activa la transición' }}</p>
      <template v-for="(item,i) in group.conditions" :key="i">
        <div v-if="i" class="condition-join"><span>{{ group.logic }}</span></div>
        <AnimationConditionGroup v-if="groupItem(item)" :group="item" :path="childPath(i)" :parameters="parameters" :scene-nodes="sceneNodes" :trace="trace" :writable="writable" :search="search" :destinations="destinations" :can-add="canAdd" :can-group="canGroup" :has-clipboard="hasClipboard" @action="(path,name,value)=>action(path,name,value)" />
        <div v-else class="condition-leaf">
          <div class="condition-parameter">
            <select :value="item.condition" :disabled="!writable" aria-label="Parámetro de condición" @change="replaceParameter(childPath(i),item,$event.target.value)">
              <option v-if="!spec(item)" :value="item.condition" disabled>Parámetro ausente: {{ item.condition }}</option>
              <option v-for="p in choices(item)" :key="p.id" :value="p.id">{{ p.path }} · {{ BLEND_PARAMETER_TYPES[p.type] }}</option>
            </select>
            <span v-if="status(childPath(i))!==undefined" class="condition-result" :class="{pass:status(childPath(i))}">{{ status(childPath(i))?'✓':'×' }}</span>
            <button type="button" title="Eliminar condición" aria-label="Eliminar condición" :disabled="!writable" @click="action(childPath(i),'remove')">×</button>
          </div>
          <label v-if="isBlendVector(type(item))" class="condition-projection">Evaluar <select :value="projection(item)" :disabled="!writable" aria-label="Proyección vectorial" @change="replaceProjection(childPath(i),item,$event.target.value)"><option v-for="key in blendConditionProjections(type(item))" :key="key" :value="key">{{ BLEND_PROJECTIONS[key] }}</option></select></label>
          <div class="condition-value">
            <select :value="operator(item)" :disabled="!writable" aria-label="Comparación" @change="action(childPath(i),'patch',{operator:$event.target.value})"><option v-for="op in blendConditionOperators(type(item),projection(item))" :key="op" :value="op">{{ op }}</option></select>
            <span v-if="type(item)==='trigger'">Activado</span>
            <select v-else-if="type(item)==='bool'" :value="String(item.threshold)" :disabled="!writable" aria-label="Valor booleano" @change="action(childPath(i),'patch',{threshold:$event.target.value==='true'})"><option value="true">True</option><option value="false">False</option></select>
            <AnimationValueField v-else :type="valueType(item)" :value="item.threshold ?? blendParameterDefault(valueType(item))" :nodes="sceneNodes" label="Valor de condición" :disabled="!writable" @change="action(childPath(i),'patch',{threshold:$event})" />
          </div>
          <label class="condition-negation"><input type="checkbox" :checked="!!item.negated" :disabled="!writable" @change="action(childPath(i),'patch',{negated:$event.target.checked})"> NOT</label>
        </div>
        <div class="condition-actions" v-if="writable">
          <button type="button" title="Subir" :disabled="i===0" @click="action(childPath(i),'reorder',-1)">↑</button><button type="button" title="Bajar" :disabled="i===group.conditions.length-1" @click="action(childPath(i),'reorder',1)">↓</button>
          <button type="button" title="Copiar" @click="action(childPath(i),'copy')">Copiar</button><button type="button" title="Duplicar" @click="action(childPath(i),'duplicate')">Duplicar</button>
          <select v-if="destinationsFor(childPath(i)).length" value="" aria-label="Mover a grupo" @change="action(childPath(i),'move',JSON.parse($event.target.value));$event.target.value=''">
            <option value="" disabled>Mover a…</option><option v-for="d in destinationsFor(childPath(i))" :key="d.path.join('.')" :value="JSON.stringify(d.path)">{{ d.label }}</option>
          </select>
        </div>
      </template>
      <div class="condition-add">
        <button type="button" :disabled="!writable||!canAdd||!parameters.length" @click="action(path,'add')">+ Condición</button>
        <button type="button" :disabled="!writable||!canGroup||path.length>=8" @click="action(path,'group')">+ Grupo</button>
        <button v-if="hasClipboard" type="button" :disabled="!writable" @click="action(path,'paste')">Pegar</button>
      </div>
    </div>
  </section>
</template>
<style scoped>
.condition-group { display:grid; gap:5px; min-width:0; padding:5px; background:var(--g-850); border:1px solid var(--hair); border-radius:4px; }
.condition-root { background:transparent; border:0; padding:0; }
.condition-heading,.condition-parameter,.condition-value,.condition-projection,.condition-actions,.condition-add { display:flex; align-items:center; gap:4px; min-width:0; }
.condition-heading strong { flex:1; min-width:0; }
.condition-heading select { flex:0 0 75px; width:75px; }
.condition-children,.condition-leaf { display:grid; gap:5px; min-width:0; }
.condition-leaf { background:var(--g-900); border:1px solid var(--hair); padding:5px; border-radius:4px; }
.condition-parameter select,.condition-projection select { flex:1; width:0; min-width:0; }
.condition-value > select:first-child { flex:0 0 48px; width:48px; }
.condition-value > :not(:first-child) { flex:1; min-width:0; }
.condition-negation { display:flex!important; align-items:center; gap:4px; font-size:11px; color:var(--text-2); }
.condition-join { display:flex; align-items:center; gap:5px; color:var(--text-3); font-size:10px; }
.condition-join::before,.condition-join::after { content:''; height:1px; background:var(--hair); flex:1; }
.condition-result { font-size:11px; color:#df9292; }.condition-result.pass { color:#82c59a; }
.condition-actions { flex-wrap:wrap; margin-bottom:4px; }.condition-actions select { flex:1; min-width:65px; }
.condition-actions button,.condition-add button,.condition-heading button,.condition-parameter button { padding:2px 5px; font-size:11px; }
.condition-add { flex-wrap:wrap; }.condition-add button { flex:1; white-space:nowrap; }
.condition-hint { font-size:11px; color:var(--text-3); margin:3px 0; }
</style>
