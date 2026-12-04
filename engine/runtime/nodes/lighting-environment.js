// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Nodos de cielo, iluminación ambiental, capturas de reflexión y regiones de Lightmass.
import * as THREE from 'three'
import { applyBoxFrame } from './box-volume.js'
import { registerNode } from './registry.js'
import { makeRoot, applyBase, lineMat, hitSphere } from './three-helpers.js'

function register(type, label, icon, shape, defaults, scale, category, subcategory) {
  registerNode({
    type, label, icon, category, ...(subcategory ? { subcategory } : {}), scalable: !!scale,
    create: () => ({ name: label, color: '#92b8dc', collision: false, ...(scale ? { scale } : {}), props: { ...defaults } }),
    build(obj) {
      const { root, visual } = makeRoot(obj)
      const geometry = shape === 'box' ? new THREE.BoxGeometry(1, 1, 1) : new THREE.SphereGeometry(0.5, 16, 12)
      const edges = new THREE.EdgesGeometry(geometry); geometry.dispose()
      const frame = new THREE.LineSegments(edges, lineMat(obj.color, 0.8))
      frame.userData.helper = true
      visual.add(frame)
      if(shape==='box')applyBoxFrame(frame,obj)
      root.userData.editorGizmos = [visual]
      root.userData.editorOnlyVisual = visual
      root.add(hitSphere(0.35))
      return root
    },
    update(root, obj) { applyBase(root, obj, !!scale); root.userData.visual.children[0].material.color.set(obj.color); if(shape==='box')applyBoxFrame(root.userData.visual.children[0],obj) },
  })
}
register('skyMap', 'SkyMap', 'sun', 'sphere', { skyPhases: [], syncCelestial: false }, undefined, 'Ambiente')
register('skyLight', 'Sky Light', 'light', 'sphere', { source: 'SpecifiedCubemap', skyMapId: '', assetId: '', intensity: 1, lowerHemisphereBlack: true, captureDistance: 10 }, undefined, 'Iluminación')
register('sphereReflectionCapture', 'Sphere Reflection Capture', 'sphere', 'sphere', { priority: 0, blend: 1 }, [8, 8, 8], 'Reflexiones')
register('boxReflectionCapture', 'Box Reflection Capture', 'box', 'box', { priority: 0, blend: 1 }, [8, 6, 8], 'Reflexiones')
register('lightmassImportanceVolume', 'Lightmass Importance Volume', 'postvolume', 'box', { weight: 4 }, [12, 6, 12], 'Iluminación', 'Bake')
