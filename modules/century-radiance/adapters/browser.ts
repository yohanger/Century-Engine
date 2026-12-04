import { CenturyRadiance, WebGL2Backend, type WorkerEndpoint } from '../src/index.js';
export { ThreeLightingAdapter } from './three/ThreeLightingAdapter.js';
export { ThreeLightmapAdapter } from './three/ThreeLightmapAdapter.js';
export { ThreeIndirectAdapter } from './three/ThreeIndirectAdapter.js';

export { ThreeEnvironmentAdapter } from './three/ThreeEnvironmentAdapter.js';
export { ThreeVisualAdapter, visualDisplayGradeGLSL, visualToneMapping } from './three/ThreeVisualAdapter.js';
export { importHDRPanorama } from './three/HDRImport.js';
export { validateCube, sampleCube, rotateCube, defaultLightmapSettings, planVolume } from '../src/index.js';
export { prepareLightingBuild, prepareSceneVolume } from '../src/index.js';
export const browserConsumerApiVersion = 1;
export function createBrowserRadiance(gl: WebGL2RenderingContext): CenturyRadiance {
  return new CenturyRadiance(new WebGL2Backend(gl), {
    workerFactory: () => new Worker(new URL('../src/workers/RadianceWorker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerEndpoint,
  });
}
export { LightRegistry, shadowProfiles, bakeSettings, defaultVolumeSettings, resolveVolumeSettings, bakePresets, bakeWorkLimits, lightingRequestLimits, lightingRequest, isLightingRequestValue } from '../src/index.js';
export type { LightDescriptor } from '../src/index.js';
export { staticLightingFingerprint } from '../src/lightmass/SceneFingerprint.js';
