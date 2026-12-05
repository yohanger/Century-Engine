import { sampleSky, validateSky } from '../environment/Environment.js';
import { RadianceError } from '../core/RadianceError.js';
import { sampleDirect, lightPolicy, planStationaryShadows } from '../lighting/LightRegistry.js';
import { SceneRegistry } from '../scene/SceneRegistry.js';
import { cross, dot, sub, invalid } from '../spatial/Math.js';
import { accumulateSH, classifyVolume, planVolume, probePoint, volumeTransport } from '../indirect/Volume.js';
import { bakeSettings, planBakeWork } from './Types.js';
const zero = [0, 0, 0];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const multiply = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const unit = (v) => scale(v, 1 / Math.hypot(...v));
const reflectance = (m) => scale(m.color.map(v => Math.min(1, v)), 1 - m.metalness);
const inside = (p, b) => b !== null && p.every((v, i) => v >= b[i] && v <= b[i + 3]);
function random(seed) { let state = seed >>> 0; return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return (state + 0.5) / 4294967296; }; }
function cosineDirection(n, rng) {
    const r = Math.sqrt(rng()), phi = 2 * Math.PI * rng(), tangent = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n));
    return add(add(scale(tangent, r * Math.cos(phi)), scale(cross(n, tangent), r * Math.sin(phi))), scale(n, Math.sqrt(1 - r * r)));
}
export function computeBake(request, context) { return computeTransport(request, context); }
export function computeVolume(request, context) { return computeTransport(request, context); }
async function computeTransport(request, context) {
    const validatedSky = request.sky ? validateSky(request.sky) : null, sky = validatedSky?.mobility === 'Movable' ? null : validatedSky;
    const volume = 'volume' in request ? request.volume : null, layout = volume ? planVolume(volume) : null;
    const targets = 'targets' in request ? request.targets : undefined;
    const settings = layout ? volumeTransport(request.settings, layout) : targets ? planBakeWork(request.settings, request.settings.samples).settings : bakeSettings('Preview', request.settings), start = performance.now();
    if (targets && targets.length !== settings.samples)
        invalid('Invalid target count');
    const checkpoint = async (f) => { if (context.signal.aborted)
        throw new RadianceError('WORKER_CANCELLED', 'Lightmass cancelled'); context.progress(f); await (context.yieldControl?.() ?? new Promise(resolve => setTimeout(resolve, 0))); if (context.signal.aborted)
        throw new RadianceError('WORKER_CANCELLED', 'Lightmass cancelled'); };
    await checkpoint(0);
    const scene = SceneRegistry.fromStaticSnapshot(request.scene);
    try {
        const shadowReceivers = new Map(request.scene.primitives.map(p => [p.id, p.receiveShadow !== false]));
        const lights = request.lights.filter(l => lightPolicy(l).bakeIndirectEligible && l.enabled && l.intensity > 0);
        const shadowPlan = targets ? planStationaryShadows(request.lights) : null;
        const shadowSources = shadowPlan?.assignments.map(({ id, channel }) => ({ light: request.lights.find(l => l.id === id), channel })) ?? [];
        if (lights.length > 256)
            invalid('Bake light count exceeds 256');
        const surface = [];
        let total = 0, surfaceTriangles = 0;
        if (!layout)
            for (const p of request.scene.primitives)
                for (let t = 0; t < scene.getTriangleCount(p.id); t++) {
                    if (++surfaceTriangles > 1_000_000)
                        invalid('Bake surface budget exceeded');
                    const tri = scene.getWorldTriangle(p.id, t);
                    if (tri.area > 0 && Number.isFinite(tri.area)) {
                        const centroid = scale(add(add(tri.a, tri.b), tri.c), 1 / 3);
                        total += tri.area * (inside(centroid, settings.importance) ? settings.importanceWeight : 1);
                        if (!Number.isFinite(total))
                            invalid('Invalid surface area');
                        surface.push({ id: p.id, triangle: t, cumulative: total });
                    }
                    if (surfaceTriangles % 2048 === 0)
                        await checkpoint(0.02);
                }
        if (!layout && !surface.length)
            invalid('No nondegenerate static surfaces to bake');
        scene.diagnostics();
        const prepareMs = performance.now() - start, transportStart = performance.now();
        await checkpoint(0.05);
        let rays = 0, hits = 0, occluded = 0, lightTests = 0, trajectories = 0, importanceSamples = 0;
        const surfaceRng = random(settings.seed), samples = [];
        let lastYield = performance.now();
        const ray = (p, n, d, max = Infinity, shadowOnly = false) => {
            if (++rays > settings.maxRays)
                invalid(`Lightmass ray budget exceeded (${settings.maxRays} rayos totales, ${settings.samples} muestras, ${settings.rays} rayos/muestra, ${settings.bounces} rebotes). Reduce densidad o elige otra calidad.`);
            const epsilon = Math.max(1e-5, Math.max(...p.map(Math.abs)) * 1e-12);
            const result = scene.raycast(add(p, scale(n, epsilon)), d, Math.max(0, max - epsilon * 2), shadowOnly);
            if (result)
                hits++;
            return result;
        };
        const direct = (p, n, staticOnly, geometric = n, receiveShadow = true) => {
            let energy = zero;
            for (const l of lights) {
                if (staticOnly && !lightPolicy(l).bakeDirectEligible)
                    continue;
                if (++lightTests > settings.maxLightTests)
                    invalid(`Lightmass light evaluation budget exceeded (${settings.maxLightTests} evaluaciones totales, ${lights.length} luces). Reduce densidad o elige otra calidad.`);
                const value = sampleDirect(l, p, n);
                if (!value.some(v => v > 0))
                    continue;
                const incoming = l.kind === 'Directional' ? scale(l.direction, -1) : sub(l.position, p);
                if (dot(geometric, incoming) <= 0)
                    continue;
                if (l.castShadow && receiveShadow) {
                    const delta = sub(l.position, p), distance = l.kind === 'Directional' ? Infinity : Math.hypot(...delta);
                    const d = l.kind === 'Directional' ? scale(l.direction, -1) : unit(delta);
                    if (ray(p, geometric, d, distance, true)) {
                        occluded++;
                        continue;
                    }
                }
                energy = add(energy, value);
            }
            return energy;
        };
        const stationaryVisibility = (p, n, receiveShadow) => {
            const visibility = [1, 1, 1, 1];
            if (!receiveShadow)
                return visibility;
            for (const { light: l, channel } of shadowSources) {
                if (++lightTests > settings.maxLightTests)
                    invalid(`Lightmass light evaluation budget exceeded (${settings.maxLightTests} evaluaciones totales). Reduce densidad o elige otra calidad.`);
                const incoming = l.kind === 'Directional' ? scale(l.direction, -1) : sub(l.position, p), distance = l.kind === 'Directional' ? Infinity : Math.hypot(...incoming);
                if (distance === 0 || (l.kind !== 'Directional' && l.range > 0 && distance >= l.range) || dot(n, incoming) <= 0)
                    continue;
                const d = l.kind === 'Directional' ? incoming : unit(incoming);
                if (l.kind === 'Spot' && -dot(d, l.direction) <= Math.cos(l.outerAngle))
                    continue;
                if (ray(p, n, d, distance, true)) {
                    occluded++;
                    visibility[channel] = 0;
                }
            }
            return visibility;
        };
        const trace = (p, n, rng, initialDirection, geometric = n) => {
            let throughput = [1, 1, 1], result = zero;
            for (let bounce = 0; bounce < settings.bounces; bounce++) {
                const d = bounce === 0 && initialDirection ? initialDirection : cosineDirection(n, rng);
                if (dot(d, geometric) <= 0 && !(bounce === 0 && initialDirection))
                    break;
                const hit = ray(p, bounce === 0 && initialDirection ? d : geometric, d);
                if (!hit) {
                    if (sky)
                        result = add(result, multiply(throughput, sampleSky(sky, d)));
                    break;
                }
                const tri = scene.getWorldTriangle(hit.primitiveId, hit.triangle);
                const flip = dot(tri.normal, d) > 0;
                geometric = flip ? scale(tri.normal, -1) : tri.normal;
                p = hit.point;
                const material = scene.sampleMaterialAtPoint(hit.primitiveId, hit.triangle, hit.point);
                const rho = reflectance(material);
                const candidate = material.normal ? (flip ? scale(material.normal, -1) : material.normal) : geometric;
                n = dot(candidate, geometric) > 0 ? candidate : geometric;
                const outgoing = add(material.emissive ?? zero, scale(multiply(rho, direct(p, n, false, geometric, shadowReceivers.get(hit.primitiveId))), 1 / Math.PI));
                result = add(result, multiply(throughput, outgoing));
                throughput = multiply(throughput, rho);
                if (!throughput.some(v => v > 0))
                    break;
            }
            return result;
        };
        if (layout && volume) {
            const { usable, cells } = await classifyVolume(scene, layout, f => checkpoint(.05 + f)), coefficients = Array(layout.probes * 12).fill(0);
            const plan = planBakeWork(settings, layout.probes, usable.reduce((a, b) => a + b, 0));
            for (const batch of plan.batches)
                for (let i = batch.start; i < batch.end; i++) {
                    if (usable[i] && settings.bounces) {
                        const p = probePoint(layout, i), c = Array(12).fill(0);
                        let d = [0, 0, 1];
                        for (let j = 0; j < settings.rays; j++) {
                            const rng = random((settings.seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(j + 1, 0x85ebca6b)) >>> 0);
                            if (j % 2 === 0) {
                                const z = rng() * 2 - 1, phi = rng() * Math.PI * 2, r = Math.sqrt(1 - z * z);
                                d = [r * Math.cos(phi), r * Math.sin(phi), z];
                            }
                            else
                                d = scale(d, -1);
                            const outgoing = trace(p, d, rng, d);
                            accumulateSH(c, d, outgoing, 4 * Math.PI / settings.rays);
                            trajectories++;
                            if (trajectories % 128 === 0 || performance.now() - lastYield > 20) {
                                await checkpoint(.10 + .89 * (i + (j + 1) / settings.rays) / layout.probes);
                                lastYield = performance.now();
                            }
                        }
                        if (c.some(v => !Number.isFinite(Math.fround(v))))
                            invalid('Invalid SH transport result');
                        for (let j = 0; j < 12; j++)
                            coefficients[i * 12 + j] = Math.fround(c[j]);
                    }
                    if ((i + 1) % 16 === 0)
                        await checkpoint(.10 + .89 * (i + 1) / layout.probes);
                }
            await checkpoint(.99);
            return { schema: 'century-indirect-volume/v1', sceneRevision: request.scene.revision, lightRevision: request.lightRevision, settings, volume, layout, coefficients, usable, cells, stats: { rays, hits, occluded, lightTests, trajectories, totalMs: performance.now() - start } };
        }
        const batches = targets ? planBakeWork(settings, settings.samples).batches : [{ start: 0, end: settings.samples }];
        for (const batch of batches)
            for (let i = batch.start; i < batch.end; i++) {
                const choose = surfaceRng() * total;
                let lo = 0, hi = surface.length - 1;
                while (lo < hi) {
                    const mid = (lo + hi) >>> 1;
                    if (choose < surface[mid].cumulative)
                        hi = mid;
                    else
                        lo = mid + 1;
                }
                const target = targets?.[i];
                const entry = target ? { id: target.primitiveId, triangle: target.triangle } : surface[lo];
                const tri = scene.getWorldTriangle(entry.id, entry.triangle), a = Math.sqrt(surfaceRng()), b = surfaceRng();
                const barycentric = target ? target.barycentric : [1 - a, a * (1 - b), a * b];
                if (barycentric.length !== 3 || barycentric.some(v => !Number.isFinite(v) || v < 0) || Math.abs(barycentric.reduce((x, y) => x + y, 0) - 1) > 1e-6 || tri.area <= 0)
                    invalid('Invalid explicit bake target');
                const p = add(add(scale(tri.a, barycentric[0]), scale(tri.b, barycentric[1])), scale(tri.c, barycentric[2]));
                if (inside(p, settings.importance))
                    importanceSamples++;
                const material = scene.sampleMaterial(entry.id, entry.triangle, barycentric), normal = material.normal && dot(material.normal, tri.normal) > 0 ? material.normal : tri.normal;
                let indirect = zero;
                const receiveShadow = shadowReceivers.get(entry.id);
                const irradiance = direct(p, normal, true, tri.normal, receiveShadow);
                if (settings.bounces > 0)
                    for (let j = 0; j < settings.rays; j++) {
                        trajectories++;
                        const pathRng = random((settings.seed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(j + 1, 0x85ebca6b)) >>> 0);
                        indirect = add(indirect, trace(p, normal, pathRng, undefined, tri.normal));
                        if (trajectories % 128 === 0 || performance.now() - lastYield > 20) {
                            await checkpoint(0.05 + 0.94 * (i + (j + 1) / settings.rays) / settings.samples);
                            lastYield = performance.now();
                        }
                    }
                indirect = scale(indirect, Math.PI / settings.rays);
                const emission = material.emissive;
                if ([...irradiance, ...indirect, ...emission].some(v => !Number.isFinite(v) || v < 0))
                    invalid('Non-finite HDR transport result');
                samples.push({ primitiveId: entry.id, triangle: entry.triangle, barycentric, point: p, normal: tri.normal, direct: irradiance, indirect, emission: [...emission], ...(shadowSources.length ? { stationaryVisibility: stationaryVisibility(p, tri.normal, receiveShadow) } : {}) });
                if ((i + 1) % 16 === 0)
                    await checkpoint(0.05 + 0.94 * (i + 1) / settings.samples);
            }
        await checkpoint(0.99);
        return { schema: 'century-lightmass/v1', sceneRevision: request.scene.revision, lightRevision: request.lightRevision, settings, samples, stats: { rays, hits, occluded, lightTests, trajectories, surfaceTriangles, importanceSamples, prepareMs, transportMs: performance.now() - transportStart } };
    }
    finally {
        scene.dispose();
    }
}
//# sourceMappingURL=Transport.js.map