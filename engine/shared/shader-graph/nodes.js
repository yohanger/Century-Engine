// Catálogo de nodos del Shader Graph. Cada nodo declara sus puertos y cómo genera GLSL; el compilador (compile.js) los encadena.
//
//  def = { id, label, cat, in: [{ k, label, t, def? }], out: [{ k, label, t }], params?: [{ k, label, type, def, ... }], generic?: true, gen(a, p, c) }
//  · Tipos de puerto: float · vec2 · vec3 · vec4. 't: "T"' = genérico: toma la mayor dimensión de las entradas conectadas.
//  · Una entrada sin conectar usa su valor en línea (`node.v[k]`, por defecto `def`). `def` puede ser 'uv' | 'pos' | 'normal' | 'view' (expresiones del motor).
//  · `gen(a, p, c)` recibe las expresiones de entrada ya convertidas al tipo del puerto, los parámetros y el contexto { type, prop }, y devuelve
//    { [salida]: expresión GLSL } (o una sola expresión si el nodo tiene una única salida).
export const DIM = { float: 1, vec2: 2, vec3: 3, vec4: 4 }
export const TYPE_COLORS = { float: '#7ec4ff', vec2: '#8bd68b', vec3: '#ffd166', vec4: '#ff8fab' }
export const TYPE_BY_DIM = ['', 'float', 'vec2', 'vec3', 'vec4']

const F = (k, label, def = 0) => ({ k, label, t: 'float', def })
const T = (k, label, def = 0) => ({ k, label, t: 'T', def })
const O = (t, k = 'out', label = 'Output') => ({ k, label, t })
const ONE = (e) => ({ out: e })

const defs = []
const add = (d) => { defs.push(d); return d }
const un = (id, label, fn, cat = 'Math') => add({ id, label, cat, generic: true, in: [T('a', 'A')], out: [O('T')], gen: (a) => ONE(`${fn}(${a.a})`) })
const bin = (id, label, op, cat = 'Math', defB = 1) => add({ id, label, cat, generic: true, in: [T('a', 'A', 0), T('b', 'B', defB)], out: [O('T')], gen: (a) => ONE(op.startsWith('(') ? op.replace('A', a.a).replace('B', a.b) : `${op}(${a.a}, ${a.b})`) })

// ---- Entradas
add({ id: 'sceneColor', label: 'Scene Color', cat: 'Screen', postOnly: true, in: [{ k: 'uv', label: 'UV', t: 'vec2', def: 'uv' }], out: [O('vec4', 'rgba', 'RGBA'), O('vec3', 'rgb', 'RGB')], gen: (a) => ({ rgba: `texture2D(tDiffuse, ${a.uv})`, rgb: `texture2D(tDiffuse, ${a.uv}).rgb` }) })
add({ id: 'reroute', label: 'Reroute', cat: 'Utility', generic: true, in: [T('a', 'Input')], out: [O('T')], gen: (a) => ONE(a.a) })
add({ id: 'time', label: 'Time', cat: 'Input', in: [], out: [O('float', 'out', 'Seconds')], gen: () => ONE('s.time') })
add({ id: 'uv', label: 'UV', cat: 'Input', in: [], out: [O('vec2')], gen: () => ONE('s.uv') })
add({ id: 'position', label: 'Position (m)', cat: 'Input', in: [], out: [O('vec3')], gen: () => ONE('s.position') })
add({ id: 'worldPosition', label: 'World Position', cat: 'Input', in: [], out: [O('vec3')], gen: () => ONE('s.worldPos') })
add({ id: 'normal', label: 'Mapping Normal', cat: 'Input', in: [], out: [O('vec3')], gen: () => ONE('s.mapNormal') })
add({ id: 'viewDir', fragOnly: true, label: 'View Direction', cat: 'Input', in: [], out: [O('vec3')], gen: () => ONE('s.viewDir') })
add({ id: 'float', label: 'Float', cat: 'Input', in: [], out: [O('float')], params: [{ k: 'v', label: 'Value', type: 'number', def: 1, step: 0.05 }], gen: (a, p) => ONE(lit(p.v)) })
add({ id: 'vec2', label: 'Vector 2', cat: 'Input', in: [], out: [O('vec2')], params: [{ k: 'v', label: 'Value', type: 'vec', n: 2, def: [0, 0] }], gen: (a, p) => ONE(`vec2(${p.v.map(lit).join(', ')})`) })
add({ id: 'vec3', label: 'Vector 3', cat: 'Input', in: [], out: [O('vec3')], params: [{ k: 'v', label: 'Value', type: 'vec', n: 3, def: [0, 0, 0] }], gen: (a, p) => ONE(`vec3(${p.v.map(lit).join(', ')})`) })
add({ id: 'color', label: 'Color', cat: 'Input', in: [], out: [O('vec3')], params: [{ k: 'v', label: 'Color', type: 'color', def: '#ffffff' }], gen: (a, p) => { const c = hexRgb(p.v); return ONE(`vec3(${c.map(lit).join(', ')})`) } })
add({ id: 'property', label: 'Property', cat: 'Input', in: [], out: [O('float')], params: [{ k: 'prop', label: 'Property', type: 'prop', def: '' }], dynOut: 'prop', gen: (a, p, c) => ONE(c.prop ? c.prop.expr : '0.0') })

