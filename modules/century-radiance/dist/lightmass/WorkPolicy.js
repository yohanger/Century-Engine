// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Límites de planificación y configuración pública del transporte óptico.
export const bakePresets = Object.freeze({
    Preview: Object.freeze({ rays: 16, bounces: 1 }), Medium: Object.freeze({ rays: 64, bounces: 2 }),
    High: Object.freeze({ rays: 128, bounces: 3 }), Production: Object.freeze({ rays: 256, bounces: 4 }),
});
export const bakeWorkLimits = Object.freeze({
    samplesPerBatch: 8192, resultBytes: 32 * 1024 * 1024, snapshotBytes: 64 * 1024 * 1024,
    // El transporte devuelve una colección de muestras y su representación JSON completa.
    // Reservar 1 KiB por registro limita la memoria de planificación; se verifica además el tamaño real.
    resultSamples: 32 * 1024, raysPerSample: 256, bounces: 8, maxRays: 2_000_000, maxLightTests: 8_000_000,
});
export const lightingRequestLimits = Object.freeze({
    texelsPerEdge: Object.freeze([2, 64, 5]),
    maxAtlasSize: Object.freeze([8, 2048, 512]),
    maxTexels: Object.freeze([1, 1048576, 262144]),
    probeSpacing: Object.freeze([.05, Infinity, 1]),
    maxProbes: Object.freeze([8, 8192, 8192]),
    volumeBytes: Object.freeze([1, 16 * 1024 * 1024, 1024 * 1024]),
});
export function isLightingRequestValue(key, value) {
    const [min, max] = lightingRequestLimits[key];
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max && (key === 'probeSpacing' || Number.isSafeInteger(value));
}
/** La solicitud conserva sus valores explícitos: un valor inválido no debe degradar silenciosamente la calidad. */
export function lightingRequest(value = {}) {
    return Object.fromEntries(Object.keys(lightingRequestLimits).map(key => { const v = value?.[key] === undefined ? lightingRequestLimits[key][2] : value[key]; if (typeof v !== 'number' || !Number.isFinite(v))
        throw new TypeError(`Invalid lighting request: ${key}`); return [key, v]; }));
}
//# sourceMappingURL=WorkPolicy.js.map