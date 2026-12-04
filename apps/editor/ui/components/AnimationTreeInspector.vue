<!-- @author: ArielByx
Fecha: 02/12/2026
Descripcion del archivo: Selección de la geometría de AnimationTree. -->
<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { blendTreeIds, mainBlendTreeId } from '../../../../engine/runtime/anim/blend-tree.js'
import { store, updateObject } from '../../../authoring/store.js'
import { MESH_KINDS } from '../../../../engine/runtime/mesh/generators.js'
import mesh from '../../../../engine/runtime/nodes/mesh.js'
import { allEntries } from '../../../authoring/project.js'
import { hasAssetDrag, resolveAssetDrop } from '../../../authoring/editor/asset-drop.js'
import Icon from './Icon.vue'
import NodePicker from './NodePicker.vue'
import ResourceDropSlot from './ResourceDropSlot.vue'
import { setNodeBlendTrees, openBlendTree, blendTreeEditor } from '../../../authoring/state/blend-trees.js'

const props = defineProps({ obj: { type: Object, required: true } })
const options = computed(() => (store.project?.models || [])
  .map(item => ({ id: item.id, label: item.name, detail: item.folder, icon: 'model' })))
const blendTrees = computed(() => store.project?.blendTrees || [])
const blendOptions = computed(() => blendTrees.value.map(item => ({
  id: item.id, label: item.name.replace(/\.blendtree$/i, ''), detail: item.folder, icon: 'network',
})))
const blendIds = computed(() => blendTrees.value.map(item => item.id))
const assigned = computed(() => blendTreeIds(props.obj))
const main = computed(() => mainBlendTreeId(props.obj) || '')
const available = computed(() => blendOptions.value.filter(item => !assigned.value.includes(item.id)))
const active = ref('')
const runtimeHandle = () => {
  const player = store.editor?.player
  return player?.on ? player._animationTreeHandle(player._animationTreeEntry(props.obj.id)) : undefined
}
let frame = 0
function refreshActive() {
  const player = store.editor?.player
  const entry = player?.on && player._treeCandidates?.get(props.obj.id)
  if (player?.on) active.value = entry?.active && entry.player ? entry.activeBlendTreeId || '' : ''
  else active.value = blendTreeEditor.value?.nodeId === props.obj.id && assigned.value.includes(blendTreeEditor.value.id) ? blendTreeEditor.value.id : ''
  if (store.play.on) frame = requestAnimationFrame(refreshActive)
}
watch([() => store.play.on, () => props.obj.id, main, assigned, blendTreeEditor], () => {
  cancelAnimationFrame(frame); refreshActive()
}, { immediate:true })
onBeforeUnmount(() => cancelAnimationFrame(frame))
function update(ids, principal = main.value || null) {
  if (!disabled.value) setNodeBlendTrees(props.obj.id, ids, principal)
}
function add(id) {
  if (id && available.value.some(item => item.id === id)) update([...assigned.value, id])
}
function replace(oldId, id) {
  if (!id) return remove(oldId)
  if (id === oldId || !available.value.some(item => item.id === id)) return
  update(assigned.value.map(item => item === oldId ? id : item), main.value === oldId ? id : main.value || null)
}
function remove(id) { update(assigned.value.filter(item => item !== id), main.value === id ? null : main.value || null) }
function reorder(index, direction) {
  const ids = [...assigned.value], next = index + direction
  if (next < 0 || next >= ids.length) return
  ;[ids[index], ids[next]] = [ids[next], ids[index]]
  update(ids)
}
function activate(id) {
  const handle = runtimeHandle()
  if (handle?.is_valid()) { if (id && handle.setActiveBlendTree(id)) active.value = id; return }
  if (!disabled.value && id) openBlendTree(id, props.obj.id, { preview: true })
}
const value = computed(() => props.obj.props.meshFilter || 'cube')
const disabled = computed(() => store.locked || store.play.on || store.playPreparing ||
  props.obj.locked || !!props.obj.sceneInstanceOwner)
