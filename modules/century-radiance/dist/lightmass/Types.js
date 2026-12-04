import { invalid, validBounds } from '../spatial/Math.js';
import { bakePresets, bakeWorkLimits } from './WorkPolicy.js';
export { bakePresets } from './WorkPolicy.js';
function validatedSettings(quality, overrides, sampleLimit = bakeWorkLimits.samplesPerBatch) {
    if (!Object.hasOwn(bakePresets, quality))
        invalid('Unknown bake quality');
    const s = { samples: 256, ...bakePresets[quality], seed: 1, maxRays: bakeWorkLimits.maxRays, maxLightTests: bakeWorkLimits.maxLightTests, importance: null, importanceWeight: 4, ...overrides };
    for (const [v, min, max] of [[s.samples, 1, sampleLimit], [s.rays, 1, bakeWorkLimits.raysPerSample], [s.bounces, 0, bakeWorkLimits.bounces], [s.seed, 0, 4294967295], [s.maxRays, 1, bakeWorkLimits.maxRays], [s.maxLightTests, 1, bakeWorkLimits.maxLightTests]])
        if (!Number.isSafeInteger(v) || v < min || v > max)
            invalid('Invalid bake work budget');
    if (!Number.isFinite(s.importanceWeight) || s.importanceWeight < 1 || s.importanceWeight > 16)
        invalid('Invalid importance weight');
    if (s.importance)
        validBounds(s.importance);
    return { ...s, importance: s.importance ? [...s.importance] : null };
}
export function bakeSettings(quality = 'Preview', overrides = {}) {
    const s = validatedSettings(quality, overrides);
    if (s.samples * s.rays * s.bounces > s.maxRays)
        invalid('Primary trajectory upper bound exceeds ray budget');
    return s;
}
/** Conserva el presupuesto total real y valida la cota primaria por intervalo. */
export function planBakeWork(input, samples, activeSamples = samples) {
    const settings = validatedSettings('Preview', { ...input, samples }, bakeWorkLimits.resultSamples);
    if (!Number.isSafeInteger(activeSamples) || activeSamples < 0 || activeSamples > samples)
        invalid('Invalid active sample count');
    const min = activeSamples * settings.rays * Number(settings.bounces > 0);
    const perSample = settings.rays * settings.bounces;
    if (min > settings.maxRays)
        invalid(`Lightmass work budget: ${activeSamples} muestras activas requieren al menos ${min} rayos; presupuesto total ${settings.maxRays}. Reduce la densidad de texels/sondas o elige otra calidad.`);
    const samplesPerBatch = perSample ? Math.min(samples, bakeWorkLimits.samplesPerBatch, Math.floor(settings.maxRays / perSample)) : Math.min(samples, bakeWorkLimits.samplesPerBatch);
    if (samplesPerBatch < 1)
        invalid(`Lightmass: una muestra requiere una cota de ${perSample} rayos; presupuesto ${settings.maxRays}.`);
    const batches = [];
    for (let start = 0; start < samples; start += samplesPerBatch) {
        const end = Math.min(samples, start + samplesPerBatch);
        bakeSettings('Preview', { ...settings, samples: end - start });
        batches.push({ start, end });
    }
    return { settings, samplesPerBatch, batches, primaryUpperBound: samples * perSample, minimumPrimaryRays: min };
}
//# sourceMappingURL=Types.js.map