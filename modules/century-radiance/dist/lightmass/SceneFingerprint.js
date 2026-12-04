import { transportLightDescriptor } from '../lighting/LightRegistry.js';
async function digest(data) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), v => v.toString(16).padStart(2, '0')).join(''); }
export async function staticLightingFingerprint(scene, lights) {
    const snap = scene.createStaticSnapshot();
    const geometries = await Promise.all(snap.geometries.map(async (g) => ({ id: g.id, geometry: await digest(g.geometry), ...(g.uvs ? { uvs: await Promise.all(g.uvs.map(uv => uv ? digest(uv.buffer) : null)) } : {}), ...(g.colors ? { colors: await digest(g.colors.buffer) } : {}), ...(g.normals ? { normals: await digest(g.normals.buffer) } : {}), ...(g.tangents ? { tangents: await digest(g.tangents.buffer) } : {}) })));
    const materials = await Promise.all(snap.materials.map(async (m) => { const { maps, ...base } = m.descriptor; return { id: m.id, descriptor: { ...base, ...(maps ? { maps: Object.fromEntries(await Promise.all(Object.entries(maps).map(async ([slot, t]) => { const { rgba, ...metadata } = t; return [slot, { ...metadata, sha256: await digest(rgba.buffer) }]; }))) } : {}) } }; }));
    const byId = (v) => v.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const sky = lights.getBakedSky();
    const descriptor = { ...(sky ? { sky } : {}), geometries: byId(geometries), materials: byId(materials), primitives: byId([...snap.primitives]), lights: byId(lights.list().filter(l => l.mobility !== 'Movable').map(transportLightDescriptor)) };
    return digest(new TextEncoder().encode(JSON.stringify(descriptor)).buffer);
}
//# sourceMappingURL=SceneFingerprint.js.map