// ---- Matemáticas
bin('add', 'Add', '(A + B)', 'Math', 0)
bin('sub', 'Subtract', '(A - B)', 'Math', 0)
bin('mul', 'Multiply', '(A * B)', 'Math', 1)
bin('div', 'Divide', '(A / max(B, 1e-5))', 'Math', 1)
bin('pow', 'Power', 'pow', 'Math', 2)
bin('min', 'Minimum', 'min', 'Math', 0)
bin('max', 'Maximum', 'max', 'Math', 0)
bin('mod', 'Modulo', 'mod', 'Math', 1)
un('abs', 'Absolute', 'abs'); un('sqrt', 'Square Root', 'sqrt'); un('floor', 'Floor', 'floor'); un('ceil', 'Ceil', 'ceil'); un('fract', 'Fraction', 'fract')
un('sin', 'Sine', 'sin', 'Trigonometry'); un('cos', 'Cosine', 'cos', 'Trigonometry'); un('sign', 'Sign', 'sign')
add({ id: 'negate', label: 'Negate', cat: 'Math', generic: true, in: [T('a', 'A')], out: [O('T')], gen: (a) => ONE(`(-${a.a})`) })
add({ id: 'oneMinus', label: 'One Minus', cat: 'Math', generic: true, in: [T('a', 'A')], out: [O('T')], gen: (a, p, c) => ONE(`(${c.type}(1.0) - ${a.a})`) })
add({ id: 'saturate', label: 'Saturate (0–1)', cat: 'Math', generic: true, in: [T('a', 'A')], out: [O('T')], gen: (a) => ONE(`clamp(${a.a}, 0.0, 1.0)`) })
add({ id: 'clamp', label: 'Clamp', cat: 'Math', generic: true, in: [T('a', 'Value'), F('lo', 'Min', 0), F('hi', 'Max', 1)], out: [O('T')], gen: (a) => ONE(`clamp(${a.a}, ${a.lo}, ${a.hi})`) })
add({ id: 'lerp', label: 'Lerp', cat: 'Math', generic: true, in: [T('a', 'A', 0), T('b', 'B', 1), F('t', 'T', 0.5)], out: [O('T')], gen: (a) => ONE(`mix(${a.a}, ${a.b}, ${a.t})`) })
add({ id: 'step', label: 'Step', cat: 'Math', generic: true, in: [F('edge', 'Edge', 0.5), T('x', 'X')], out: [O('T')], gen: (a) => ONE(`step(${a.edge}, ${a.x})`) })
add({ id: 'smoothstep', label: 'Smoothstep', cat: 'Math', generic: true, in: [F('e0', 'Edge 0', 0), F('e1', 'Edge 1', 1), T('x', 'X', 0.5)], out: [O('T')], gen: (a) => ONE(`smoothstep(${a.e0}, ${a.e1}, ${a.x})`) })
add({ id: 'remap', label: 'Remap', cat: 'Math', in: [F('x', 'Value', 0), F('a0', 'Input Min', 0), F('a1', 'Input Max', 1), F('b0', 'Output Min', 0), F('b1', 'Output Max', 1)], out: [O('float')], gen: (a) => ONE(`(${a.b0} + (${a.x} - ${a.a0}) * (${a.b1} - ${a.b0}) / max(${a.a1} - ${a.a0}, 1e-5))`) })

