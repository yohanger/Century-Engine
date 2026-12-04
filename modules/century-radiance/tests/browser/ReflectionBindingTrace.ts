import type * as THREE from 'three';
import type { ThreeEnvironmentAdapter } from '../../adapters/three/ThreeEnvironmentAdapter.js';

type Uniform = { value: unknown };
type UniformMap = Record<string, Uniform | undefined>;
type AdapterBinding = { material: THREE.Material; uniforms: UniformMap };
type AdapterState = { bindings?: Map<THREE.Mesh, AdapterBinding>; captures?: Map<string, { target: { texture: THREE.Texture }; depth: THREE.Texture }> };
type RendererState = { properties?: { get(material: THREE.Material): { currentProgram?: unknown; uniforms?: UniformMap } } };
const names = ['centurySkyDiffuse', 'centurySkyVisibilityPositive', 'centurySkyVisibilityNegative', 'centuryCaptureActive', 'centuryCaptureBlend', 'centuryCapturePriority', 'centuryCaptureAxesA', 'centuryCaptureAxesB', 'centuryDepthA', 'centuryDepthB', 'centuryReflectionA', 'centuryReflectionB', 'centuryCaptureA', 'centuryCaptureB', 'centuryExtentA', 'centuryExtentB'] as const;
export function reflectionBindingTrace(renderer: THREE.WebGLRenderer, adapter: ThreeEnvironmentAdapter, mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>) {
  const ids = new WeakMap<object, number>();
  let next = 0;
  const identity = (value: unknown): number | null => {
    if (typeof value !== 'object' || value === null) return null;
    let id = ids.get(value); if (id === undefined) { id = ++next; ids.set(value, id); } return id;
  };
  const describe = (value: unknown): unknown => {
    if (typeof value === 'number' || value === null) return value;
    if (typeof value !== 'object' || value === null) return null;
    const v = value as { uuid?: string; x?: number; y?: number; z?: number; w?: number; elements?: readonly number[] };
    if (typeof v.uuid === 'string') return { uuid: v.uuid };
    if (typeof v.x === 'number') return [v.x, v.y, v.z, v.w].filter(n => typeof n === 'number');
    if (v.elements) return Array.from(v.elements);
    return { identity: identity(value) };
  };
  return (stage: string, pixel: readonly number[]) => {
    const state = adapter as unknown as AdapterState;
    const binding = state.bindings?.get(mesh);
    const cache = (renderer as unknown as RendererState).properties?.get(mesh.material);
    const uniforms = names.map(name => {
      const expected = binding?.uniforms[name], compiled = cache?.uniforms?.[name];
      return { name, same: !!expected && expected === compiled, bindingRef: identity(expected), compiledRef: identity(compiled), bindingValue: describe(expected?.value), compiledValue: describe(compiled?.value) };
    });
    const coherent = binding?.material === mesh.material && uniforms.every(u => u.same);
    return { stage, pixel, coherent, material: mesh.material.uuid, version: mesh.material.version, programKey: mesh.material.customProgramCacheKey(), program: identity(cache?.currentProgram), binding: identity(binding), uniforms,
      residentCaptures: [...(state.captures?.entries() ?? [])].map(([id,c]) => ({ id, reflection: c.target.texture.uuid, depth: c.depth.uuid })), adapter: adapter.status() };
  };
}