function setFilter(kind, id = null) {
  if (disabled.value || (kind !== 'resource' && !Object.hasOwn(MESH_KINDS, kind))) return
  if (id && !options.value.some(option => option.id === id)) return
  if (kind === value.value && id === (props.obj.modelId || null)) return
  const patch = { meshFilter: kind, modelPath: '' }
  if (kind !== 'resource') Object.assign(patch, { mesh: mesh.create(kind).props.mesh, meshRef: null })
  updateObject(props.obj.id, { modelId: id, props: patch }, { label: 'Cambiar Mesh Filter' })
}
function dragOver(event) {
  if (!disabled.value && hasAssetDrag(event.dataTransfer)) event.preventDefault()
}
function assignDrop(event) {
  const entry = resolveAssetDrop(event.dataTransfer, allEntries(store.project), { kinds: ['model'] })
  if (entry) setFilter('resource', entry.id)
}
</script>
<template>
  <section class="sect" data-fold-id="animation-tree">
    <header><Icon name="network" :size="14" /> AnimationTree</header>
    <fieldset>
      <div class="blend-heading"><strong>Blend Trees</strong><small>{{ assigned.length }} recursos</small></div>
      <div v-for="(id, index) in assigned" :key="id" class="blend-item" :class="{ current: active === id }">
        <div class="blend-row">
          <ResourceDropSlot :kinds="['blendtree']" :accepted-ids="disabled ? [] : available.map(item => item.id)" @assign="replace(id, $event)">
            <NodePicker :model-value="id" :options="blendOptions.filter(item => item.id === id || !assigned.includes(item.id))" :disabled="disabled"
              :none-label="blendIds.includes(id) ? 'Sin recurso' : 'Referencia ausente · ' + id" placeholder="Sustituir Blend Tree" @update:model-value="replace(id, $event)" />
          </ResourceDropSlot>
          <button type="button" :disabled="disabled" :aria-label="'Establecer principal ' + id" :aria-pressed="main === id" :class="{ principal:main === id }" @click="update(assigned, id)">★</button>
          <button type="button" :disabled="disabled" aria-label="Eliminar Blend Tree" @click="remove(id)">×</button>
        </div>
        <div class="blend-actions">
          <small>{{ main === id ? 'Principal' : 'Recurso' }} · {{ active === id ? (store.play.on ? 'Activo' : 'Preview seleccionado') : 'Inactivo' }}</small>
          <button type="button" aria-label="Subir recurso" :disabled="disabled || index === 0" @click="reorder(index, -1)">↑</button>
          <button type="button" aria-label="Bajar recurso" :disabled="disabled || index === assigned.length - 1" @click="reorder(index, 1)">↓</button>
          <button type="button" :disabled="disabled || !blendIds.includes(id)" @click="openBlendTree(id, obj.id)">Abrir</button>
        </div>
      </div>
      <ResourceDropSlot :kinds="['blendtree']" :accepted-ids="disabled ? [] : available.map(item => item.id)" @assign="add">
        <NodePicker model-value="" :options="available" :disabled="disabled" none-label="Añadir o arrastrar Blend Tree" placeholder="Buscar Blend Tree" @update:model-value="add" />
      </ResourceDropSlot>
      <label class="field"><span>Principal</span><select :value="main" :disabled="disabled" @change="update(assigned, $event.target.value || null)">
        <option value="">Sin asignar</option><option v-for="id in assigned" :key="id" :value="id">{{ blendOptions.find(item => item.id === id)?.label || id }}</option>
      </select></label>
      <label class="field"><span>Activo · Preview</span><select :value="active" :disabled="!store.play.on && disabled" @change="activate($event.target.value)">
        <option value="" disabled>Inactivo</option><option v-for="id in assigned" :key="id" :value="id" :disabled="!blendIds.includes(id)">{{ blendOptions.find(item => item.id === id)?.label || id }}</option>
      </select></label>
      <button type="button" :disabled="(!store.play.on && disabled) || !main || main === active" @click="activate(main)">Restablecer al principal</button>
      <label class="field"><span>Activo</span><input type="checkbox" :checked="obj.props.playing !== false" :disabled="disabled" @change="updateObject(obj.id, { props: { playing: $event.target.checked } }, { label: 'Activar AnimationTree' })"></label>
      <div class="mesh-filter" @dragover="dragOver" @drop.prevent.stop="assignDrop">
      <label class="field">
        <span>Mesh Filter</span>
        <select :value="value" :disabled="disabled" @change="setFilter($event.target.value)">
          <option v-for="(kind, id) in MESH_KINDS" :key="id" :value="id">{{ kind.label }}</option>
          <option value="resource">Recurso Mesh</option>
        </select>
      </label>
      <div v-if="value === 'resource'" class="mesh-slot">
        <NodePicker :model-value="obj.modelId || ''" :options="options" :disabled="disabled"
          none-label="Suelta un modelo desde Project" placeholder="Buscar modelo"
          @update:model-value="setFilter('resource', $event || null)" />
      </div>
      </div>
    </fieldset>
  </section>
</template>
<style scoped>
.blend-heading,.blend-row,.blend-actions { display:flex; align-items:center; gap:5px; min-width:0; }
.blend-heading small,.blend-actions small { color:var(--text-3); font-size:10px; flex:1; }
.blend-heading strong { flex:1; font-size:12px; }
.blend-item { display:grid; gap:4px; padding:6px; border:1px solid var(--hair); border-radius:4px; background:var(--g-950); min-width:0; }
.blend-item.current { border-color:var(--blue); }
.blend-row > :first-child { flex:1; min-width:0; }
.blend-row button.principal { color:#d8b477; }
.blend-actions button { font-size:11px; padding:2px 5px; }
fieldset { display:grid; gap:6px; margin:0; padding:8px; border:0; min-width:0; }
.mesh-slot,.mesh-filter { min-width:0; }
.mesh-filter { display:grid; gap:6px; }
</style>
