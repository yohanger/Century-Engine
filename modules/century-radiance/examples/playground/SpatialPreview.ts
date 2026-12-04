import * as THREE from 'three';
import type { Bounds, RayHit, SceneRegistry, Vec3 } from '../../src/index.js';
export type SpatialMode = 'none' | 'bounds' | 'blas' | 'tlas' | 'chunks' | 'microchunks' | 'mobility' | 'ray';
export class SpatialPreview {
  private readonly meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[];
  private readonly overlays = new THREE.Group();
  private readonly geometryIds = new Map<THREE.BufferGeometry,string>();
  private readonly materialIds = new Map<THREE.MeshStandardMaterial,string>();
  private mode: SpatialMode = 'none';
  private ray: {
    origin: Vec3;
    end: Vec3;
    hit: RayHit | null;
    revision: number;
  } | null = null;
  private ready = false;
  private regionPoint: Vec3 | null = null;
  constructor(private readonly registry: SceneRegistry, private readonly scene: THREE.Scene, private readonly door: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>,private readonly movable:readonly THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[] = []) {
    this.meshes = [];
    scene.traverse(object => {
      if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial)
        this.meshes.push(object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>);
    });
    // This fixture has stable asset and object names; do not mutate Three.js UUIDs.
    for(const [index,mesh] of this.meshes.entries()){
      mesh.userData.radiancePrimitiveId=`playground/primitive/${index}`;
      if(!this.geometryIds.has(mesh.geometry))this.geometryIds.set(mesh.geometry,`playground/geometry/${this.geometryIds.size}`);
      if(!this.materialIds.has(mesh.material))this.materialIds.set(mesh.material,`playground/material/${this.materialIds.size}`);
    }
    scene.add(this.overlays);
  }
  async initialize(progress: (fraction: number) => void): Promise<void> {
    this.ready = false;
    this.ray = null;
    this.regionPoint = null;
    this.clear();
    const geometries = new Map([...this.geometryIds].map(([geometry,id])=>[id,geometry]));
    let completed = 0;
    for (const [id, g] of geometries) {
      const a = g.getAttribute('position'), positions = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) {
        positions[i * 3] = a.getX(i);
        positions[i * 3 + 1] = a.getY(i);
        positions[i * 3 + 2] = a.getZ(i);
      }
      await this.registry.setGeometryAsync(id, { positions, ...(g.index ? { indices: g.index.array } : {}) }, { onProgress: f => progress((completed + f) / geometries.size) });
      completed++;
    }
    const materials = new Set<string>();
    this.scene.updateMatrixWorld(true);
    for (const mesh of this.meshes) {
      const m = mesh.material,id=this.materialIds.get(m)!;
      if (!materials.has(id)) {
        this.registry.setMaterial(id, { color: [m.color.r, m.color.g, m.color.b], roughness: m.roughness, metalness: m.metalness, emissive: [m.emissive.r * m.emissiveIntensity, m.emissive.g * m.emissiveIntensity, m.emissive.b * m.emissiveIntensity], opacity: m.opacity });
        materials.add(id);
      }
      this.registry.setPrimitive({ id: String(mesh.userData.radiancePrimitiveId), geometryId: this.geometryIds.get(mesh.geometry)!, materialId: id, transform: mesh.matrixWorld.elements, mobility: mesh === this.door || this.movable.includes(mesh) ? 'Movable' : 'Static' });
    }
    this.ready = true;
    this.refresh();
  }
  get lightmapMeshes(): readonly THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] { return this.meshes; }
  get isReady(): boolean { return this.ready; }
  setMode(mode: SpatialMode): void {
    this.mode = mode;
    this.refresh();
  }
  syncDoor(): void {this.syncMovable(this.door);}
  syncMovable(mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>): void {
    if (!this.ready)
      return;
    mesh.updateWorldMatrix(true, false);
    this.registry.updateTransform(String(mesh.userData.radiancePrimitiveId), mesh.matrixWorld.elements);
    if (this.ray)
      this.ray = null;
    if (this.mode !== 'none')
      this.refresh();
  }
  queryRegion(point: Vec3, subdivide: boolean): void {
    if (!this.ready)
      return;
    this.regionPoint = point;
    this.registry.queryRegion(point, subdivide);
    this.refresh();
  }
  trace(origin: Vec3, direction: Vec3): RayHit | null {
    if (!this.ready)
      return null;
    const hit = this.registry.raycast(origin, direction, 100);
    const end: Vec3 = hit?.point ?? [origin[0] + direction[0] * 30, origin[1] + direction[1] * 30, origin[2] + direction[2] * 30];
    this.ray = { origin, end, hit, revision: this.registry.diagnostics().revision };
    this.mode = 'ray';
    this.refresh();
    return hit;
  }
  snapshot() {
    return { ready: this.ready, mode: this.mode, registry: this.registry.diagnostics(), lastRay: this.ray, regionPoint: this.regionPoint };
  }
  private clear(): void {
    for (const object of [...this.overlays.children]) {
      if (object instanceof THREE.LineSegments) {
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
      this.overlays.remove(object);
    }
  }
  private lines(positions: number[], color: number): void {
    if (!positions.length)
      return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.75 }));
    lines.renderOrder = 10;
    this.overlays.add(lines);
  }
  private boxes(bounds: readonly Bounds[], color: number): void {
    const positions: number[] = [];
    for (const b of bounds) {
      const corners = Array.from({ length: 8 }, (_, i) => [b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2]] as Vec3);
      for (let i = 0; i < 8; i++)
        for (const bit of [1, 2, 4])
          if (!(i & bit))
            positions.push(...corners[i]!, ...corners[i | bit]!);
    }
    this.lines(positions, color);
  }
  private refresh(): void {
    this.clear();
    if (!this.ready || this.mode === 'none')
      return;
    if (this.mode === 'ray') {
      if (this.ray) {
        this.lines([...this.ray.origin, ...this.ray.end], this.ray.hit ? 0x80d49a : 0xe5a36a);
        if (this.ray.hit) {
          const [x,y,z]=this.ray.end, r=0.15;
          this.lines([x-r,y,z,x+r,y,z,x,y-r,z,x,y+r,z,x,y,z-r,x,y,z+r],0x80d49a);
        }
      }
      return;
    }
    const d = this.registry.debug(1000);
    if (this.mode === 'bounds')
      this.boxes(d.primitives.map(p => p.bounds), 0x8fb9e0);
    else if (this.mode === 'blas')
      this.boxes(d.blas, 0xd8aa6c);
    else if (this.mode === 'tlas')
      this.boxes(d.tlas, 0xa69bdc);
    else if (this.mode === 'mobility') {
      for (const [mobility, color] of [['Static', 0x83b3df], ['Stationary', 0xd8aa6c], ['Movable', 0x80d49a]] as const)
        this.boxes(d.primitives.filter(p => p.mobility === mobility).map(p => p.bounds), color);
    }
    else if (this.mode === 'chunks')
      this.boxes(d.regions.filter(r => r.primitives.length).map(r => r.bounds), 0x83b3df);
    else if (this.mode === 'microchunks')
      this.boxes(d.regions.flatMap(r => r.microchunks).map(r => r.bounds), 0x80d49a);
  }
  dispose(): void {
    this.ready = false;
    this.clear();
    this.scene.remove(this.overlays);
  }
}
