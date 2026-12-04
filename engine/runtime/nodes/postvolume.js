// Volumen local de postproceso: solo editor muestra el gizmo; el runtime consulta la cámara sin colisionadores Jolt.
import * as THREE from 'three'
import { postVolumeSpace, createPostInnerGuide, syncPostGuide } from '../render/postvolume-space.js'
import { POST_BEHAVIORS, POST_BEHAVIOR_DEFAULTS, POST_BEHAVIOR_FIELDS } from '../render/postvolume-behavior.js'
import { registerNode } from './registry.js'
import { makeRoot, applyBase, lineMat, hitSphere } from './three-helpers.js'

function geometry(shape) { return shape === 'sphere' ? new THREE.SphereGeometry(0.5, 20, 12) : new THREE.BoxGeometry(1, 1, 1) }
// El volumen consulta props efectivos a través de su propio runtime, sin
// alterar el recurso o el estado de otros volúmenes de postproceso.
const POST_FIELDS = [
  ['enabled', 'Activo', 'bool', true],
  ['unbound', 'Alcance global', 'bool', false],
  ['shape', 'Forma', 'enum', 'box', { options: ['box', 'sphere'] }],
  ['profile', 'Perfil (.post)', 'string', ''],
  ['priority', 'Prioridad', 'number', 0, { min: -100, max: 100 }],
  ['weight', 'Peso', 'number', 1, { min: 0, max: 1 }],
  ['blendMode', 'Modo de transición', 'enum', 'spatial', { options: ['instant', 'spatial'] }],
  ['blendDistance', 'Distancia interior (m)', 'number', 2, { min: 0, max: 100 }],
  ['blendTime', 'Suavizado temporal (s)', 'number', 0, { min: 0, max: 10 }],
  ['behavior', 'Comportamiento', 'enum', 'steady', { options: Object.keys(POST_BEHAVIORS) }],
  ...POST_BEHAVIOR_FIELDS,
]
function setVolumeShape(root, shape, obj = null) {
  if (obj) {
    root.userData.visual?.scale.set(...(obj.scale || [1, 1, 1]))
  }
  const [fill, edge] = root.userData.postVisual || []
  if (!fill || !edge) return
  if (root.userData.postShape !== shape) {
    const oldFill = fill.geometry, oldEdge = edge.geometry
    fill.geometry = geometry(shape)
    edge.geometry = new THREE.EdgesGeometry(fill.geometry)
    oldFill.dispose(); oldEdge.dispose()
    const old = root.userData.postInnerGuide
    old.removeFromParent(); old.geometry.dispose(); old.material.dispose()
    root.userData.postInnerGuide = createPostInnerGuide(root.userData.timelinePostColor ?? obj?.color ?? '#cb77e8', shape)
    root.userData.visual.add(root.userData.postInnerGuide)
    root.userData.postShape = shape
  }
  if (obj) syncPostVolumeVisual(root,obj)
}

export function syncPostVolumeVisual(root,obj) {
  const visual = root.userData.visual, props = {...obj.props,...root.userData.timelinePostProps}
  const space = postVolumeSpace(visual,obj,props)
  if (!space) { root.userData.postInnerGuide.visible = false; return }
  const local = visual.matrixWorld.clone().invert().multiply(space.matrix)
  for (const part of root.userData.postVisual) {
    part.matrixAutoUpdate = false
    part.matrix.copy(local); part.matrixWorldNeedsUpdate = true
  }
  const inner = root.userData.postInnerGuide
  inner.material.color.set(root.userData.timelinePostColor ?? obj.color)
  syncPostGuide(inner,visual,space,props)
}
const postAnimation = Object.fromEntries(POST_FIELDS.map(([key, label, kind, def, constraints = {}]) => {
  const own = root => root.userData.timelinePostProps || null
  return [`post.${key}`, {
    label, kind, def, ...constraints,
    scriptName: key,
    read: obj => obj.props?.[key] ?? def,
    runtimeRead: (root, obj) => own(root)?.[key] ?? obj.props?.[key] ?? def,
    apply: (root, value, obj) => {
      (root.userData.timelinePostProps ??= {})[key] = value
      if (key === 'shape') setVolumeShape(root, value, obj)
      else if (!key.startsWith('behavior')) syncPostVolumeVisual(root,obj)
    },
    capture: root => ({ had: Object.hasOwn(own(root) || {}, key), value: own(root)?.[key] }),
    restore: (root, snapshot, obj) => {
      if (snapshot?.had) (root.userData.timelinePostProps ??= {})[key] = snapshot.value
      else if (own(root)) {
        delete root.userData.timelinePostProps[key]
        if (!Object.keys(root.userData.timelinePostProps).length) delete root.userData.timelinePostProps
      }
      if (key === 'shape') setVolumeShape(root, own(root)?.shape ?? obj.props?.shape ?? 'box', obj)
      else if (!key.startsWith('behavior')) syncPostVolumeVisual(root,obj)
    },
  }]
}))
postAnimation['post.color'] = {
  label: 'Color de edición', kind: 'color', def: '#cb77e8',
  read: obj => obj.color,
  runtimeRead: (root, obj) => root.userData.timelinePostColor ?? obj.color,
  apply: (root, value) => {
    root.userData.timelinePostColor = value
    for (const part of [...root.userData.postVisual,root.userData.postInnerGuide]) part.material.color.set(value)
  },
  capture: root => ({ had: Object.hasOwn(root.userData, 'timelinePostColor'), value: root.userData.timelinePostColor }),
  restore: (root, snapshot, obj) => {
    if (snapshot?.had) root.userData.timelinePostColor = snapshot.value
    else delete root.userData.timelinePostColor
    for (const part of [...root.userData.postVisual,root.userData.postInnerGuide]) part.material.color.set(root.userData.timelinePostColor ?? obj.color)
  },
}

export default registerNode({
  type: 'postvolume', label: 'PostProcessVolume', icon: 'postvolume', category: 'Ambiente', scalable: true, animation: postAnimation,
  create: () => ({ name: 'PostProcessVolume', collision: false, color: '#cb77e8', scale: [6, 4, 6],
    props: { shape: 'box', profile: '', enabled: true, unbound: false, priority: 0, weight: 1, blendMode: 'spatial', blendDistance: 2, blendTime: 0, ...POST_BEHAVIOR_DEFAULTS } }),
  build(obj) {
    const { root, visual } = makeRoot(obj)
    const fill = new THREE.Mesh(geometry(obj.props?.shape), new THREE.MeshBasicMaterial({ color: obj.color, transparent: true, opacity: 0.1, depthWrite: false }))
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(fill.geometry), lineMat(obj.color))
    visual.add(fill, edge)
    root.userData.postVisual = [fill, edge]
    root.userData.postInnerGuide = createPostInnerGuide(obj.color, obj.props?.shape)
    visual.add(root.userData.postInnerGuide)
    root.userData.postShape = obj.props?.shape === 'sphere' ? 'sphere' : 'box'
    setVolumeShape(root,root.userData.postShape,obj)
    root.userData.editorGizmos = [visual]
    root.add(hitSphere(0.4))
    return root
  },
  update(root, obj) {
    applyBase(root, obj, true)
    const [fill, edge] = root.userData.postVisual
    fill.material.color.set(root.userData.timelinePostColor ?? obj.color); edge.material.color.set(root.userData.timelinePostColor ?? obj.color)
    const shape = (root.userData.timelinePostProps?.shape ?? obj.props?.shape) === 'sphere' ? 'sphere' : 'box'
    setVolumeShape(root, shape, obj)
  },
})