// ---- Vectores
add({ id: 'dot', label: 'Dot Product', cat: 'Vector', generic: true, in: [T('a', 'A', 0), T('b', 'B', 0)], out: [O('float')], gen: (a) => ONE(`dot(${a.a}, ${a.b})`) })
add({ id: 'length', label: 'Length', cat: 'Vector', generic: true, in: [T('a', 'A', 0)], out: [O('float')], gen: (a) => ONE(`length(${a.a})`) })
add({ id: 'distance', label: 'Distance', cat: 'Vector', generic: true, in: [T('a', 'A', 0), T('b', 'B', 0)], out: [O('float')], gen: (a) => ONE(`distance(${a.a}, ${a.b})`) })
add({ id: 'normalize', label: 'Normalize', cat: 'Vector', generic: true, in: [T('a', 'A', 1)], out: [O('T')], gen: (a) => ONE(`normalize(${a.a})`) })
add({ id: 'cross', label: 'Cross Product', cat: 'Vector', in: [{ k: 'a', label: 'A', t: 'vec3', def: [1, 0, 0] }, { k: 'b', label: 'B', t: 'vec3', def: [0, 1, 0] }], out: [O('vec3')], gen: (a) => ONE(`cross(${a.a}, ${a.b})`) })
add({ id: 'combine3', label: 'Combine (Vec3)', cat: 'Vector', in: [F('x', 'X'), F('y', 'Y'), F('z', 'Z')], out: [O('vec3')], gen: (a) => ONE(`vec3(${a.x}, ${a.y}, ${a.z})`) })
add({ id: 'combine2', label: 'Combine (Vec2)', cat: 'Vector', in: [F('x', 'X'), F('y', 'Y')], out: [O('vec2')], gen: (a) => ONE(`vec2(${a.x}, ${a.y})`) })
add({ id: 'split', label: 'Split', cat: 'Vector', in: [{ k: 'a', label: 'Vector', t: 'vec4', def: [0, 0, 0, 0] }], out: [O('float', 'x', 'X'), O('float', 'y', 'Y'), O('float', 'z', 'Z'), O('float', 'w', 'W')], gen: (a) => ({ x: `${a.a}.x`, y: `${a.a}.y`, z: `${a.a}.z`, w: `${a.a}.w` }) })

// ---- Procedurales
add({ id: 'noise', label: 'Noise', cat: 'Procedural', in: [{ k: 'p', label: 'Position', t: 'vec3', def: 'pos' }, F('scale', 'Scale (1/m)', 1)], out: [O('float')], gen: (a) => ONE(`rtNoise(${a.p} * ${a.scale})`) })
add({ id: 'fbm', label: 'Fractal Noise (FBM)', cat: 'Procedural', in: [{ k: 'p', label: 'Position', t: 'vec3', def: 'pos' }, F('scale', 'Scale (1/m)', 1)], out: [O('float')], gen: (a) => ONE(`rtFbm(${a.p} * ${a.scale})`) })
add({ id: 'checker', label: 'Checkerboard', cat: 'Procedural', in: [{ k: 'uv', label: 'UV', t: 'vec2', def: 'uv' }, F('scale', 'Tiles', 8)], out: [O('float')], gen: (a) => ONE(`mod(floor(${a.uv}.x * ${a.scale}) + floor(${a.uv}.y * ${a.scale}), 2.0)`) })
add({ id: 'fresnel', fragOnly: true, label: 'Fresnel', cat: 'Procedural', in: [F('power', 'Power', 2)], out: [O('float')], gen: (a) => ONE(`pow(1.0 - clamp(dot(s.normal, s.viewDir), 0.0, 1.0), max(${a.power}, 0.001))`) })
add({ id: 'tilingOffset', label: 'Tiling and Offset', cat: 'Procedural', in: [{ k: 'uv', label: 'UV', t: 'vec2', def: 'uv' }, { k: 'tile', label: 'Tiling', t: 'vec2', def: [1, 1] }, { k: 'off', label: 'Offset', t: 'vec2', def: [0, 0] }], out: [O('vec2')], gen: (a) => ONE(`(${a.uv} * ${a.tile} + ${a.off})`) })

// ---- Texturas
add({ id: 'texture', fragOnly: true, label: 'Sample Texture 2D', cat: 'Texture', in: [{ k: 'uv', label: 'UV', t: 'vec2', def: 'uv' }], out: [O('vec4', 'rgba', 'RGBA'), O('vec3', 'rgb', 'RGB'), O('float', 'a', 'A')], params: [{ k: 'prop', label: 'Texture', type: 'prop', only: 'texture', def: '' }],
  gen: (a, p, c) => { if (!c.prop) return { rgba: 'vec4(1.0)', rgb: 'vec3(1.0)', a: '1.0' }; const t = `(${c.prop.set} ? texture2D(${c.prop.uniform}, ${a.uv}) : vec4(1.0))`; return { rgba: t, rgb: `${t}.rgb`, a: `${t}.a` } } })
