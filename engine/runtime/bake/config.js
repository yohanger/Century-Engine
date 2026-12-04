/** Modo de GI de un objeto: 'lightmap' (estático, recibe el lightmap) · 'probes' (dinámico, recibe sondas) · 'off'. */
export const GI_MODES = { lightmap: 'Estático (lightmap)', probes: 'Dinámico (sondas)', off: 'Ninguno' }
export function giOf(obj) {
  if (obj.gi && GI_MODES[obj.gi]) return obj.gi
  return ['primitive', 'mesh', 'model', 'road', 'text'].includes(obj.type) ? 'lightmap' : 'probes'
}
