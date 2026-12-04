export { browserConsumerApiVersion, createBrowserRadiance, LightRegistry, shadowProfiles, ThreeLightingAdapter, ThreeLightmapAdapter, ThreeIndirectAdapter, bakeSettings, defaultVolumeSettings, resolveVolumeSettings, ThreeEnvironmentAdapter, importHDRPanorama, validateCube, sampleCube, rotateCube, defaultLightmapSettings, planVolume, staticLightingFingerprint } from '../../../modules/century-radiance/adapters/browser.js'
export type { LightDescriptor } from '../../../modules/century-radiance/adapters/browser.js'
export { prepareLightingBuild, prepareSceneVolume } from '../../../modules/century-radiance/adapters/browser.js'

export { equirectangularCube } from '../../../modules/century-radiance/src/index.js'

import * as THREE from 'three'
import { createVisualEnvironmentTexture } from '../../runtime/render/environment-texture.js'
export const createVisualBackground = (image, layout, capabilities) => createVisualEnvironmentTexture(image, layout, THREE, capabilities)