add({ id: 'triplanar', fragOnly: true, label: 'Triplanar Texture', cat: 'Texture', in: [F('size', 'Size (m)', 2)], out: [O('vec4', 'rgba', 'RGBA'), O('vec3', 'rgb', 'RGB')], params: [{ k: 'prop', label: 'Texture', type: 'prop', only: 'texture', def: '' }],
  gen: (a, p, c) => { if (!c.prop) return { rgba: 'vec4(1.0)', rgb: 'vec3(1.0)' }; const t = `(${c.prop.set} ? rtTriplanar(${c.prop.uniform}, s.position, s.mapNormal, 1.0 / max(${a.size}, 0.001)) : vec4(1.0))`; return { rgba: t, rgb: `${t}.rgb` } } })

add({ id: 'packedOrm', fragOnly: true, label: 'Packed ORM', cat: 'Texture',
  in: [{ k: 'uv', label: 'UV', t: 'vec2', def: 'uv' }],
  out: [O('float', 'ao', 'Occlusion · R'), O('float', 'roughness', 'Roughness · G'), O('float', 'metallic', 'Metallic · B')],
  params: [{ k: 'prop', label: 'Linear Texture', type: 'prop', only: 'texture', def: '' }],
  gen: (a, p, c) => {
    const sample = c.prop ? `(${c.prop.set} ? texture2D(${c.prop.uniform}, ${a.uv}).rgb : vec3(1.0, 1.0, 0.0))` : 'vec3(1.0, 1.0, 0.0)'
    return { ao: `${sample}.r`, roughness: `${sample}.g`, metallic: `${sample}.b` }
  },
})
add({ id: 'triplanarNormal', fragOnly: true, label: 'Triplanar Normal', cat: 'Texture',
  in: [F('size', 'Size (m)', 2), F('strength', 'Strength', 1)], out: [O('vec3')],
  params: [{ k: 'prop', label: 'Linear Normal Map', type: 'prop', only: 'texture', def: '' }],
  gen: (a, p, c) => ONE(c.prop
    ? `(${c.prop.set} ? rtToView(rtTriplanarNormal(${c.prop.uniform}, s.position, s.mapNormal, 1.0 / max(${a.size}, 0.001), max(${a.strength}, 0.0))) : s.normal)`
    : 's.normal'),
})

// ---- Salida (maestro)
export const MASTER_INPUTS = [
  { k: 'albedo', label: 'Albedo', t: 'vec3', target: 's.albedo' },
  { k: 'alpha', label: 'Alpha', t: 'float', target: 's.alpha' },
  { k: 'roughness', label: 'Roughness', t: 'float', target: 's.roughness' },
  { k: 'metallic', label: 'Metallic', t: 'float', target: 's.metallic' },
  { k: 'emissive', label: 'Emission', t: 'vec3', target: 's.emissive' },
  { k: 'ao', label: 'Occlusion (AO)', t: 'float', target: 's.ao' },
  { k: 'normal', label: 'View Space Normal', t: 'vec3', target: 's.normal' },
]
add({ id: 'surface', label: 'Surface Output', cat: 'Output', master: true, in: MASTER_INPUTS.map(({ k, label, t }) => ({ k, label, t, def: null })), out: [], gen: () => ({}) })

export const POST_INPUTS = [{ k: 'color', label: 'Final Color', t: 'vec3', target: 'result.rgb' }, { k: 'alpha', label: 'Alpha', t: 'float', target: 'result.a' }]
add({ id: 'postOutput', label: 'Post Processing Output', cat: 'Output', postOnly: true, master: true, in: POST_INPUTS.map(({ k, label, t }) => ({ k, label, t, def: null })), out: [], gen: () => ({}) })

export const VERTEX_INPUTS = [{ k: 'offset', label: 'Offset (m)', t: 'vec3', target: 'v.position', add: true }]
add({ id: 'vertex', label: 'Vertex Output', cat: 'Output', master: true, optional: true, in: VERTEX_INPUTS.map(({ k, label, t }) => ({ k, label, t, def: [0, 0, 0] })), out: [], gen: () => ({}) })

export const NODE_DEFS = Object.fromEntries(defs.map((d) => [d.id, d]))
export const NODE_LIST = defs.filter((d) => !d.master)
export const VERTEX_NODE = defs.find((d) => d.id === 'vertex')
export const CATEGORIES = [...new Set(NODE_LIST.map((d) => d.cat))]

function lit(v) { const n = Number.isFinite(+v) ? +v : 0; const s = String(+n.toFixed(6)); return /[.e]/.test(s) ? s : s + '.0' }
function hexRgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const v = m ? parseInt(m[1], 16) : 0xffffff; return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255] }
export { lit, hexRgb }
