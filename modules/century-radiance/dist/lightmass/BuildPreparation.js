import { prepareVolumeSettings } from '../indirect/Volume.js';
import { lightPolicy } from '../lighting/LightRegistry.js';
import { prepareAtlasSettings } from '../lightmaps/Atlas.js';
import { invalid } from '../spatial/Math.js';
import { bakeWorkLimits, lightingRequestLimits } from './WorkPolicy.js';
/** Prepare bounded work using the optical scene and the same light policy as the worker. */
export function prepareLightingBuild(scene, lights, request) {
    const input = request.transport;
    const emitters = lights.listBakeLights().filter(light => light.enabled && light.intensity > 0 && lightPolicy(light).bakeIndirectEligible);
    const direct = emitters.filter(light => lightPolicy(light).bakeDirectEligible);
    const shadowLights = emitters.filter(light => light.castShadow).length;
    const directShadows = direct.filter(light => light.castShadow).length;
    const rayCount = (samples, withDirect) => Math.min(input.rays, Math.floor((Math.floor(input.maxRays / samples) - (withDirect ? directShadows : 0)) / (input.bounces * (1 + shadowLights))), emitters.length ? Math.floor((Math.floor(input.maxLightTests / samples) - (withDirect ? direct.length : 0)) / (input.bounces * emitters.length)) : Infinity);
    const sampleLimit = (rays, withDirect) => Math.min(bakeWorkLimits.resultSamples, Math.floor(input.maxRays / (rays * input.bounces * (1 + shadowLights) + (withDirect ? directShadows : 0))), Math.floor(input.maxLightTests / (rays * input.bounces * emitters.length + (withDirect ? direct.length : 0))));
    const forSamples = (samples, withDirect) => {
        const rays = input.bounces ? rayCount(samples, withDirect) : input.rays;
        if (rays < 1)
            invalid('Lighting transport cannot fit the supported work capacity');
        return { ...input, rays };
    };
    let lightmaps = null;
    if (request.atlas) {
        const { sourceUV, maxTextureSize } = request.atlas;
        if (!Number.isSafeInteger(maxTextureSize) || maxTextureSize < 1)
            invalid('Invalid device texture size');
        const atlas = prepareAtlasSettings(scene, sourceUV, maxTextureSize, sampleLimit(input.rays, true), sampleLimit(1, true));
        if (atlas)
            lightmaps = { settings: atlas.settings, transport: forSamples(atlas.samples, true) };
    }
    let indirect = null;
    if (request.indirect) {
        const minProbes = lightingRequestLimits.maxProbes[0];
        const rays = forSamples(minProbes, false).rays;
        const settings = prepareSceneVolume(scene, request.indirect.importance, sampleLimit(rays, false));
        indirect = { settings, transport: { ...input, rays } };
    }
    return { lightmaps, indirect };
}
/** Environment visibility uses the same spatial planning without a diffuse transport request. */
export function prepareSceneVolume(scene, importance, probeLimit = lightingRequestLimits.maxProbes[1]) {
    const bounds = [];
    if (!importance)
        for (const id of scene.listPrimitiveIds()) {
            const box = scene.getPrimitiveBounds(id);
            if (box)
                bounds.push(box);
        }
    return prepareVolumeSettings(bounds, importance, probeLimit);
}
//# sourceMappingURL=BuildPreparation.js.map