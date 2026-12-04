import { Euler, Quaternion, Vector3 } from 'three'
import { celestialRole } from '../../runtime/render/sky-cycle.js'
import { environmentVisible } from './environment-snapshot.js'

// Los emisores nativos siguen siendo la fuente de la captura de luces y de las sombras.
export function withCelestialLights(graph, members, skyMap, draw) {
  if (!skyMap?.syncCelestial) return draw()
  const selected = new Map()
  for (const obj of members) {
    const role = celestialRole(obj)
    if (!role) continue
    const root = graph.nodes.get(obj.id), light = root?.userData.light
    if (!light?.isDirectionalLight || !light.target?.parent || !environmentVisible(root)) continue
    const previous = selected.get(role)
    const explicit = obj.light.celestialRole === role
    if (!previous || (explicit && !previous.explicit)) selected.set(role, { root, light, explicit })
  }
  if (selected.size === 0) return draw()
  const rotation = new Quaternion().setFromEuler(new Euler(...skyMap.rotation, 'ZYX'))
  const position = new Vector3(), target = new Vector3()
  const saved = []
  try {
    for (const [role, { root, light }] of selected) {
      const data = root.userData
      if (data.skyControlled) continue
      saved.push({ root, light, position: light.target.position.clone(), intensity: light.intensity, visible: light.visible })
      data.skyControlled = true
      light.getWorldPosition(position)
      light.target.getWorldPosition(target).sub(position).applyQuaternion(rotation).add(position)
      light.target.position.copy(light.target.parent.worldToLocal(target))
      light.intensity *= skyMap[role]
      light.visible = light.visible && skyMap[role] > 0.0001
      data.updateFlareCamera?.(graph.vp.camera)
      data.refreshLightEffects?.()
    }
    return draw()
  } finally {
    for (const { root, light, position, intensity, visible } of saved) {
      light.target.position.copy(position)
      light.target.updateWorldMatrix(true, false)
      light.intensity = intensity
      light.visible = visible
      delete root.userData.skyControlled
      root.userData.updateFlareCamera?.(graph.vp.camera)
      root.userData.refreshLightEffects?.()
    }
  }
}
