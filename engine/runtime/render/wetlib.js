// Humedad del suelo procedente de la simulación hidráulica.
export const makeWetUniforms = () => ({
  uHydroCount: { value: 0 },
  uHydroGrid: { value: new Float32Array(32 * 4) },
  uHydroDims: { value: new Float32Array(32 * 4) },
  uHydroMoisture: { value: null },
})
export const WETU = makeWetUniforms()

export const WET_DECL = /* glsl */`
uniform int uHydroCount;
uniform vec4 uHydroGrid[32], uHydroDims[32];
uniform sampler2D uHydroMoisture;
float rtHydroWet(vec2 p) {
  for (int k = 0; k < 32; k++) {
    if (k >= uHydroCount) break;
    vec4 grid = uHydroGrid[k], dim = uHydroDims[k];
    vec2 c = floor((p - grid.xy) * grid.zw);
    if (all(greaterThanEqual(c, vec2(0.0))) && all(lessThan(c, dim.xy))) {
      float index = dim.z + c.y * dim.x + c.x;
      return texture2D(uHydroMoisture, vec2((mod(index, 64.0) + 0.5) / 64.0, (floor(index / 64.0) + 0.5) / 64.0)).r;
    }
  }
  return -1.0;
}
`
export const WET_COLOR = /* glsl */`
float terrainWet = max(0.0, rtHydroWet(vTxz));
diffuseColor.rgb *= 1.0 - 0.45 * terrainWet;
`
export const WET_ROUGH = /* glsl */`
roughnessFactor = mix(roughnessFactor, max(0.72, roughnessFactor * 0.85), terrainWet);
`
export function patchTerrainWet(sh, uniforms = WETU) {
  Object.assign(sh.uniforms, uniforms)
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + WET_DECL)
}
