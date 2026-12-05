export { CenturyRadiance } from './api/CenturyRadiance.js';
export { WebGL2Backend } from './graphics/webgl2/WebGL2Backend.js';
export { RadianceError, asRadianceError } from './core/RadianceError.js';
export { RadianceWorkerClient } from './workers/RadianceWorkerClient.js';
export type {
  BackendDiagnostics,
  RadianceDiagnostics,
  WorkerDiagnostics,
} from './api/RadianceDiagnostics.js';
export type {
  CenturyRadianceOptions,
  TransferDiagnosticOptions,
  TransferDiagnosticResult,
  WorkerEndpoint,
  WorkerFactory,
} from './api/RadianceOptions.js';
export type { WebGL2Capabilities } from './core/RadianceCapabilities.js';
export type { RadianceLifecycleState } from './core/RadianceLifecycle.js';
export type { RadianceBackend } from './graphics/RadianceBackend.js';
export { SceneRegistry } from './scene/SceneRegistry.js';
export { opticalMapSlots } from './scene/OpticalMaterial.js';
export type { OpticalTexture, OpticalMapSlot, OpticalSample } from './scene/OpticalMaterial.js';
export type { Mobility, MaterialDescriptor, PrimitiveDescriptor, RayHit, SpatialRegion, SpatialDebug, SpatialBuildOptions } from './scene/SceneRegistry.js';
export type { GeometryDescriptor, GeometryData } from './spatial/Geometry.js';
export type { Vec3, Bounds, Matrix } from './spatial/Math.js';

export { LightRegistry, lightPolicy, sampleDirect, influenceBounds, affectsBounds, lightShadowClip, planStationaryShadows, runtimeLightPropertyAllowed } from './lighting/LightRegistry.js';
export type { LightDescriptor, LightKind, LightPolicy, StationaryShadowPlan, StationaryShadowAssignment } from './lighting/LightRegistry.js';
export { ShadowManager, shadowProfiles } from './lighting/ShadowManager.js';
export type { ShadowBudget, ShadowPlanEntry, ShadowProfileName } from './lighting/ShadowManager.js';

export { LightmassController } from './lightmass/LightmassController.js';
export type { BakeOptions } from './lightmass/LightmassController.js';
export { bakeWorkLimits, lightingRequestLimits, lightingRequest, isLightingRequestValue } from './lightmass/WorkPolicy.js';
export type { LightingField } from './lightmass/WorkPolicy.js';
export { bakePresets, bakeSettings, planBakeWork } from './lightmass/Types.js';
export { prepareLightingBuild, prepareSceneVolume } from './lightmass/BuildPreparation.js';
export type { LightingBuildRequest, LightingBuildPlan } from './lightmass/BuildPreparation.js';
export type { BakeQuality, BakeSettings, BakeWorkPlan, BakeResult, BakeStats, SurfaceSample } from './lightmass/Types.js';

export { LightmapRegistry } from './lightmaps/LightmapRegistry.js';
export { planAtlas, assembleAtlas, defaultLightmapSettings } from './lightmaps/Atlas.js';
export type { LightmapResult } from './lightmaps/LightmapRegistry.js';
export type { LightmapSettings, AtlasLayout, Chart, TriangleUV } from './lightmaps/Atlas.js';

export { IndirectLightingCache } from './indirect/IndirectLightingCache.js';
export { defaultVolumeSettings, resolveVolumeSettings, planVolume, probePoint, shBasis, evaluateIrradiance, interpolateVolume, volumeStencil } from './indirect/Volume.js';
export type { VolumeSettings, VolumeLayout, VolumeResult, VolumeStencil } from './indirect/Volume.js';
export type { PublishedVolume } from './indirect/IndirectLightingCache.js';

export { ReflectionRegistry, validateCube, validateSky, cubeDirection, sampleCube, rotateCube, sampleSky, validateCapture, captureInfluence, captureAxes, captureBounds, reflectionCandidates, equirectangularCube, reflectionWeights, parallaxDirection } from './environment/Environment.js';
export type { HDRCube, SkyLight, ReflectionCapture, CaptureWeight } from './environment/Environment.js';
export { buildEnvironmentVisibility, sampleEnvironmentVisibility } from './environment/Visibility.js';
export type { EnvironmentVisibility, SkyVisibility } from './environment/Visibility.js';
export { encodeCaptures, decodeCaptures, sha256Text } from './environment/CaptureArchive.js';
export type { RawCapture } from './environment/CaptureArchive.js';
export { CaptureHistory } from './environment/CaptureHistory.js';
export type { CaptureEvent, CaptureAttempt } from './environment/CaptureHistory.js';
export { RevisionWork } from './environment/RevisionWork.js';
export type { RevisionToken } from './environment/RevisionWork.js';
export { GpuFrameTimer } from './graphics/webgl2/GpuFrameTimer.js';

export { VisualVolumeRegistry, defaultVisualSettings, visualSettings, visualVolumeWeight } from './visual/VisualComposition.js';
export type { VisualSettings, VisualVolume } from './visual/VisualComposition.js';
