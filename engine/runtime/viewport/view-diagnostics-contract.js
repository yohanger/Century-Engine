// Contrato puro de vistas y capacidades; sin GPU, DOM ni Three.js.
import { effectiveTriangleSpans } from '../render/face-topology.js'
export const DIAGNOSTIC_HEAT_COLORS = Object.freeze(['#29bf80','#93c94b','#e5bb40','#e7853a','#d64d50','#992c7a'])
export const DIAGNOSTIC_LOD_COLORS = Object.freeze(['#36bf92','#50a8db','#d7bf60','#df865e','#c35b87','#a17fcb'])
export const VIEW_MODES = Object.freeze([
  { id: 'lit', label: 'Lit', description: 'Render normal del proyecto' },
  { id: 'unlit', label: 'Unlit', description: 'Color base y texturas, sin contribución de luces' },
  { id: 'lighting', label: 'Lighting Only', description: 'Luces y normales con albedo neutro; conserva las luces efectivas' },
  { id: 'wireframe', label: 'Wireframe', description: 'Triángulos de la geometría realmente seleccionada' },
  { id: 'triangles', label: 'Triangles · geometría real', description: 'Un color por triángulo efectivamente dibujado, con topología exacta' },
  { id: 'lod', label: 'LOD · geometría real', description: 'Nivel de detalle realmente aplicado por LodManager durante la inspección' },
  { id: 'lights', label: 'Light Complexity · candidatos', description: 'Conteo CPU conservador de luces que pueden afectar cada objeto, NO coste por píxel' },
  { id: 'depth', label: 'Depth · diagnóstico', description: 'Profundidad de pantalla invertida: cerca blanco, lejos negro; no lineal en perspectiva'  },
  { id: 'normals', label: 'Normals · diagnóstico', description: 'Normales de la geometría efectiva en espacio de vista' },
  { id: 'overdraw', label: 'Overdraw · geometría', description: 'Acumulación de fragmentos geométricos sin depth test; estimación visual, NO tiempo GPU' },
  { id: 'shader', label: 'Shader Complexity · lecturas GLSL', description: 'Lecturas estáticas de fuente GLSL accesible por material, y ramas activas de Terrain; NO coste GPU ni tiempo por fragmento' },
  { id: 'clusters', label: 'Clusters · geometría nativa', description: 'Identidad de los clústeres de geometría residentes; respaldo directo explícito' },
  { id: 'indirect', label: 'Indirect Lighting', description: 'Requiere salida diagnóstica verificable del subsistema de luz indirecta' },
])

const UNSUPPORTED = {} // sin mapas de complejidad fabricados
export function modeCapability(mode, { geometryDetail = null, renderer = null, renderConfig = null } = {}) {
  if (!VIEW_MODES.some(v => v.id === mode)) return { supported: false, reason: 'Modo desconocido' }
  if (UNSUPPORTED[mode]) return { supported: false, reason: UNSUPPORTED[mode] }
  if (mode === 'clusters' && !geometryDetail?.clusters)
    return { supported: false, reason: 'Cargando autoridad geométrica nativa del editor' }
  if (mode === 'lod' && !geometryDetail)
    return { supported: false, reason: 'Cargando selección geométrica del editor' }
  return { supported: true, reason: '' }
}

export function geometryTriangles(mesh) {
  const g = mesh?.geometry
  if (!g) return 0
  return effectiveTriangleSpans(g, mesh.material).reduce((n, span) => n + span.faces, 0) * (mesh.isInstancedMesh ? mesh.count : 1)
}
